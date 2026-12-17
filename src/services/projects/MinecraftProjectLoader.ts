import * as vscode from "vscode";
import { VscodeUtils } from "../../utils/VscodeUtils";
import { MinecraftProjectConfig } from "../../core/minecraft/models/projects/MinecraftProjectConfig";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { AddonMinecraftProject } from "../../core/minecraft/models/projects/AddonMinecraftProject";

/**
 * Classe responsable du chargement d'un projet Minecraft à partir d'un dossier donné, en lisant et validant le fichier de configuration du projet. Le type de projet chargé dépend du champ "metadata.type" dans la configuration.
 * @verified
 */
export class MinecraftProjectLoader {
    /**
     * Le nom du fichier de configuration d'un projet Minecraft, qui doit être présent à la racine du dossier du projet pour qu'il soit reconnu comme un projet Minecraft valide.
     * @verified
     */
    public static readonly CONFIG_FILE_NAME = MinecraftProjectConfig.CONFIG_FILE_NAME;

    /**
     * Charge un projet Minecraft à partir d'un dossier donné, en lisant et validant le fichier de configuration du projet. Le type de projet chargé dépend du champ "metadata.type" dans la configuration.
     * @param folder Le dossier à partir duquel charger le projet Minecraft
     * @throws {Error} Si le fichier de configuration est absent, illisible ou invalide, ou si le type de projet n'est pas pris en charge.
     * @verified
     */
    public static async load(folder: vscode.Uri): Promise<MinecraftProject> {
        // Vérifie que le dossier contient le fichier .mcbe_project.json, qui est le fichier de configuration d'un projet Minecraft. Si le fichier est absent, on lève une erreur.
        if (! await this.hasProjectConfig(folder)) {
            throw new Error(`Le dossier n'est pas un projet Minecraft valide (fichier de configuration manquant) : ${folder.fsPath}`);
        }

        return this.loadConfiguredProject(folder);
    }

    /**
     * Charge un projet Minecraft si le dossier contient son fichier de configuration. Ne lève pas d'erreur si le fichier est absent, mais renvoie undefined. Si le fichier est présent mais invalide, une erreur est levée.
     * @param folder Dossier racine à vérifier et charger
     * @returns Le projet chargé, ou undefined si aucun fichier de configuration n'est présent.
     * @throws {Error} Si le fichier présent est illisible, invalide ou décrit un type de projet non pris en charge.
     * @verified
     */
    public static async loadIfPresent(folder: vscode.Uri): Promise<MinecraftProject | undefined> {
        if (! await this.hasProjectConfig(folder)) {
            return undefined;
        }

        // Si le fichier de configuration est présent, on tente de charger le projet.
        return this.loadConfiguredProject(folder);
    }

    /**
     * Charge un projet Minecraft à partir d'un dossier donné, en lisant et validant le fichier de configuration du projet. Le type de projet chargé dépend du champ "metadata.type" dans la configuration.
     * @param folder Le dossier à partir duquel charger le projet Minecraft
     * @throws {Error} Si le fichier de configuration est illisible ou invalide, ou si le type de projet n'est pas pris en charge.
     * @verified
     */
    private static async loadConfiguredProject(folder: vscode.Uri): Promise<MinecraftProject> {
        // Recuperation de la configuration du projet Minecraft
        const projectConfig = await this.getConfig(folder);

        const folderPath = folder.fsPath;

        switch (projectConfig.metadata.type) {
            case "addon":
                return new AddonMinecraftProject(folderPath, projectConfig);
            case "skin_pack":
                // return new SkinPackMinecraftProject(folderPath, config); FLAG
            case "world_template":
                // return new WorldTemplateMinecraftProject(folderPath, config); FLAG
            default:
                throw new Error(`Type de projet Minecraft non supporté : ${projectConfig.metadata.type}`);
        }
    }

    /**
     * Vérifie si le dossier contient un fichier de configuration de projet Minecraft. Cette vérification ne valide pas le contenu du fichier.
     * @param folder Le dossier à vérifier
     * @throws {Error} Si le système de fichiers empêche de vérifier le fichier.
     * @verified
     */
    public static hasProjectConfig(folder: vscode.Uri): Promise<boolean> {
        const configUri = vscode.Uri.joinPath(folder, this.CONFIG_FILE_NAME);
        return VscodeUtils.isFile(configUri);
    }

    /**
     * Lit et parse le fichier de configuration du projet Minecraft à partir d'un dossier donné, en validant sa structure et son contenu
     * @param folder Le dossier à partir duquel lire le fichier de configuration du projet Minecraft
     * @throws {Error} Si le fichier de configuration est absent, illisible ou invalide.
     * @verified
     */
    private static async getConfig(folder: vscode.Uri): Promise<MinecraftProjectConfig> {
        const configUri = vscode.Uri.joinPath(folder, this.CONFIG_FILE_NAME);

        try {
            // Lit et parse le fichier de configuration du projet Minecraft.
            const fileContent = await vscode.workspace.fs.readFile(configUri);
            const configJson = Buffer.from(fileContent).toString("utf8");

            return MinecraftProjectConfig.fromJSON(configJson);
        } catch (error) {
            const errorDetail = error instanceof Error ? error.message : String(error);
            throw new Error(
                `Impossible de lire ou de valider le fichier de configuration ${configUri.fsPath} : ${errorDetail}`,
                { cause: error }
            );
        }
    }
}