import { MinecraftJsonSchema } from "../../common/types/MinecraftJsonSchema";
import { schemaEnums } from "./schemaEnums";

interface FilterBranchOptions {
    tests: string[];
    valueSchema: MinecraftJsonSchema;
    requireValue?: boolean;
    domainSchema?: MinecraftJsonSchema;
}

/**
 * Construit le schéma JSON récursif des filtres Minecraft Bedrock (`minecraft_filter`).
 */
export class MinecraftFilterSchema {
    private static readonly SUBJECT_SCHEMA: MinecraftJsonSchema = {
        type: "string",
        default: "self",
        description: "Le sujet du test",
        enum: ["block", "damager", "other", "parent", "player", "self", "target"]
    };

    private static readonly OPERATOR_SCHEMA: MinecraftJsonSchema = {
        type: "string",
        default: "==",
        description: "L'opérateur de comparaison",
        enum: ["!=", "<", "<=", "<>", "=", "==", ">", ">=", "equals", "not"]
    };

    private static readonly GENERIC_DOMAIN_SCHEMA: MinecraftJsonSchema = {
        description: "Le domaine.",
        type: "string"
    };

    private static readonly EQUIPMENT_SLOTS_ALL: string[] = [
        "any", "armor", "body", "feet", "hand", "head", "inventory", "leg", "main_hand", "torso"
    ];

    private static readonly EQUIPMENT_DOMAIN_ALL: MinecraftJsonSchema = {
        description: "Le domaine de l'équipement (hand, head, torso, leg, feet, armor, body)",
        type: "string",
        enum: MinecraftFilterSchema.EQUIPMENT_SLOTS_ALL
    };

    /**
     * Génère la définition complète `minecraft_filter` à injecter dans `definitions`.
     */
    public static build(): MinecraftJsonSchema {
        return {
            oneOf: [
                // --- Filtres numériques entiers ---
                this.createBranch({
                    tests: [
                        "actor_health", "inactivity_timer", "is_altitude", "is_mark_variant",
                        "is_skin_id", "is_variant", "random_chance", "redstone_strength_at_position", "rider_count"
                    ],
                    valueSchema: { type: "integer" }
                }),
                this.createBranch({
                    tests: ["hourly_clock_time"],
                    valueSchema: { type: "integer", minimum: 0, maximum: 24000 }
                }),
                this.createBranch({
                    tests: ["light_level"],
                    valueSchema: { type: "integer", minimum: 0, maximum: 16 }
                }),
                this.createBranch({
                    tests: ["moon_phase"],
                    valueSchema: { type: "integer", minimum: 0, maximum: 7 }
                }),
                this.createBranch({
                    tests: ["int_property"],
                    valueSchema: { type: "integer" },
                    domainSchema: this.GENERIC_DOMAIN_SCHEMA
                }),

                // --- Filtres numériques flottants ---
                this.createBranch({
                    tests: [
                        "clock_time", "distance_to_nearest_player", "home_distance",
                        "owner_distance", "target_distance", "y_rotation",
                        "speed", "horizontal_speed", "vertical_speed"
                    ],
                    valueSchema: { type: "number" }
                }),
                this.createBranch({
                    tests: ["is_brightness", "is_temperature_value", "moon_intensity"],
                    valueSchema: { type: "number", minimum: 0, maximum: 1 }
                }),
                this.createBranch({
                    tests: ["float_property"],
                    valueSchema: { type: "number" },
                    domainSchema: this.GENERIC_DOMAIN_SCHEMA
                }),

                // --- Filtres booléens ---
                this.createBranch({
                    tests: [
                        "has_container_open", "has_nametag", "has_ranged_weapon", "has_silk_touch", "has_target",
                        "has_trade_supply", "in_caravan", "in_clouds", "in_contact_with_water", "in_lava",
                        "in_nether", "in_overworld", "in_water", "in_water_or_rain", "is_avoiding_mobs",
                        "is_baby", "is_bound_to_creaking_heart", "is_climbing", "is_daytime", "is_humid",
                        "is_immobile", "is_in_same_vehicle", "is_in_village", "is_leashed", "is_leashed_to",
                        "is_missing_health", "is_moving", "is_navigating", "is_owner", "is_panicking",
                        "is_persistent", "is_raider", "is_riding", "is_riding_self", "is_sitting",
                        "is_sleeping", "is_sneak_held", "is_sneaking", "is_snow_covered", "is_sprinting",
                        "is_tamed", "is_target", "is_underground", "is_underwater", "is_visible",
                        "is_waterlogged", "on_fire", "on_ground", "on_hot_block", "on_ladder",
                        "surface_mob", "taking_fire_damage", "trusts", "was_last_hurt_by"
                    ],
                    valueSchema: { type: "boolean" },
                    requireValue: false
                }),
                this.createBranch({
                    tests: ["bool_property"],
                    valueSchema: { type: "boolean" },
                    requireValue: false,
                    domainSchema: this.GENERIC_DOMAIN_SCHEMA
                }),
                this.createBranch({
                    tests: ["is_game_rule"],
                    valueSchema: { type: "boolean" },
                    domainSchema: this.GENERIC_DOMAIN_SCHEMA
                }),
                this.createBranch({
                    tests: ["has_same_equipment_in_slot_as"],
                    valueSchema: { type: "boolean" },
                    domainSchema: {
                        description: "Le domaine de l'équipement (hand, head, torso, leg, feet, armor, body)",
                        type: "string",
                        enum: ["main_hand", "head", "torso", "leg", "feet", "body"]
                    }
                }),

                // --- Filtres chaînes / enums / sources dynamiques ---
                this.createBranch({
                    tests: ["all_slots_empty", "any_slot_empty"],
                    valueSchema: { type: "string", enum: this.EQUIPMENT_SLOTS_ALL },
                    requireValue: false
                }),
                this.createBranch({
                    tests: ["enum_property"],
                    valueSchema: { type: "string" },
                    domainSchema: this.GENERIC_DOMAIN_SCHEMA
                }),
                this.createBranch({
                    tests: ["has_ability"],
                    valueSchema: {
                        type: "string",
                        enum: [
                            "flySpeed", "flying", "instabuild", "invulnerable", "lightning",
                            "mayfly", "mute", "noclip", "verticalFlySpeed", "walkSpeed", "worldbuilder"
                        ]
                    }
                }),
                this.createBranch({
                    tests: ["has_biome_tag", "biome_has_tag"],
                    valueSchema: { type: "string", "x-dynamic-source": "biome_tags" }
                }),
                this.createBranch({
                    tests: [
                        "has_component", "has_item_with_component", "has_property", "has_tag",
                        "is_controlling_passenger_family", "is_family", "is_vehicle_family",
                        "weather", "weather_at_position"
                    ],
                    valueSchema: { type: "string" }
                }),
                this.createBranch({
                    tests: ["has_damage"],
                    valueSchema: { type: "string", enum: schemaEnums.entity_damage_causes }
                }),
                this.createBranch({
                    tests: ["has_damaged_equipment", "has_equipment"],
                    valueSchema: { type: "string", "x-dynamic-source": "item_ids" },
                    domainSchema: this.EQUIPMENT_DOMAIN_ALL
                }),
                this.createBranch({
                    tests: ["has_equipment_block_tag"],
                    valueSchema: { type: "string", "x-dynamic-source": "block_tags" },
                    domainSchema: this.EQUIPMENT_DOMAIN_ALL
                }),
                this.createBranch({
                    tests: ["has_equipment_tag"],
                    valueSchema: { type: "string", "x-dynamic-source": "item_tags" },
                    domainSchema: {
                        description: "Le domaine de l'équipement (hand, head, torso, leg, feet, armor, body)",
                        type: "string",
                        enum: ["any", "armor", "body", "feet", "hand", "head", "inventory", "leg", "torso"]
                    }
                }),
                this.createBranch({
                    tests: ["has_mob_effect"],
                    valueSchema: { type: "string", "x-dynamic-source": "effect_ids" },
                    requireValue: false
                }),
                this.createBranch({
                    tests: ["in_block", "is_block"],
                    valueSchema: { type: "string", "x-dynamic-source": "block_ids" },
                    requireValue: false
                }),
                this.createBranch({
                    tests: ["is_biome"],
                    valueSchema: { type: "string", "x-dynamic-source": "biome_ids" }
                }),
                this.createBranch({
                    tests: ["is_color"],
                    valueSchema: {
                        type: "string",
                        enum: [
                            "black", "blue", "brown", "cyan", "gray", "green", "light_blue", "light_green",
                            "magenta", "orange", "pink", "purple", "red", "silver", "white", "yellow"
                        ]
                    }
                }),
                this.createBranch({
                    tests: ["is_difficulty"],
                    valueSchema: { type: "string", enum: ["easy", "hard", "normal", "peaceful"] }
                }),
                this.createBranch({
                    tests: ["is_temperature_type"],
                    valueSchema: { type: "string", enum: ["cold", "mild", "ocean", "warm"] }
                }),

                // --- Opérateurs logiques (récursifs via $ref) ---
                this.createLogicalGroup("AND", "Tous les tests doivent passer"),
                this.createLogicalGroup("OR", "Au moins un test doit passer"),
                this.createLogicalGroup("NOT", "Tous les tests doivent échouer"),
                this.createLogicalGroup("all", "Alias pour AND"),
                this.createLogicalGroup("any", "Alias pour OR"),
                this.createLogicalGroup("all_of", "Alias pour AND"),
                this.createLogicalGroup("any_of", "Alias pour OR"),
                this.createLogicalGroup("none_of", "Alias pour NOT")
            ]
        };
    }

    private static createBranch(options: FilterBranchOptions): MinecraftJsonSchema {
        const required: string[] = ["test"];
        if (options.requireValue !== false) {
            required.push("value");
        }
        if (options.domainSchema) {
            required.push("domain");
        }

        const properties: Record<string, MinecraftJsonSchema> = {
            test: {
                description: "Le type de test à effectuer",
                type: "string",
                enum: options.tests
            },
            subject: this.SUBJECT_SCHEMA,
            operator: this.OPERATOR_SCHEMA,
            value: {
                description: "La valeur à comparer (type varie selon le test)",
                ...options.valueSchema
            }
        };

        if (options.domainSchema) {
            properties.domain = options.domainSchema;
        }

        return {
            type: "object",
            required,
            properties
        };
    }

    private static createLogicalGroup(key: string, description: string): MinecraftJsonSchema {
        return {
            type: "object",
            required: [key],
            properties: {
                [key]: {
                    description,
                    type: "array",
                    items: { $ref: "#/definitions/minecraft_filter" }
                }
            }
        };
    }
}
