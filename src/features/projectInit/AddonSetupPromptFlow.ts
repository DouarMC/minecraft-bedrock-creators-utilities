import { MinecraftAddonPackType, MinecraftProduct } from "../../core/minecraft/models/MinecraftTypes";
import { AddonStructureOptions } from "../../types/addonProjectSetup";

/**
 * Raisons pour lesquelles aucune sélection requise n'a été effectuée.
 * @verified
 */
export type AddonSetupNoSelectionReason = "pack-types" | "behavior-pack-module-types";

/**
 * Résultat de la collecte des options de configuration de l'add-on.
 * @verified
 */
export type AddonSetupPromptResult =
    | { status: "cancelled" }
    | { status: "no-selection", reason: AddonSetupNoSelectionReason }
    | { status: "ready", options: AddonStructureOptions };

/**
 * Interface représentant les fonctions de rappel pour demander à l'utilisateur de sélectionner les options de configuration de l'add-on. Ces fonctions sont utilisées par la fonction collectAddonSetupOptions pour interagir avec l'utilisateur et collecter les informations nécessaires à la configuration du projet.
 * @verified
 */
export interface AddonSetupPrompts {
    /**
     * Fonction pour demander à l'utilisateur de sélectionner les types de packs (behavior pack et/ou resource pack) à inclure dans le projet. Renvoie undefined si l'utilisateur annule la sélection.
     * @verified
     */
    askAddonPackTypes(): Promise<MinecraftAddonPackType[] | undefined>;

    /**
     * Fonction pour demander à l'utilisateur de sélectionner les modules du behavior pack. Renvoie undefined si l'utilisateur annule la sélection.
     * @verified
     */
    askBehaviorPackModuleTypes(): Promise<("script" | "data")[] | undefined>;

    /**
     * Fonction pour demander à l'utilisateur de sélectionner les modules Script API à inclure dans le projet. Cette fonction doit renvoyer un objet contenant les modules Script API sélectionnés par l'utilisateur, avec leur version et leur version npm correspondante.
     * @param minecraftProduct Le produit Minecraft ciblé par le projet (Stable ou Preview). Cette information peut être utilisée pour filtrer les modules Script API disponibles en fonction de la version du produit.
     * @verified
     */
    askScriptApiModules(minecraftProduct: MinecraftProduct): Promise<AddonStructureOptions["scriptApiModules"]>;
}

/**
 * Collecte les options de configuration de l'add-on en fonction du type de projet sélectionné par l'utilisateur. Cette fonction utilise les fonctions de rappel fournies dans l'objet prompts pour demander à l'utilisateur de sélectionner les types de packs, les types de modules du behavior pack et les modules Script API.
 * @param minecraftProduct Minecraft Stable ou Preview
 * @param prompts
 * @verified
 */
export async function collectAddonSetupOptions(
    minecraftProduct: MinecraftProduct,
    prompts: AddonSetupPrompts
): Promise<AddonSetupPromptResult> {
    // Demander à l'utilisateur de sélectionner les types de packs (behavior pack et/ou resource pack)
    const packTypes = await prompts.askAddonPackTypes();
    if (packTypes === undefined) {
        return { status: "cancelled" };
    }
    if (packTypes.length === 0) {
        return { status: "no-selection", reason: "pack-types" };
    }

    // Si l'utilisateur a sélectionné un behavior pack, demander les types de modules du behavior pack (script et/ou data)
    let behaviorPackModuleTypes: ("script" | "data")[] = [];
    if (packTypes.includes("behavior_pack")) {
        const selectedModuleTypes = await prompts.askBehaviorPackModuleTypes();
        if (selectedModuleTypes === undefined) {
            return { status: "cancelled" };
        }
        if (selectedModuleTypes.length === 0) {
            return { status: "no-selection", reason: "behavior-pack-module-types" };
        }

        behaviorPackModuleTypes = selectedModuleTypes;
    }

    // Si l'utilisateur a sélectionné un behavior pack avec le type de module "script", demander les modules Script API à inclure dans le projet
    const scriptApiModules = behaviorPackModuleTypes.includes("script")
        ? await prompts.askScriptApiModules(minecraftProduct)
        : undefined;

    // Retourner les options de configuration de l'add-on collectées
    return {
        status: "ready",
        options: { packTypes, behaviorPackModuleTypes, scriptApiModules }
    };
}
