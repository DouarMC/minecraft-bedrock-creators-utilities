import { MinecraftAddonPackType } from "../MinecraftTypes";

export interface AddonScriptApiModule {
    version: string;
    npmVersion: string;
}

export type AddonScriptApiModules = Record<string, AddonScriptApiModule>;

/**
 * Options de configuration de la structure d'un projet d'add-on Minecraft,
 * collectées auprès de l'utilisateur lors de l'initialisation du projet.
 */
export interface AddonStructureOptions {
    /**
     * Types de packs d'addons sélectionnés par l'utilisateur (`behavior_pack` et/ou `resource_pack`).
     */
    packTypes: MinecraftAddonPackType[];

    /**
     * Types de modules du behavior pack sélectionnés (`script` et/ou `data`).
     * Vide si `behavior_pack` n'est pas sélectionné.
     */
    behaviorPackModuleTypes: ("script" | "data")[];

    /**
     * Modules Script API sélectionnés avec leurs versions et versions npm correspondantes.
     */
    scriptApiModules?: AddonScriptApiModules;
}
