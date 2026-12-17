import {
    DynamicCatalogKey,
    DynamicCatalogSource,
    DynamicDocumentSource,
    DynamicSourceEntry,
    DynamicSourceScope,
    DynamicSourceSpec
} from "../../../common/types/DynamicSource";
import { DynamicDocumentExtractor } from "../../core/jsonSchema/DynamicDocumentExtractor";
import { DynamicExampleSourceProvider, DynamicSourceContext } from "../../core/jsonSchema/DynamicExampleSourceProvider";
import { MinecraftGame } from "../../core/minecraft/models/games/MinecraftGame";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { MinecraftFileResolverService } from "../minecraft/MinecraftFileResolverService";
import { MinecraftGameManager } from "../minecraft/MinecraftGameManager";
import { RemoteDataService } from "../network/RemoteDataService";
import { MinecraftProjectManager } from "../projects/MinecraftProjectManager";
import { DynamicBehaviorPackExtractor } from "./DynamicBehaviorPackExtractor";
import { DynamicResourcePackExtractor } from "./DynamicResourcePackExtractor";
import { DynamicFileSource, DynamicSourceReader } from "./DynamicSourceReader";

type DynamicCatalogHandler = (sources: DynamicFileSource[], includeVanillaBuiltins: boolean) => Promise<string[]>;

/**
 * Coordonne la résolution des valeurs dynamiques (`x-dynamic-source`) à partir
 * du projet courant, de l'installation Minecraft Bedrock, des identifiants vanilla
 * et du document JSON en cours d'édition.
 */
export class DynamicSourceResolver implements DynamicExampleSourceProvider {
    private readonly projectManager: MinecraftProjectManager;
    private readonly gameManager: MinecraftGameManager;
    public readonly behaviorPack: DynamicBehaviorPackExtractor;
    public readonly resourcePack: DynamicResourcePackExtractor;
    private readonly handlers: Record<DynamicCatalogKey, DynamicCatalogHandler>;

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
     * Récupère les valeurs proposées pour une ou plusieurs sources `x-dynamic-source`.
     */
    public async getDynamicExampleSourceValues(
        spec: DynamicSourceSpec,
        context?: DynamicSourceContext
    ): Promise<string[]> {
        const entries: DynamicSourceEntry[] = Array.isArray(spec) ? spec : [spec];
        const allSources = this.resolveAvailableSources();
        const values: string[] = [];

        for (const entry of entries) {
            if (typeof entry === "string") {
                values.push(...await this.resolveCatalogSource({ source: entry }, allSources));
            } else if (this.isDocumentSource(entry)) {
                values.push(...DynamicDocumentExtractor.extract(
                    context?.documentRoot,
                    entry.document,
                    entry.extract ?? "keys"
                ));
            } else if (this.isCatalogSource(entry)) {
                values.push(...await this.resolveCatalogSource(entry, allSources));
            }
        }

        return Array.from(new Set(values));
    }

    private async resolveCatalogSource(
        entry: DynamicCatalogSource,
        allSources: DynamicFileSource[]
    ): Promise<string[]> {
        const handler = this.handlers[entry.source];
        if (!handler) {
            return [];
        }

        const scope: DynamicSourceScope = entry.scope ?? "all";
        const scopedSources = this.filterSourcesByScope(allSources, scope);
        const includeVanillaBuiltins = scope === "all" || scope === "vanilla";

        const rawValues = await handler(scopedSources, includeVanillaBuiltins);
        return entry.stripNamespace ? this.stripMinecraftNamespace(rawValues) : rawValues;
    }

    private filterSourcesByScope(sources: DynamicFileSource[], scope: DynamicSourceScope): DynamicFileSource[] {
        switch (scope) {
            case "game":
            case "vanilla":
                return sources.filter(source => source instanceof MinecraftGame);
            case "project":
                return sources.filter(source => source instanceof MinecraftProject);
            case "all":
            default:
                return sources;
        }
    }

    private stripMinecraftNamespace(ids: string[]): string[] {
        return ids
            .filter(id => id.startsWith("minecraft:"))
            .map(id => id.slice("minecraft:".length));
    }

    private isDocumentSource(entry: DynamicSourceEntry): entry is DynamicDocumentSource {
        return typeof entry === "object" && entry !== null && "document" in entry && typeof entry.document === "string";
    }

    private isCatalogSource(entry: DynamicSourceEntry): entry is DynamicCatalogSource {
        return typeof entry === "object" && entry !== null && "source" in entry && typeof entry.source === "string";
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

    private createHandlerRegistry(): Record<DynamicCatalogKey, DynamicCatalogHandler> {
        return {
            // Identifiants (IDs)
            aim_assist_category_ids: (s) => this.behaviorPack.getAimAssistCategoryIds(s),
            aim_assist_preset_ids: (s) => this.behaviorPack.getAimAssistPresetIds(s),
            atmosphere_settings_ids: (s) => this.resourcePack.getAtmosphereSettingsIds(s),
            attachable_ids: (s) => this.resourcePack.getAttachableIds(s),
            behavior_animation_controller_ids: (s) => this.behaviorPack.getBehaviorAnimationControllerIds(s),
            behavior_animation_ids: (s) => this.behaviorPack.getBehaviorAnimationIds(s),
            biome_ids: (s) => this.behaviorPack.getBiomeIds(s),
            block_culling_rules_ids: (s) => this.resourcePack.getBlockCullingRulesIds(s),
            block_entity_ids: () => this.behaviorPack.getDataDrivenBlockEntityIds(),
            block_ids: (s, v) => this.behaviorPack.getBlockIds(s, v),
            camera_preset_ids: (s) => this.behaviorPack.getCameraPresetIds(s),
            color_grading_settings_ids: (s) => this.resourcePack.getColorGradingSettingsIds(s),
            cooldown_category_ids: (s, v) => this.behaviorPack.getCooldownCategoryIds(s, v),
            cubemap_settings_ids: (s) => this.resourcePack.getCubemapSettingsIds(s),
            culling_layer_ids: (s, v) => this.behaviorPack.getCullingLayerIds(s, v),
            dimension_ids: () => this.behaviorPack.getDimensionIds(),
            effect_ids: () => this.behaviorPack.getEffectIds(),
            enchantment_ids: () => this.behaviorPack.getEnchantmentIds(),
            entity_family_ids: (s) => this.behaviorPack.getEntityFamilyIds(s),
            entity_ids: (s, v) => this.behaviorPack.getEntityIds(s, v),
            feature_ids: (s) => this.behaviorPack.getFeatureIds(s),
            feature_rules_ids: (s) => this.behaviorPack.getFeatureRulesIds(s),
            fog_ids: (s) => this.resourcePack.getFogIds(s),
            item_group_ids: (s) => this.behaviorPack.getItemGroupIds(s),
            item_ids: (s, v) => this.behaviorPack.getItemIds(s, v),
            jigsaw_structure_ids: (s) => this.behaviorPack.getJigsawStructureIds(s),
            language_ids: (s) => this.resourcePack.getLanguageIds(s),
            lighting_settings_ids: (s) => this.resourcePack.getLightingSettingsIds(s),
            model_ids: (s, v) => this.resourcePack.getModelIds(s, v),
            old_format_item_ids: (s) => this.behaviorPack.getOldFormatItemIds(s),
            particle_effect_ids: (s) => this.resourcePack.getParticleEffectIds(s),
            processor_ids: (s) => this.behaviorPack.getProcessorIds(s),
            recipe_ids: (s) => this.behaviorPack.getRecipeIds(s),
            render_controller_ids: (s) => this.resourcePack.getRenderControllerIds(s),
            resource_animation_controller_ids: (s) => this.resourcePack.getResourceAnimationControllerIds(s),
            resource_animation_ids: (s) => this.resourcePack.getResourceAnimationIds(s),
            spawn_rules_ids: (s) => this.behaviorPack.getSpawnRulesIds(s),
            structure_set_ids: (s) => this.behaviorPack.getStructureSetIds(s),
            template_pool_ids: (s) => this.behaviorPack.getTemplatePoolIds(s),
            voxel_shape_ids: (s, v) => this.behaviorPack.getVoxelShapeIds(s, v),
            water_settings_ids: (s) => this.resourcePack.getWaterSettingsIds(s),

            // Tags
            biome_tags: (s) => this.behaviorPack.getBiomeTags(s),
            block_tags: () => this.behaviorPack.getBlockTags(),
            crafting_recipe_tags: (s) => this.behaviorPack.getCraftingRecipeTags(s),
            item_tags: () => this.behaviorPack.getItemTags(),

            // Références & variables
            base_block_sound_references: (s) => this.resourcePack.getBaseBlockSoundReferences(s),
            block_sound_references: (s) => this.resourcePack.getBlockSoundReferences(s),
            block_texture_references: (s) => this.resourcePack.getBlockTextureReferences(s),
            individual_event_sound_references: (s) => this.resourcePack.getIndividualEventSoundReferences(s),
            individual_named_sound_references: (s) => this.resourcePack.getIndividualNamedSoundReferences(s),
            interactive_block_sound_references: (s) => this.resourcePack.getInteractiveBlockSoundReferences(s),
            item_texture_references: (s) => this.resourcePack.getItemTextureReferences(s),
            music_references: (s) => this.resourcePack.getMusicReferences(s),
            sound_references: (s) => this.resourcePack.getSoundReferences(s),
            ui_global_variables: (s) => this.resourcePack.getUiGlobalVariables(s),

            // Chemins de fichiers
            loot_table_paths: (s) => this.behaviorPack.getLootTableFilePaths(s),
            mcfunction_paths: (s) => this.behaviorPack.getMcfunctionFilePathsWithoutExtension(s),
            sound_paths: (s) => this.resourcePack.getSoundFilePathsWithoutExtension(s),
            texture_paths: (s) => this.resourcePack.getTextureFilePaths(s),
            trading_paths: (s) => this.behaviorPack.getTradingFilePaths(s),
            ui_paths: (s) => this.resourcePack.getUiFilePaths(s)
        };
    }
}
