import * as vscode from "vscode";
import { Feature } from "../Feature";
import { MinecraftProjectManager } from "../../services/projects/MinecraftProjectManager";
import { MinecraftGameManager } from "../../services/minecraft/MinecraftGameManager";
import { MinecraftFileResolverService } from "../../services/minecraft/MinecraftFileResolverService";
import { ProjectDeployer } from "../../services/projects/output/ProjectDeployer";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";

/**
 * Fonctionnalité pour basculer le déploiement automatique d'un projet Minecraft Bedrock lorsque des changements sont détectés dans le dossier "addon" du projet.
 */
export class ToggleAutoDeployFeature extends Feature {
    private static readonly TOGGLE_AUTO_DEPLOY_COMMAND_ID = "minecraft-bedrock-creators-utilities.toggleAutoDeploy";
    private static readonly IGNORED_FILES = ["contents.json", "textures_list.json"];

    private toggleState: "on" | "off" = "off";
    private statusBarItem: vscode.StatusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    private watcher: vscode.FileSystemWatcher | undefined;
    private readonly onDidChangeStateEmitter = new vscode.EventEmitter<boolean>();

    public readonly onDidChangeState: vscode.Event<boolean> = this.onDidChangeStateEmitter.event;

    public isEnabled(): boolean {
        return this.toggleState === "on";
    }

    private readonly projectManager: MinecraftProjectManager;
    private readonly gameManager: MinecraftGameManager;
    private readonly fileResolver: MinecraftFileResolverService;

    public constructor(
        extensionContext: vscode.ExtensionContext,
        projectManager: MinecraftProjectManager,
        gameManager: MinecraftGameManager,
        fileResolver: MinecraftFileResolverService
    ) {
        super(extensionContext);
        this.projectManager = projectManager;
        this.gameManager = gameManager;
        this.fileResolver = fileResolver;
    }

    public register(): void {
        const disposable = vscode.commands.registerCommand(ToggleAutoDeployFeature.TOGGLE_AUTO_DEPLOY_COMMAND_ID, async () => {
            if (!this.projectManager.hasProject()) {
                vscode.window.showWarningMessage("Aucun projet Minecraft Bedrock n'est chargé. Impossible d'activer le déploiement automatique.");
                return;
            }

            this.toggleState = this.toggleState === "on" ? "off" : "on";

            if (this.toggleState === "on") {
                await this.startWatcherIfPossible();
                if (this.toggleState === "on") {
                    vscode.window.showInformationMessage("🟢 Déploiement automatique activé.");
                }
            } else {
                this.stopWatcher();
                vscode.window.showInformationMessage("🔴 Déploiement automatique désactivé.");
            }

            this.updateStatusBar();
        });

        const projectChangeSubscription = this.projectManager.onDidChangeProject(async (project) => {
            this.stopWatcher();
            if (!project) {
                this.toggleState = "off";
            } else if (this.toggleState === "on") {
                await this.startWatcherIfPossible();
            }
            this.updateStatusBar();
        });

        this.statusBarItem.command = ToggleAutoDeployFeature.TOGGLE_AUTO_DEPLOY_COMMAND_ID;
        this.updateStatusBar();

        this.extensionContext.subscriptions.push(
            disposable,
            projectChangeSubscription,
            this.statusBarItem,
            this.onDidChangeStateEmitter,
            { dispose: () => this.stopWatcher() }
        );
    }

    private updateStatusBar(): void {
        this.onDidChangeStateEmitter.fire(this.isEnabled());

        if (!this.projectManager.hasProject()) {
            this.statusBarItem.hide();
            return;
        }

        this.statusBarItem.text = this.toggleState === "on" ? "🟢 Auto-Deploy" : "🔴 Auto-Deploy";
        this.statusBarItem.tooltip = this.toggleState === "on"
            ? "Le déploiement automatique est activé. Cliquez pour le désactiver."
            : "Le déploiement automatique est désactivé. Cliquez pour l'activer.";
        this.statusBarItem.show();
    }

    private async startWatcherIfPossible(): Promise<void> {
        const minecraftProject = this.projectManager.findProject();
        if (!minecraftProject) {
            vscode.window.showWarningMessage("Aucun projet chargé, impossible d'activer le déploiement automatique.");
            this.toggleState = "off";
            this.updateStatusBar();
            return;
        }

        this.stopWatcher();

        const pattern = new vscode.RelativePattern(minecraftProject.folderPath, "addon/**/*");
        this.watcher = vscode.workspace.createFileSystemWatcher(pattern, false, false, false);

        const onChange = async (uri: vscode.Uri) => {
            if (uri.fsPath.endsWith(".js")) {
                return;
            }
            if (ToggleAutoDeployFeature.IGNORED_FILES.some(name => uri.fsPath.endsWith(name))) {
                return;
            }

            await this.deployProjectWithErrorHandling(minecraftProject, "du déploiement automatique");
        };

        this.watcher.onDidCreate(onChange);
        this.watcher.onDidChange(onChange);
        this.watcher.onDidDelete(onChange);

        await this.deployProjectWithErrorHandling(minecraftProject, "du déploiement initial");
    }

    private async deployProjectWithErrorHandling(minecraftProject: MinecraftProject, phaseLabel: string): Promise<void> {
        try {
            await ProjectDeployer.deployProject(minecraftProject, this.gameManager, this.fileResolver);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`Échec ${phaseLabel} du projet "${minecraftProject.id}": ${errorMessage}`);
        }
    }

    private stopWatcher(): void {
        if (this.watcher) {
            this.watcher.dispose();
            this.watcher = undefined;
        }
    }
}
