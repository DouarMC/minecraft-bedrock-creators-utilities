import * as vscode from "vscode";

/**
 * Classe utilitaire sans état pour les opérations liées à VSCode (manipulation de fichiers, dossiers et URI).
 */
export class VscodeUtils {
    private static readonly textDecoder = new TextDecoder("utf-8");
    private static readonly textEncoder = new TextEncoder();

    private static toUri(uri: vscode.Uri | string): vscode.Uri {
        return typeof uri === "string" ? vscode.Uri.file(uri) : uri;
    }

    private static async tryStat(uri: vscode.Uri | string, resourceLabel: string): Promise<vscode.FileStat | undefined> {
        const uriObj = this.toUri(uri);

        try {
            return await vscode.workspace.fs.stat(uriObj);
        } catch (error) {
            if (error instanceof vscode.FileSystemError) {
                if (error.code === "FileNotFound") {
                    return undefined;
                }

                if (error.code === "NoPermissions") {
                    throw new Error(`Accès refusé au ${resourceLabel} : ${uriObj.fsPath}`, { cause: error });
                }

                throw new Error(`Erreur du système de fichiers (${error.code}) : ${uriObj.fsPath}`, { cause: error });
            }

            throw new Error(`Erreur lors de la vérification du ${resourceLabel} : ${uriObj.fsPath}`, { cause: error });
        }
    }

    /**
     * Vérifie si un URI est un dossier.
     * @throws {Error} Lève une erreur si le dossier ne peut pas être vérifié.
     * @param uri L'URI à vérifier. Peut être une chaîne de caractères ou un vscode.Uri.
     * @verified
     */
    public static async isDirectory(uri: vscode.Uri | string): Promise<boolean> {
        const stat = await this.tryStat(uri, "dossier");
        return stat?.type === vscode.FileType.Directory;
    }

    /**
     * Vérifie si un dossier est vide.
     * @param folderUri L'URI ou le chemin du dossier à vérifier.
     * @throws {Error} Lève une erreur si le dossier ne peut pas être vérifié ou n'est pas un dossier.
     * @verified
     */
    public static async isDirectoryEmpty(folderUri: vscode.Uri | string): Promise<boolean> {
        const uriObj = this.toUri(folderUri);
        if (! await this.isDirectory(uriObj)) {
            throw new Error(`L'URI spécifié n'est pas un dossier : ${uriObj.fsPath}`);
        }

        const entries = await vscode.workspace.fs.readDirectory(uriObj);
        return entries.length === 0;
    }

    /**
     * Vérifie si un URI est un fichier.
     * @param uri L'URI ou le chemin à vérifier.
     * @throws {Error} Lève une erreur si le fichier ne peut pas être vérifié.
     * @verified
     */
    public static async isFile(uri: vscode.Uri | string): Promise<boolean> {
        const stat = await this.tryStat(uri, "fichier");
        return stat?.type === vscode.FileType.File;
    }

    /**
     * Vérifie si un chemin existe (fichier, dossier ou lien).
     * @param uri L'URI ou le chemin à vérifier.
     * @throws {Error} Lève une erreur si le chemin ne peut pas être vérifié.
     * @verified
     */
    public static async pathExists(uri: vscode.Uri | string): Promise<boolean> {
        const stat = await this.tryStat(uri, "chemin");
        return stat !== undefined;
    }

    /**
     * Crée un dossier (et ses parents si nécessaire) s'il n'existe pas déjà.
     * @param uri L'URI ou le chemin du dossier à créer.
     * @throws {Error} Si le chemin existe déjà comme fichier ou si la création échoue.
     */
    public static async ensureDirectory(uri: vscode.Uri | string): Promise<void> {
        const uriObj = this.toUri(uri);
        if (await this.isDirectory(uriObj)) {
            return;
        }

        await vscode.workspace.fs.createDirectory(uriObj);
    }

    /**
     * Lit le contenu UTF-8 d'un fichier.
     * @param uri L'URI ou le chemin du fichier à lire.
     */
    public static async readTextFile(uri: vscode.Uri | string): Promise<string> {
        const uriObj = this.toUri(uri);
        const rawBytes = await vscode.workspace.fs.readFile(uriObj);
        return this.textDecoder.decode(rawBytes);
    }

    /**
     * Écrit du contenu UTF-8 dans un fichier à un URI donné.
     * @param uri L'URI ou le chemin du fichier à écrire.
     * @param content Le contenu textuel à écrire.
     * @throws {Error} Si le dossier parent est absent ou si l'écriture échoue.
     * @verified
     */
    public static async writeFile(uri: vscode.Uri | string, content: string): Promise<void> {
        const uriObj = this.toUri(uri);
        const parentUri = vscode.Uri.joinPath(uriObj, '..');
        if (! await this.isDirectory(parentUri)) {
            throw new Error(`Le chemin parent n'existe pas ou n'est pas un dossier : ${parentUri.fsPath}`);
        }

        await vscode.workspace.fs.writeFile(uriObj, this.textEncoder.encode(content));
    }
}