import * as vscode from "vscode";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { MinecraftGame } from "../../core/minecraft/models/games/MinecraftGame";
import { MinecraftPreviewGame } from "../../core/minecraft/models/games/MinecraftPreviewGame";
import { MinecraftStableGame } from "../../core/minecraft/models/games/MinecraftStableGame";
import { FileSystemUtils } from "../../vscode-utils/FileSystemUtils";
import { VscodeUtils } from "../../vscode-utils/VscodeUtils";

/**
 * Classe de gestion des installations de Minecraft Bedrock (Stable et Preview).
 */
export class MinecraftGameManager {
    /**
     * Récupère l'installation de Minecraft Bedrock Stable.
     * @verified
     */
    private static stableGame: MinecraftStableGame | undefined;

    /**
     * Récupère l'installation de Minecraft Bedrock Preview.
     * @verified
     */
    private static previewGame: MinecraftPreviewGame | undefined;

    /**
     * Initialise les installations de Minecraft Bedrock.
     * @verified
     */
    public static async initialize(): Promise<void> {
        // Création des instances de MinecraftStableGame et MinecraftPreviewGame pour vérifier leur installation.
        const stableGame = new MinecraftStableGame();
        const previewGame = new MinecraftPreviewGame();
        
        // Vérifie si les jeux sont installés et les assigne aux propriétés correspondantes si c'est le cas.
        if (await this.isInstalled(stableGame)) {
            this.stableGame = stableGame;
        }
        if (await this.isInstalled(previewGame)) {
            this.previewGame = previewGame;
        }
    }

    /**
     * Récupère l'installation de Minecraft Bedrock.
     * @throws {Error} Si Minecraft Bedrock n'est pas installé.
     * @returns 
     */
    public static getStableGame(): MinecraftStableGame {
        if (! this.stableGame) {
            throw new Error("Minecraft Bedrock Stable n'est pas installé.");
        }

        return this.stableGame;
    }

    /**
     * Récupère l'installation de Minecraft Bedrock Preview.
     * @throws {Error} Si Minecraft Bedrock Preview n'est pas installé.
     * @returns 
     */
    public static getPreviewGame(): MinecraftPreviewGame {
        if (! this.previewGame) {
            throw new Error("Minecraft Bedrock Preview n'est pas installé.");
        }

        return this.previewGame;
    }

    /**
     * Récupère l'installation de Minecraft Bedrock correspondant au projet Minecraft donné.
     * @param minecraftProject Le projet Minecraft pour lequel récupérer l'installation de Minecraft Bedrock.
     * @returns
     * @throws {Error} Si l'installation de Minecraft Bedrock correspondant au projet n'est pas trouvée.
     */
    public static getMinecraftGameForProject(minecraftProject: MinecraftProject): MinecraftGame | undefined {
        const minecraftProduct = minecraftProject.minecraftProduct;
        if (minecraftProduct === "stable") {
            if (! this.stableGame) {
                throw new Error("Minecraft Bedrock Stable n'est pas installé.");
            }
            return this.stableGame;
        } else if (minecraftProduct === "preview") {
            if (! this.previewGame) {
                throw new Error("Minecraft Bedrock Preview n'est pas installé.");
            }
            return this.previewGame;
        }

        throw new Error(`Le projet Minecraft ${minecraftProject.id} a un produit Minecraft inconnu : ${minecraftProduct}`);
    }

    /**
     * Vérifie si le jeu Minecraft Bedrock est correctement installé sur le système. Si le jeu est installé mais que l'OS n'est pas Windows, la fonction retournera false.
     * @param game Le jeu Minecraft Bedrock (Stable ou Preview) à vérifier.
     * @verified
     */
    public static async isInstalled(game: MinecraftGame): Promise<boolean> {
        try {
            // Vérifie que la plateforme est Windows, car l'installation de Minecraft Bedrock n'est disponible que sur Windows.
            FileSystemUtils.ensureWindowsPlatform();
        } catch (error) {
            console.log("La vérification de l'installation de Minecraft n'est disponible que sur Windows.", error);
            return false;
        }

        try {
            await this.getComMojangFolder(game);
            await this.getDataFolder(game);
            return true;
        } catch(error) {
            console.log(`Minecraft ${game.installFolderName} n'est pas installé ou un problème est survenu.`, error);
            return false;
        }
    }

    /**
     * Récupère le dossier des données du jeu Minecraft Bedrock.
     * @param game Le jeu Minecraft (Stable ou Preview) pour lequel récupérer le dossier des données.
     * @throws {Error} Si le dossier des données ne peut pas être trouvé.
     * @verified
     */
    public static async getDataFolder(game: MinecraftGame): Promise<vscode.Uri> {
        // Construire et teste le chemin du dossier d'installation de Minecraft Bedrock en fonction du jeu (Stable ou Preview).
        const minecraftInstallFolder = vscode.Uri.file(`C:\\XboxGames\\${game.installFolderName}`);
        if (! await VscodeUtils.isDirectory(minecraftInstallFolder)) {
            throw new Error(`Le dossier d'installation de ${game.installFolderName} est introuvable.`);
        }

        // Construire et teste le chemin du dossier des données de Minecraft Bedrock.
        const dataFolder = vscode.Uri.joinPath(minecraftInstallFolder, "Content", "data");
        if (! await VscodeUtils.isDirectory(dataFolder)) {
            throw new Error(`Le dossier des données de ${game.installFolderName} est introuvable.`);
        }

        return dataFolder;
    }

    /**
     * Récupère le dossier com.mojang du jeu Minecraft Bedrock.
     * @param game Le jeu Minecraft (Stable ou Preview) pour lequel récupérer le dossier com.mojang.
     * @throws {Error} Si le dossier com.mojang ne peut pas être trouvé.
     * @verified
     */
    public static async getComMojangFolder(game: MinecraftGame): Promise<vscode.Uri> {
        // Recupère le chemin du dossier AppData de l'utilisateur actuel.
        const appData = process.env.APPDATA;
        if (! appData) {
            throw new Error("Impossible de déterminer le dossier AppData.");
        }

        // Construit le chemin du dossier com.mojang en fonction du jeu Minecraft (Stable ou Preview).
        const comMojangFolder = vscode.Uri.joinPath(vscode.Uri.file(appData), game.userDataFolderName, "Users", "Shared", "games", "com.mojang");
        if (! await VscodeUtils.isDirectory(comMojangFolder)) {
            throw new Error(`Le dossier com.mojang de ${game.userDataFolderName} est introuvable.`);
        }

        return comMojangFolder;
    }

    /**
     * Récupère le dossier definitions du jeu Minecraft Bedrock.
     * @param game Le jeu Minecraft (Stable ou Preview) pour lequel récupérer le dossier definitions.
     * @throws {Error} Si le dossier definitions ne peut pas être trouvé.
     * @returns 
     */
    public static async getDefinitionsFolder(game: MinecraftGame): Promise<vscode.Uri> {
        const dataFolder = await this.getDataFolder(game);
        const definitionsFolder = vscode.Uri.joinPath(dataFolder, "definitions");

        try {
            if (! await VscodeUtils.isDirectory(definitionsFolder)) {
                throw new Error(`Le dossier definitions de ${game.installFolderName} est introuvable.`);
            }
        } catch (error) {
            throw new Error(`Le dossier definitions de ${game.installFolderName} est introuvable.`);
        }

        return definitionsFolder;
    }

    /**
     * Récupère les dossiers des behavior packs du jeu Minecraft Bedrock vanilla.
     * @param game 
     * @returns
     * @throws {Error} Si le dossier des behavior packs ne peut pas être trouvé.
     */
    public static async getVanillaBehaviorPackFolders(game: MinecraftGame): Promise<vscode.Uri[]> {
        let dataFolder: vscode.Uri;
        try {
            dataFolder = await this.getDataFolder(game);
        } catch (error) {
            throw new Error(`Impossible de trouver le dossier des données de ${game.installFolderName}. Assurez-vous que le jeu est correctement installé.`);
        }

        const behaviorPacksFolder = vscode.Uri.joinPath(dataFolder, "behavior_packs");
        try {
            if (! await VscodeUtils.isDirectory(behaviorPacksFolder)) {
                throw new Error(`Le dossier des behavior packs de ${game.installFolderName} est introuvable.`);
            }
        } catch (error) {
            throw new Error(`Le dossier des behavior packs de ${game.installFolderName} est introuvable.`);
        }

        const behaviorPackUris: vscode.Uri[] = [];
        const behaviorPackEntries = await vscode.workspace.fs.readDirectory(behaviorPacksFolder);
        for (const [name, type] of behaviorPackEntries) {
            if (type === vscode.FileType.Directory) {
                behaviorPackUris.push(vscode.Uri.joinPath(behaviorPacksFolder, name));
            }
        }

        return behaviorPackUris;
    }

    /**
     * Récupère les dossiers des resource packs du jeu Minecraft Bedrock vanilla.
     * @param game
     * @returns
     * @throws {Error} Si le dossier des resource packs ne peut pas être trouvé.
     */
    public static async getVanillaResourcePackFolders(game: MinecraftGame): Promise<vscode.Uri[]> {
        let dataFolder: vscode.Uri;
        try {
            dataFolder = await this.getDataFolder(game);
        } catch (error) {
            throw new Error(`Impossible de trouver le dossier des données de ${game.installFolderName}. Assurez-vous que le jeu est correctement installé.`);
        }

        const resourcePacksFolder = vscode.Uri.joinPath(dataFolder, "resource_packs");
        try {
            if (! await VscodeUtils.isDirectory(resourcePacksFolder)) {
                throw new Error(`Le dossier des resource packs de ${game.installFolderName} est introuvable.`);
            }
        } catch (error) {
            throw new Error(`Le dossier des resource packs de ${game.installFolderName} est introuvable.`);
        }

        const resourcePackUris: vscode.Uri[] = [];
        const resourcePackEntries = await vscode.workspace.fs.readDirectory(resourcePacksFolder);
        for (const [name, type] of resourcePackEntries) {
            if (type === vscode.FileType.Directory) {
                resourcePackUris.push(vscode.Uri.joinPath(resourcePacksFolder, name));
            }
        }

        return resourcePackUris;
    }
}