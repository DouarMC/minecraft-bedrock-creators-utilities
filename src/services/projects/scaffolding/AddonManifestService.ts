import { randomUUID } from 'crypto';
import { MinecraftProjectMetadata } from '../../../core/minecraft/models/projects/MinecraftProjectConfig';
import { AddonScriptApiModules } from '../../../core/minecraft/models/projects/AddonSetupTypes';
import {
    AddonManifestVersion,
    AddonPackManifestDependency,
    BehaviorPackManifest,
    ResourcePackManifest,
    ScriptApiBehaviorPackManifest,
    ScriptApiManifestDependency
} from '../../../core/minecraft/models/Manifest';

/**
 * Contenu du fichier `package.json` d'un projet d'add-on Minecraft.
 */
export interface AddonPackageJson {
    name: string;
    version: string;
    description?: string;
    license?: string;
    type?: 'module' | 'commonjs';
    dependencies: Record<string, string>;
    devDependencies?: Record<string, string>;
    scripts?: Record<string, string>;
}

export interface InstalledScriptApiModule {
    moduleName: string;
    version: string;
}

/**
 * Construit, met à jour et valide les manifestes de packs d'add-on et le fichier `package.json` associé.
 */
export class AddonManifestService {
    /**
     * Crée le contenu de `package.json` pour un add-on.
     */
    public static createPackageJson(metadata: MinecraftProjectMetadata, includeScriptApi = false): AddonPackageJson {
        const packageJson: AddonPackageJson = {
            name: metadata.id,
            version: '0.0.1',
            description: `Package for ${metadata.displayName} project.`,
            license: 'MIT',
            dependencies: {},
            type: 'module'
        };

        if (includeScriptApi) {
            packageJson.devDependencies = { typescript: '^5.8.3' };
        }

        return packageJson;
    }

    /**
     * Crée le manifeste du Behavior Pack selon les types de modules demandés (`data`, `script`).
     */
    public static createBehaviorPackManifest(moduleTypes: ('script' | 'data')[]): BehaviorPackManifest {
        const behaviorManifest: BehaviorPackManifest = {
            format_version: 2,
            header: {
                name: 'pack.name',
                description: 'pack.description',
                uuid: randomUUID(),
                version: [0, 0, 1],
                min_engine_version: [1, 26, 70]
            },
            modules: []
        };

        for (const type of moduleTypes) {
            if (type === 'data') {
                behaviorManifest.modules.push({
                    type: 'data',
                    uuid: randomUUID(),
                    version: [0, 0, 1]
                });
            } else if (type === 'script') {
                const hasScriptModule = behaviorManifest.modules.some(module => module.type === 'script');
                if (!hasScriptModule) {
                    behaviorManifest.modules.push({
                        type: 'script',
                        uuid: randomUUID(),
                        version: [0, 0, 1],
                        language: 'javascript',
                        entry: 'scripts/main.js'
                    });
                }
            }
        }

        return behaviorManifest;
    }

    /**
     * Crée le manifeste du Resource Pack avec les informations de base.
     */
    public static createResourcePackManifest(): ResourcePackManifest {
        return {
            format_version: 2,
            header: {
                name: 'pack.name',
                description: 'pack.description',
                uuid: randomUUID(),
                version: [0, 0, 1],
                min_engine_version: [1, 26, 60]
            },
            modules: [
                {
                    type: 'resources',
                    uuid: randomUUID(),
                    version: [0, 0, 1]
                }
            ]
        };
    }

    /**
     * Configure les dépendances mutuelles entre le Behavior Pack et le Resource Pack, ainsi que `pack_scope`.
     */
    public static configurePackDependencies(
        behaviorManifest: BehaviorPackManifest | undefined,
        resourceManifest: ResourcePackManifest | undefined
    ): void {
        if (behaviorManifest && resourceManifest) {
            const behaviorDependencies: Array<AddonPackManifestDependency | ScriptApiManifestDependency> =
                behaviorManifest.dependencies ?? [];
            const resourceDependencies: AddonPackManifestDependency[] = resourceManifest.dependencies ?? [];

            behaviorDependencies.push({
                uuid: resourceManifest.header.uuid,
                version: resourceManifest.header.version
            });

            resourceDependencies.push({
                uuid: behaviorManifest.header.uuid,
                version: behaviorManifest.header.version
            });

            behaviorManifest.dependencies = behaviorDependencies;
            resourceManifest.dependencies = resourceDependencies;
            resourceManifest.header.pack_scope = 'world';
        } else if (resourceManifest) {
            resourceManifest.header.pack_scope = 'any';
        }
    }

    /**
     * Ajoute les modules de l'API Script au manifeste du Behavior Pack et aux dépendances de `package.json`.
     */
    public static addScriptApiModules(
        behaviorManifest: ScriptApiBehaviorPackManifest,
        packageJson: Pick<AddonPackageJson, 'dependencies'>,
        modules: AddonScriptApiModules
    ): void {
        const dependencies: Array<AddonPackManifestDependency | ScriptApiManifestDependency> =
            behaviorManifest.dependencies ?? [];
        packageJson.dependencies ??= {};

        for (const [moduleName, moduleInfo] of Object.entries(modules)) {
            const hasDependency = dependencies.some(dep => 'module_name' in dep && dep.module_name === moduleName);
            if (!hasDependency) {
                dependencies.push({
                    module_name: moduleName,
                    version: moduleInfo.version
                });
            }
            if (packageJson.dependencies[moduleName] !== moduleInfo.npmVersion) {
                packageJson.dependencies[moduleName] = moduleInfo.npmVersion;
            }
        }

        behaviorManifest.dependencies = dependencies;
    }

    /**
     * Extrait la liste des modules de l'API Script déclarés dans les dépendances d'un manifeste.
     */
    public static extractInstalledScriptApiModules(
        behaviorManifest: ScriptApiBehaviorPackManifest
    ): InstalledScriptApiModule[] {
        const dependencies = behaviorManifest.dependencies ?? [];
        const installed: InstalledScriptApiModule[] = [];

        for (const dep of dependencies) {
            if ('module_name' in dep && typeof dep.module_name === 'string' && typeof dep.version === 'string') {
                installed.push({
                    moduleName: dep.module_name,
                    version: dep.version
                });
            }
        }

        return installed;
    }

    /**
     * Met à jour les versions des modules de l'API Script existants dans le manifeste du Behavior Pack
     * ainsi que dans les dépendances de `package.json` (et ajoute ceux qui n'y figureraient pas encore).
     */
    public static updateScriptApiModules(
        behaviorManifest: ScriptApiBehaviorPackManifest,
        packageJson: Pick<AddonPackageJson, 'dependencies'>,
        modules: AddonScriptApiModules
    ): void {
        const dependencies: Array<AddonPackManifestDependency | ScriptApiManifestDependency> =
            behaviorManifest.dependencies ?? [];
        packageJson.dependencies ??= {};

        for (const [moduleName, moduleInfo] of Object.entries(modules)) {
            const existing = dependencies.find(
                (dep): dep is ScriptApiManifestDependency => 'module_name' in dep && dep.module_name === moduleName
            );
            if (existing) {
                existing.version = moduleInfo.version;
            } else {
                dependencies.push({
                    module_name: moduleName,
                    version: moduleInfo.version
                });
            }

            packageJson.dependencies[moduleName] = moduleInfo.npmVersion;
        }

        behaviorManifest.dependencies = dependencies;
    }

    /**
     * Vérifie qu'une valeur JSON peut être modifiée par les opérations de l'API Script.
     */
    public static isScriptApiBehaviorPackManifest(value: unknown): value is ScriptApiBehaviorPackManifest {
        if (!this.isJsonRecord(value)) {
            return false;
        }

        const modules = value.modules;
        if (modules !== undefined && (
            !Array.isArray(modules)
            || !modules.every(module => this.isJsonRecord(module) && typeof module.type === 'string')
        )) {
            return false;
        }

        const dependencies = value.dependencies;
        return dependencies === undefined
            || (
                Array.isArray(dependencies)
                && dependencies.every(dependency => this.isManifestDependency(dependency))
            );
    }

    /**
     * Vérifie qu'un `package.json` possède des dépendances textuelles valides.
     */
    public static isPackageJsonWithDependencies(
        value: unknown
    ): value is Record<string, unknown> & Pick<AddonPackageJson, 'dependencies'> {
        return this.isJsonRecord(value) && this.isStringRecord(value.dependencies);
    }

    /**
     * Vérifie qu'une valeur JSON est un objet non nul et non tableau.
     */
    public static isJsonRecord(value: unknown): value is Record<string, unknown> {
        return typeof value === 'object' && value !== null && !Array.isArray(value);
    }

    private static isManifestDependency(value: unknown): boolean {
        if (!this.isJsonRecord(value)) {
            return false;
        }

        if ('module_name' in value) {
            return typeof value.module_name === 'string'
                && value.module_name.length > 0
                && typeof value.version === 'string'
                && value.version.length > 0;
        }

        return typeof value.uuid === 'string'
            && value.uuid.length > 0
            && this.isManifestVersion(value.version);
    }

    private static isManifestVersion(value: unknown): value is AddonManifestVersion {
        return Array.isArray(value)
            && value.length === 3
            && value.every(component => typeof component === 'number' && Number.isInteger(component) && component >= 0);
    }

    private static isStringRecord(value: unknown): value is Record<string, string> {
        return this.isJsonRecord(value) && Object.values(value).every(item => typeof item === 'string' && item.length > 0);
    }
}
