import * as vscode from "vscode";
import { VscodeUtils } from "../../utils/VscodeUtils";
import { PromptService } from "../../services/prompts/PromptService";
import { RemoteDataService } from "../../services/network/RemoteDataService";
import { AddonProjectScaffolder } from "../../services/projects/scaffolding/AddonProjectScaffolder";
import { AddonSetupPromptFlow, AddonSetupPromptResult } from "./AddonSetupPromptFlow";
import { Feature } from "../Feature";

/**
 * Fonctionnalité pour initialiser un projet Minecraft Bedrock.
 */
export class InitProjectFeature extends Feature {
    /**
     * Identifiant de la commande pour initialiser un projet Minecraft Bedrock.
     */
    private static readonly INIT_PROJECT_COMMAND_ID = "minecraft-bedrock-creators-utilities.initProject";

    private readonly remoteDataService: RemoteDataService;

    public constructor(extensionContext: vscode.ExtensionContext, remoteDataService: RemoteDataService) {
        super(extensionContext);
        this.remoteDataService = remoteDataService;
    }

    public register(): void {
        this.registerInitProjectCommand();
    }

    /**
     * Enregistre la commande pour initialiser un projet Minecraft Bedrock.
     */
    private registerInitProjectCommand(): void {
        const disposable = vscode.commands.registerCommand(InitProjectFeature.INIT_PROJECT_COMMAND_ID, async () => {
            // Demander à l'utilisateur de sélectionner un dossier pour le projet
            const folderUris = await vscode.window.showOpenDialog({
                canSelectFolders: true,
                canSelectFiles: false,
                openLabel: "Choisir le dossier pour créer le projet.",
                canSelectMany: false,
                title: "Sélectionner un dossier pour initialiser le projet Minecraft Bedrock"
            });

            // Vérifier si un dossier a été sélectionné, sinon annuler l'initialisation
            if (folderUris === undefined || folderUris.length === 0) {
                return;
            }

            // Vérifier si le dossier sélectionné est vide, sinon afficher un message d'avertissement et annuler l'initialisation
            const projectFolder = folderUris[0];
            try {
                if (! await VscodeUtils.isDirectoryEmpty(projectFolder)) {
                    vscode.window.showWarningMessage("Le dossier sélectionné n'est pas vide. Choisissez un dossier vide.");
                    return;
                }
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                vscode.window.showErrorMessage(`Erreur lors de la vérification du dossier : ${errorMessage}`);
                return;
            }

            // Demander les métadonnées du projet à l'utilisateur (ID, nom d'affichage, auteur, type de projet)
            const projectMetadata = await PromptService.askProjectMetadata();
            if (projectMetadata === undefined) {
                return;
            }

            // Collecter les options de configuration de l'add-on en fonction du type de projet sélectionné
            let setupResult: AddonSetupPromptResult;
            try {
                setupResult = await AddonSetupPromptFlow.collect(projectMetadata.minecraftProduct, {
                    askAddonPackTypes: () => PromptService.askAddonPackTypes(),
                    askBehaviorPackModuleTypes: () => PromptService.askBehaviorPackModuleTypes(),
                    askScriptApiModules: (minecraftProduct) => PromptService.askScriptApiModules(minecraftProduct, this.remoteDataService)
                });
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                vscode.window.showErrorMessage(`Erreur lors de la configuration de l'Add-on : ${errorMessage}`);
                return;
            }

            // Si l'utilisateur a annulé la configuration, on arrête.
            if (setupResult.status === "cancelled") {
                return;
            }

            // Si l'utilisateur n'a sélectionné aucun pack ou module, on affiche un message d'avertissement et on arrête.
            if (setupResult.status === "no-selection") {
                const message = setupResult.reason === "pack-types"
                    ? "Aucun pack sélectionné. L'initialisation a été annulée."
                    : "Aucun module sélectionné. L'initialisation a été annulée.";
                vscode.window.showWarningMessage(message);
                return;
            }

            try {
                const includesScript = setupResult.options.behaviorPackModuleTypes.includes("script");
                await vscode.window.withProgress(
                    {
                        location: vscode.ProgressLocation.Notification,
                        title: includesScript
                            ? "Initialisation du projet et installation des dépendances npm..."
                            : "Initialisation du projet Minecraft Bedrock...",
                        cancellable: false
                    },
                    async (progress) => {
                        progress.report({ message: "Création de la configuration du projet..." });
                        await AddonProjectScaffolder.createVSCodeSettings(projectFolder.fsPath, this.extensionContext.extensionPath);
                        await AddonProjectScaffolder.createMinecraftProjectFile(projectFolder.fsPath, projectMetadata);

                        progress.report({
                            message: includesScript
                                ? "Création des packs et installation des modules npm..."
                                : "Création de la structure de l'add-on..."
                        });
                        await AddonProjectScaffolder.createAddonStructure(
                            projectFolder.fsPath,
                            projectMetadata,
                            setupResult.options,
                            this.extensionContext.extensionPath
                        );
                    }
                );
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                try {
                    // Si une erreur se produit lors de l'initialisation du projet, on tente de nettoyer le dossier du projet en supprimant les entrées générées
                    await AddonProjectScaffolder.removeGeneratedEntries(projectFolder.fsPath);
                } catch (cleanupError) {
                    const cleanupErrorMessage = cleanupError instanceof Error ? cleanupError.message : String(cleanupError);
                    vscode.window.showErrorMessage(
                        `Erreur lors de l'initialisation du projet : ${errorMessage}. Le nettoyage a également échoué : ${cleanupErrorMessage}`
                    );
                    return;
                }

                vscode.window.showErrorMessage(`Erreur lors de l'initialisation du projet : ${errorMessage}`);
                return;
            }

            try {
                await vscode.commands.executeCommand("vscode.openFolder", projectFolder, false);
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                vscode.window.showWarningMessage(`Le projet a été créé, mais n'a pas pu être ouvert : ${errorMessage}`);
            }

            // Afficher un message de succès une fois que le projet a été initialisé
            vscode.window.showInformationMessage("✅ L'environnement du projet Minecraft Bedrock a été initialisé avec succès !");
        });

        this.extensionContext.subscriptions.push(disposable);
    }
}