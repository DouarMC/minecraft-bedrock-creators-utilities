import * as vscode from 'vscode';
import { VscodeUtils } from '../../vscode-utils/VscodeUtils';
import { MinecraftProjectConfig } from '../../core/minecraft/models/projects/MinecraftProjectConfig';
import { MinecraftProjectMetadata } from '../../types/projectConfig';
import { MinecraftProjectLoader } from './MinecraftProjectLoader';
import { MinecraftProjectTemplateService } from './MinecraftProjectTemplateService';

/**
 * Service pour la configuration d'un projet Minecraft Bedrock. Fournit des méthodes pour créer les fichiers de configuration nécessaires à un projet Minecraft Bedrock, tels que le fichier settings.json et le fichier de configuration du projet.
 * @verified
 */
export class MinecraftProjectSetupService {
    /**
     * Crée le fichier settings.json dans le dossier .vscode du projet Minecraft Bedrock.
     * @param projectFolder Le dossier du projet Minecraft Bedrock.
     * @verified
     */
    public static async createVSCodeSettings(projectFolder: vscode.Uri): Promise<void> {
        // Crée le dossier .vscode dans le dossier du projet si nécessaire
        const vscodeFolder = vscode.Uri.joinPath(projectFolder, '.vscode');
        try {
            await vscode.workspace.fs.createDirectory(vscodeFolder);
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(
                    `Erreur lors de la création du dossier .vscode : ${error.message}`,
                    { cause: error }
                );
            }

            throw error;
        }

        // Copie le fichier settings.json depuis le modèle vers le dossier .vscode du projet
        await MinecraftProjectTemplateService.copyTemplateFile(
            'vscode-folder/settings.json',
            vscode.Uri.joinPath(vscodeFolder, 'settings.json')
        );
    }

    /**
     * Crée le fichier de configuration du projet Minecraft Bedrock dans le dossier du projet.
     * @param projectFolder Le dossier du projet Minecraft Bedrock.
     * @param metadata Les métadonnées du projet Minecraft Bedrock.
     * @verified
     */
    public static async createMinecraftProjectFile(projectFolder: vscode.Uri, metadata: MinecraftProjectMetadata): Promise<void> {
        // Variable qui contiendra la configuration du projet Minecraft Bedrock
        let projectConfig: MinecraftProjectConfig;

        try {
            // Crée un objet MinecraftProjectConfig avec les métadonnées du projet et les options par défaut
            projectConfig = new MinecraftProjectConfig({
                metadata,
                options: { deploy: { prompt_to_launch_minecraft: true } }
            });
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(
                    `Erreur lors de la validation de la configuration du projet : ${error.message}`,
                    { cause: error }
                );
            }

            throw error;
        }

        try {
            // Écrit le fichier de configuration du projet Minecraft Bedrock dans le dossier du projet
            await VscodeUtils.writeFile(
                vscode.Uri.joinPath(projectFolder, MinecraftProjectLoader.CONFIG_FILE_NAME),
                JSON.stringify(projectConfig, null, 4)
            );
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(
                    `Erreur lors de la création du fichier de configuration du projet : ${error.message}`,
                    { cause: error }
                );
            }

            throw error;
        }
    }
}
