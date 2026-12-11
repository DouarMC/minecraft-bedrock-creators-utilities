import { MinecraftAddonPackType } from "../core/minecraft/models/MinecraftTypes";

export interface AddonScriptApiModule {
    version: string;
    npmVersion: string;
}

export type AddonScriptApiModules = Record<string, AddonScriptApiModule>;

/**
 * Options de configuration de la structure d'un projet d'add-on Minecraft. Ces options sont collectées auprès de l'utilisateur lors de l'initialisation du projet.
 * @verified
 */
export interface AddonStructureOptions {
    /**
     * Types de packs d'addons sélectionnés par l'utilisateur. Peut inclure "behavior_pack" et/ou "resource_pack".
     * @verified
     */
    packTypes: MinecraftAddonPackType[];

    /**
     * Types de modules du behavior pack sélectionnés par l'utilisateur. Peut inclure "script" et/ou "data". Si le type de pack "behavior_pack" n'est pas sélectionné, ce tableau sera vide.
     * @verified
     */
    behaviorPackModuleTypes: ("script" | "data")[];

    /**
     * Modules Script API sélectionnés par l'utilisateur, avec leurs versions et versions npm correspondantes. Si le type de module "script" n'est pas sélectionné, cette propriété sera undefined.
     * @verified
     */
    scriptApiModules?: AddonScriptApiModules;
}
