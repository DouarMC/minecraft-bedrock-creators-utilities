import * as vscode from "vscode";
import { Feature } from "../Feature";
import { MinecraftProjectManager } from "../../services/projects/MinecraftProjectManager";
import { AddonMinecraftProject } from "../../core/minecraft/models/projects/AddonMinecraftProject";
import { AddonManifestService } from "../../services/projects/scaffolding/AddonManifestService";
import { ScriptApiService } from "../../services/projects/scaffolding/ScriptApiService";
import { PromptService } from "../../services/prompts/PromptService";
import { RemoteDataService } from "../../services/network/RemoteDataService";
import { MinecraftFileResolverService } from "../../services/minecraft/MinecraftFileResolverService";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { AddonScriptApiModules } from "../../core/minecraft/models/projects/AddonSetupTypes";

/**
 * Fonctionnalité permettant de mettre à jour les versions des modules de l'API Script
 * dans `manifest.json` et `package.json` puis de réinstaller les dépendances npm.
 */
export class UpdateScriptApiFeature extends Feature {
    private static readonly UPDATE_SCRIPT_API_COMMAND_ID = "minecraft-bedrock-creators-utilities.updateScriptApi";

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
        const disposable = vscode.commands.registerCommand(UpdateScriptApiFeature.UPDATE_SCRIPT_API_COMMAND_ID, async () => {
            await this.execute();
        });

        this.extensionContext.subscriptions.push(disposable);
    }

    private async execute(): Promise<void> {
        let minecraftProject: MinecraftProject;
        try {
            minecraftProject = this.projectManager.getProject();
        } catch {
            vscode.window.showErrorMessage("Aucun projet Minecraft Bedrock n'est chargé.");
            return;
        }

        if (!(minecraftProject instanceof AddonMinecraftProject)) {
            vscode.window.showErrorMessage("La mise à jour de l'API Script n'est disponible que pour les projets de type 'Addon'.");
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

        const installedModules = AddonManifestService.extractInstalledScriptApiModules(manifestInfo.manifest);
        if (installedModules.length === 0) {
            vscode.window.showInformationMessage("Aucun module de l'API Script n'est installé dans ce projet.");
            return;
        }

        let updatedModules: AddonScriptApiModules | undefined;
        try {
            updatedModules = await PromptService.askScriptApiModuleUpdates(
                installedModules,
                minecraftProject.minecraftProduct,
                this.remoteDataService
            );
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`Erreur lors du chargement des versions de l'API Script : ${detail}`);
            return;
        }

        if (!updatedModules) {
            return;
        }

        try {
            await vscode.window.withProgress(
                {
                    location: vscode.ProgressLocation.Notification,
                    title: "Mise à jour des modules de l'API Script et installation npm...",
                    cancellable: false
                },
                () => ScriptApiService.updateScriptApiModulesInProject(
                    minecraftProject.folderPath,
                    manifestUri.fsPath,
                    manifestInfo.manifest,
                    updatedModules
                )
            );
            const summary = Object.entries(updatedModules)
                .map(([name, info]) => `${name}@${info.version}`)
                .join(", ");
            vscode.window.showInformationMessage(`Modules Script API mis à jour : ${summary}`);
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`Erreur lors de la mise à jour de l'API Script : ${detail}`);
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
