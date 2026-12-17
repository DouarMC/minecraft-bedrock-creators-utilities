/**
 * Portée de recherche d'une source dynamique de catalogue :
 * - `all` (défaut) : jeu Minecraft + projet courant (+ identifiants vanilla intégrés)
 * - `game` : uniquement les fichiers data-driven du jeu Minecraft (ex. IDs redéfinissables)
 * - `project` : uniquement les fichiers du projet courant
 * - `vanilla` : uniquement les valeurs vanilla (intégrées + fichiers du jeu, sans le projet courant)
 */
export type DynamicSourceScope = "all" | "game" | "project" | "vanilla";

/**
 * Clés canoniques des catalogues dynamiques supportés par l'extension.
 */
export const DYNAMIC_CATALOG_KEYS = {
    // Identifiants (IDs)
    aim_assist_category_ids: "aim_assist_category_ids",
    aim_assist_preset_ids: "aim_assist_preset_ids",
    atmosphere_settings_ids: "atmosphere_settings_ids",
    attachable_ids: "attachable_ids",
    behavior_animation_controller_ids: "behavior_animation_controller_ids",
    behavior_animation_ids: "behavior_animation_ids",
    biome_ids: "biome_ids",
    block_culling_rules_ids: "block_culling_rules_ids",
    block_entity_ids: "block_entity_ids",
    block_ids: "block_ids",
    camera_preset_ids: "camera_preset_ids",
    color_grading_settings_ids: "color_grading_settings_ids",
    cooldown_category_ids: "cooldown_category_ids",
    cubemap_settings_ids: "cubemap_settings_ids",
    culling_layer_ids: "culling_layer_ids",
    dimension_ids: "dimension_ids",
    effect_ids: "effect_ids",
    enchantment_ids: "enchantment_ids",
    entity_family_ids: "entity_family_ids",
    entity_ids: "entity_ids",
    feature_ids: "feature_ids",
    feature_rules_ids: "feature_rules_ids",
    fog_ids: "fog_ids",
    item_group_ids: "item_group_ids",
    item_ids: "item_ids",
    jigsaw_structure_ids: "jigsaw_structure_ids",
    language_ids: "language_ids",
    lighting_settings_ids: "lighting_settings_ids",
    model_ids: "model_ids",
    old_format_item_ids: "old_format_item_ids",
    particle_effect_ids: "particle_effect_ids",
    processor_ids: "processor_ids",
    recipe_ids: "recipe_ids",
    render_controller_ids: "render_controller_ids",
    resource_animation_controller_ids: "resource_animation_controller_ids",
    resource_animation_ids: "resource_animation_ids",
    spawn_rules_ids: "spawn_rules_ids",
    structure_set_ids: "structure_set_ids",
    template_pool_ids: "template_pool_ids",
    voxel_shape_ids: "voxel_shape_ids",
    water_settings_ids: "water_settings_ids",

    // Tags
    biome_tags: "biome_tags",
    block_tags: "block_tags",
    crafting_recipe_tags: "crafting_recipe_tags",
    item_tags: "item_tags",

    // Références & variables
    base_block_sound_references: "base_block_sound_references",
    block_sound_references: "block_sound_references",
    block_texture_references: "block_texture_references",
    individual_event_sound_references: "individual_event_sound_references",
    individual_named_sound_references: "individual_named_sound_references",
    interactive_block_sound_references: "interactive_block_sound_references",
    item_texture_references: "item_texture_references",
    music_references: "music_references",
    sound_references: "sound_references",
    ui_global_variables: "ui_global_variables",

    // Chemins de fichiers
    loot_table_paths: "loot_table_paths",
    mcfunction_paths: "mcfunction_paths",
    sound_paths: "sound_paths",
    texture_paths: "texture_paths",
    trading_paths: "trading_paths",
    ui_paths: "ui_paths"
} as const;

export type DynamicCatalogKey = (typeof DYNAMIC_CATALOG_KEYS)[keyof typeof DYNAMIC_CATALOG_KEYS];

/**
 * Référence paramétrée vers un catalogue dynamique externe (projet / jeu / vanilla).
 */
export interface DynamicCatalogSource {
    source: DynamicCatalogKey;
    scope?: DynamicSourceScope;
    stripNamespace?: boolean;
}

/**
 * Référence vers des valeurs extraites du document JSON en cours d'édition.
 * Ex: `{ document: "minecraft:entity/events", extract: "keys" }`.
 */
export interface DynamicDocumentSource {
    document: string;
    extract?: "keys" | "values";
}

export type DynamicSourceEntry =
    | DynamicCatalogKey
    | DynamicCatalogSource
    | DynamicDocumentSource;

export type DynamicSourceSpec = DynamicSourceEntry | DynamicSourceEntry[];
