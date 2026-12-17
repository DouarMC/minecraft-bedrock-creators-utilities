import * as path from "path";
import * as vscode from "vscode";
import { ExtensionLogger } from "../logging/ExtensionLogger";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { PlatformUtils } from "../../utils/PlatformUtils";
import { MinecraftProjectLoader } from "./MinecraftProjectLoader";

/**
 * Gère le projet Minecraft actuellement chargé dans le workspace et notifie les changements.
 */
export class MinecraftProjectManager implements vscode.Disposable {
    private currentProject: MinecraftProject | undefined;
    private readonly projectChangedEmitter = new vscode.EventEmitter<MinecraftProject | undefined>();
    private readonly listeners: vscode.Disposable[] = [];
    private reloadGeneration = 0;
    private isDisposed = false;

    /**
     * Événement déclenché lorsque le projet courant est chargé, rechargé ou fermé.
     */
    public readonly onDidChangeProject: vscode.Event<MinecraftProject | undefined> = this.projectChangedEmitter.event;

    /**
     * Initialise les écouteurs du workspace/configuration et charge le projet courant si présent.
     */
    public async initialize(): Promise<void> {
        if (this.isDisposed) {
            throw new Error("Impossible d'initialiser un MinecraftProjectManager déjà libéré.");
        }

        this.disposeListeners();

        const workspaceFolderListener = vscode.workspace.onDidChangeWorkspaceFolders(() => {
            void this.reload();
        });

        await this.reload();

        const configWatcher = vscode.workspace.createFileSystemWatcher(`**/${MinecraftProjectLoader.CONFIG_FILE_NAME}`);
        this.listeners.push(
            workspaceFolderListener,
            configWatcher,
            configWatcher.onDidChange((uri) => {
                if (this.isTrackedConfigUri(uri)) {
                    void this.reload();
                }
            }),
            configWatcher.onDidCreate((uri) => {
                if (this.isTrackedConfigUri(uri)) {
                    void this.reload();
                }
            }),
            configWatcher.onDidDelete((uri) => {
                if (this.isTrackedConfigUri(uri)) {
                    void this.reload();
                }
            })
        );
    }

    /**
     * Libère les écouteurs, l'émetteur d'événements et efface le projet courant.
     */
    public dispose(): void {
        if (this.isDisposed) {
            return;
        }

        this.isDisposed = true;
        this.reloadGeneration++;
        this.disposeListeners();
        this.clear();
        this.projectChangedEmitter.dispose();
    }

    /**
     * Recharge le projet Minecraft à partir des dossiers du workspace ouverts.
     * Efface le projet courant si aucun dossier ne contient de configuration valide.
     */
    public async reload(): Promise<void> {
        const generation = ++this.reloadGeneration;
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            this.clear();
            return;
        }

        try {
            let loadedProject: MinecraftProject | undefined;
            for (const folder of workspaceFolders) {
                const candidate = await MinecraftProjectLoader.loadIfPresent(folder.uri);
                if (candidate) {
                    loadedProject = candidate;
                    break;
                }
            }

            if (this.isDisposed || generation !== this.reloadGeneration) {
                return;
            }

            if (!loadedProject) {
                this.clear();
                return;
            }

            this.setCurrentProject(loadedProject);
            ExtensionLogger.info(`Projet Minecraft chargé : ${loadedProject.id}`);
        } catch (error) {
            if (this.isDisposed || generation !== this.reloadGeneration) {
                return;
            }

            ExtensionLogger.error("Échec du chargement du projet Minecraft", error);
            this.clear();
        }
    }

    /**
     * Retourne le projet actuellement chargé, ou undefined s'il n'y en a pas.
     */
    public findProject(): MinecraftProject | undefined {
        return this.currentProject;
    }

    /**
     * Retourne le projet actuellement chargé, ou lève une erreur s'il n'y en a pas.
     * @throws {Error} Si aucun projet n'est actuellement chargé.
     */
    public getProject(): MinecraftProject {
        if (!this.currentProject) {
            throw new Error("Aucun projet Minecraft n'est actuellement chargé.");
        }

        return this.currentProject;
    }

    /**
     * Indique si un projet est actuellement chargé.
     */
    public hasProject(): boolean {
        return this.currentProject !== undefined;
    }

    /**
     * Efface le projet actuellement chargé.
     */
    public clear(): void {
        this.setCurrentProject(undefined);
    }

    private setCurrentProject(project: MinecraftProject | undefined): void {
        const previousProject = this.currentProject;
        this.currentProject = project;

        if (previousProject !== project) {
            this.projectChangedEmitter.fire(project);
        }
    }

    private isTrackedConfigUri(uri: vscode.Uri): boolean {
        const workspaceFolders = vscode.workspace.workspaceFolders ?? [];
        const normalize = (fsPath: string) => {
            const resolved = path.resolve(fsPath);
            return PlatformUtils.isWindows() ? resolved.toLowerCase() : resolved;
        };
        const targetPath = normalize(uri.fsPath);

        return workspaceFolders.some(folder =>
            normalize(vscode.Uri.joinPath(folder.uri, MinecraftProjectLoader.CONFIG_FILE_NAME).fsPath) === targetPath
        );
    }

    private disposeListeners(): void {
        while (this.listeners.length > 0) {
            this.listeners.pop()?.dispose();
        }
    }
}
