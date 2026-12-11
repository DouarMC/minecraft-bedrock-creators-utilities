/** Version Minecraft au format tuple à trois nombres. */
export type AddonManifestVersion = [number, number, number];

/** Champs d'en-tête communs aux manifests des deux packs. */
export interface AddonPackManifestHeader {
    name: string;
    description: string;
    uuid: string;
    version: AddonManifestVersion;
    min_engine_version: AddonManifestVersion;
    pack_scope?: 'world' | 'any';
}

/** Dépendance reliant le manifest d'un pack à l'autre. */
export interface AddonPackManifestDependency {
    uuid: string;
    version: AddonManifestVersion;
}

/** Dépendance vers un module de l'API Script. */
export interface ScriptApiManifestDependency {
    module_name: string;
    version: string;
}

export type BehaviorPackModule =
    | { type: 'data'; uuid: string; version: AddonManifestVersion }
    | {
        type: 'script';
        uuid: string;
        version: AddonManifestVersion;
        language: 'javascript';
        entry: string;
    };

export interface BehaviorPackManifest {
    format_version: 2;
    header: AddonPackManifestHeader;
    modules: BehaviorPackModule[];
    dependencies?: Array<AddonPackManifestDependency | ScriptApiManifestDependency>;
}

/** Champs utilisés par l'ajout de l'API Script dans un manifeste existant. */
export interface ScriptApiBehaviorPackManifest {
    modules?: Array<{ type: string }>;
    dependencies?: Array<AddonPackManifestDependency | ScriptApiManifestDependency>;
}

export interface ResourcePackManifest {
    format_version: 2;
    header: AddonPackManifestHeader;
    modules: Array<{ type: 'resources'; uuid: string; version: AddonManifestVersion }>;
    dependencies?: AddonPackManifestDependency[];
}
