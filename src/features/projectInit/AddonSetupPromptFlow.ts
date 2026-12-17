import { MinecraftAddonPackType, MinecraftProduct } from "../../core/minecraft/models/MinecraftTypes";
import { AddonStructureOptions } from "../../core/minecraft/models/projects/AddonSetupTypes";

/**
 * Raisons pour lesquelles aucune sélection requise n'a été effectuée.
 */
export type AddonSetupNoSelectionReason = "pack-types" | "behavior-pack-module-types";

/**
 * Résultat de la collecte des options de configuration de l'add-on.
 */
export type AddonSetupPromptResult =
    | { status: "cancelled" }
    | { status: "no-selection"; reason: AddonSetupNoSelectionReason }
    | { status: "ready"; options: AddonStructureOptions };

/**
 * Interface représentant les fonctions de rappel pour demander à l'utilisateur
 * les options de configuration d'un add-on.
 */
export interface AddonSetupPrompts {
    askAddonPackTypes(): Promise<MinecraftAddonPackType[] | undefined>;
    askBehaviorPackModuleTypes(): Promise<("script" | "data")[] | undefined>;
    askScriptApiModules(minecraftProduct: MinecraftProduct): Promise<AddonStructureOptions["scriptApiModules"]>;
}

/**
 * Orchestre la séquence de prompts nécessaire pour collecter les options de création d'un add-on.
 */
export class AddonSetupPromptFlow {
    public static async collect(
        minecraftProduct: MinecraftProduct,
        prompts: AddonSetupPrompts
    ): Promise<AddonSetupPromptResult> {
        const packTypes = await prompts.askAddonPackTypes();
        if (packTypes === undefined) {
            return { status: "cancelled" };
        }
        if (packTypes.length === 0) {
            return { status: "no-selection", reason: "pack-types" };
        }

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

        const scriptApiModules = behaviorPackModuleTypes.includes("script")
            ? await prompts.askScriptApiModules(minecraftProduct)
            : undefined;

        return {
            status: "ready",
            options: { packTypes, behaviorPackModuleTypes, scriptApiModules }
        };
    }
}
