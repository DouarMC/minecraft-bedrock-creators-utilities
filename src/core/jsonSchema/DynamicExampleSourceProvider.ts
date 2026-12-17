import * as JsonParser from "jsonc-parser";
import { DynamicSourceSpec } from "../../../common/types/DynamicSource";

/**
 * Contexte facultatif transmis lors de la résolution d'une source dynamique
 * (notamment l'arbre syntaxique du document JSON en cours d'édition).
 */
export interface DynamicSourceContext {
    documentRoot?: JsonParser.Node;
}

/**
 * Contrat permettant au moteur JSON Schema de résoudre des suggestions dynamiques
 * sans dépendre directement de la couche `services/`.
 */
export interface DynamicExampleSourceProvider {
    getDynamicExampleSourceValues(source: DynamicSourceSpec, context?: DynamicSourceContext): Promise<string[]>;
}
