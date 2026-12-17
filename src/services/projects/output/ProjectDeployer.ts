import * as vscode from 'vscode';
import { AddonMinecraftProject } from '../../../core/minecraft/models/projects/AddonMinecraftProject';
import { MinecraftGame } from '../../../core/minecraft/models/games/MinecraftGame';
import { MinecraftProject } from '../../../core/minecraft/models/projects/MinecraftProject';
import { MinecraftFileResolverService } from '../../minecraft/MinecraftFileResolverService';
import { MinecraftGameManager } from '../../minecraft/MinecraftGameManager';
import { ProjectOutputPreparer } from './ProjectOutputPreparer';

/**
 * Déploie un projet Minecraft Bedrock dans les dossiers de développement du jeu (`com.mojang`).
 */
export class ProjectDeployer {
    public static async deployProject(
        minecraftProject: MinecraftProject,
        gameManager: MinecraftGameManager,
        fileResolver?: MinecraftFileResolverService
    ): Promise<void> {
        try {
            await ProjectOutputPreparer.prepareProjectForOutput(minecraftProject, fileResolver);
        } catch (error) {
            this.rethrowWithContext('Erreur lors de la préparation du projet pour le déploiement', error);
        }

        const deployBasePath = await this.getDeployBasePath(minecraftProject, gameManager);

        if (!(minecraftProject instanceof AddonMinecraftProject)) {
            return;
        }

        const { behaviorPack, resourcePack } = await ProjectOutputPreparer.resolveAddonPacks(minecraftProject);
        if (!behaviorPack && !resourcePack) {
            throw new Error("Le projet ne contient ni pack de comportement ni pack de ressources à déployer.");
        }

        if (behaviorPack) {
            try {
                await vscode.workspace.fs.copy(
                    behaviorPack,
                    vscode.Uri.joinPath(deployBasePath, 'development_behavior_packs', minecraftProject.id),
                    { overwrite: true }
                );
            } catch (error) {
                this.rethrowWithContext('Erreur lors du déploiement du pack de comportement', error);
            }
        }

        if (resourcePack) {
            try {
                await vscode.workspace.fs.copy(
                    resourcePack,
                    vscode.Uri.joinPath(deployBasePath, 'development_resource_packs', minecraftProject.id),
                    { overwrite: true }
                );
            } catch (error) {
                this.rethrowWithContext('Erreur lors du déploiement du pack de ressources', error);
            }
        }
    }

    private static async getDeployBasePath(
        minecraftProject: MinecraftProject,
        gameManager: MinecraftGameManager
    ): Promise<vscode.Uri> {
        let game: MinecraftGame;
        try {
            game = gameManager.getGameForProject(minecraftProject);
            return await gameManager.getComMojangFolder(game);
        } catch (error) {
            this.rethrowWithContext('Erreur lors de la récupération du chemin de base pour le déploiement', error);
        }
    }

    private static rethrowWithContext(context: string, error: unknown): never {
        if (error instanceof Error) {
            throw new Error(`${context} : ${error.message}`, { cause: error });
        }

        throw error;
    }
}
