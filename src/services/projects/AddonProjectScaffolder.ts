import * as vscode from 'vscode';
import { AddonStructureOptions } from '../../types/addonProjectSetup';
import { MinecraftProjectMetadata } from '../../types/projectConfig';
import { AddonProjectScaffoldWriter } from './AddonProjectScaffoldWriter';
import { ScriptApiService } from './ScriptApiService';
import { VscodeUtils } from '../../vscode-utils/VscodeUtils';

/**
 * Classe responsable de la création de la structure d'un projet d'add-on Minecraft dans un dossier donné. Elle utilise le AddonProjectScaffoldWriter pour générer les fichiers et dossiers nécessaires, ainsi que le ScriptApiService pour gérer les dépendances liées à l'API de script.
 * @verified
 */
export class AddonProjectScaffolder {
    /**
     * Crée la structure de l'add-on dans le dossier du projet en utilisant le AddonProjectScaffoldWriter et les dépendances nécessaires.
     * @param projectFolder
     * @param metadata 
     * @param options
     * @verified
     */
    public static async create(
        projectFolder: vscode.Uri,
        metadata: MinecraftProjectMetadata,
        options: AddonStructureOptions
    ): Promise<void> {
        // Crée la structure de l'add-on dans le dossier du projet en utilisant le AddonProjectScaffoldWriter et les dépendances nécessaires.
        await AddonProjectScaffoldWriter.create(projectFolder, metadata, options, {
            joinPath: vscode.Uri.joinPath,
            createDirectory: async (uri) => {
                await vscode.workspace.fs.createDirectory(uri);
            },
            isFileExistsError: (error) => error instanceof vscode.FileSystemError && error.code === 'FileExists',
            copyDefaultPackIcon: async (packFolder) => {
                const extensionContext = VscodeUtils.getContext();
                const iconSource = vscode.Uri.joinPath(extensionContext.extensionUri, 'assets', 'icons', 'default_pack_icon.png');
                const iconTarget = vscode.Uri.joinPath(packFolder, 'pack_icon.png');
                await vscode.workspace.fs.copy(iconSource, iconTarget);
            },
            writeFile: async (uri, content) => {
                await VscodeUtils.writeFile(uri, content);
            },
            createScriptApiStructure: async (uri) => {
                await ScriptApiService.createScriptApiStructure(uri);
            },
            installNpmDependencies: async (uri) => {
                await ScriptApiService.installNpmDependencies(uri);
            }
        });
    }
}
