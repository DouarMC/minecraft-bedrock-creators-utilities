import { randomUUID } from 'crypto';
import { AddonPackageJson } from '../../types/addonPackageJson';
import { MinecraftProjectMetadata } from '../../types/projectConfig';
import { AddonScriptApiModules } from '../../types/addonProjectSetup';
import {
    AddonPackManifestDependency,
    BehaviorPackManifest,
    ResourcePackManifest,
    ScriptApiBehaviorPackManifest,
    ScriptApiManifestDependency
} from '../../types/addonManifest';

export class AddonManifestFactory {
    /**
     * Crée le contenu de package.json pour l'add-on en fonction des métadonnées du projet et de l'inclusion éventuelle de l'API Script.
     * @param metadata Les métadonnées du projet Minecraft, incluant l'ID, le nom d'affichage, l'auteur et le type de produit Minecraft.
     * @param includeScriptApi Indique si l'API Script doit être incluse dans le projet, ce qui ajoutera TypeScript comme dépendance de développement.
     * @verified
     */
    public static createPackageJson(metadata: MinecraftProjectMetadata, includeScriptApi = false): AddonPackageJson {
        // Commence à créer le contenu de package.json avec les informations de base du projet.
        const packageJson: AddonPackageJson = {
            name: metadata.id,
            version: '0.0.1',
            description: `Package for ${metadata.displayName} project.`,
            license: 'MIT',
            dependencies: {},
            type: 'module'
        };

        // Si l'API Script est incluse, ajoute TypeScript comme dépendance de développement.
        if (includeScriptApi) {
            packageJson.devDependencies = { typescript: '^5.8.3' };
        }

        return packageJson;
    }

    /**
     * Crée le manifeste du pack de comportement (behavior_pack) en fonction des types de modules spécifiés.
     * @param moduleTypes Un tableau de types de modules à inclure dans le manifeste, pouvant être 'script' ou 'data'.
     * @verified
     */
    public static createBehaviorPackManifest(moduleTypes: ('script' | 'data')[]): BehaviorPackManifest {
        const behaviorManifest: BehaviorPackManifest = {
            format_version: 2,
            header: {
                name: 'pack.name',
                description: 'pack.description',
                uuid: randomUUID(),
                version: [0, 0, 1],
                min_engine_version: [1, 26, 60]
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
                if (! hasScriptModule) {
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
     * Crée le manifeste du pack de ressources (resource_pack) avec les informations de base.
     * @verified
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
     * Configure les dépendances entre le pack de comportement et le pack de ressources en fonction des métadonnées fournies. Si les deux manifestes sont présents, ils seront configurés pour dépendre l'un de l'autre. Si seul le manifeste du pack de ressources est présent, il sera configuré pour être utilisable dans n'importe quel contexte.
     * @param behaviorManifest Manifeste du pack de comportement, s'il est présent.
     * @param resourceManifest Manifeste du pack de ressources, s'il est présent.
     * @verified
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
     * Ajoute les modules de l'API Script au manifeste du pack de comportement et au fichier package.json, en fonction des modules spécifiés.
     * @param behaviorManifest Manifeste du pack de comportement à modifier.
     * @param packageJson Métadonnées du package dont les dépendances seront mises à jour.
     * @param modules Modules de l'API Script, avec leurs versions manifest et npm.
     * @verified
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
}
