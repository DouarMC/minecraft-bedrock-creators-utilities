import * as vscode from "vscode";
import { Feature } from "../Feature";
import { PromptService } from "../../services/prompts/PromptService";
import { MinecraftGameManager } from "../../services/minecraft/MinecraftGameManager";
import { MinecraftGame } from "../../core/minecraft/models/games/MinecraftGame";
import { PlatformUtils } from "../../utils/PlatformUtils";

export class ExploreMinecraftFoldersFeature extends Feature {
    /**
     * ID de la commande pour explorer les dossiers Minecraft.
     */
    private static readonly EXPLORE_MINECRAFT_FOLDERS_COMMAND_ID = "minecraft-bedrock-creators-utilities.exploreMinecraftFolders";

    private readonly gameManager: MinecraftGameManager;

    public constructor(extensionContext: vscode.ExtensionContext, gameManager: MinecraftGameManager) {
        super(extensionContext);
        this.gameManager = gameManager;
    }

    public register(): void {
        const disposable = vscode.commands.registerCommand(ExploreMinecraftFoldersFeature.EXPLORE_MINECRAFT_FOLDERS_COMMAND_ID, async () => {
            const folderToOpenItem = await PromptService.askMinecraftFolderToOpen();
            if (folderToOpenItem === undefined) {
                return; // L'utilisateur a annulé la sélection
            }

            // Rafraîchit la détection pour prendre en compte une installation récente sans redémarrer VS Code
            await this.gameManager.refresh();
            const minecraftGame: MinecraftGame | undefined = this.gameManager.findGameForProduct(folderToOpenItem.game);
            if (!minecraftGame) {
                vscode.window.showErrorMessage(`⚠️ Le jeu Minecraft ${folderToOpenItem.game} n'est pas installé. Veuillez l'installer avant d'essayer d'ouvrir ses dossiers.`);
                return;
            }

            let folderToOpen: vscode.Uri;
            try {
                folderToOpen = folderToOpenItem.folderType === "comMojangFolder"
                    ? await this.gameManager.getComMojangFolder(minecraftGame)
                    : await this.gameManager.getDataFolder(minecraftGame);
            } catch (error) {
                vscode.window.showWarningMessage(`⚠️ Impossible de trouver le dossier ${folderToOpenItem.folderType}. Veuillez vérifier que Minecraft ${folderToOpenItem.game} est correctement installé.`);
                return;
            }

            try {
                await PlatformUtils.openFolderInExplorer(folderToOpen.fsPath);
            } catch (error) {
                if (error instanceof Error) {
                    vscode.window.showErrorMessage(`⚠️ Impossible d'ouvrir le dossier ${folderToOpen.fsPath} : ${error.message}`);
                }
            }
        });

        this.extensionContext.subscriptions.push(disposable);
    }
}