import { MinecraftGame } from "../../core/minecraft/models/games/MinecraftGame";
import { VersionResolver } from "../../core/minecraft/versioning/VersionResolver";
import { DynamicFileSource, DynamicSourceReader } from "./DynamicSourceReader";

/**
 * Extrait les valeurs dynamiques provenant des Behavior Packs et des identifiants vanilla.
 */
export class DynamicBehaviorPackExtractor {
    private static readonly FEATURE_ROOT_KEYS = [
        "minecraft:aggregate_feature",
        "minecraft:cave_carver_feature",
        "minecraft:fossil_feature",
        "minecraft:geode_feature",
        "minecraft:growing_plant_feature",
        "minecraft:multiface_feature",
        "minecraft:nether_cave_carver_feature",
        "minecraft:ore_feature",
        "minecraft:partially_exposed_blob_feature",
        "minecraft:scatter_feature",
        "minecraft:sequence_feature",
        "minecraft:single_block_feature",
        "minecraft:snap_to_surface_feature",
        "minecraft:structure_template_feature",
        "minecraft:surface_relative_threshold_feature",
        "minecraft:tree_feature",
        "minecraft:underwater_cave_carver_feature",
        "minecraft:vegetation_patch_feature",
        "minecraft:weighted_random_feature"
    ];

    private static readonly RECIPE_ROOT_KEYS = [
        "minecraft:recipe_furnace",
        "minecraft:recipe_brewing_container",
        "minecraft:recipe_brewing_mix",
        "minecraft:recipe_shaped",
        "minecraft:recipe_shapeless",
        "minecraft:recipe_smithing_transform",
        "minecraft:recipe_smithing_trim"
    ];

    private readonly reader: DynamicSourceReader;

    public constructor(reader: DynamicSourceReader) {
        this.reader = reader;
    }

    public getAimAssistCategoryIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles(
            "behavior_pack/aim_assist/categories/categories.json",
            sources,
            "aim_assist categories",
            json => {
                const categories = json?.["minecraft:aim_assist_categories"]?.categories;
                return Array.isArray(categories) ? categories.map((c: any) => c?.name) : undefined;
            }
        );
    }

    public getAimAssistPresetIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles(
            "behavior_pack/aim_assist/presets/<all>.json",
            sources,
            "aim_assist preset",
            json => json?.["minecraft:aim_assist_preset"]?.identifier
        );
    }

    public getBehaviorAnimationControllerIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "behavior_pack/animation_controllers/<all>.json",
            sources,
            "behavior animation controller",
            json => json?.animation_controllers
        );
    }

    public getBehaviorAnimationIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "behavior_pack/animations/<all>.json",
            sources,
            "behavior animation",
            json => json?.animations
        );
    }

    public getBiomeIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier("behavior_pack/biomes/<all>.json", sources, "minecraft:biome", "biome");
    }

    public getBiomeTags(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles(
            "behavior_pack/biomes/<all>.json",
            sources,
            "biome tags",
            json => json?.["minecraft:biome"]?.components?.["minecraft:tags"]?.tags
        );
    }

    public async getBlockIds(sources: DynamicFileSource[]): Promise<string[]> {
        const vanilla = (await this.reader.getVanillaIdentifiers()).VANILLA_BLOCK_IDS;
        const custom = await this.reader.extractDescriptionIdentifier("behavior_pack/blocks/<all>.json", sources, "minecraft:block", "block");
        return [...vanilla, ...custom];
    }

    public getCameraPresetIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles(
            "behavior_pack/cameras/presets/<all>.json",
            sources,
            "camera preset",
            json => json?.["minecraft:camera_preset"]?.identifier
        );
    }

    public async getCooldownCategoryIds(sources: DynamicFileSource[]): Promise<string[]> {
        const vanilla = (await this.reader.getVanillaIdentifiers()).VANILLA_COOLDOWN_CATEGORY_IDS;
        const custom = await this.reader.extractFromJsonFiles(
            "behavior_pack/items/<all>.json",
            sources,
            "cooldown category",
            json => json?.["minecraft:item"]?.components?.["minecraft:cooldown"]?.category
        );
        return [...vanilla, ...custom];
    }

    public getCraftingRecipeTags(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles("behavior_pack/recipes/<all>.json", sources, "crafting recipe tags", (json) => {
            const tags: string[] = [];
            for (const key of ["minecraft:recipe_shapeless", "minecraft:recipe_shaped"]) {
                const recipeTags = json?.[key]?.tags;
                if (Array.isArray(recipeTags)) {
                    tags.push(...recipeTags);
                }
            }
            return tags;
        });
    }

    public async getCullingLayerIds(sources: DynamicFileSource[]): Promise<string[]> {
        const vanilla = (await this.reader.getVanillaIdentifiers()).VANILLA_CULLING_LAYER_IDS;
        const custom = await this.reader.extractFromJsonFiles(
            "behavior_pack/blocks/<all>.json",
            sources,
            "culling layer",
            json => json?.["minecraft:block"]?.components?.["minecraft:geometry"]?.culling_layer
        );
        return [...vanilla, ...custom];
    }

    public getDataDrivenItemIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier("behavior_pack/items/<all>.json", sources, "minecraft:item", "item");
    }

    public async getDimensionIds(): Promise<string[]> {
        return [...(await this.reader.getVanillaIdentifiers()).VANILLA_DIMENSION_IDS];
    }

    public async getEffectIds(): Promise<string[]> {
        return [...(await this.reader.getVanillaIdentifiers()).VANILLA_EFFECT_IDS];
    }

    public async getEnchantmentIds(): Promise<string[]> {
        return [...(await this.reader.getVanillaIdentifiers()).VANILLA_ENCHANTMENT_IDS];
    }

    public getEntityFamilyIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles(
            "behavior_pack/entities/<all>.json",
            sources,
            "entity family",
            json => json?.["minecraft:entity"]?.components?.["minecraft:type_family"]?.family
        );
    }

    public async getEntityIds(sources: DynamicFileSource[]): Promise<string[]> {
        const vanilla = (await this.reader.getVanillaIdentifiers()).VANILLA_ENTITY_IDS;
        const custom = await this.reader.extractDescriptionIdentifier("behavior_pack/entities/<all>.json", sources, "minecraft:entity", "entity");
        return [...vanilla, ...custom];
    }

    public getFeatureIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles("behavior_pack/features/<all>.json", sources, "feature", (json) => {
            const ids: string[] = [];
            for (const key of DynamicBehaviorPackExtractor.FEATURE_ROOT_KEYS) {
                const id = json?.[key]?.description?.identifier;
                if (typeof id === "string") {
                    ids.push(id);
                }
            }
            return ids;
        });
    }

    public getFeatureRulesIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier("behavior_pack/feature_rules/<all>.json", sources, "minecraft:feature_rules", "feature rules");
    }

    public async getItemIds(sources: DynamicFileSource[]): Promise<string[]> {
        const vanilla = (await this.reader.getVanillaIdentifiers()).VANILLA_ITEM_IDS;
        const custom = await this.getDataDrivenItemIds(sources);
        return [...vanilla, ...custom];
    }

    public async getItemGroupIds(sources: DynamicFileSource[]): Promise<string[]> {
        const [catalogGroups, blockGroups, itemGroups] = await Promise.all([
            this.reader.extractFromJsonFiles(
                "behavior_pack/item_catalog/crafting_item_catalog.json",
                sources,
                "item group",
                (json) => {
                    const groups: string[] = [];
                    const categories = json?.["minecraft:crafting_items_catalog"]?.categories;
                    if (Array.isArray(categories)) {
                        for (const category of categories) {
                            if (Array.isArray(category?.groups)) {
                                for (const group of category.groups) {
                                    if (typeof group?.group_identifier?.name === "string") {
                                        groups.push(group.group_identifier.name);
                                    }
                                }
                            }
                        }
                    }
                    return groups;
                }
            ),
            this.reader.extractFromJsonFiles(
                "behavior_pack/blocks/<all>.json",
                sources,
                "item group",
                json => json?.["minecraft:block"]?.description?.menu_category?.group
            ),
            this.reader.extractFromJsonFiles(
                "behavior_pack/items/<all>.json",
                sources,
                "item group",
                json => json?.["minecraft:item"]?.description?.menu_category?.group
            )
        ]);

        return [...catalogGroups, ...blockGroups, ...itemGroups];
    }

    public async getItemTags(): Promise<string[]> {
        return [...(await this.reader.getVanillaIdentifiers()).VANILLA_ITEM_TAGS];
    }

    public getJigsawStructureIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "behavior_pack/worldgen/structures/<all>.json",
            sources,
            "minecraft:jigsaw_structure",
            "jigsaw structure"
        );
    }

    public getLootTableFilePaths(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractRelativePaths("behavior_pack/loot_tables/<all>.json", sources, /[\/\\](loot_tables[\/\\].+\.json)$/i);
    }

    public getMcfunctionFilePathsWithoutExtension(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractRelativePaths("behavior_pack/functions/<all>.mcfunction", sources, /[\/\\](functions[\/\\].+)\.mcfunction$/i);
    }

    public async getOldFormatItemIds(sources: DynamicFileSource[]): Promise<string[]> {
        const itemIds: string[] = [];
        const files = await this.reader.getFiles("behavior_pack/items/<all>.json", sources);

        for (const file of files) {
            try {
                const json = await this.reader.readJsonFile(file);
                const id = json?.["minecraft:item"]?.description?.identifier;
                const formatVersion = json?.format_version;
                if (typeof id !== "string" || typeof formatVersion !== "string") {
                    continue;
                }

                if (VersionResolver.compare(formatVersion, "1.16.100") >= 0) {
                    const existingIndex = itemIds.indexOf(id);
                    if (existingIndex !== -1) {
                        itemIds.splice(existingIndex, 1);
                    }
                    continue;
                }

                itemIds.push(id);
            } catch (error) {
                console.warn(`⚠️ Failed to read or parse item from ${file.toString()}:`, error);
            }
        }

        return itemIds;
    }

    public getProcessorIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "behavior_pack/worldgen/processors/<all>.json",
            sources,
            "minecraft:processor_list",
            "processor"
        );
    }

    public getRecipeIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles("behavior_pack/recipes/<all>.json", sources, "recipe", (json) => {
            const ids: string[] = [];
            for (const key of DynamicBehaviorPackExtractor.RECIPE_ROOT_KEYS) {
                const id = json?.[key]?.description?.identifier;
                if (typeof id === "string") {
                    ids.push(id);
                }
            }
            return ids;
        });
    }

    public getSpawnRulesIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier("behavior_pack/spawn_rules/<all>.json", sources, "minecraft:spawn_rules", "spawn rules");
    }

    public getStructureSetIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "behavior_pack/worldgen/structure_sets/<all>.json",
            sources,
            "minecraft:structure_set",
            "structure set"
        );
    }

    public getTemplatePoolIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "behavior_pack/worldgen/template_pools/<all>.json",
            sources,
            "minecraft:template_pool",
            "template pool"
        );
    }

    public getTradingFilePaths(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractRelativePaths("behavior_pack/trading/<all>.json", sources, /[\/\\](trading[\/\\].+\.json)$/i);
    }

    public async getVanillaBiomeIdsWithoutNamespace(sources: DynamicFileSource[]): Promise<string[]> {
        const ids = await this.getBiomeIds(sources.filter(source => source instanceof MinecraftGame));
        return this.stripMinecraftNamespace(ids);
    }

    public async getVanillaBlockIdsWithoutNamespace(sources: DynamicFileSource[]): Promise<string[]> {
        const ids = await this.getBlockIds(sources.filter(source => source instanceof MinecraftGame));
        return this.stripMinecraftNamespace(ids);
    }

    public async getVanillaEntityIdsWithoutNamespace(sources: DynamicFileSource[]): Promise<string[]> {
        const ids = await this.getEntityIds(sources.filter(source => source instanceof MinecraftGame));
        return this.stripMinecraftNamespace(ids);
    }

    public async getVanillaItemGroupIdsWithoutNamespace(sources: DynamicFileSource[]): Promise<string[]> {
        const ids = await this.getItemGroupIds(sources.filter(source => source instanceof MinecraftGame));
        return this.stripMinecraftNamespace(ids);
    }

    public async getBlockTags(): Promise<string[]> {
        return [...(await this.reader.getVanillaIdentifiers()).VANILLA_BLOCK_TAGS];
    }

    public async getDataDrivenBlockEntityIds(): Promise<string[]> {
        return ["minecraft:skull", "minecraft:bed", "minecraft:decorated_pot"];
    }

    public async getVoxelShapeIds(sources: DynamicFileSource[]): Promise<string[]> {
        const vanilla = (await this.reader.getVanillaIdentifiers()).VANILLA_VOXEL_SHAPE_IDS;
        const custom = await this.reader.extractDescriptionIdentifier(
            "behavior_pack/shapes/<all>.json",
            sources,
            "minecraft:voxel_shape",
            "voxel shape"
        );
        return [...vanilla, ...custom];
    }

    private stripMinecraftNamespace(ids: string[]): string[] {
        return ids
            .filter(id => id.startsWith("minecraft:"))
            .map(id => id.slice("minecraft:".length));
    }
}
