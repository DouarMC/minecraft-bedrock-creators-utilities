import * as fs from 'fs/promises';
import * as path from 'path';
import { MinecraftAddonPackType } from '../../../core/minecraft/models/MinecraftTypes';
import { MinecraftProjectConfig } from '../../../core/minecraft/models/projects/MinecraftProjectConfig';
import { BehaviorPackManifest, ResourcePackManifest } from '../../../core/minecraft/models/Manifest';
import { AddonStructureOptions } from '../../../core/minecraft/models/projects/AddonSetupTypes';
import { MinecraftProjectMetadata } from '../../../core/minecraft/models/projects/MinecraftProjectConfig';
import { AddonManifestService } from './AddonManifestService';
import { ScriptApiService } from './ScriptApiService';

export interface AddonScaffoldExecutionOptions {
    /**
     * Permet de désactiver l'installation npm automatique (utile dans les tests unitaires).
     */
    skipNpmInstall?: boolean;
}

/**
 * Initialise et nettoie l'arborescence d'un projet Minecraft Bedrock (`.vscode`, `.mcbe_project.json`, packs, manifestes et textes).
 */
export class AddonProjectScaffolder {
    private static readonly GENERATED_PROJECT_ENTRIES = [
        '.vscode',
        MinecraftProjectConfig.CONFIG_FILE_NAME,
        'addon',
        'package.json',
        'package-lock.json',
        'node_modules',
        'tsconfig.json',
        'types'
    ];

    /**
     * Crée le dossier `.vscode` et copie le fichier `settings.json` modèle.
     */
    public static async createVSCodeSettings(projectFolderPath: string, extensionPath: string): Promise<void> {
        const vscodeFolderPath = path.join(projectFolderPath, '.vscode');
        const templatePath = path.join(extensionPath, 'assets', 'templates', 'vscode-folder', 'settings.json');

        try {
            await fs.mkdir(vscodeFolderPath, { recursive: true });
            await fs.copyFile(templatePath, path.join(vscodeFolderPath, 'settings.json'));
        } catch (error) {
            this.rethrowWithContext('Erreur lors de la création de la configuration .vscode', error);
        }
    }

    /**
     * Crée et valide le fichier de configuration `.mcbe_project.json` à la racine du projet.
     */
    public static async createMinecraftProjectFile(
        projectFolderPath: string,
        metadata: MinecraftProjectMetadata
    ): Promise<void> {
        let projectConfig: MinecraftProjectConfig;
        try {
            projectConfig = new MinecraftProjectConfig({
                metadata,
                options: { deploy: { prompt_to_launch_minecraft: true } }
            });
        } catch (error) {
            this.rethrowWithContext('Erreur lors de la validation de la configuration du projet', error);
        }

        const configPath = path.join(projectFolderPath, MinecraftProjectConfig.CONFIG_FILE_NAME);
        try {
            await fs.writeFile(configPath, JSON.stringify(projectConfig, null, 4), 'utf8');
        } catch (error) {
            this.rethrowWithContext('Erreur lors de la création du fichier de configuration du projet', error);
        }
    }

    /**
     * Crée la structure complète de l'add-on (`addon/`, packs, icônes, textes, manifestes, `package.json`, Script API).
     */
    public static async createAddonStructure(
        projectFolderPath: string,
        metadata: MinecraftProjectMetadata,
        options: AddonStructureOptions,
        extensionPath: string,
        executionOptions: AddonScaffoldExecutionOptions = {}
    ): Promise<void> {
        if (options.packTypes.length === 0) {
            throw new Error("Aucun type de pack sélectionné pour l'addon.");
        }
        if (options.packTypes.includes('behavior_pack') && options.behaviorPackModuleTypes.length === 0) {
            throw new Error('Aucun type de module sélectionné pour le pack de comportement.');
        }

        const includesScriptApi = options.packTypes.includes('behavior_pack')
            && options.behaviorPackModuleTypes.includes('script');
        const packageJsonContent = AddonManifestService.createPackageJson(metadata, includesScriptApi);

        const addonFolderPath = path.join(projectFolderPath, 'addon');
        await fs.mkdir(addonFolderPath, { recursive: true });

        let behaviorManifest: BehaviorPackManifest | undefined;
        let resourceManifest: ResourcePackManifest | undefined;

        if (options.packTypes.includes('behavior_pack')) {
            const behaviorPackPath = path.join(addonFolderPath, 'behavior_pack');
            await fs.mkdir(behaviorPackPath, { recursive: true });

            behaviorManifest = AddonManifestService.createBehaviorPackManifest(options.behaviorPackModuleTypes);

            if (includesScriptApi) {
                await ScriptApiService.createScriptApiStructure(projectFolderPath, extensionPath);
                if (options.scriptApiModules !== undefined) {
                    AddonManifestService.addScriptApiModules(behaviorManifest, packageJsonContent, options.scriptApiModules);
                }
            }

            await this.populatePackAssets(behaviorPackPath, metadata, 'behavior_pack', extensionPath);
        }

        if (options.packTypes.includes('resource_pack')) {
            const resourcePackPath = path.join(addonFolderPath, 'resource_pack');
            await fs.mkdir(resourcePackPath, { recursive: true });

            resourceManifest = AddonManifestService.createResourcePackManifest();
            await this.populatePackAssets(resourcePackPath, metadata, 'resource_pack', extensionPath);
        }

        AddonManifestService.configurePackDependencies(behaviorManifest, resourceManifest);

        if (behaviorManifest) {
            await fs.writeFile(
                path.join(addonFolderPath, 'behavior_pack', 'manifest.json'),
                JSON.stringify(behaviorManifest, null, 4),
                'utf8'
            );
        }

        if (resourceManifest) {
            await fs.writeFile(
                path.join(addonFolderPath, 'resource_pack', 'manifest.json'),
                JSON.stringify(resourceManifest, null, 4),
                'utf8'
            );
        }

        await fs.writeFile(
            path.join(projectFolderPath, 'package.json'),
            JSON.stringify(packageJsonContent, null, 4),
            'utf8'
        );

        if (includesScriptApi && !executionOptions.skipNpmInstall) {
            await ScriptApiService.installNpmDependencies(projectFolderPath);
        }
    }

    /**
     * Supprime les fichiers et dossiers générés lors d'une initialisation échouée.
     */
    public static async removeGeneratedEntries(projectFolderPath: string): Promise<void> {
        const failures: string[] = [];

        for (const entry of this.GENERATED_PROJECT_ENTRIES) {
            try {
                await fs.rm(path.join(projectFolderPath, entry), { recursive: true, force: true });
            } catch (error) {
                failures.push(`${entry}: ${error instanceof Error ? error.message : String(error)}`);
            }
        }

        if (failures.length > 0) {
            throw new Error(`Nettoyage incomplet du dossier du projet (${failures.join('; ')})`);
        }
    }

    private static async populatePackAssets(
        packFolderPath: string,
        metadata: MinecraftProjectMetadata,
        packType: MinecraftAddonPackType,
        extensionPath: string
    ): Promise<void> {
        const defaultIconPath = path.join(extensionPath, 'assets', 'icons', 'default_pack_icon.png');
        const targetIconPath = path.join(packFolderPath, 'pack_icon.png');
        await fs.copyFile(defaultIconPath, targetIconPath);

        const textsFolderPath = path.join(packFolderPath, 'texts');
        await fs.mkdir(textsFolderPath, { recursive: true });

        await fs.writeFile(
            path.join(textsFolderPath, 'languages.json'),
            JSON.stringify(['en_US'], null, 4),
            'utf8'
        );

        const packLabel = packType === 'behavior_pack' ? 'BP' : 'RP';
        const langContent =
            `pack.name=${metadata.displayName} ${packLabel} [v0.0.1] - by ${metadata.author}` +
            `\npack.description=Pack for ${metadata.displayName} - Created by ${metadata.author}`;

        await fs.writeFile(path.join(textsFolderPath, 'en_US.lang'), langContent, 'utf8');
    }

    private static rethrowWithContext(context: string, error: unknown): never {
        if (error instanceof Error) {
            throw new Error(`${context} : ${error.message}`, { cause: error });
        }

        throw error;
    }
}
