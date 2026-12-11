import * as vscode from "vscode";
import { MinecraftGame } from "../../minecraft/models/games/MinecraftGame";
import { MinecraftProject } from "../../minecraft/models/projects/MinecraftProject";
import { BrArchiveUtils } from "../../minecraft/BrArchiveUtils";
import { VersionResolver } from "../../minecraft/versioning/VersionResolver";
import { DynamicSourceDataReader } from "./DynamicSourceDataReader";
/** Extrait les valeurs dynamiques du behavior pack et des données vanilla. */
export class DynamicBehaviorPackSourceHandlers extends DynamicSourceDataReader {
    public static async getAimAssistCategoryIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const aimAssistCategories: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/aim_assist/categories/categories.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const categories = json?.["minecraft:aim_assist_categories"]?.categories;
                if (Array.isArray(categories)) {
                    for (const category of categories) {
                        const id = category?.name;
                        if (typeof id === "string") {
                            aimAssistCategories.push(id);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse aim_assist categories from ${file.toString()}:`, error);
            }
        }
        return aimAssistCategories;
    }
    public static async getAimAssistPresetIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const aimAssistPresets: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/aim_assist/presets/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:aim_assist_preset"]?.identifier;
                if (typeof id === "string") {
                    aimAssistPresets.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse aim_assist preset from ${file.toString()}:`, error);
            }
        }
        return aimAssistPresets;
    }
    public static async getBehaviorAnimationControllerIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const behaviorAnimationControllerIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/animation_controllers/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const animationControllers = json?.animation_controllers;
                if (typeof animationControllers === "object") {
                    for (const key of Object.keys(animationControllers)) {
                        if (typeof animationControllers[key] === "object") {
                            behaviorAnimationControllerIds.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse behavior animation controller from ${file.toString()}:`, error);
            }
        }
        return behaviorAnimationControllerIds;
    }
    public static async getBehaviorAnimationIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const behaviorAnimationIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/animations/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const animations = json?.animations;
                if (typeof animations === "object") {
                    for (const key of Object.keys(animations)) {
                        if (typeof animations[key] === "object") {
                            behaviorAnimationIds.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse behavior animation from ${file.toString()}:`, error);
            }
        }
        return behaviorAnimationIds;
    }
    public static async getBiomeIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const biomeIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/biomes/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:biome"]?.description?.identifier;
                if (typeof id === "string") {
                    biomeIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse biome from ${file.toString()}:`, error);
            }
        }
        return biomeIds;
    }
    public static async getBiomeTags(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const biomeTags: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/biomes/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const tags = json?.["minecraft:biome"]?.components?.["minecraft:tags"]?.tags;
                if (Array.isArray(tags)) {
                    for (const tag of tags) {
                        if (typeof tag === "string") {
                            biomeTags.push(tag);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse biome tags from ${file.toString()}:`, error);
            }
        }
        return biomeTags;
    }
    public static async getBlockIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const blockIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_BLOCK_IDS];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/blocks/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:block"]?.description?.identifier;
                if (typeof id === "string") {
                    blockIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse block from ${file.toString()}:`, error);
            }
        }
        return blockIds;
    }
    public static async getCameraPresetIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const cameraPresetIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/cameras/presets/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:camera_preset"]?.identifier;
                if (typeof id === "string") {
                    cameraPresetIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse camera preset from ${file.toString()}:`, error);
            }
        }
        return cameraPresetIds;
    }
    public static async getCooldownCategoryIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const cooldownCategoryIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_COOLDOWN_CATEGORY_IDS];
        const itemsFiles = await this.getDataDrivenFilesFromSources("behavior_pack/items/<all>.json", fileSources);
        for (const file of itemsFiles) {
            try {
                const json = await this.getFileContent(file);
                const cooldownCategory = json?.["minecraft:item"]?.components?.["minecraft:cooldown"]?.category;
                if (typeof cooldownCategory === "string") {
                    cooldownCategoryIds.push(cooldownCategory);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse cooldown category from ${file.toString()}:`, error);
            }
        }
        return cooldownCategoryIds;
    }
    public static async getCraftingRecipeTags(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const craftingRecipeTags: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/recipes/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const minecraftRecipeShapeless = json?.["minecraft:recipe_shapeless"];
                const minecraftRecipeShaped = json?.["minecraft:recipe_shaped"];
                if (minecraftRecipeShapeless && Array.isArray(minecraftRecipeShapeless.tags)) {
                    for (const tag of minecraftRecipeShapeless.tags) {
                        if (typeof tag === "string") {
                            craftingRecipeTags.push(tag);
                        }
                    }
                }
                if (minecraftRecipeShaped && Array.isArray(minecraftRecipeShaped.tags)) {
                    for (const tag of minecraftRecipeShaped.tags) {
                        if (typeof tag === "string") {
                            craftingRecipeTags.push(tag);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse crafting recipe tags from ${file.toString()}:`, error);
            }
        }
        return craftingRecipeTags;
    }
    public static async getCullingLayerIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const cullingLayerIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_CULLING_LAYER_IDS];
        const blocksFiles = await this.getDataDrivenFilesFromSources("behavior_pack/blocks/<all>.json", fileSources);
        for (const file of blocksFiles) {
            try {
                const json = await this.getFileContent(file);
                const cullingLayer = json?.["minecraft:block"]?.components?.["minecraft:geometry"]?.culling_layer;
                if (typeof cullingLayer === "string") {
                    cullingLayerIds.push(cullingLayer);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse culling layer from ${file.toString()}:`, error);
            }
        }
        return cullingLayerIds;
    }
    public static async getDataDrivenItemIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const itemsIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/items/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:item"]?.description?.identifier;
                if (typeof id === "string") {
                    itemsIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse item from ${file.toString()}:`, error);
            }
        }
        return itemsIds;
    }
    public static async getDimensionIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const dimensionIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_DIMENSION_IDS];
        return dimensionIds;
    }
    public static async getEffectIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const effectIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_EFFECT_IDS];
        return effectIds;
    }
    public static async getEnchantmentIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const enchantmentIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_ENCHANTMENT_IDS];
        return enchantmentIds;
    }
    public static async getEntityFamilyIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const entityFamilyIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/entities/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const families = json?.["minecraft:entity"]?.components?.["minecraft:type_family"]?.family;
                if (Array.isArray(families)) {
                    for (const family of families) {
                        if (typeof family === "string") {
                            entityFamilyIds.push(family);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse entity family from ${file.toString()}:`, error);
            }
        }
        return entityFamilyIds;
    }
    public static async getEntityIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const entityIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_ENTITY_IDS];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/entities/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:entity"]?.description?.identifier;
                if (typeof id === "string") {
                    entityIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse entity from ${file.toString()}:`, error);
            }
        }
        return entityIds;
    }
    public static async getFeatureIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const featureIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/features/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const featureTypes = [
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
                for (const featureType of featureTypes) {
                    const feature = json?.[featureType];
                    if (feature && typeof feature === "object") {
                        const id = feature.description?.identifier;
                        if (typeof id === "string") {
                            featureIds.push(id);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse feature from ${file.toString()}:`, error);
            }
        }
        return featureIds;
    }
    public static async getFeatureRulesIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const featureRulesIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/feature_rules/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:feature_rules"]?.description?.identifier;
                if (typeof id === "string") {
                    featureRulesIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse feature rules from ${file.toString()}:`, error);
            }
        }
        return featureRulesIds;
    }
    public static async getItemIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const itemIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_ITEM_IDS];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/items/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:item"]?.description?.identifier;
                if (typeof id === "string") {
                    itemIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse item from ${file.toString()}:`, error);
            }
        }
        return itemIds;
    }
    public static async getItemGroupIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const itemGroupIds: string[] = [];
        const craftingItemCatalogFiles = await this.getDataDrivenFilesFromSources("behavior_pack/item_catalog/crafting_item_catalog.json", fileSources);
        for (const file of craftingItemCatalogFiles) {
            try {
                const json = await this.getFileContent(file);
                const categoriesProperty = json?.["minecraft:crafting_items_catalog"]?.categories;
                if (Array.isArray(categoriesProperty)) {
                    for (const category of categoriesProperty) {
                        const groupsProperty = category?.groups;
                        if (Array.isArray(groupsProperty)) {
                            for (const group of groupsProperty) {
                                const nameProperty = group?.group_identifier?.name;
                                if (typeof nameProperty === "string") {
                                    itemGroupIds.push(nameProperty);
                                }
                            }
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse item group from ${file.toString()}:`, error);
            }
        }
        const blockFiles = await this.getDataDrivenFilesFromSources("behavior_pack/blocks/<all>.json", fileSources);
        for (const file of blockFiles) {
            try {
                const json = await this.getFileContent(file);
                const itemGroupProperty = json?.["minecraft:block"]?.description?.menu_category?.group;
                if (typeof itemGroupProperty === "string") {
                    itemGroupIds.push(itemGroupProperty);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse item group from ${file.toString()}:`, error);
            }
        }
        const itemFiles = await this.getDataDrivenFilesFromSources("behavior_pack/items/<all>.json", fileSources);
        for (const file of itemFiles) {
            try {
                const json = await this.getFileContent(file);
                const itemGroupProperty = json?.["minecraft:item"]?.description?.menu_category?.group;
                if (typeof itemGroupProperty === "string") {
                    itemGroupIds.push(itemGroupProperty);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse item group from ${file.toString()}:`, error);
            }
        }
        return itemGroupIds;
    }
    public static async getItemTags(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const itemTags: string[] = (await this.getVanillaIdentifiersDist()).VANILLA_ITEM_TAGS;
        return itemTags;
    }
    public static async getJigsawStructureIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const jigsawStructureIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/worldgen/structures/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:jigsaw_structure"]?.description?.identifier;
                if (typeof id === "string") {
                    jigsawStructureIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse jigsaw structure from ${file.toString()}:`, error);
            }
        }
        return jigsawStructureIds;
    }
    public static async getLootTableFilePaths(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        function getLootTableRelativePath(uri: vscode.Uri): string | null {
            const targetPath = BrArchiveUtils.getVirtualOrFsPath(uri);
            const match = /[\/\\](loot_tables[\/\\].+\.json)$/i.exec(targetPath);
            if (!match) {
                return null;
            }
            return match[1].replace(/\\/g, '/');
        }
        const lootTableFilePaths: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/loot_tables/<all>.json", fileSources);
        for (const file of files) {
            const relativePath = getLootTableRelativePath(file);
            if (relativePath) {
                lootTableFilePaths.push(relativePath);
            }
        }
        return lootTableFilePaths;
    }
    public static async getMcfunctionFilePathsWithoutExtension(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        function getMcfunctionRelativePath(uri: vscode.Uri): string | null {
            const targetPath = BrArchiveUtils.getVirtualOrFsPath(uri);
            const match = /[\/\\](functions[\/\\].+)\.mcfunction$/i.exec(targetPath);
            if (!match) {
                return null;
            }
            // Uniformise les slashs pour être cross-platform
            return match[1].replace(/\\/g, '/');
        }
        const mcfunctionFilePaths: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/functions/<all>.mcfunction", fileSources);
        for (const file of files) {
            const relativePath = getMcfunctionRelativePath(file);
            if (relativePath) {
                mcfunctionFilePaths.push(relativePath);
            }
        }
        return mcfunctionFilePaths;
    }
    public static async getOldFormatItemIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const itemIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/items/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:item"]?.description?.identifier;
                if (typeof id === "string") {
                    const formatVersion = json?.format_version;
                    if (typeof formatVersion !== "string")
                        continue;
                    if (VersionResolver.compare(formatVersion, "1.16.100") >= 0) {
                        if (itemIds.includes(id)) {
                            itemIds.splice(itemIds.indexOf(id), 1);
                        }
                        continue;
                    }
                    itemIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse item from ${file.toString()}:`, error);
            }
        }
        return itemIds;
    }
    public static async getProcessorIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const processorIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/worldgen/processors/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:processor_list"]?.description?.identifier;
                if (typeof id === "string") {
                    processorIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse processor from ${file.toString()}:`, error);
            }
        }
        return processorIds;
    }
    public static async getRecipeIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const recipeIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/recipes/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const recipeFurnace = json?.["minecraft:recipe_furnace"];
                const recipeBrewingContainer = json?.["minecraft:recipe_brewing_container"];
                const recipeBrewingMix = json?.["minecraft:recipe_brewing_mix"];
                const recipeShaped = json?.["minecraft:recipe_shaped"];
                const recipeShapeless = json?.["minecraft:recipe_shapeless"];
                const recipeSmithingTransform = json?.["minecraft:recipe_smithing_transform"];
                const recipeSmithingTrim = json?.["minecraft:recipe_smithing_trim"];
                if (recipeFurnace && typeof recipeFurnace === "object") {
                    const id = recipeFurnace.description?.identifier;
                    if (typeof id === "string") {
                        recipeIds.push(id);
                    }
                }
                if (recipeBrewingContainer && typeof recipeBrewingContainer === "object") {
                    const id = recipeBrewingContainer.description?.identifier;
                    if (typeof id === "string") {
                        recipeIds.push(id);
                    }
                }
                if (recipeBrewingMix && typeof recipeBrewingMix === "object") {
                    const id = recipeBrewingMix.description?.identifier;
                    if (typeof id === "string") {
                        recipeIds.push(id);
                    }
                }
                if (recipeShaped && typeof recipeShaped === "object") {
                    const id = recipeShaped.description?.identifier;
                    if (typeof id === "string") {
                        recipeIds.push(id);
                    }
                }
                if (recipeShapeless && typeof recipeShapeless === "object") {
                    const id = recipeShapeless.description?.identifier;
                    if (typeof id === "string") {
                        recipeIds.push(id);
                    }
                }
                if (recipeSmithingTransform && typeof recipeSmithingTransform === "object") {
                    const id = recipeSmithingTransform.description?.identifier;
                    if (typeof id === "string") {
                        recipeIds.push(id);
                    }
                }
                if (recipeSmithingTrim && typeof recipeSmithingTrim === "object") {
                    const id = recipeSmithingTrim.description?.identifier;
                    if (typeof id === "string") {
                        recipeIds.push(id);
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse recipe from ${file.toString()}:`, error);
            }
        }
        return recipeIds;
    }
    public static async getSpawnRulesIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const spawnRuleIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/spawn_rules/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:spawn_rules"]?.description?.identifier;
                if (typeof id === "string") {
                    spawnRuleIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse spawn rules from ${file.toString()}:`, error);
            }
        }
        return spawnRuleIds;
    }
    public static async getStructureSetIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const structureSetIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/worldgen/structure_sets/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:structure_set"]?.description?.identifier;
                if (typeof id === "string") {
                    structureSetIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse structure set from ${file.toString()}:`, error);
            }
        }
        return structureSetIds;
    }
    public static async getTemplatePoolIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const templatePoolIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/worldgen/template_pools/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:template_pool"]?.description?.identifier;
                if (typeof id === "string") {
                    templatePoolIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse template pool from ${file.toString()}:`, error);
            }
        }
        return templatePoolIds;
    }
    public static async getTradingFilePaths(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        function getTradingRelativePath(uri: vscode.Uri): string | null {
            const targetPath = BrArchiveUtils.getVirtualOrFsPath(uri);
            const match = /[\/\\](trading[\/\\].+\.json)$/i.exec(targetPath);
            if (!match) {
                return null;
            }
            return match[1].replace(/\\/g, '/');
        }
        const tradingFilePaths: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("behavior_pack/trading/<all>.json", fileSources);
        for (const file of files) {
            const relativePath = getTradingRelativePath(file);
            if (relativePath) {
                tradingFilePaths.push(relativePath);
            }
        }
        return tradingFilePaths;
    }
    public static async getVanillaBiomeIdsWithoutNamespace(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const dataDrivenBiomeIds = await this.getBiomeIds(fileSources.filter(source => source instanceof MinecraftGame));
        const vanillaBiomeIdsWithoutNamespace = dataDrivenBiomeIds
            .filter(id => id.startsWith("minecraft:"))
            .map(id => id.replace("minecraft:", ""));
        return vanillaBiomeIdsWithoutNamespace;
    }
    public static async getVanillaBlockIdsWithoutNamespace(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const dataDrivenBlockIds = await this.getBlockIds(fileSources.filter(source => source instanceof MinecraftGame));
        const vanillaBlockIdsWithoutNamespace = dataDrivenBlockIds
            .filter(id => id.startsWith("minecraft:"))
            .map(id => id.replace("minecraft:", ""));
        return vanillaBlockIdsWithoutNamespace;
    }
    public static async getVanillaEntityIdsWithoutNamespace(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const dataDrivenEntityIds = await this.getEntityIds(fileSources.filter(source => source instanceof MinecraftGame));
        const vanillaEntityIdsWithoutNamespace = dataDrivenEntityIds
            .filter(id => id.startsWith("minecraft:"))
            .map(id => id.replace("minecraft:", ""));
        return vanillaEntityIdsWithoutNamespace;
    }
    public static async getVanillaItemGroupIdsWithoutNamespace(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const dataDrivenItemGroupIds = await this.getItemGroupIds(fileSources.filter(source => source instanceof MinecraftGame));
        const vanillaItemGroupIdsWithoutNamespace = dataDrivenItemGroupIds
            .filter(id => id.startsWith("minecraft:"))
            .map(id => id.replace("minecraft:", ""));
        return vanillaItemGroupIdsWithoutNamespace;
    }
    public static async getBlockTags(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const blockTags: string[] = (await this.getVanillaIdentifiersDist()).VANILLA_BLOCK_TAGS;
        return blockTags;
    }
    public static async getDataDrivenBlockEntityIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        return ["minecraft:skull", "minecraft:bed", "minecraft:decorated_pot"];
    }
    public static async getVoxelShapeIds(fileSources: (MinecraftProject | MinecraftGame)[]): Promise<string[]> {
        const voxelShapeIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_VOXEL_SHAPE_IDS];
        const voxelShapeFiles = await this.getDataDrivenFilesFromSources("behavior_pack/shapes/<all>.json", fileSources);
        for (const file of voxelShapeFiles) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:voxel_shape"]?.description?.identifier;
                if (typeof id === "string") {
                    voxelShapeIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse voxel shape from ${file.toString()}:`, error);
            }
        }
        return voxelShapeIds;
    }
}

