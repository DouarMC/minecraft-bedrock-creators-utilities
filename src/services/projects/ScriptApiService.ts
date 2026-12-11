import * as vscode from 'vscode';
import { promisify } from 'util';
import { exec } from 'child_process';
import { MinecraftProjectTemplateService } from './MinecraftProjectTemplateService';

/**
 * Service pour gérer la création de la structure de l'API Script dans un projet Minecraft Bedrock.
 * @verified
 */
export class ScriptApiService {
    /**
     * Crée la structure de l'API Script dans le projet Minecraft Bedrock.
     * @param scriptsPath Le chemin du dossier "scripts" dans le projet.
     * @verified
     */
    private static async createMainTsFile(scriptsPath: vscode.Uri): Promise<void> {
        try {
            await MinecraftProjectTemplateService.copyTemplateFile('script-api/main.ts', vscode.Uri.joinPath(scriptsPath, 'main.ts'));
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la création du fichier main.ts de l'API Script : ${error.message}`);
            }

            throw error;
        }
    }

    /**
     * Crée le fichier tsconfig.json pour l'API Script dans le projet Minecraft Bedrock.
     * @param projectFolder
     * @verified
     */
    private static async createTsConfigFile(projectFolder: vscode.Uri): Promise<void> {
        try {
            await MinecraftProjectTemplateService.copyTemplateFile('script-api/tsconfig.template.json', vscode.Uri.joinPath(projectFolder, 'tsconfig.json'));
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la création du fichier tsconfig.json de l'API Script : ${error.message}`);
            }

            throw error;
        }
    }

    /**
     * Crée le fichier types/minecraft-env/index.d.ts pour l'API Script dans le projet Minecraft Bedrock.
     * @param projectFolder
     * @verified
     */
    private static async createMinecraftEnvTypesFile(projectFolder: vscode.Uri): Promise<void> {
        const minecraftEnvPath = vscode.Uri.joinPath(projectFolder, 'types', 'minecraft-env');
        try {
            await vscode.workspace.fs.createDirectory(minecraftEnvPath);
        } catch (error) {
            if (error instanceof vscode.FileSystemError && error.code === 'FileExists') {
                // The types folder already exists.
            } else {
                if (error instanceof Error) {
                    throw new Error(`Erreur lors de la création du dossier "types/minecraft-env" : ${error.message}`);
                }

                throw error;
            }
        }

        try {
            await MinecraftProjectTemplateService.copyTemplateFile(
                'script-api/types/minecraft-env/index.d.ts',
                vscode.Uri.joinPath(minecraftEnvPath, 'index.d.ts')
            );
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la création du fichier types/minecraft-env/index.d.ts de l'API Script : ${error.message}`);
            }

            throw error;
        }
    }

    /**
     * Crée la structure de l'API Script dans le projet Minecraft Bedrock.
     * @param projectFolder Le chemin du dossier du projet Minecraft Bedrock.
     * @verified
     */
    public static async createScriptApiStructure(projectFolder: vscode.Uri): Promise<void> {
        const scriptsPath = vscode.Uri.joinPath(projectFolder, 'addon', 'scripts');
        try {
            await vscode.workspace.fs.createDirectory(scriptsPath);
        } catch (error) {
            if (error instanceof vscode.FileSystemError && error.code === 'FileExists') {
                // The scripts folder already exists.
            } else {
                if (error instanceof Error) {
                    throw new Error(`Erreur lors de la création du dossier "scripts" : ${error.message}`);
                }

                throw error;
            }
        }

        try {
            await this.createMainTsFile(scriptsPath);
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la création du fichier main.ts de l'API Script : ${error.message}`);
            }

            throw error;
        }

        try {
            await this.createTsConfigFile(projectFolder);
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la création du fichier tsconfig.json de l'API Script : ${error.message}`);
            }

            throw error;
        }

        try {
            await this.createMinecraftEnvTypesFile(projectFolder);
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la création du fichier types/minecraft-env/index.d.ts de l'API Script : ${error.message}`);
            }

            throw error;
        }
    }

    /**
     * Installe les dépendances npm pour l'API Script dans le projet Minecraft Bedrock.
     * @param projectFolder Le chemin du dossier du projet Minecraft Bedrock.
     * @verified
     */
    public static async installNpmDependencies(projectFolder: vscode.Uri): Promise<void> {
        const execPromise = promisify(exec);
        try {
            await execPromise('npm -v');
            const { stderr } = await execPromise('npm install --legacy-peer-deps', { cwd: projectFolder.fsPath });
            if (stderr) console.error(stderr);

            vscode.window.showInformationMessage('📦 Modules npm installés !');
        } catch (error) {
            if (error instanceof Error) {
                const isNpmNotFound = error.message.includes('npm') || (error as any).code === 'ENOENT';
                if (isNpmNotFound) {
                    throw new Error('Node.js (et npm) est requis pour installer les dépendances. Installez-le depuis https://nodejs.org/');
                } else {
                    throw new Error(`Erreur lors de l'installation des dépendances npm : ${error.message}`);
                }
            }

            throw error;
        }
    }
}
