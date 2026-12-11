import * as vscode from "vscode";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { MinecraftProjectLoader } from "./MinecraftProjectLoader";

/**
 * Classe responsable de la gestion du projet Minecraft actuellement chargé dans l'extension.
 */
export class MinecraftProjectManager {
    /**
     * Le projet Minecraft actuellement chargé, ou undefined s'il n'y en a pas.
     * @verified
     */
    private static currentProject: MinecraftProject | undefined;

    /**
     * Le FileSystemWatcher pour surveiller les changements du fichier de configuration du projet Minecraft.
     * @verified
     */
    private static configWatcher: vscode.FileSystemWatcher | undefined;

    /**
     * Les écouteurs enregistrés pour le gestionnaire, qui seront nettoyés lors de la réinitialisation.
     * @verified
     */
    private static subscriptions: vscode.Disposable[] = [];

    /**
     * Initialise le MinecraftProjectManager en configurant les écouteurs nécessaires.
     * @param extensionSubscriptions Les subscriptions de l'extension pour enregistrer les écouteurs.
     * @verified
     */
    public static async initialize(extensionSubscriptions: vscode.Disposable[]): Promise<void> {
        // Nettoie les écouteurs existants et le projet chargé avant de réinitialiser le gestionnaire.
        this.dispose();

        // Écoute les changements dans les dossiers de workspace pour recharger le projet Minecraft si nécessaire.
        const workspaceFolderListener = vscode.workspace.onDidChangeWorkspaceFolders(() => {
            this.reload();
        });

        // Charge le projet Minecraft au démarrage de l'extension
        await this.reload();

        // Crée un FileSystemWatcher pour surveiller les changements du fichier de configuration du projet Minecraft.
        this.configWatcher = vscode.workspace.createFileSystemWatcher(`**/${MinecraftProjectLoader.CONFIG_FILE_NAME}`);

        // Enregistre les écouteurs pour le gestionnaire et les ajoute aux subscriptions de l'extension.
        this.subscriptions = [
            workspaceFolderListener,
            this.configWatcher,
            this.configWatcher.onDidChange(() => this.reload()),
            this.configWatcher.onDidCreate(() => this.reload()),
            this.configWatcher.onDidDelete(() => this.clear())
        ];
        extensionSubscriptions.push(...this.subscriptions);
    }

    /**
     * Libère les écouteurs du gestionnaire et efface le projet chargé.
     * @verified
     */
    public static dispose(): void {
        // Pour chaque écouteur enregistré, on appelle sa méthode dispose() pour libérer les ressources.
        for (const subscription of this.subscriptions) {
            subscription.dispose();
        }

        this.subscriptions = []; // Réinitialise la liste des écouteurs à un tableau vide.
        this.configWatcher = undefined; // Réinitialise le FileSystemWatcher à undefined.
        this.clear(); // Efface le projet actuellement chargé.
    }

    /**
     * Recharge le projet Minecraft à partir du dossier de workspace ouvert.
     * Efface le projet courant si aucun workspace ou fichier de configuration n'est présent.
     * Journalise les erreurs rencontrées pendant le chargement du projet.
     * @verified
     */
    public static async reload(): Promise<void> {
        // Récuperation du premier dossier de workspace ouvert.
        const folder = vscode.workspace.workspaceFolders?.[0]?.uri;
        if (! folder) {
            this.clear();
            return;
        }

        try {
            // On tente de charger le projet Minecraft à partir du dossier de workspace.
            const project = await MinecraftProjectLoader.loadIfPresent(folder);
            // Si aucun projet n'est trouvé, on efface le projet courant.
            if (! project) {
                this.clear();
                return;
            }

            // Si un projet est trouvé, on le définit comme le projet courant.
            this.currentProject = project;
            console.log(`[MBCU] Projet Minecraft chargé : ${project.id}`);
        } catch (error) {
            // Si une erreur survient lors du chargement du projet, on la journalise et on efface le projet courant.
            console.error("[MBCU] Échec du chargement du projet Minecraft :", error);
            this.clear();
        }
    }

    /**
     * Renvoie le projet actuellement chargé, ou undefined s'il n'y en a pas.
     * @throws {Error} Si aucun projet n'est actuellement chargé.
     */
    public static getProject(): MinecraftProject {
        if (! this.currentProject) {
            throw new Error("Aucun projet Minecraft n'est actuellement chargé.");
        }
        return this.currentProject;
    }

    /**
     * Indique si un projet est actuellement chargé.
     * @returns 
     */
    public static hasProject(): boolean {
        return this.currentProject !== undefined;
    }

    /**
     * Efface le projet actuellement chargé.
     * @verified
     */
    public static clear(): void {
        this.currentProject = undefined;
    }
}