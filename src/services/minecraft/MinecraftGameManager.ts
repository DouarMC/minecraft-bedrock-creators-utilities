import * as vscode from "vscode";
import { ExtensionLogger } from "../logging/ExtensionLogger";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { MinecraftGame } from "../../core/minecraft/models/games/MinecraftGame";
import { MinecraftPreviewGame } from "../../core/minecraft/models/games/MinecraftPreviewGame";
import { MinecraftStableGame } from "../../core/minecraft/models/games/MinecraftStableGame";
import { MinecraftProduct } from "../../core/minecraft/models/MinecraftTypes";
import { PlatformUtils } from "../../utils/PlatformUtils";
import { VscodeUtils } from "../../utils/VscodeUtils";

export interface MinecraftGameManagerOptions {
    /**
     * Dossier racine contenant les installations XboxGames de Minecraft Bedrock.
     */
    installBaseFolderPath?: string;

    /**
     * Dossier AppData contenant les données utilisateur de Minecraft Bedrock.
     */
    appDataFolderPath?: string;
}

/**
 * Gère les installations locales de Minecraft Bedrock (Stable et Preview) et la résolution de leurs dossiers.
 */
export class MinecraftGameManager {
    private static readonly DEFAULT_INSTALL_BASE_FOLDER = "C:\\XboxGames";

    private readonly installBaseFolderPath: string;
    private readonly appDataFolderPath: string | undefined;

    private stableGame: MinecraftStableGame | undefined;
    private previewGame: MinecraftPreviewGame | undefined;

    public constructor(options: MinecraftGameManagerOptions = {}) {
        this.installBaseFolderPath = options.installBaseFolderPath ?? MinecraftGameManager.DEFAULT_INSTALL_BASE_FOLDER;
        this.appDataFolderPath = options.appDataFolderPath ?? process.env.APPDATA;
    }

    /**
     * Initialise la détection des installations de Minecraft Bedrock.
     */
    public async initialize(): Promise<void> {
        await this.refresh();
    }

    /**
     * Réactualise l'état des installations locales de Minecraft Bedrock (Stable et Preview).
     */
    public async refresh(): Promise<void> {
        const stableCandidate = new MinecraftStableGame();
        const previewCandidate = new MinecraftPreviewGame();

        const [stableInstalled, previewInstalled] = await Promise.all([
            this.isInstalled(stableCandidate),
            this.isInstalled(previewCandidate)
        ]);

        this.stableGame = stableInstalled ? stableCandidate : undefined;
        this.previewGame = previewInstalled ? previewCandidate : undefined;
    }

    /**
     * Récupère l'installation de Minecraft Bedrock Stable, ou lève une erreur si elle n'est pas installée.
     */
    public getStableGame(): MinecraftStableGame {
        if (! this.stableGame) {
            throw new Error("Minecraft Bedrock Stable n'est pas installé.");
        }

        return this.stableGame;
    }

    /**
     * Récupère l'installation de Minecraft Bedrock Preview, ou lève une erreur si elle n'est pas installée.
     */
    public getPreviewGame(): MinecraftPreviewGame {
        if (! this.previewGame) {
            throw new Error("Minecraft Bedrock Preview n'est pas installé.");
        }

        return this.previewGame;
    }

    /**
     * Retourne l'installation correspondant au produit demandé, ou undefined si elle n'est pas installée.
     */
    public findGameForProduct(product: MinecraftProduct): MinecraftGame | undefined {
        if (product === "stable") {
            return this.stableGame;
        }
        if (product === "preview") {
            return this.previewGame;
        }

        return undefined;
    }

    /**
     * Récupère l'installation correspondant au produit demandé, ou lève une erreur si elle n'est pas installée.
     */
    public getGameForProduct(product: MinecraftProduct): MinecraftGame {
        if (product === "stable") {
            return this.getStableGame();
        }
        if (product === "preview") {
            return this.getPreviewGame();
        }

        throw new Error(`Produit Minecraft inconnu : ${String(product)}`);
    }

    /**
     * Retourne l'installation correspondant au projet donné, ou undefined si elle n'est pas installée.
     */
    public findGameForProject(minecraftProject: MinecraftProject): MinecraftGame | undefined {
        return this.findGameForProduct(minecraftProject.minecraftProduct);
    }

    /**
     * Récupère l'installation correspondant au projet donné, ou lève une erreur si elle n'est pas installée.
     */
    public getGameForProject(minecraftProject: MinecraftProject): MinecraftGame {
        try {
            return this.getGameForProduct(minecraftProject.minecraftProduct);
        } catch (error) {
            if (minecraftProject.minecraftProduct !== "stable" && minecraftProject.minecraftProduct !== "preview") {
                throw new Error(
                    `Le projet Minecraft ${minecraftProject.id} a un produit Minecraft inconnu : ${minecraftProject.minecraftProduct}`,
                    { cause: error }
                );
            }
            throw error;
        }
    }

    /**
     * Vérifie si le jeu Minecraft Bedrock donné est installé et accessible sur Windows.
     */
    public async isInstalled(game: MinecraftGame): Promise<boolean> {
        if (! PlatformUtils.isWindows()) {
            ExtensionLogger.info("La vérification de l'installation de Minecraft n'est disponible que sur Windows.");
            return false;
        }

        try {
            await this.getComMojangFolder(game);
            await this.getDataFolder(game);
            return true;
        } catch (error) {
            ExtensionLogger.warn(`Minecraft ${game.installFolderName} n'est pas installé ou un problème est survenu.`, error);
            return false;
        }
    }

    /**
     * Récupère le dossier des données (`Content/data`) d'une installation Minecraft Bedrock.
     */
    public async getDataFolder(game: MinecraftGame): Promise<vscode.Uri> {
        const minecraftInstallFolder = vscode.Uri.joinPath(
            vscode.Uri.file(this.installBaseFolderPath),
            game.installFolderName
        );
        if (!await VscodeUtils.isDirectory(minecraftInstallFolder)) {
            throw new Error(`Le dossier d'installation de ${game.installFolderName} est introuvable.`);
        }

        const dataFolder = vscode.Uri.joinPath(minecraftInstallFolder, "Content", "data");
        if (!await VscodeUtils.isDirectory(dataFolder)) {
            throw new Error(`Le dossier des données de ${game.installFolderName} est introuvable.`);
        }

        return dataFolder;
    }

    /**
     * Récupère le dossier `com.mojang` d'une installation Minecraft Bedrock.
     */
    public async getComMojangFolder(game: MinecraftGame): Promise<vscode.Uri> {
        if (!this.appDataFolderPath) {
            throw new Error("Impossible de déterminer le dossier AppData.");
        }

        const comMojangFolder = vscode.Uri.joinPath(
            vscode.Uri.file(this.appDataFolderPath),
            game.userDataFolderName,
            "Users",
            "Shared",
            "games",
            "com.mojang"
        );
        if (!await VscodeUtils.isDirectory(comMojangFolder)) {
            throw new Error(`Le dossier com.mojang de ${game.userDataFolderName} est introuvable.`);
        }

        return comMojangFolder;
    }

    /**
     * Récupère le dossier `definitions` du jeu Minecraft Bedrock.
     */
    public async getDefinitionsFolder(game: MinecraftGame): Promise<vscode.Uri> {
        return this.getRequiredDataSubfolder(game, "definitions", "definitions");
    }

    /**
     * Récupère les dossiers des behavior packs vanilla du jeu Minecraft Bedrock.
     */
    public async getVanillaBehaviorPackFolders(game: MinecraftGame): Promise<vscode.Uri[]> {
        return this.getVanillaPackFolders(game, "behavior_packs", "des behavior packs");
    }

    /**
     * Récupère les dossiers des resource packs vanilla du jeu Minecraft Bedrock.
     */
    public async getVanillaResourcePackFolders(game: MinecraftGame): Promise<vscode.Uri[]> {
        return this.getVanillaPackFolders(game, "resource_packs", "des resource packs");
    }

    private async getRequiredDataSubfolder(
        game: MinecraftGame,
        subfolderName: string,
        folderLabel: string
    ): Promise<vscode.Uri> {
        let dataFolder: vscode.Uri;
        try {
            dataFolder = await this.getDataFolder(game);
        } catch (error) {
            throw new Error(
                `Impossible de trouver le dossier des données de ${game.installFolderName}. Assurez-vous que le jeu est correctement installé.`,
                { cause: error }
            );
        }

        const subfolderUri = vscode.Uri.joinPath(dataFolder, subfolderName);
        if (!await VscodeUtils.isDirectory(subfolderUri)) {
            throw new Error(`Le dossier ${folderLabel} de ${game.installFolderName} est introuvable.`);
        }

        return subfolderUri;
    }

    private async getVanillaPackFolders(
        game: MinecraftGame,
        packFolderName: "behavior_packs" | "resource_packs",
        packFolderLabel: string
    ): Promise<vscode.Uri[]> {
        const packsFolder = await this.getRequiredDataSubfolder(game, packFolderName, packFolderLabel);
        const packEntries = await vscode.workspace.fs.readDirectory(packsFolder);

        const packUris: vscode.Uri[] = [];
        for (const [name, type] of packEntries) {
            if (type === vscode.FileType.Directory) {
                packUris.push(vscode.Uri.joinPath(packsFolder, name));
            }
        }

        return packUris;
    }
}
