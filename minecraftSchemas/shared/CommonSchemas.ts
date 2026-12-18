import { MinecraftJsonSchema } from "../../common/types/MinecraftJsonSchema";
import { DynamicSource } from "./DynamicSource";
import { MinecraftFilterSchema } from "./MinecraftFilterSchema";

/**
 * Schémas JSON réutilisables et définitions communes partagés par les schémas Minecraft Bedrock.
 */
export class CommonSchemas {
    /**
     * Référence vers la définition récursive `#/definitions/minecraft_filter`.
     * Nécessite d'inclure `definitions: CommonSchemas.getDefinitions()` dans le schéma racine.
     */
    public static readonly minecraftFilter: MinecraftJsonSchema = {
        $ref: "#/definitions/minecraft_filter"
    };

    /**
     * Descripteur de bloc Minecraft (identifiant, états, tags Molang).
     */
    public static readonly blockDescriptor: MinecraftJsonSchema = {
        type: "object",
        properties: {
            name: {
                description: "L'identifiant du bloc.",
                type: "string",
                "x-dynamic-source": "block_ids"
            },
            states: {
                description: "Les états du bloc.",
                type: "object",
                additionalProperties: {
                    oneOf: [
                        { type: "string" },
                        { type: "integer" },
                        { type: "number" },
                        { type: "boolean" }
                    ]
                }
            },
            tags: {
                description: "Les tags du bloc.",
                type: "molang"
            }
        }
    };

    /**
     * Descripteur d'item Minecraft (identifiant, valeur data, tags Molang).
     */
    public static readonly itemDescriptor: MinecraftJsonSchema = {
        type: "object",
        properties: {
            name: {
                description: "L'identifiant de l'item.",
                type: "string",
                "x-dynamic-source": "item_ids"
            },
            data: {
                description: "La valeur aux value de l'item.",
                type: "integer"
            },
            tags: {
                description: "Les tags de l'item.",
                type: "molang"
            }
        }
    };

    /**
     * Déclencheur d'événement d'entité (avec autocomplétion automatique des événements du fichier courant).
     */
    public static readonly entityEventTrigger: MinecraftJsonSchema = {
        type: "object",
        properties: {
            event: {
                description: "L'événement à déclencher (ex: minecraft:ageable_grow_up)",
                type: "string",
                "x-dynamic-source": DynamicSource.document("minecraft:entity/events")
            },
            target: {
                description: "La cible de l'événement",
                default: "self",
                type: "string",
                enum: ["baby", "block", "damager", "other", "parent", "player", "self", "target"]
            },
            filters: CommonSchemas.minecraftFilter
        }
    };

    /**
     * Génère les `definitions` communes à injecter dans les schémas utilisant `$ref`.
     */
    public static getDefinitions(): Record<string, MinecraftJsonSchema> {
        return {
            minecraft_filter: MinecraftFilterSchema.build()
        };
    }
}
