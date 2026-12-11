import * as vscode from "vscode";
import * as path from "path";
import * as JsonParser from "jsonc-parser";
import { Feature } from "../Feature";
import { MinecraftProjectManager } from "../../services/projects/MinecraftProjectManager";
import { AddonMinecraftProject } from "../../core/minecraft/models/projects/AddonMinecraftProject";
import { ScriptApiService } from "../../services/projects/ScriptApiService";
import { AddonManifestFactory } from "../../services/projects/AddonManifestFactory";
import { PromptService } from "../../services/prompts/PromptService";
import { VscodeUtils } from "../../vscode-utils/VscodeUtils";
import { MinecraftFileResolverService } from "../../services/minecraft/MinecraftFileResolverService";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { AddonScriptApiModules } from "../../types/addonProjectSetup";
import {
    isJsonRecord,
    isPackageJsonWithDependencies,
    isScriptApiBehaviorPackManifest
} from "../../services/projects/AddonManifestValidator";

export class AddScriptApiFeature extends Feature {
    /**
     * Identifiant de la commande pour ajouter l'API de script au projet.
     */
    private static readonly ADD_SCRIPT_API_COMMAND_ID = "minecraft-bedrock-creators-utilities.addScriptApi";

    public register(): void {
        const disposable = vscode.commands.registerCommand(AddScriptApiFeature.ADD_SCRIPT_API_COMMAND_ID, async () => {
            // Vérifie qu'un projet Minecraft Bedrock est chargé
            let minecraftProject: MinecraftProject;
            try {
                minecraftProject = MinecraftProjectManager.getProject();
            } catch (error) {
                vscode.window.showErrorMessage("Aucun projet Minecraft Bedrock n'est chargé. Veuillez charger un projet avant de tenter d'ajouter l'API de script.");
                return;
            }

            // L'API de script ne peut être ajoutée que pour les projets de type Addon
            if (minecraftProject instanceof AddonMinecraftProject === false) {
                vscode.window.showErrorMessage("L'API de script ne peut être ajoutée qu'aux projets de type 'Addon'.");
                return;
            }

            // Récupère le dossier du Behavior Pack du projet
            try {
                if (! await VscodeUtils.isDirectory(minecraftProject.getBehaviorPackPath())) {
                    vscode.window.showErrorMessage("Le projet ne contient pas de dossier de Behavior Pack valide. Assurez-vous que le projet est correctement structuré.");
                    return;
                }
            } catch (error) {
                if (error instanceof Error) {
                    vscode.window.showErrorMessage("Erreur lors de la vérification du dossier de Behavior Pack : " + error.message);
                }
                return;
            }

            // Récupère le manifeste du Behavior Pack
            let manifestUris: vscode.Uri[];
            try {
                manifestUris = await MinecraftFileResolverService.getDataDrivenFiles("behavior_pack/manifest.json", minecraftProject);
            } catch (error) {
                vscode.window.showErrorMessage("Impossible de lire le manifeste du Behavior Pack. Assurez-vous qu'il existe.");
                return;
            }
            const manifestUri = manifestUris[0];
            if (!manifestUri) {
                vscode.window.showErrorMessage("Le manifeste du Behavior Pack est introuvable.");
                return;
            }

            let manifestContent: Uint8Array;
            try {
                manifestContent = await vscode.workspace.fs.readFile(manifestUri);
            } catch (error) {
                const detail = error instanceof Error ? ` : ${error.message}` : '';
                vscode.window.showErrorMessage(`Impossible de lire le manifeste du Behavior Pack${detail}.`);
                return;
            }

            const manifestParseErrors: JsonParser.ParseError[] = [];
            const parsedManifest: unknown = JsonParser.parse(Buffer.from(manifestContent).toString("utf8"), manifestParseErrors);
            if (manifestParseErrors.length > 0 || !isScriptApiBehaviorPackManifest(parsedManifest)) {
                vscode.window.showErrorMessage("Le manifeste du Behavior Pack contient une structure invalide.");
                return;
            }
            const manifestJson = parsedManifest;
            manifestJson.modules ??= [];

            // Vérifie si l'API de script est déjà présente dans le manifeste
            const hasScriptModule = manifestJson.modules.some(module => module.type === "script");
            if (hasScriptModule) {
                vscode.window.showInformationMessage("L'API de script est déjà présente dans le manifeste.");
                return;
            }

            // Demande à l'utilisateur de sélectionner les modules de l'API de script à ajouter au projet
            let selectedModules: AddonScriptApiModules | undefined;
            try {
                selectedModules = await PromptService.askScriptApiModules(minecraftProject.minecraftProduct);
            } catch (error) {
                if (error instanceof Error) {
                    vscode.window.showErrorMessage("Erreur lors de la sélection des modules de l'API de script : " + error.message);
                }
                return;
            }
            if (selectedModules === undefined) {
                return;
            }

            // Vérifie le package.json avant de créer les fichiers de l'API Script.
            let packageJsonUri: vscode.Uri;
            try {
                packageJsonUri = VscodeUtils.getUriFromPath(path.join(minecraftProject.folderPath, "package.json"));
            } catch (error) {
                if (error instanceof Error) {
                    vscode.window.showErrorMessage("Erreur lors de la récupération du package.json du projet : " + error.message);
                }
                return;
            }

            let packageJsonContent: unknown;
            try {
                const content = await vscode.workspace.fs.readFile(packageJsonUri);
                packageJsonContent = JSON.parse(Buffer.from(content).toString("utf8"));
            } catch (error) {
                vscode.window.showErrorMessage("Impossible de lire le fichier package.json.");
                return;
            }

            if (!isJsonRecord(packageJsonContent)) {
                vscode.window.showErrorMessage("Le fichier package.json doit contenir un objet JSON.");
                return;
            }
            packageJsonContent.dependencies ??= {};
            if (!isPackageJsonWithDependencies(packageJsonContent)) {
                vscode.window.showErrorMessage("La propriété dependencies de package.json doit être un objet de versions textuelles.");
                return;
            }

            try {
                await ScriptApiService.createScriptApiStructure(VscodeUtils.getUriFromPath(minecraftProject.folderPath));
            } catch (error) {
                if (error instanceof Error) {
                    vscode.window.showErrorMessage("Erreur lors de la création de la structure de l'API de script : " + error.message);
                }
                return;
            }

            try {
                AddonManifestFactory.addScriptApiModules(manifestJson, packageJsonContent, selectedModules);
            } catch (error) {
                vscode.window.showErrorMessage(`Erreur lors de l'ajout des modules de l'API de script : ${error}`);
                return;
            }

            // Enregistre les modifications dans le package.json et installe les dépendances npm.
            await VscodeUtils.writeFile(packageJsonUri, JSON.stringify(packageJsonContent, null, 4));

            await ScriptApiService.installNpmDependencies(VscodeUtils.getUriFromPath(minecraftProject.folderPath));

            // Enregistre les modifications dans le manifeste du projet
            await VscodeUtils.writeFile(manifestUri, JSON.stringify(manifestJson, null, 4));

            vscode.window.showInformationMessage("L'API de script a été ajoutée avec succès au projet.");
        });

        this.extensionContext.subscriptions.push(disposable);
    }
}