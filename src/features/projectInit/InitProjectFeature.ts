import * as vscode from "vscode";
import { VscodeUtils } from "../../vscode-utils/VscodeUtils";
import { PromptService } from "../../services/prompts/PromptService";
import { MinecraftProjectSetupService } from "../../services/projects/MinecraftProjectSetupService";
import { AddonProjectScaffolder } from "../../services/projects/AddonProjectScaffolder";
import { ProjectInitializationCleanup } from "../../services/projects/ProjectInitializationCleanup";
import { AddonSetupPromptResult, collectAddonSetupOptions } from "./AddonSetupPromptFlow";
import { Feature } from "../Feature";

/**
 * Fonctionnalité pour initialiser un projet Minecraft Bedrock.
 */
export class InitProjectFeature extends Feature {
    /**
     * Identifiant de la commande pour initialiser un projet Minecraft Bedrock.
     */
    private static readonly INIT_PROJECT_COMMAND_ID = "minecraft-bedrock-creators-utilities.initProject";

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
                setupResult = await collectAddonSetupOptions(projectMetadata.minecraftProduct, {
                    askAddonPackTypes: () => PromptService.askAddonPackTypes(),
                    askBehaviorPackModuleTypes: () => PromptService.askBehaviorPackModuleTypes(),
                    askScriptApiModules: (minecraftProduct) => PromptService.askScriptApiModules(minecraftProduct)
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
                // Créer les fichiers de configuration du projet et le fichier Minecraft Project
                await MinecraftProjectSetupService.createVSCodeSettings(projectFolder);
                await MinecraftProjectSetupService.createMinecraftProjectFile(projectFolder, projectMetadata);
                // Créer la structure de l'add-on en fonction des options sélectionnées par l'utilisateur
                await AddonProjectScaffolder.create(projectFolder, projectMetadata, setupResult.options);
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                try {
                    // Si une erreur se produit lors de l'initialisation du projet, on tente de nettoyer le dossier du projet en supprimant les entrées générées
                    await ProjectInitializationCleanup.removeGeneratedEntries(projectFolder);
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