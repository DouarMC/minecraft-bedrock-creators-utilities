import * as vscode from "vscode";
import { Feature } from "../Feature";
import { MinecraftProjectManager } from "../../services/projects/MinecraftProjectManager";
import { AddonMinecraftProject } from "../../core/minecraft/models/projects/AddonMinecraftProject";
import { ScriptApiService } from "../../services/projects/scaffolding/ScriptApiService";
import { PromptService } from "../../services/prompts/PromptService";
import { RemoteDataService } from "../../services/network/RemoteDataService";
import { VscodeUtils } from "../../utils/VscodeUtils";
import { MinecraftFileResolverService } from "../../services/minecraft/MinecraftFileResolverService";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { AddonScriptApiModules } from "../../core/minecraft/models/projects/AddonSetupTypes";

/**
 * Fonctionnalité permettant d'ajouter l'API Script TypeScript à un projet Add-on existant.
 */
export class AddScriptApiFeature extends Feature {
    private static readonly ADD_SCRIPT_API_COMMAND_ID = "minecraft-bedrock-creators-utilities.addScriptApi";

    private readonly projectManager: MinecraftProjectManager;
    private readonly fileResolver: MinecraftFileResolverService;
    private readonly remoteDataService: RemoteDataService;

    public constructor(
        extensionContext: vscode.ExtensionContext,
        projectManager: MinecraftProjectManager,
        fileResolver: MinecraftFileResolverService,
        remoteDataService: RemoteDataService
    ) {
        super(extensionContext);
        this.projectManager = projectManager;
        this.fileResolver = fileResolver;
        this.remoteDataService = remoteDataService;
    }

    public register(): void {
        const disposable = vscode.commands.registerCommand(AddScriptApiFeature.ADD_SCRIPT_API_COMMAND_ID, async () => {
            await this.execute();
        });

        this.extensionContext.subscriptions.push(disposable);
    }

    private async execute(): Promise<void> {
        let minecraftProject: MinecraftProject;
        try {
            minecraftProject = this.projectManager.getProject();
        } catch {
            vscode.window.showErrorMessage("Aucun projet Minecraft Bedrock n'est chargé. Veuillez charger un projet avant de tenter d'ajouter l'API de script.");
            return;
        }

        if (!(minecraftProject instanceof AddonMinecraftProject)) {
            vscode.window.showErrorMessage("L'API de script ne peut être ajoutée qu'aux projets de type 'Addon'.");
            return;
        }

        try {
            if (!await VscodeUtils.isDirectory(minecraftProject.getBehaviorPackPath())) {
                vscode.window.showErrorMessage("Le projet ne contient pas de dossier de Behavior Pack valide. Assurez-vous que le projet est correctement structuré.");
                return;
            }
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`Erreur lors de la vérification du dossier de Behavior Pack : ${detail}`);
            return;
        }

        const manifestUri = await this.resolveBehaviorPackManifest(minecraftProject);
        if (!manifestUri) {
            return;
        }

        let manifestInfo: Awaited<ReturnType<typeof ScriptApiService.loadBehaviorPackManifestForScriptApi>>;
        try {
            manifestInfo = await ScriptApiService.loadBehaviorPackManifestForScriptApi(manifestUri.fsPath);
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(detail);
            return;
        }

        if (manifestInfo.hasScriptModule) {
            vscode.window.showInformationMessage("L'API de script est déjà présente dans le manifeste.");
            return;
        }

        let selectedModules: AddonScriptApiModules | undefined;
        try {
            selectedModules = await PromptService.askScriptApiModules(minecraftProject.minecraftProduct, this.remoteDataService);
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`Erreur lors de la sélection des modules de l'API de script : ${detail}`);
            return;
        }

        if (selectedModules === undefined) {
            return;
        }

        try {
            await vscode.window.withProgress(
                {
                    location: vscode.ProgressLocation.Notification,
                    title: "Ajout de l'API Script et installation des dépendances npm...",
                    cancellable: false
                },
                () => ScriptApiService.applyScriptApiToProject(
                    minecraftProject.folderPath,
                    manifestUri.fsPath,
                    manifestInfo.manifest,
                    selectedModules,
                    this.extensionContext.extensionPath
                )
            );
            vscode.window.showInformationMessage("L'API de script a été ajoutée avec succès au projet.");
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`Erreur lors de l'ajout de l'API de script : ${detail}`);
        }
    }

    private async resolveBehaviorPackManifest(project: AddonMinecraftProject): Promise<vscode.Uri | undefined> {
        let manifestUris: vscode.Uri[];
        try {
            manifestUris = await this.fileResolver.getDataDrivenFiles("behavior_pack/manifest.json", project);
        } catch {
            vscode.window.showErrorMessage("Impossible de lire le manifeste du Behavior Pack. Assurez-vous qu'il existe.");
            return undefined;
        }

        const manifestUri = manifestUris[0];
        if (!manifestUri) {
            vscode.window.showErrorMessage("Le manifeste du Behavior Pack est introuvable.");
            return undefined;
        }

        return manifestUri;
    }
}
