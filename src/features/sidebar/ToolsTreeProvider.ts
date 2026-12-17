import * as vscode from "vscode";
import { SidebarItem } from "./SidebarItem";

/**
 * Fournisseur de données TreeView pour la section "Outils" du panneau Minecraft Bedrock.
 */
export class ToolsTreeProvider implements vscode.TreeDataProvider<SidebarItem> {
    public getTreeItem(element: SidebarItem): vscode.TreeItem {
        return element;
    }

    public getChildren(element?: SidebarItem): SidebarItem[] {
        if (element) {
            return element.children;
        }

        return [
            new SidebarItem({
                label: "Initialiser un projet",
                tooltip: "Créer un nouveau projet d'add-on Minecraft Bedrock",
                iconId: "new-folder",
                command: {
                    command: "minecraft-bedrock-creators-utilities.initProject",
                    title: "Initialiser un projet Minecraft Bedrock"
                }
            }),
            new SidebarItem({
                label: "Ouvrir un dossier Minecraft",
                tooltip: "Ouvrir com.mojang ou le dossier vanilla (Stable / Preview)",
                iconId: "folder-opened",
                command: {
                    command: "minecraft-bedrock-creators-utilities.exploreMinecraftFolders",
                    title: "Ouvrir les dossiers Minecraft Bedrock"
                }
            }),
            new SidebarItem({
                label: "Visualiser un fichier .mcstats",
                tooltip: "Ouvrir le visualiseur de performances McStats",
                iconId: "graph-line",
                command: {
                    command: "minecraft-bedrock-creators-utilities.visualizeMcStats",
                    title: "Visualiser un fichier McStats"
                }
            }),
            new SidebarItem({
                label: "Extraire une archive .brarchive",
                tooltip: "Décompresser un fichier .brarchive Minecraft Bedrock",
                iconId: "archive",
                command: {
                    command: "minecraft-bedrock-creators-utilities.extractBrArchive",
                    title: "Extraire un fichier .brarchive"
                }
            })
        ];
    }
}
