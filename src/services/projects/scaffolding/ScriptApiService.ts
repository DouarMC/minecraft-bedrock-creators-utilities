import { exec } from 'child_process';
import * as fs from 'fs/promises';
import * as path from 'path';
import { promisify } from 'util';
import * as JsonParser from 'jsonc-parser';
import { MinecraftProduct } from '../../../core/minecraft/models/MinecraftTypes';
import { ScriptApiBehaviorPackManifest } from '../../../core/minecraft/models/Manifest';
import { AddonScriptApiModules } from '../../../core/minecraft/models/projects/AddonSetupTypes';
import { AddonManifestService, AddonPackageJson, InstalledScriptApiModule } from './AddonManifestService';

const execAsync = promisify(exec);

export interface ScriptApiModuleVersionInfo {
    stable_versions?: string[];
    last_beta_version_stable?: Record<string, string>;
    last_release_candidate_version_preview?: Record<string, string>;
    last_beta_version_preview?: Record<string, string>;
}

export type ScriptApiModulesCatalog = Record<string, ScriptApiModuleVersionInfo>;

export interface SelectableScriptApiVersions {
    versions: string[];
    versionMap: Record<string, string>;
}

/**
 * Gère la création de la structure TypeScript de l'API Script, la résolution des versions et l'installation npm.
 */
export class ScriptApiService {
    /**
     * Construit la liste ordonnée des versions sélectionnables d'un module Script API
     * et la correspondance vers leurs versions npm selon le produit Minecraft ciblé (`stable` ou `preview`).
     */
    public static resolveSelectableModuleVersions(
        moduleInfo: ScriptApiModuleVersionInfo,
        minecraftProduct: MinecraftProduct
    ): SelectableScriptApiVersions {
        const versions: string[] = [];
        const versionMap: Record<string, string> = {};

        if (Array.isArray(moduleInfo.stable_versions)) {
            const stableVersions = moduleInfo.stable_versions.slice().reverse();
            versions.push(...stableVersions);
            for (const version of stableVersions) {
                versionMap[version] = version;
            }
        }

        if (minecraftProduct === 'stable') {
            if (moduleInfo.last_beta_version_stable) {
                for (const [version, npmVersion] of Object.entries(moduleInfo.last_beta_version_stable)) {
                    versions.unshift(version);
                    versionMap[version] = npmVersion;
                }
            }
        } else {
            if (moduleInfo.last_release_candidate_version_preview) {
                for (const [version, npmVersion] of Object.entries(moduleInfo.last_release_candidate_version_preview)) {
                    versions.unshift(version);
                    versionMap[version] = npmVersion;
                }
            }

            if (moduleInfo.last_beta_version_preview) {
                for (const [version, npmVersion] of Object.entries(moduleInfo.last_beta_version_preview)) {
                    versions.unshift(version);
                    versionMap[version] = npmVersion;
                }
            }
        }

        return { versions, versionMap };
    }
    /**
     * Lit et valide le manifeste d'un Behavior Pack en vue d'y ajouter l'API Script.
     */
    public static async loadBehaviorPackManifestForScriptApi(
        manifestPath: string
    ): Promise<{ manifest: ScriptApiBehaviorPackManifest; hasScriptModule: boolean }> {
        let rawContent: string;
        try {
            rawContent = await fs.readFile(manifestPath, 'utf8');
        } catch (error) {
            const detail = error instanceof Error ? ` : ${error.message}` : '';
            throw new Error(`Impossible de lire le manifeste du Behavior Pack${detail}.`, { cause: error });
        }

        const parseErrors: JsonParser.ParseError[] = [];
        const parsedManifest: unknown = JsonParser.parse(rawContent, parseErrors);
        if (parseErrors.length > 0 || !AddonManifestService.isScriptApiBehaviorPackManifest(parsedManifest)) {
            throw new Error('Le manifeste du Behavior Pack contient une structure invalide.');
        }

        parsedManifest.modules ??= [];
        const hasScriptModule = parsedManifest.modules.some(module => module.type === 'script');
        return { manifest: parsedManifest, hasScriptModule };
    }

    /**
     * Retourne les modules Script API actuellement installés dans le manifeste du Behavior Pack,
     * ou un tableau vide si le manifeste est absent ou invalide.
     */
    public static async getInstalledScriptApiModules(manifestPath: string): Promise<InstalledScriptApiModule[]> {
        try {
            const { manifest } = await this.loadBehaviorPackManifestForScriptApi(manifestPath);
            return AddonManifestService.extractInstalledScriptApiModules(manifest);
        } catch {
            return [];
        }
    }

    /**
     * Valide `package.json`, crée la structure Script API, met à jour les fichiers et installe les dépendances npm.
     */
    public static async applyScriptApiToProject(
        projectFolderPath: string,
        manifestPath: string,
        manifestJson: ScriptApiBehaviorPackManifest,
        selectedModules: AddonScriptApiModules,
        extensionPath: string
    ): Promise<void> {
        const packageJsonPath = path.join(projectFolderPath, 'package.json');
        const packageJsonContent = await this.readAndValidatePackageJson(packageJsonPath);

        await this.createScriptApiStructure(projectFolderPath, extensionPath);
        AddonManifestService.addScriptApiModules(manifestJson, packageJsonContent, selectedModules);

        await fs.writeFile(packageJsonPath, JSON.stringify(packageJsonContent, null, 4), 'utf8');
        await this.installNpmDependencies(projectFolderPath);
        await fs.writeFile(manifestPath, JSON.stringify(manifestJson, null, 4), 'utf8');
    }

    /**
     * Met à jour les versions des modules Script API dans `manifest.json` et `package.json`,
     * puis relance `npm install`.
     */
    public static async updateScriptApiModulesInProject(
        projectFolderPath: string,
        manifestPath: string,
        manifestJson: ScriptApiBehaviorPackManifest,
        updatedModules: AddonScriptApiModules
    ): Promise<void> {
        const packageJsonPath = path.join(projectFolderPath, 'package.json');
        const packageJsonContent = await this.readAndValidatePackageJson(packageJsonPath);

        AddonManifestService.updateScriptApiModules(manifestJson, packageJsonContent, updatedModules);

        await fs.writeFile(packageJsonPath, JSON.stringify(packageJsonContent, null, 4), 'utf8');
        await this.installNpmDependencies(projectFolderPath);
        await fs.writeFile(manifestPath, JSON.stringify(manifestJson, null, 4), 'utf8');
    }

    private static async readAndValidatePackageJson(
        packageJsonPath: string
    ): Promise<Record<string, unknown> & Pick<AddonPackageJson, 'dependencies'>> {
        let packageJsonContent: unknown;
        try {
            const rawPackageJson = await fs.readFile(packageJsonPath, 'utf8');
            packageJsonContent = JSON.parse(rawPackageJson);
        } catch (error) {
            throw new Error('Impossible de lire le fichier package.json.', { cause: error });
        }

        if (!AddonManifestService.isJsonRecord(packageJsonContent)) {
            throw new Error('Le fichier package.json doit contenir un objet JSON.');
        }

        packageJsonContent.dependencies ??= {};
        if (!AddonManifestService.isPackageJsonWithDependencies(packageJsonContent)) {
            throw new Error('La propriété dependencies de package.json doit être un objet de versions textuelles.');
        }

        return packageJsonContent;
    }

    /**
     * Crée la structure de fichiers de l'API Script (`addon/scripts/main.ts`, `tsconfig.json`, `types/minecraft-env/index.d.ts`).
     */
    public static async createScriptApiStructure(projectFolderPath: string, extensionPath: string): Promise<void> {
        const scriptsPath = path.join(projectFolderPath, 'addon', 'scripts');
        const minecraftEnvPath = path.join(projectFolderPath, 'types', 'minecraft-env');

        await fs.mkdir(scriptsPath, { recursive: true });
        await fs.mkdir(minecraftEnvPath, { recursive: true });

        await this.copyTemplateFile(
            extensionPath,
            path.join('script-api', 'main.ts'),
            path.join(scriptsPath, 'main.ts'),
            "Erreur lors de la création du fichier main.ts de l'API Script"
        );
        await this.copyTemplateFile(
            extensionPath,
            path.join('script-api', 'tsconfig.template.json'),
            path.join(projectFolderPath, 'tsconfig.json'),
            "Erreur lors de la création du fichier tsconfig.json de l'API Script"
        );
        await this.copyTemplateFile(
            extensionPath,
            path.join('script-api', 'types', 'minecraft-env', 'index.d.ts'),
            path.join(minecraftEnvPath, 'index.d.ts'),
            "Erreur lors de la création du fichier types/minecraft-env/index.d.ts de l'API Script"
        );
    }

    /**
     * Installe les dépendances npm du projet (`npm install --legacy-peer-deps`).
     */
    public static async installNpmDependencies(projectFolderPath: string): Promise<void> {
        try {
            await execAsync('npm -v');
        } catch (error) {
            throw new Error(
                'Node.js (et npm) est requis pour installer les dépendances. Installez-le depuis https://nodejs.org/',
                { cause: error }
            );
        }

        try {
            const { stderr } = await execAsync('npm install --legacy-peer-deps', { cwd: projectFolderPath });
            if (stderr) {
                console.error(stderr);
            }
        } catch (error) {
            if (error instanceof Error) {
                const stderr = 'stderr' in error && typeof error.stderr === 'string' ? error.stderr.trim() : '';
                const detail = stderr || error.message;
                throw new Error(`Erreur lors de l'installation des dépendances npm : ${detail}`, { cause: error });
            }

            throw error;
        }
    }

    private static async copyTemplateFile(
        extensionPath: string,
        templateRelativePath: string,
        destinationPath: string,
        errorContext: string
    ): Promise<void> {
        const templatePath = path.join(extensionPath, 'assets', 'templates', templateRelativePath);

        try {
            await fs.copyFile(templatePath, destinationPath);
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`${errorContext} : ${error.message}`, { cause: error });
            }

            throw error;
        }
    }
}
