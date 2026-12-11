import * as vscode from 'vscode';
import { VscodeUtils } from '../../vscode-utils/VscodeUtils';

/**
 * Service pour gérer les modèles de projet Minecraft Bedrock.
 * @verified
 */
export class MinecraftProjectTemplateService {
    /**
     * Copie un fichier modèle depuis le dossier de l'extension vers le projet Minecraft Bedrock.
     * @param templateRelativePath Le chemin relatif du fichier modèle dans le dossier de l'extension (par rapport à 'assets/templates').
     * @param destination Le chemin de destination dans le projet Minecraft Bedrock où le fichier modèle sera copié.
     * @verified
     */
    public static async copyTemplateFile(templateRelativePath: string, destination: vscode.Uri): Promise<void> {
        // Récupère le chemin complet du fichier modèle dans le dossier de l'extension
        const extensionContext = VscodeUtils.getContext();
        const templateUri = vscode.Uri.joinPath(extensionContext.extensionUri, 'assets', 'templates', templateRelativePath);

        // Vérifie si le fichier modèle existe avant de tenter de le copier
        if (! await VscodeUtils.pathExists(templateUri)) {
            throw new Error(`Le fichier modèle '${templateRelativePath}' est introuvable dans l'extension.`);
        }

        try {
            // Copie le fichier modèle vers le chemin de destination dans le projet, en écrasant le fichier existant si nécessaire
            await vscode.workspace.fs.copy(templateUri, destination, { overwrite: true });
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(
                    `Erreur lors de la copie du fichier modèle '${templateRelativePath}' : ${error.message}`,
                    { cause: error }
                );
            }

            throw error;
        }
    }
}