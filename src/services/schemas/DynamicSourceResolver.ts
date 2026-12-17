import { DynamicExamplesSourceKey } from "../../../minecraftSchemas/shared/schemaEnums";
import { DynamicExampleSourceProvider } from "../../core/jsonSchema/DynamicExampleSourceProvider";
import { MinecraftGame } from "../../core/minecraft/models/games/MinecraftGame";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { MinecraftFileResolverService } from "../minecraft/MinecraftFileResolverService";
import { MinecraftGameManager } from "../minecraft/MinecraftGameManager";
import { RemoteDataService } from "../network/RemoteDataService";
import { MinecraftProjectManager } from "../projects/MinecraftProjectManager";
import { DynamicBehaviorPackExtractor } from "./DynamicBehaviorPackExtractor";
import { DynamicResourcePackExtractor } from "./DynamicResourcePackExtractor";
import { DynamicFileSource, DynamicSourceReader } from "./DynamicSourceReader";

type DynamicSourceHandler = (sources: DynamicFileSource[]) => Promise<string[]>;

/**
 * Coordonne la résolution des valeurs dynamiques (`x-dynamic-examples-source`) à partir
 * du projet courant, de l'installation Minecraft Bedrock et des identifiants vanilla.
 */
export class DynamicSourceResolver implements DynamicExampleSourceProvider {
    private readonly projectManager: MinecraftProjectManager;
    private readonly gameManager: MinecraftGameManager;
    public readonly behaviorPack: DynamicBehaviorPackExtractor;
    public readonly resourcePack: DynamicResourcePackExtractor;
    private readonly handlers: Partial<Record<DynamicExamplesSourceKey, DynamicSourceHandler>>;

    public constructor(
        projectManager: MinecraftProjectManager,
        gameManager: MinecraftGameManager,
        fileResolver: MinecraftFileResolverService,
        remoteDataService: RemoteDataService
    ) {
        this.projectManager = projectManager;
        this.gameManager = gameManager;

        const reader = new DynamicSourceReader(fileResolver, remoteDataService);
        this.behaviorPack = new DynamicBehaviorPackExtractor(reader);
        this.resourcePack = new DynamicResourcePackExtractor(reader);
        this.handlers = this.createHandlerRegistry();
    }

    /**
     * Récupère les valeurs proposées pour une ou plusieurs clés `x-dynamic-examples-source`.
     */
    public async getDynamicExampleSourceValues(
        key: DynamicExamplesSourceKey | DynamicExamplesSourceKey[] | Object
    ): Promise<string[]> {
        if (typeof key !== "string" && !Array.isArray(key)) {
            return [];
        }

        const sources = this.resolveAvailableSources();
        const keys = (typeof key === "string" ? [key] : key) as DynamicExamplesSourceKey[];
        const values: string[] = [];

        for (const sourceKey of keys) {
            const handler = this.handlers[sourceKey];
            if (handler) {
                values.push(...await handler(sources));
            }
        }

        return Array.from(new Set(values));
    }

    private resolveAvailableSources(): DynamicFileSource[] {
        const sources: DynamicFileSource[] = [];
        const project = this.projectManager.findProject();
        const game = project ? this.gameManager.findGameForProject(project) : undefined;

        if (game) {
            sources.push(game);
        }
        if (project) {
            sources.push(project);
        }

        return sources;
    }

    private createHandlerRegistry(): Partial<Record<DynamicExamplesSourceKey, DynamicSourceHandler>> {
        const onlyGame = (sources: DynamicFileSource[]) => sources.filter(source => source instanceof MinecraftGame);
        const onlyProject = (sources: DynamicFileSource[]) => sources.filter(source => source instanceof MinecraftProject);

        return {
            aim_assist_category_ids: s => this.behaviorPack.getAimAssistCategoryIds(s),
            aim_assist_preset_ids: s => this.behaviorPack.getAimAssistPresetIds(s),
            atmosphere_settings_ids: s => this.resourcePack.getAtmosphereSettingsIds(s),
            behavior_animation_controller_ids: s => this.behaviorPack.getBehaviorAnimationControllerIds(s),
            behavior_animation_ids: s => this.behaviorPack.getBehaviorAnimationIds(s),
            biome_ids: s => this.behaviorPack.getBiomeIds(s),
            biome_tags: s => this.behaviorPack.getBiomeTags(s),
            block_culling_rules_ids: s => this.resourcePack.getBlockCullingRulesIds(s),
            block_ids: s => this.behaviorPack.getBlockIds(s),
            block_sound_references: s => this.resourcePack.getBlockSoundReferences(s),
            block_tags: () => this.behaviorPack.getBlockTags(),
            block_texture_references: s => this.resourcePack.getBlockTextureReferences(s),
            camera_preset_ids: s => this.behaviorPack.getCameraPresetIds(s),
            color_grading_settings_ids: s => this.resourcePack.getColorGradingSettingsIds(s),
            cooldown_category_ids: s => this.behaviorPack.getCooldownCategoryIds(s),
            crafting_recipe_tags: s => this.behaviorPack.getCraftingRecipeTags(s),
            culling_layer_ids: s => this.behaviorPack.getCullingLayerIds(s),
            cubemap_settings_ids: s => this.resourcePack.getCubemapSettingsIds(s),
            data_driven_aim_assist_category_ids: s => this.behaviorPack.getAimAssistCategoryIds(onlyProject(s)),
            data_driven_aim_assist_preset_ids: s => this.behaviorPack.getAimAssistPresetIds(onlyGame(s)),
            data_driven_atmosphere_settings_ids: s => this.resourcePack.getAtmosphereSettingsIds(onlyGame(s)),
            data_driven_attachable_ids: s => this.resourcePack.getAttachableIds(onlyGame(s)),
            data_driven_base_block_sound_references: s => this.resourcePack.getBaseBlockSoundReferences(onlyGame(s)),
            data_driven_biome_ids: s => this.behaviorPack.getBiomeIds(onlyGame(s)),
            data_driven_block_entity_ids: () => this.behaviorPack.getDataDrivenBlockEntityIds(),
            data_driven_block_texture_references: s => this.resourcePack.getBlockTextureReferences(onlyGame(s)),
            data_driven_camera_preset_ids: s => this.behaviorPack.getCameraPresetIds(onlyGame(s)),
            data_driven_color_grading_settings_ids: s => this.resourcePack.getColorGradingSettingsIds(onlyGame(s)),
            data_driven_dimension_ids: () => this.behaviorPack.getDimensionIds(),
            data_driven_entity_ids: s => this.behaviorPack.getEntityIds(onlyGame(s)),
            data_driven_feature_ids: s => this.behaviorPack.getFeatureIds(onlyGame(s)),
            data_driven_feature_rules_ids: s => this.behaviorPack.getFeatureRulesIds(onlyGame(s)),
            data_driven_fog_ids: s => this.resourcePack.getFogIds(onlyGame(s)),
            data_driven_individual_event_sound_references: s => this.resourcePack.getIndividualEventSoundReferences(onlyGame(s)),
            data_driven_individual_named_sound_references: s => this.resourcePack.getIndividualNamedSoundReferences(onlyGame(s)),
            data_driven_interactive_block_sound_references: s => this.resourcePack.getInteractiveBlockSoundReferences(onlyGame(s)),
            data_driven_item_ids: s => this.behaviorPack.getDataDrivenItemIds(onlyGame(s)),
            data_driven_item_texture_references: s => this.resourcePack.getItemTextureReferences(onlyGame(s)),
            data_driven_jigsaw_structure_ids: s => this.behaviorPack.getJigsawStructureIds(onlyGame(s)),
            data_driven_language_ids: s => this.resourcePack.getLanguageIds(onlyGame(s)),
            data_driven_lighting_settings_ids: s => this.resourcePack.getLightingSettingsIds(onlyGame(s)),
            data_driven_model_ids: s => this.resourcePack.getModelIds(onlyGame(s)),
            data_driven_music_references: s => this.resourcePack.getMusicReferences(onlyGame(s)),
            data_driven_particle_effect_ids: s => this.resourcePack.getParticleEffectIds(onlyGame(s)),
            data_driven_processor_ids: s => this.behaviorPack.getProcessorIds(onlyGame(s)),
            data_driven_recipe_ids: s => this.behaviorPack.getRecipeIds(onlyGame(s)),
            data_driven_render_controller_ids: s => this.resourcePack.getRenderControllerIds(onlyGame(s)),
            data_driven_resource_animation_controller_ids: s => this.resourcePack.getResourceAnimationControllerIds(onlyGame(s)),
            data_driven_resource_animation_ids: s => this.resourcePack.getResourceAnimationIds(onlyGame(s)),
            data_driven_sound_references: s => this.resourcePack.getSoundReferences(onlyGame(s)),
            data_driven_spawn_rules_ids: s => this.behaviorPack.getSpawnRulesIds(onlyGame(s)),
            data_driven_structure_set_ids: s => this.behaviorPack.getStructureSetIds(onlyGame(s)),
            data_driven_template_pool_ids: s => this.behaviorPack.getTemplatePoolIds(onlyGame(s)),
            data_driven_water_settings_ids: s => this.resourcePack.getWaterSettingsIds(onlyGame(s)),
            effect_ids: () => this.behaviorPack.getEffectIds(),
            entity_family_ids: s => this.behaviorPack.getEntityFamilyIds(s),
            entity_ids: s => this.behaviorPack.getEntityIds(s),
            feature_ids: s => this.behaviorPack.getFeatureIds(s),
            fog_ids: s => this.resourcePack.getFogIds(s),
            inheritable_camera_preset_ids: s => this.behaviorPack.getCameraPresetIds(s),
            item_group_ids: s => this.behaviorPack.getItemGroupIds(s),
            item_ids: s => this.behaviorPack.getItemIds(s),
            item_tags: () => this.behaviorPack.getItemTags(),
            item_texture_references: s => this.resourcePack.getItemTextureReferences(s),
            language_ids: s => this.resourcePack.getLanguageIds(s),
            lighting_settings_ids: s => this.resourcePack.getLightingSettingsIds(s),
            loot_table_file_paths: s => this.behaviorPack.getLootTableFilePaths(s),
            mcfunction_file_paths_without_extension: s => this.behaviorPack.getMcfunctionFilePathsWithoutExtension(s),
            model_ids: s => this.resourcePack.getModelIds(s),
            music_references: s => this.resourcePack.getMusicReferences(s),
            old_format_item_ids: s => this.behaviorPack.getOldFormatItemIds(s),
            particle_effect_ids: s => this.resourcePack.getParticleEffectIds(s),
            processor_ids: s => this.behaviorPack.getProcessorIds(s),
            project_texture_file_paths: s => this.resourcePack.getProjectTextureFilePaths(s),
            project_ui_file_paths: s => this.resourcePack.getProjectUiFilePaths(s),
            render_controller_ids: s => this.resourcePack.getRenderControllerIds(s),
            resource_animation_controller_ids: s => this.resourcePack.getResourceAnimationControllerIds(s),
            resource_animation_ids: s => this.resourcePack.getResourceAnimationIds(s),
            sound_file_paths_without_extension: s => this.resourcePack.getSoundFilePathsWithoutExtension(s),
            sound_references: s => this.resourcePack.getSoundReferences(s),
            template_pool_ids: s => this.behaviorPack.getTemplatePoolIds(s),
            texture_file_paths: s => this.resourcePack.getTextureFilePaths(s),
            trading_file_paths: s => this.behaviorPack.getTradingFilePaths(s),
            vanilla_biome_ids_without_namespace: s => this.behaviorPack.getVanillaBiomeIdsWithoutNamespace(s),
            vanilla_block_ids_without_namespace: s => this.behaviorPack.getVanillaBlockIdsWithoutNamespace(s),
            vanilla_enchantment_ids: () => this.behaviorPack.getEnchantmentIds(),
            vanilla_entity_ids_without_namespace: s => this.behaviorPack.getVanillaEntityIdsWithoutNamespace(s),
            vanilla_item_group_ids_without_namespace: s => this.behaviorPack.getVanillaItemGroupIdsWithoutNamespace(s),
            vanilla_ui_global_variables: s => this.resourcePack.getVanillaUiGlobalVariables(s),
            voxel_shape_ids: s => this.behaviorPack.getVoxelShapeIds(s),
            water_settings_ids: s => this.resourcePack.getWaterSettingsIds(s)
        };
    }
}
