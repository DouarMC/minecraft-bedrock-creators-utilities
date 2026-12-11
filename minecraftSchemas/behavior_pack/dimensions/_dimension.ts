import { dynamicExamplesSourceKeys } from "../../shared/schemaEnums";
import { schemaPatterns } from "../../shared/schemaPatterns";
import { MinecraftJsonSchema } from "../../../common/types/MinecraftJsonSchema";
import { VersionedSchema } from "../../../common/types/VersionedSchema";

const baseSchema: MinecraftJsonSchema = {
    description: "Ce fichier permet de définir les propriétés d'une Dimension.",
    type: "object",
    required: ["format_version", "minecraft:dimension"],
    properties: {
        format_version: {
            description: "La version du format à utiliser.",
            type: "string",
            enum: [
                "1.18.0", "1.18.10", "1.18.20", "1.18.30", "1.18.40", "1.19.0", "1.19.10", "1.19.20", "1.19.30", "1.19.40", "1.19.50", "1.19.60", "1.19.70", "1.19.80", "1.20.0", "1.20.10", "1.20.20", "1.20.30", "1.20.40", "1.20.50", "1.20.60", "1.20.70", "1.20.80", "1.21.0", "1.21.10", "1.21.20", "1.21.30", "1.21.40", "1.21.50", "1.21.60", "1.21.70", "1.21.80", "1.21.90", "1.21.100", "1.21.110", "1.21.120", "1.21.130", "1.26.0", "1.26.10", "1.26.20", "1.26.30", "1.26.40", "1.26.50", "1.26.60", "1.26.70"
            ]
        },
        "minecraft:dimension": {
            description: "Contient la définition de la Dimension.",
            type: "object",
            required: ["description", "components"],
            properties: {
                description: {
                    description: "Contient toutes les propriétés de descriptions de la Dimension.",
                    type: "object",
                    required: ["identifier"],
                    properties: {
                        identifier: {
                            description: "L'identifiant de la Dimension.",
                            type: "string",
                            pattern: schemaPatterns.identifier_with_namespace,
                            "x-dynamic-examples-source": dynamicExamplesSourceKeys.data_driven_dimension_ids
                        }
                    }
                },
                components: {
                    description: "Contient les composants de la Dimension.",
                    type: "object",
                    required: ["minecraft:generation"],
                    properties: {
                        "minecraft:dimension_bounds": {
                            description: "Définit les limites d'hauteur de la Dimension.",
                            type: "object",
                            required: ["min", "max"],
                            properties: {
                                min: {
                                    description: "La limite minimale qui doit être un multiple de 16.",
                                    type: "integer",
                                    multipleOf: 16,
                                    minimum: -512,
                                    maximum: 512
                                },
                                max: {
                                    description: "La limite maximale qui doit être un multiple de 16.",
                                    type: "integer",
                                    multipleOf: 16,
                                    minimum: -512,
                                    maximum: 512
                                }
                            }
                        },
                        "minecraft:generation": {
                            description: "Définit le type de génération de cette Dimension.",
                            type: "object",
                            required: ["generator_type"],
                            properties: {
                                generator_type: {
                                    description: "Contient le type de génération de la Dimension. Seule `void` est supportée.",
                                    type: "string",
                                    enum: [
                                        "void"
                                    ]
                                }
                            }
                        }
                    }
                }
            }
        }
    }
};

export const versionedSchema: VersionedSchema = {
    baseSchema: baseSchema,
    versionedChanges: [
        {
            version: "1.26.50",
            changes: [
                {
                    action: "add",
                    target: ["properties", "minecraft:dimension", "properties", "components", "properties", "minecraft:default_biome"],
                    value: {
                        description: "Définit le biome par défaut de la Dimension. Ne fonctionne pas avec les dimensions vanilla.",
                        type: "object",
                        properties: {
                            biome: {
                                description: "L'identifiant du biome par défaut de la Dimension.",
                                default: "minecraft:ocean",
                                type: "string",
                                pattern: schemaPatterns.identifier_with_namespace,
                                "x-dynamic-examples-source": dynamicExamplesSourceKeys.biome_ids
                            }
                        }
                    }
                },
                {
                    action: "remove",
                    target: ["properties", "minecraft:dimension", "properties", "components", "properties", "minecraft:dimension_bounds"]
                },
                {
                    action: "add",
                    target: ["properties", "minecraft:dimension", "properties", "components", "properties", "minecraft:dimension_height"],
                    value: {
                        description: "Définit la hauteur de la Dimension.",
                        type: "object",
                        required: ["height_range", "min_y"],
                        properties: {
                            height_range: {
                                description: "La plage de hauteur de la Dimension.",
                                type: "integer",
                                minimum: 16,
                                maximum: 1024,
                                multipleOf: 16
                            },
                            min_y: {
                                description: "La limite minimale de la Dimension.",
                                type: "integer",
                                minimum: -512,
                                maximum: 512,
                            }
                        }
                    }
                },
                {
                    action: "add",
                    target: ["properties", "minecraft:dimension", "properties", "components", "properties", "minecraft:clouds"],
                    value: {
                        description: "Définit la hauteur des nuages de la Dimension.",
                        type: "object",
                        required: ["height"],
                        properties: {
                            height: {
                                description: "La coordonnée Y à laquelle les nuages seront affichés dans la Dimension.",
                                default: 128,
                                type: "integer",
                                minimum: -512,
                                maximum: 512
                            }
                        }
                    }
                }
            ]
        }
    ]
};

export default versionedSchema;