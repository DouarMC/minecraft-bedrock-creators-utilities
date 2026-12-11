import { MinecraftFileId } from "./MinecraftFileId";
import { MinecraftFileType } from "./MinecraftFileType";

/** Définitions des fichiers pris en charge dans le behavior pack. */
export const behaviorPackFileRegistry = {
    "behavior_pack/aim_assist/categories/categories.json": new MinecraftFileType({
        id: "behavior_pack/aim_assist/categories/categories.json",
        displayName: "Aim Assist Categories",
        packType: "behavior_pack",
        patterns: ["**/aim_assist/categories/categories.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/aim_assist/categories/categories.json"
    }),
    "behavior_pack/aim_assist/presets/<all>.json": new MinecraftFileType({
        id: "behavior_pack/aim_assist/presets/<all>.json",
        displayName: "Aim Assist Presets",
        packType: "behavior_pack",
        patterns: ["**/aim_assist/presets/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/aim_assist/presets/_aim_assist_preset.json"
    }),
    "behavior_pack/animation_controllers/<all>.json": new MinecraftFileType({
        id: "behavior_pack/animation_controllers/<all>.json",
        displayName: "Behavior Animation Controllers",
        packType: "behavior_pack",
        patterns: ["**/animation_controllers/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/animation_controllers/_animation_controllers.json"
    }),
    "behavior_pack/animations/<all>.json": new MinecraftFileType({
        id: "behavior_pack/animations/<all>.json",
        displayName: "Behavior Animations",
        packType: "behavior_pack",
        patterns: ["**/animations/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/animations/_animations.json"
    }),
    "behavior_pack/biomes/<all>.json": new MinecraftFileType({
        id: "behavior_pack/biomes/<all>.json",
        displayName: "Biomes Definition",
        packType: "behavior_pack",
        patterns: ["**/biomes/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/biomes/_biome.json"
    }),
    "behavior_pack/blocks/<all>.json": new MinecraftFileType({
        id: "behavior_pack/blocks/<all>.json",
        displayName: "Blocks Definition",
        packType: "behavior_pack",
        patterns: ["**/blocks/**/*.json"],
        excludePatterns: ["**/loot_tables/**/*.json"],
        schemaPath: "behavior_pack/blocks/_block.json"
    }),
    "behavior_pack/cameras/presets/<all>.json": new MinecraftFileType({
        id: "behavior_pack/cameras/presets/<all>.json",
        displayName: "Camera Presets",
        packType: "behavior_pack",
        patterns: ["**/cameras/presets/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/cameras/presets/_camera_preset.json"
    }),
    "behavior_pack/contents.json": new MinecraftFileType({
        id: "behavior_pack/contents.json",
        displayName: "Behavior Pack Contents",
        packType: "behavior_pack",
        patterns: ["contents.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/contents.json"
    }),
    "behavior_pack/dialogue/<all>.json": new MinecraftFileType({
        id: "behavior_pack/dialogue/<all>.json",
        displayName: "Dialogue",
        packType: "behavior_pack",
        patterns: ["**/dialogue/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/dialogue/_dialogue.json"
    }),
    "behavior_pack/dimensions/<all>.json": new MinecraftFileType({
        id: "behavior_pack/dimensions/<all>.json",
        displayName: "Dimensions Definition",
        packType: "behavior_pack",
        patterns: ["**/dimensions/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/dimensions/_dimension.json"
    }),
    "behavior_pack/entities/<all>.json": new MinecraftFileType({
        id: "behavior_pack/entities/<all>.json",
        displayName: "Entities Definition",
        packType: "behavior_pack",
        patterns: ["**/entities/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/entities/_entity.json"
    }),
    "behavior_pack/feature_rules/<all>.json": new MinecraftFileType({
        id: "behavior_pack/feature_rules/<all>.json",
        displayName: "Feature Rules",
        packType: "behavior_pack",
        patterns: ["**/feature_rules/*.json"],
        excludePatterns: undefined,
        searchInDefinitionsFolder: true,
        schemaPath: "behavior_pack/feature_rules/_feature_rules.json"
    }),
    "behavior_pack/features/<all>.json": new MinecraftFileType({
        id: "behavior_pack/features/<all>.json",
        displayName: "Features Definition",
        packType: "behavior_pack",
        patterns: ["**/features/*.json"],
        excludePatterns: undefined,
        searchInDefinitionsFolder: true,
        schemaPath: "behavior_pack/features/_feature.json"
    }),
    "behavior_pack/functions/<all>.mcfunction": new MinecraftFileType({
        id: "behavior_pack/functions/<all>.mcfunction",
        displayName: "Functions",
        packType: "behavior_pack",
        patterns: ["**/functions/*.mcfunction"],
        excludePatterns: undefined,
        schemaPath: undefined
    }),
    "behavior_pack/functions/tick.json": new MinecraftFileType({
        id: "behavior_pack/functions/tick.json",
        displayName: "Tick Function",
        packType: "behavior_pack",
        patterns: ["**/functions/tick.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/functions/tick.json"
    }),
    "behavior_pack/item_catalog/crafting_item_catalog.json": new MinecraftFileType({
        id: "behavior_pack/item_catalog/crafting_item_catalog.json",
        displayName: "Crafting Item Catalog",
        packType: "behavior_pack",
        patterns: ["**/item_catalog/crafting_item_catalog.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/item_catalog/crafting_item_catalog.json"
    }),
    "behavior_pack/items/<all>.json": new MinecraftFileType({
        id: "behavior_pack/items/<all>.json",
        displayName: "Items Definition",
        packType: "behavior_pack",
        patterns: ["**/items/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/items/_item.json"
    }),
    "behavior_pack/loot_tables/<all>.json": new MinecraftFileType({
        id: "behavior_pack/loot_tables/<all>.json",
        displayName: "Loot Tables",
        packType: "behavior_pack",
        patterns: ["**/loot_tables/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/loot_tables/_loot_table.json"
    }),
    "behavior_pack/manifest.json": new MinecraftFileType({
        id: "behavior_pack/manifest.json",
        displayName: "Behavior Pack Manifest",
        packType: "behavior_pack",
        patterns: ["**/manifest.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/manifest.json"
    }),
    "behavior_pack/pack_icon.png": new MinecraftFileType({
        displayName: "Behavior Pack Icon",
        id: "behavior_pack/pack_icon.png",
        packType: "behavior_pack",
        patterns: ["**/pack_icon.png"],
        excludePatterns: undefined,
        schemaPath: undefined
    }),
    "behavior_pack/recipes/<all>.json": new MinecraftFileType({
        id: "behavior_pack/recipes/<all>.json",
        displayName: "Recipes",
        packType: "behavior_pack",
        patterns: ["**/recipes/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/recipes/_recipe.json"
    }),
    "behavior_pack/shapes/<all>.json": new MinecraftFileType({
        id: "behavior_pack/shapes/<all>.json",
        displayName: "Voxel Shapes",
        packType: "behavior_pack",
        patterns: ["**/shapes/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/shapes/_voxel_shape.json"
    }),
    "behavior_pack/spawn_rules/<all>.json": new MinecraftFileType({
        id: "behavior_pack/spawn_rules/<all>.json",
        displayName: "Spawn Rules",
        packType: "behavior_pack",
        patterns: ["**/spawn_rules/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/spawn_rules/_spawn_rules.json"
    }),
    "behavior_pack/sounds/sound_definitions.json": new MinecraftFileType({
        id: "behavior_pack/sounds/sound_definitions.json",
        displayName: "Sound Definitions (Behavior Pack)",
        packType: "behavior_pack",
        patterns: ["**/sounds/sound_definitions.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/sounds/sound_definitions.json"
    }),
    "behavior_pack/structures/<all>.{mcstructure,nbt}": new MinecraftFileType({
        id: "behavior_pack/structures/<all>.{mcstructure,nbt}",
        displayName: "Structures",
        packType: "behavior_pack",
        patterns: ["**/structures/*.{mcstructure,nbt}"],
        excludePatterns: undefined,
        schemaPath: undefined
    }),
    "behavior_pack/texts/<all>.lang": new MinecraftFileType({
        id: "behavior_pack/texts/<all>.lang",
        displayName: "Language Files",
        packType: "behavior_pack",
        patterns: ["**/texts/*.lang"],
        excludePatterns: undefined,
        schemaPath: undefined
    }),
    "behavior_pack/texts/languages.json": new MinecraftFileType({
        id: "behavior_pack/texts/languages.json",
        displayName: "Languages Definition",
        packType: "behavior_pack",
        patterns: ["**/texts/languages.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/texts/languages.json"
    }),
    "behavior_pack/trading/<all>.json": new MinecraftFileType({
        id: "behavior_pack/trading/<all>.json",
        displayName: "Trading",
        packType: "behavior_pack",
        patterns: ["**/trading/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/trading/_trading.json"
    }),
    "behavior_pack/worldgen/processors/<all>.json": new MinecraftFileType({
        id: "behavior_pack/worldgen/processors/<all>.json",
        displayName: "World Generation Processors",
        packType: "behavior_pack",
        patterns: ["**/worldgen/processors/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/worldgen/processors/_processor.json"
    }),
    "behavior_pack/worldgen/structure_sets/<all>.json": new MinecraftFileType({
        id: "behavior_pack/worldgen/structure_sets/<all>.json",
        displayName: "World Generation Structure Sets",
        packType: "behavior_pack",
        patterns: ["**/worldgen/structure_sets/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/worldgen/structure_sets/_structure_set.json"
    }),
    "behavior_pack/worldgen/structures/<all>.json": new MinecraftFileType({
        id: "behavior_pack/worldgen/structures/<all>.json",
        displayName: "World Generation Structures",
        packType: "behavior_pack",
        patterns: ["**/worldgen/structures/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/worldgen/structures/_jigsaw_structure.json"
    }),
    "behavior_pack/worldgen/template_pools/<all>.json": new MinecraftFileType({
        id: "behavior_pack/worldgen/template_pools/<all>.json",
        displayName: "World Generation Template Pools",
        packType: "behavior_pack",
        patterns: ["**/worldgen/template_pools/**/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/worldgen/template_pools/_template_pool.json"
    }),
    "behavior_pack/poi/blocks/<all>.json": new MinecraftFileType({
        id: "behavior_pack/poi/blocks/<all>.json",
        displayName: "Points of Interest (POI) Blocks",
        packType: "behavior_pack",
        patterns: ["**/poi/blocks/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/poi/blocks/_poi_block.json"
    }),
    "behavior_pack/poi/tags/<all>.json": new MinecraftFileType({
        id: "behavior_pack/poi/tags/<all>.json",
        displayName: "Points of Interest (POI) Tags",
        packType: "behavior_pack",
        patterns: ["**/poi/tags/*.json"],
        excludePatterns: undefined,
        schemaPath: "behavior_pack/poi/tags/_poi_tag.json"
    })
} satisfies Partial<Record<MinecraftFileId, MinecraftFileType>>;
