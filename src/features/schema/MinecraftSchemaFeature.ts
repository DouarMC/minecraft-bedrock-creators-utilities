import * as vscode from "vscode";
import { Feature } from "../Feature";
import { SchemaHover } from "../../core/jsonSchema/SchemaHover";
import { SchemaCompletion } from "../../core/jsonSchema/SchemaCompletion";
import { SchemaDiagnostics } from "../../core/jsonSchema/SchemaDiagnostics";
import { MinecraftSchemaService } from "../../services/schemas/MinecraftSchemaService";
import { DynamicSourceResolver } from "../../services/schemas/DynamicSourceResolver";

export class MinecraftSchemaFeature extends Feature {
    private static readonly DOCUMENT_SELECTOR: vscode.DocumentSelector = [
        { language: "json", scheme: "file" },
        { language: "jsonc", scheme: "file" }
    ];

    private static readonly DIAGNOSTICS_DEBOUNCE_MS = 250;

    private readonly schemaService: MinecraftSchemaService;
    private readonly dynamicSourceResolver: DynamicSourceResolver;
    private readonly pendingDiagnosticTimers = new Map<string, ReturnType<typeof setTimeout>>();

    public constructor(
        extensionContext: vscode.ExtensionContext,
        schemaService: MinecraftSchemaService,
        dynamicSourceResolver: DynamicSourceResolver
    ) {
        super(extensionContext);
        this.schemaService = schemaService;
        this.dynamicSourceResolver = dynamicSourceResolver;
    }

    public register(): void {
        this.registerHoverProvider();
        this.registerCompletionProvider();

        this.extensionContext.subscriptions.push(
            this.registerDiagnosticsProvider(),
            { dispose: () => this.clearAllPendingTimers() }
        );
    }

    private registerHoverProvider(): void {
        const schemaService = this.schemaService;
        this.extensionContext.subscriptions.push(
            vscode.languages.registerHoverProvider(
                MinecraftSchemaFeature.DOCUMENT_SELECTOR,
                {
                    async provideHover(document, position) {
                        const schema = await schemaService.getSchemaForDocument(document);
                        if (!schema) {
                            return null;
                        }

                        return SchemaHover.doHover(document, position, schema);
                    }
                }
            )
        );
    }

    private registerCompletionProvider(): void {
        const schemaService = this.schemaService;
        const dynamicSourceResolver = this.dynamicSourceResolver;
        this.extensionContext.subscriptions.push(
            vscode.languages.registerCompletionItemProvider(
                MinecraftSchemaFeature.DOCUMENT_SELECTOR,
                {
                    async provideCompletionItems(document, position) {
                        const schema = await schemaService.getSchemaForDocument(document);
                        if (!schema) {
                            return null;
                        }

                        return SchemaCompletion.doCompletion(document, position, schema, dynamicSourceResolver);
                    }
                },
                '"'
            )
        );
    }

    private registerDiagnosticsProvider(): vscode.DiagnosticCollection {
        const diagnostics = vscode.languages.createDiagnosticCollection("minecraft-bedrock-creators-utilities.jsonSchema");

        // Valide immédiatement les documents JSON déjà ouverts à l'activation de l'extension
        for (const document of vscode.workspace.textDocuments) {
            if (vscode.languages.match(MinecraftSchemaFeature.DOCUMENT_SELECTOR, document)) {
                void this.updateDiagnostics(document, diagnostics);
            }
        }

        this.extensionContext.subscriptions.push(
            vscode.workspace.onDidChangeTextDocument((event) => {
                if (vscode.languages.match(MinecraftSchemaFeature.DOCUMENT_SELECTOR, event.document)) {
                    this.scheduleDiagnosticsUpdate(event.document, diagnostics);
                }
            }),

            vscode.workspace.onDidOpenTextDocument((document) => {
                if (vscode.languages.match(MinecraftSchemaFeature.DOCUMENT_SELECTOR, document)) {
                    void this.updateDiagnostics(document, diagnostics);
                }
            }),

            vscode.workspace.onDidCloseTextDocument((document) => {
                this.cancelPendingTimer(document.uri);
                diagnostics.delete(document.uri);
            })
        );

        return diagnostics;
    }

    private scheduleDiagnosticsUpdate(document: vscode.TextDocument, diagnostics: vscode.DiagnosticCollection): void {
        const key = document.uri.toString();
        this.cancelPendingTimer(document.uri);

        const timer = setTimeout(() => {
            this.pendingDiagnosticTimers.delete(key);
            void this.updateDiagnostics(document, diagnostics);
        }, MinecraftSchemaFeature.DIAGNOSTICS_DEBOUNCE_MS);

        this.pendingDiagnosticTimers.set(key, timer);
    }

    private cancelPendingTimer(uri: vscode.Uri): void {
        const key = uri.toString();
        const existingTimer = this.pendingDiagnosticTimers.get(key);
        if (existingTimer !== undefined) {
            clearTimeout(existingTimer);
            this.pendingDiagnosticTimers.delete(key);
        }
    }

    private clearAllPendingTimers(): void {
        for (const timer of this.pendingDiagnosticTimers.values()) {
            clearTimeout(timer);
        }
        this.pendingDiagnosticTimers.clear();
    }

    private async updateDiagnostics(document: vscode.TextDocument, diagnostics: vscode.DiagnosticCollection): Promise<void> {
        const expectedVersion = document.version;
        const schema = await this.schemaService.getSchemaForDocument(document);

        // Ignore le résultat si le document a été modifié ou fermé pendant le chargement du schéma
        if (document.isClosed || document.version !== expectedVersion) {
            return;
        }

        if (schema === undefined) {
            diagnostics.set(document.uri, []);
            return;
        }

        const diags = SchemaDiagnostics.doValidation(document, schema);
        diagnostics.set(document.uri, diags ?? []);
    }
}
