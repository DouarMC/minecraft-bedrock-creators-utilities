import { DynamicExamplesSourceKey } from "../../../minecraftSchemas/shared/schemaEnums";

/**
 * Contrat permettant au moteur JSON Schema de résoudre des suggestions dynamiques
 * sans dépendre directement de la couche `services/`.
 */
export interface DynamicExampleSourceProvider {
    getDynamicExampleSourceValues(key: DynamicExamplesSourceKey | DynamicExamplesSourceKey[] | Object): Promise<string[]>;
}
