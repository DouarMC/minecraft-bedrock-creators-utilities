import * as vscode from 'vscode';
import { AddonMinecraftProject } from '../../core/minecraft/models/projects/AddonMinecraftProject';
import { MinecraftProject } from '../../core/minecraft/models/projects/MinecraftProject';
import { VscodeUtils } from '../../vscode-utils/VscodeUtils';
import { AddonPackOutputFiles } from './AddonPackOutputFiles';
import { ProjectTypeScriptCompiler } from './ProjectTypeScriptCompiler';

/** Coordinates the generation and compilation required before project output. */
export class ProjectOutputPreparer {
    private static rethrowWithContext(context: string, error: unknown): never {
        if (error instanceof Error) {
            throw new Error(`${context} : ${error.message}`, { cause: error });
        }

        throw error;
    }

    private static async getPackFolder(
        project: AddonMinecraftProject,
        packType: 'behavior_pack' | 'resource_pack'
    ): Promise<vscode.Uri | undefined> {
        const context = packType === 'behavior_pack'
            ? 'Erreur lors de la récupération du chemin du pack de comportement'
            : 'Erreur lors de la récupération du chemin du pack de ressources';

        try {
            const packPath = packType === 'behavior_pack'
                ? project.getBehaviorPackPath()
                : project.getResourcePackPath();
            const packUri = VscodeUtils.getUriFromPath(packPath);
            return await VscodeUtils.isDirectory(packUri) ? packUri : undefined;
        } catch (error) {
            this.rethrowWithContext(context, error);
        }
    }

    /** Prepares an add-on's packs for deployment or export. */
    public static async prepareProjectForOutput(project: MinecraftProject): Promise<void> {
        if (!(project instanceof AddonMinecraftProject)) {
            return;
        }

        const behaviorPack = await this.getPackFolder(project, 'behavior_pack');
        const resourcePack = await this.getPackFolder(project, 'resource_pack');
        if (!behaviorPack && !resourcePack) {
            throw new Error('Le projet ne contient ni pack de comportement ni pack de ressources à préparer.');
        }

        if (behaviorPack) {
            try {
                await ProjectTypeScriptCompiler.compileIfNeeded(project);
            } catch (error) {
                this.rethrowWithContext('Erreur lors de la compilation TypeScript', error);
            }

            try {
                await AddonPackOutputFiles.ensureContentsJsonFile(behaviorPack);
            } catch (error) {
                this.rethrowWithContext('Erreur lors de la création du fichier contents.json du pack de comportement', error);
            }
        }

        if (resourcePack) {
            try {
                await AddonPackOutputFiles.createTexturesListFile(project);
            } catch (error) {
                this.rethrowWithContext('Erreur lors de la création du fichier textures_list.json du pack de ressources', error);
            }

            try {
                await AddonPackOutputFiles.ensureContentsJsonFile(resourcePack);
            } catch (error) {
                this.rethrowWithContext('Erreur lors de la création du fichier contents.json du pack de ressources', error);
            }
        }
    }
}
