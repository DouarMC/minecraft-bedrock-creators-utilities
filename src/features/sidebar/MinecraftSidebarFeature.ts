import * as vscode from "vscode";
import { Feature } from "../Feature";
import { MinecraftProjectManager } from "../../services/projects/MinecraftProjectManager";
import { ToggleAutoDeployFeature } from "../projectDeploy/ToggleAutoDeployFeature";
import { ProjectTreeProvider } from "./ProjectTreeProvider";
import { ToolsTreeProvider } from "./ToolsTreeProvider";

/**
 * Gère le panneau latéral dédié "Minecraft Bedrock" (Activity Bar) ainsi que
 * la clé de contexte `mbcu.hasProject` utilisée dans `package.json`.
 */
export class MinecraftSidebarFeature extends Feature {
    private static readonly PROJECT_VIEW_ID = "mbcu.projectView";
    private static readonly TOOLS_VIEW_ID = "mbcu.toolsView";
    private static readonly HAS_PROJECT_CONTEXT_KEY = "mbcu.hasProject";

    private readonly projectManager: MinecraftProjectManager;
    private readonly autoDeployFeature: ToggleAutoDeployFeature;

    public constructor(
        extensionContext: vscode.ExtensionContext,
        projectManager: MinecraftProjectManager,
        autoDeployFeature: ToggleAutoDeployFeature
    ) {
        super(extensionContext);
        this.projectManager = projectManager;
        this.autoDeployFeature = autoDeployFeature;
    }

    public register(): void {
        const projectTreeProvider = new ProjectTreeProvider(
            this.projectManager,
            () => this.autoDeployFeature.isEnabled()
        );
        const toolsTreeProvider = new ToolsTreeProvider();

        const projectTreeView = vscode.window.createTreeView(MinecraftSidebarFeature.PROJECT_VIEW_ID, {
            treeDataProvider: projectTreeProvider,
            showCollapseAll: false
        });
        const toolsTreeView = vscode.window.createTreeView(MinecraftSidebarFeature.TOOLS_VIEW_ID, {
            treeDataProvider: toolsTreeProvider,
            showCollapseAll: false
        });

        this.syncHasProjectContext();

        const projectSubscription = this.projectManager.onDidChangeProject(() => {
            this.syncHasProjectContext();
            projectTreeProvider.refresh();
        });

        const autoDeploySubscription = this.autoDeployFeature.onDidChangeState(() => {
            projectTreeProvider.refresh();
        });

        const manifestWatcher = vscode.workspace.createFileSystemWatcher("**/addon/behavior_pack/manifest.json");
        const refreshOnManifestChange = () => projectTreeProvider.refresh();

        this.extensionContext.subscriptions.push(
            projectTreeProvider,
            projectTreeView,
            toolsTreeView,
            projectSubscription,
            autoDeploySubscription,
            manifestWatcher,
            manifestWatcher.onDidCreate(refreshOnManifestChange),
            manifestWatcher.onDidChange(refreshOnManifestChange),
            manifestWatcher.onDidDelete(refreshOnManifestChange)
        );
    }

    private syncHasProjectContext(): void {
        void vscode.commands.executeCommand(
            "setContext",
            MinecraftSidebarFeature.HAS_PROJECT_CONTEXT_KEY,
            this.projectManager.hasProject()
        );
    }
}
