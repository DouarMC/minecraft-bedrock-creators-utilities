import { DynamicExamplesSourceKey } from "../../../minecraftSchemas/shared/schemaEnums";
import { MinecraftGame } from "../minecraft/models/games/MinecraftGame";
import { MinecraftGameManager } from "../../services/minecraft/MinecraftGameManager";
import { MinecraftProject } from "../minecraft/models/projects/MinecraftProject";
import { MinecraftProjectManager } from "../../services/projects/MinecraftProjectManager";
import { DynamicBehaviorPackSourceHandlers } from "./dynamicSourceHandlers/DynamicBehaviorPackSourceHandlers";
import { DynamicResourcePackSourceHandlers } from "./dynamicSourceHandlers/DynamicResourcePackSourceHandlers";
/** Coordonne les lecteurs de valeurs dynamiques utilisés par les schémas Minecraft. */
export class DynamicSourceHandlers {
    /** Récupère les valeurs proposées à partir du projet et de la version de Minecraft courants. */
    public static async getDynamicExampleSourceValues(key: DynamicExamplesSourceKey | DynamicExamplesSourceKey[] | Object): Promise<string[]> {
        const exampleValues: string[] = [];
        const minecraftProject = MinecraftProjectManager.hasProject()
            ? MinecraftProjectManager.getProject()
            : undefined;
        const minecraftGame = minecraftProject
            ? MinecraftGameManager.getMinecraftGameForProject(minecraftProject)
            : undefined;
        const fileSourcesAvailable: (MinecraftGame | MinecraftProject)[] = [];
        if (minecraftGame) {
            fileSourcesAvailable.push(minecraftGame);
        }
        if (minecraftProject) {
            fileSourcesAvailable.push(minecraftProject);
        }
        if (typeof key === "string" || Array.isArray(key)) {
            const keys = typeof key === "string" ? [key] : key;
            for (const key of keys) {
                switch (key as DynamicExamplesSourceKey) {
                    case "aim_assist_category_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getAimAssistCategoryIds(fileSourcesAvailable));
                        break;
                    case "aim_assist_preset_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getAimAssistPresetIds(fileSourcesAvailable));
                        break;
                    case "atmosphere_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getAtmosphereSettingsIds(fileSourcesAvailable));
                        break;
                    case "behavior_animation_controller_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getBehaviorAnimationControllerIds(fileSourcesAvailable));
                        break;
                    case "behavior_animation_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getBehaviorAnimationIds(fileSourcesAvailable));
                        break;
                    case "biome_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getBiomeIds(fileSourcesAvailable));
                        break;
                    case "biome_tags":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getBiomeTags(fileSourcesAvailable));
                        break;
                    case "block_culling_rules_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getBlockCullingRulesIds(fileSourcesAvailable));
                        break;
                    case "block_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getBlockIds(fileSourcesAvailable));
                        break;
                    case "block_sound_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getBlockSoundReferences(fileSourcesAvailable));
                        break;
                    case "block_tags":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getBlockTags(fileSourcesAvailable));
                        break;
                    case "block_texture_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getBlockTextureReferences(fileSourcesAvailable));
                        break;
                    case "camera_preset_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getCameraPresetIds(fileSourcesAvailable));
                        break;
                    case "color_grading_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getColorGradingSettingsIds(fileSourcesAvailable));
                        break;
                    case "cooldown_category_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getCooldownCategoryIds(fileSourcesAvailable));
                        break;
                    case "crafting_recipe_tags":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getCraftingRecipeTags(fileSourcesAvailable));
                        break;
                    case "culling_layer_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getCullingLayerIds(fileSourcesAvailable));
                        break;
                    case "cubemap_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getCubemapSettingsIds(fileSourcesAvailable));
                        break;
                    case "data_driven_aim_assist_category_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getAimAssistCategoryIds(fileSourcesAvailable.filter(source => source instanceof MinecraftProject)));
                        break;
                    case "data_driven_aim_assist_preset_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getAimAssistPresetIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_atmosphere_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getAtmosphereSettingsIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_attachable_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getAttachableIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_base_block_sound_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getBaseBlockSoundReferences(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_biome_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getBiomeIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_block_texture_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getBlockTextureReferences(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_camera_preset_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getCameraPresetIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_color_grading_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getColorGradingSettingsIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_dimension_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getDimensionIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_entity_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getEntityIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_feature_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getFeatureIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_feature_rules_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getFeatureRulesIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_fog_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getFogIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_individual_event_sound_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getIndividualEventSoundReferences(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_individual_named_sound_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getIndividualNamedSoundReferences(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_interactive_block_sound_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getInteractiveBlockSoundReferences(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_item_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getDataDrivenItemIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_item_texture_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getItemTextureReferences(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_jigsaw_structure_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getJigsawStructureIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_language_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getLanguageIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_lighting_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getLightingSettingsIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_model_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getModelIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_music_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getMusicReferences(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_particle_effect_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getParticleEffectIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_processor_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getProcessorIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_recipe_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getRecipeIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_render_controller_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getRenderControllerIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_resource_animation_controller_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getResourceAnimationControllerIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_resource_animation_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getResourceAnimationIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_sound_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getSoundReferences(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_spawn_rules_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getSpawnRulesIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_structure_set_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getStructureSetIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_template_pool_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getTemplatePoolIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "data_driven_water_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getWaterSettingsIds(fileSourcesAvailable.filter(source => source instanceof MinecraftGame)));
                        break;
                    case "effect_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getEffectIds(fileSourcesAvailable));
                        break;
                    case "entity_family_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getEntityFamilyIds(fileSourcesAvailable));
                        break;
                    case "entity_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getEntityIds(fileSourcesAvailable));
                        break;
                    case "feature_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getFeatureIds(fileSourcesAvailable));
                        break;
                    case "fog_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getFogIds(fileSourcesAvailable));
                        break;
                    case "inheritable_camera_preset_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getCameraPresetIds(fileSourcesAvailable));
                        break;
                    case "item_group_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getItemGroupIds(fileSourcesAvailable));
                        break;
                    case "item_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getItemIds(fileSourcesAvailable));
                        break;
                    case "item_tags":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getItemTags(fileSourcesAvailable));
                        break;
                    case "item_texture_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getItemTextureReferences(fileSourcesAvailable));
                        break;
                    case "language_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getLanguageIds(fileSourcesAvailable));
                        break;
                    case "lighting_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getLightingSettingsIds(fileSourcesAvailable));
                        break;
                    case "loot_table_file_paths":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getLootTableFilePaths(fileSourcesAvailable));
                        break;
                    case "mcfunction_file_paths_without_extension":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getMcfunctionFilePathsWithoutExtension(fileSourcesAvailable));
                        break;
                    case "model_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getModelIds(fileSourcesAvailable));
                        break;
                    case "music_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getMusicReferences(fileSourcesAvailable));
                        break;
                    case "old_format_item_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getOldFormatItemIds(fileSourcesAvailable));
                        break;
                    case "particle_effect_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getParticleEffectIds(fileSourcesAvailable));
                        break;
                    case "processor_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getProcessorIds(fileSourcesAvailable));
                        break;
                    case "project_texture_file_paths":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getProjectTextureFilePaths(fileSourcesAvailable));
                        break;
                    case "project_ui_file_paths":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getProjectUiFilePaths(fileSourcesAvailable));
                        break;
                    case "render_controller_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getRenderControllerIds(fileSourcesAvailable));
                        break;
                    case "resource_animation_controller_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getResourceAnimationControllerIds(fileSourcesAvailable));
                        break;
                    case "resource_animation_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getResourceAnimationIds(fileSourcesAvailable));
                        break;
                    case "sound_file_paths_without_extension":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getSoundFilePathsWithoutExtension(fileSourcesAvailable));
                        break;
                    case "sound_references":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getSoundReferences(fileSourcesAvailable));
                        break;
                    case "template_pool_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getTemplatePoolIds(fileSourcesAvailable));
                        break;
                    case "texture_file_paths":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getTextureFilePaths(fileSourcesAvailable));
                        break;
                    case "trading_file_paths":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getTradingFilePaths(fileSourcesAvailable));
                        break;
                    case "vanilla_biome_ids_without_namespace":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getVanillaBiomeIdsWithoutNamespace(fileSourcesAvailable));
                        break;
                    case "vanilla_block_ids_without_namespace":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getVanillaBlockIdsWithoutNamespace(fileSourcesAvailable));
                        break;
                    case "vanilla_enchantment_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getEnchantmentIds(fileSourcesAvailable));
                        break;
                    case "vanilla_entity_ids_without_namespace":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getVanillaEntityIdsWithoutNamespace(fileSourcesAvailable));
                        break;
                    case "vanilla_item_group_ids_without_namespace":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getVanillaItemGroupIdsWithoutNamespace(fileSourcesAvailable));
                        break;
                    case "vanilla_ui_global_variables":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getVanillaUiGlobalVariables(fileSourcesAvailable));
                        break;
                    case "voxel_shape_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getVoxelShapeIds(fileSourcesAvailable));
                        break;
                    case "water_settings_ids":
                        exampleValues.push(...await DynamicResourcePackSourceHandlers.getWaterSettingsIds(fileSourcesAvailable));
                        break;
                    case "data_driven_block_entity_ids":
                        exampleValues.push(...await DynamicBehaviorPackSourceHandlers.getDataDrivenBlockEntityIds(fileSourcesAvailable));
                        break;
                }
            }
        }

        return Array.from(new Set(exampleValues));
    }
}
