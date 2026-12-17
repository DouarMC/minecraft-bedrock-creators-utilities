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

    private readonly schemaService: MinecraftSchemaService;
    private readonly dynamicSourceResolver: DynamicSourceResolver;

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
            this.registerDiagnosticsProvider()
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
                }
            )
        );
    }

    private registerDiagnosticsProvider(): vscode.DiagnosticCollection {
        const diagnostics = vscode.languages.createDiagnosticCollection("minecraft-bedrock-creators-utilities.jsonSchema");

        this.extensionContext.subscriptions.push(
            vscode.workspace.onDidChangeTextDocument(async (event) => {
                if (vscode.languages.match(MinecraftSchemaFeature.DOCUMENT_SELECTOR, event.document)) {
                    await this.updateDiagnostics(event.document, diagnostics);
                }
            }),

            vscode.workspace.onDidOpenTextDocument(async (document) => {
                if (vscode.languages.match(MinecraftSchemaFeature.DOCUMENT_SELECTOR, document)) {
                    await this.updateDiagnostics(document, diagnostics);
                }
            }),

            vscode.workspace.onDidCloseTextDocument((document) => {
                diagnostics.delete(document.uri);
            })
        );

        return diagnostics;
    }

    private async updateDiagnostics(document: vscode.TextDocument, diagnostics: vscode.DiagnosticCollection): Promise<void> {
        const schema = await this.schemaService.getSchemaForDocument(document);
        if (schema === undefined) {
            diagnostics.set(document.uri, []);
            return;
        }

        const diags = SchemaDiagnostics.doValidation(document, schema);
        diagnostics.set(document.uri, diags ?? []);
    }
}
