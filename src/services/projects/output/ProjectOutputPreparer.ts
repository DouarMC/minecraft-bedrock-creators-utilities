import { exec, execFile } from 'child_process';
import * as fs from 'fs/promises';
import * as path from 'path';
import { promisify } from 'util';
import * as vscode from 'vscode';
import { AddonMinecraftProject } from '../../../core/minecraft/models/projects/AddonMinecraftProject';
import { MinecraftProject } from '../../../core/minecraft/models/projects/MinecraftProject';
import { VscodeUtils } from '../../../utils/VscodeUtils';
import { MinecraftFileResolverService } from '../../minecraft/MinecraftFileResolverService';
import { MinecraftGameManager } from '../../minecraft/MinecraftGameManager';

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

export interface ResolvedAddonPacks {
    behaviorPack?: vscode.Uri;
    resourcePack?: vscode.Uri;
}

/**
 * Coordonne la compilation TypeScript et la génération des fichiers requis (`contents.json`, `textures_list.json`)
 * avant le déploiement ou l'exportation d'un projet Minecraft Bedrock.
 */
export class ProjectOutputPreparer {
    /**
     * Résout les dossiers `behavior_pack` et `resource_pack` existants d'un projet d'add-on.
     */
    public static async resolveAddonPacks(project: AddonMinecraftProject): Promise<ResolvedAddonPacks> {
        const behaviorPack = await this.getPackFolder(project, 'behavior_pack');
        const resourcePack = await this.getPackFolder(project, 'resource_pack');
        return { behaviorPack, resourcePack };
    }

    /**
     * Prépare les packs d'un projet (compilation TypeScript et fichiers générés) avant déploiement ou export.
     */
    public static async prepareProjectForOutput(
        project: MinecraftProject,
        fileResolver: MinecraftFileResolverService = new MinecraftFileResolverService(new MinecraftGameManager())
    ): Promise<ResolvedAddonPacks> {
        if (!(project instanceof AddonMinecraftProject)) {
            return {};
        }

        const packs = await this.resolveAddonPacks(project);
        if (!packs.behaviorPack && !packs.resourcePack) {
            throw new Error('Le projet ne contient ni pack de comportement ni pack de ressources à préparer.');
        }

        if (packs.behaviorPack) {
            try {
                await this.compileTypeScriptIfNeeded(project);
            } catch (error) {
                this.rethrowWithContext('Erreur lors de la compilation TypeScript', error);
            }

            try {
                await this.ensureContentsJsonFile(packs.behaviorPack);
            } catch (error) {
                this.rethrowWithContext('Erreur lors de la création du fichier contents.json du pack de comportement', error);
            }
        }

        if (packs.resourcePack) {
            try {
                await this.createTexturesListFile(project, packs.resourcePack, fileResolver);
            } catch (error) {
                this.rethrowWithContext('Erreur lors de la création du fichier textures_list.json du pack de ressources', error);
            }

            try {
                await this.ensureContentsJsonFile(packs.resourcePack);
            } catch (error) {
                this.rethrowWithContext('Erreur lors de la création du fichier contents.json du pack de ressources', error);
            }
        }

        return packs;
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
            const packUri = vscode.Uri.file(packPath);
            return await VscodeUtils.isDirectory(packUri) ? packUri : undefined;
        } catch (error) {
            this.rethrowWithContext(context, error);
        }
    }

    private static async compileTypeScriptIfNeeded(project: AddonMinecraftProject): Promise<void> {
        try {
            const scriptsFolder = vscode.Uri.file(project.getScriptsPath());
            if (!await VscodeUtils.isDirectory(scriptsFolder)) {
                return;
            }
        } catch (error) {
            this.rethrowWithContext('Erreur lors de la vérification du dossier "scripts"', error);
        }

        const localCompilerPath = path.join(project.folderPath, 'node_modules', 'typescript', 'bin', 'tsc');
        try {
            await fs.access(localCompilerPath);
        } catch (error) {
            if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
                throw error;
            }

            const { stderr } = await execAsync('tsc', { cwd: project.folderPath });
            if (stderr) {
                throw new Error(stderr);
            }
            return;
        }

        const { stderr } = await execFileAsync(process.execPath, [localCompilerPath], { cwd: project.folderPath });
        if (stderr) {
            throw new Error(stderr);
        }
    }

    private static async ensureContentsJsonFile(packPath: vscode.Uri): Promise<void> {
        const contentsJsonUri = vscode.Uri.joinPath(packPath, 'contents.json');
        if (await VscodeUtils.isFile(contentsJsonUri)) {
            return;
        }

        await VscodeUtils.writeFile(contentsJsonUri, JSON.stringify({}, null, 4));
    }

    private static async createTexturesListFile(
        project: AddonMinecraftProject,
        resourcePackFolder: vscode.Uri,
        fileResolver: MinecraftFileResolverService
    ): Promise<void> {
        const textureFilePaths: string[] = [];
        const textureUris = await fileResolver.getDataDrivenFiles(
            'resource_pack/textures/*.{tga,png,jpg,jpeg}',
            project
        );

        for (const uri of textureUris) {
            const match = /[\/\\](textures[\/\\].+\.(tga|png|jpg|jpeg))$/i.exec(uri.fsPath);
            if (match) {
                textureFilePaths.push(match[1].replace(/\\/g, '/'));
            }
        }

        const texturesFolder = vscode.Uri.joinPath(resourcePackFolder, 'textures');
        await VscodeUtils.ensureDirectory(texturesFolder);

        const texturesListUri = vscode.Uri.joinPath(texturesFolder, 'textures_list.json');
        await VscodeUtils.writeFile(texturesListUri, JSON.stringify(textureFilePaths, null, 4));
    }

    private static rethrowWithContext(context: string, error: unknown): never {
        if (error instanceof Error) {
            throw new Error(`${context} : ${error.message}`, { cause: error });
        }

        throw error;
    }
}
