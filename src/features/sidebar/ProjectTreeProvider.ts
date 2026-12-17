import * as path from "path";
import * as vscode from "vscode";
import { AddonMinecraftProject } from "../../core/minecraft/models/projects/AddonMinecraftProject";
import { MinecraftProjectConfig } from "../../core/minecraft/models/projects/MinecraftProjectConfig";
import { MinecraftProjectManager } from "../../services/projects/MinecraftProjectManager";
import { VscodeUtils } from "../../utils/VscodeUtils";
import { SidebarItem } from "./SidebarItem";

/**
 * Fournisseur de données TreeView pour la section "Projet" du panneau Minecraft Bedrock.
 * Retourne un tableau vide quand aucun projet n'est chargé afin que VS Code affiche la Welcome View native.
 */
export class ProjectTreeProvider implements vscode.TreeDataProvider<SidebarItem>, vscode.Disposable {
    private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<SidebarItem | undefined | void>();
    public readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

    private readonly projectManager: MinecraftProjectManager;
    private readonly isAutoDeployEnabled: () => boolean;

    public constructor(
        projectManager: MinecraftProjectManager,
        isAutoDeployEnabled: () => boolean
    ) {
        this.projectManager = projectManager;
        this.isAutoDeployEnabled = isAutoDeployEnabled;
    }

    public refresh(): void {
        this.onDidChangeTreeDataEmitter.fire();
    }

    public getTreeItem(element: SidebarItem): vscode.TreeItem {
        return element;
    }

    public async getChildren(element?: SidebarItem): Promise<SidebarItem[]> {
        if (element) {
            return element.children;
        }

        const project = this.projectManager.findProject();
        if (!project) {
            return [];
        }

        const configUri = vscode.Uri.file(path.join(project.folderPath, MinecraftProjectConfig.CONFIG_FILE_NAME));
        const autoDeployOn = this.isAutoDeployEnabled();
        const packsDescription = await this.describeAddonPacks(project);

        const infoItems: SidebarItem[] = [
            new SidebarItem({
                label: project.config.metadata.displayName,
                description: `${project.id} • ${project.minecraftProduct}`,
                tooltip: `Ouvrir ${MinecraftProjectConfig.CONFIG_FILE_NAME}`,
                iconId: "package",
                command: {
                    command: "vscode.open",
                    title: "Ouvrir la configuration du projet",
                    arguments: [configUri]
                }
            }),
            new SidebarItem({
                label: "Packs",
                description: packsDescription,
                tooltip: "Packs détectés dans le dossier addon/",
                iconId: "layers"
            }),
            new SidebarItem({
                label: "Auto-Deploy",
                description: autoDeployOn ? "Actif" : "Inactif",
                tooltip: "Cliquer pour activer/désactiver le déploiement automatique",
                iconId: autoDeployOn ? "pass-filled" : "circle-large-outline",
                iconColorId: autoDeployOn ? "testing.iconPassed" : undefined,
                command: {
                    command: "minecraft-bedrock-creators-utilities.toggleAutoDeploy",
                    title: "Basculer Auto-Deploy"
                }
            })
        ];

        const actionItems: SidebarItem[] = [
            new SidebarItem({
                label: "Déployer le projet",
                tooltip: "Compiler et déployer le projet dans com.mojang",
                iconId: "rocket",
                command: {
                    command: "minecraft-bedrock-creators-utilities.deployProject",
                    title: "Déployer le projet"
                }
            }),
            new SidebarItem({
                label: "Exporter (.mcpack / .mcaddon)",
                tooltip: "Exporter le projet dans le dossier export/",
                iconId: "file-zip",
                command: {
                    command: "minecraft-bedrock-creators-utilities.exportProject",
                    title: "Exporter le projet"
                }
            }),
            new SidebarItem({
                label: "Ajouter l'API Script",
                tooltip: "Configurer et ajouter des modules @minecraft/* au projet",
                iconId: "code",
                command: {
                    command: "minecraft-bedrock-creators-utilities.addScriptApi",
                    title: "Ajouter l'API Script"
                }
            })
        ];

        return [
            new SidebarItem({
                label: "Informations",
                iconId: "info",
                children: infoItems
            }),
            new SidebarItem({
                label: "Actions rapides",
                iconId: "zap",
                children: actionItems
            })
        ];
    }

    public dispose(): void {
        this.onDidChangeTreeDataEmitter.dispose();
    }

    private async describeAddonPacks(project: ReturnType<MinecraftProjectManager["findProject"]>): Promise<string> {
        if (!(project instanceof AddonMinecraftProject)) {
            return project?.config.metadata.type ?? "Aucun";
        }

        const [hasBp, hasRp] = await Promise.all([
            VscodeUtils.isDirectory(vscode.Uri.file(project.getBehaviorPackPath())),
            VscodeUtils.isDirectory(vscode.Uri.file(project.getResourcePackPath()))
        ]);

        const labels: string[] = [];
        if (hasBp) {
            labels.push("BP");
        }
        if (hasRp) {
            labels.push("RP");
        }
        return labels.length > 0 ? labels.join(" + ") : "Aucun pack détecté";
    }
}
