import * as vscode from "vscode";

/**
 * Classe abstraite représentant une fonctionnalité de l'extension.
 * @verified
 */
export abstract class Feature {
    /**
     * Contexte de l'extension VSCode.
     * @verified
     */
    protected readonly extensionContext: vscode.ExtensionContext;

    /**
     * Crée une instance de la classe Feature.
     * @param extensionContext Le contexte de l'extension VSCode, utilisé pour enregistrer les commandes et gérer les ressources.
     * @verified
     */
    public constructor(extensionContext: vscode.ExtensionContext) {
        this.extensionContext = extensionContext;
    }

    /**
     * Fonction pour enregistrer les fonctionnalités spécifiques.
     * @verified
     */
    public abstract register(): void;
}