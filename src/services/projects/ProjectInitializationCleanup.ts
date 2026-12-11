import * as vscode from 'vscode';
import { MinecraftProjectLoader } from './MinecraftProjectLoader';

/**
 * Contient les entrées générées dans le dossier du projet Minecraft Bedrock qui doivent être supprimées lors de l'annulation de l'initialisation du projet.
 * @verified
 */
const GENERATED_PROJECT_ENTRIES = [
    '.vscode',
    MinecraftProjectLoader.CONFIG_FILE_NAME,
    'addon',
    'package.json',
    'package-lock.json',
    'node_modules'
];

/**
 * Fournit des méthodes pour nettoyer le dossier du projet Minecraft Bedrock en supprimant les entrées générées lors de l'initialisation du projet.
 * @verified
 */
export class ProjectInitializationCleanup {
    /**
     * Supprime les entrées générées dans le dossier du projet Minecraft Bedrock.
     * @param projectFolder Le dossier du projet Minecraft Bedrock à nettoyer.
     * @verified
     */
    public static async removeGeneratedEntries(projectFolder: vscode.Uri): Promise<void> {
        const failures: string[] = [];

        for (const entry of GENERATED_PROJECT_ENTRIES) {
            try {
                await vscode.workspace.fs.delete(vscode.Uri.joinPath(projectFolder, entry), {
                    recursive: true,
                    useTrash: false
                });
            } catch (error) {
                if (error instanceof vscode.FileSystemError && error.code === 'FileNotFound') {
                    continue;
                }

                failures.push(`${entry}: ${error instanceof Error ? error.message : String(error)}`);
            }
        }

        if (failures.length > 0) {
            throw new Error(`Nettoyage incomplet du dossier du projet (${failures.join('; ')})`);
        }
    }
}
