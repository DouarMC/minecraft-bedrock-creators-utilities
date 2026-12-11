import { AddonPackageJson } from '../../types/addonPackageJson';
import {
    AddonManifestVersion,
    ScriptApiBehaviorPackManifest
} from '../../types/addonManifest';

/** Vérifie qu'une valeur JSON peut être modifiée par les fonctions de l'API Script. */
export function isScriptApiBehaviorPackManifest(value: unknown): value is ScriptApiBehaviorPackManifest {
    if (!isJsonRecord(value)) {
        return false;
    }

    const modules = value.modules;
    if (modules !== undefined && (
        !Array.isArray(modules)
        || !modules.every(module => isJsonRecord(module) && typeof module.type === 'string')
    )) {
        return false;
    }

    const dependencies = value.dependencies;
    return dependencies === undefined
        || (
            Array.isArray(dependencies)
            && dependencies.every(isManifestDependency)
        );
}

/** Vérifie qu'un package.json possède des dépendances exploitables. */
export function isPackageJsonWithDependencies(
    value: unknown
): value is Record<string, unknown> & Pick<AddonPackageJson, 'dependencies'> {
    return isJsonRecord(value) && isStringRecord(value.dependencies);
}

/** Vérifie qu'une valeur JSON est un objet non nul et non tableau. */
export function isJsonRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isManifestDependency(value: unknown): boolean {
    if (!isJsonRecord(value)) {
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
        && isManifestVersion(value.version);
}

function isManifestVersion(value: unknown): value is AddonManifestVersion {
    return Array.isArray(value)
        && value.length === 3
        && value.every(component => typeof component === 'number' && Number.isInteger(component) && component >= 0);
}

function isStringRecord(value: unknown): value is Record<string, string> {
    return isJsonRecord(value) && Object.values(value).every(item => typeof item === 'string' && item.length > 0);
}
