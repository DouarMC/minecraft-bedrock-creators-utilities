import { MinecraftGame } from "../../core/minecraft/models/games/MinecraftGame";
import { VersionResolver } from "../../core/minecraft/versioning/VersionResolver";
import { DynamicFileSource, DynamicSourceReader } from "./DynamicSourceReader";

/**
 * Extrait les valeurs dynamiques provenant des Resource Packs et des identifiants vanilla.
 */
export class DynamicResourcePackExtractor {
    private static readonly TEXTURE_PATH_REGEX = /[\/\\](textures[\/\\].+\.(tga|png|jpg|jpeg))$/i;

    private readonly reader: DynamicSourceReader;

    public constructor(reader: DynamicSourceReader) {
        this.reader = reader;
    }

    public getAtmosphereSettingsIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "resource_pack/atmospherics/<all>.json",
            sources,
            "minecraft:atmosphere_settings",
            "atmosphere settings"
        );
    }

    public getAttachableIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "resource_pack/attachables/<all>.json",
            sources,
            "minecraft:attachable",
            "attachable"
        );
    }

    public getBaseBlockSoundReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys("resource_pack/sounds.json", sources, "base block sound references", json => json?.block_sounds);
    }

    public getBlockCullingRulesIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "resource_pack/block_culling/<all>.json",
            sources,
            "minecraft:block_culling_rules",
            "block culling rules"
        );
    }

    public getBlockSoundReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles("resource_pack/sounds.json", sources, "block sound references", (json) => {
            const refs: string[] = [];
            for (const record of [json?.block_sounds, json?.interactive_sounds?.block_sounds]) {
                if (record && typeof record === "object") {
                    for (const key of Object.keys(record)) {
                        if (typeof record[key] === "object") {
                            refs.push(key);
                        }
                    }
                }
            }
            return refs;
        });
    }

    public getBlockTextureReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/textures/terrain_texture.json",
            sources,
            "block texture references",
            json => json?.texture_data,
            (_key, value) => typeof value === "object" && Boolean(value?.textures)
        );
    }

    public getColorGradingSettingsIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "resource_pack/color_grading/<all>.json",
            sources,
            "minecraft:color_grading_settings",
            "color grading settings"
        );
    }

    public getFogIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier("resource_pack/fogs/<all>.json", sources, "minecraft:fog_settings", "fog settings");
    }

    public getIndividualEventSoundReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/sounds.json",
            sources,
            "individual event sound references",
            json => json?.individual_event_sounds?.events
        );
    }

    public getIndividualNamedSoundReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/sounds.json",
            sources,
            "individual named sound references",
            json => json?.individual_named_sounds?.sounds
        );
    }

    public getInteractiveBlockSoundReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/sounds.json",
            sources,
            "interactive block sound references",
            json => json?.interactive_sounds?.block_sounds
        );
    }

    public getItemTextureReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/textures/item_texture.json",
            sources,
            "item texture references",
            json => json?.texture_data,
            (_key, value) => typeof value === "object" && Boolean(value?.textures)
        );
    }

    public getLanguageIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles(
            "resource_pack/texts/languages.json",
            sources,
            "language IDs",
            json => (Array.isArray(json) ? json : undefined)
        );
    }

    public getLightingSettingsIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "resource_pack/lighting/<all>.json",
            sources,
            "minecraft:lighting_settings",
            "lighting settings"
        );
    }

    public async getModelIds(sources: DynamicFileSource[]): Promise<string[]> {
        const vanilla = (await this.reader.getVanillaIdentifiers()).VANILLA_MODEL_IDS;
        const custom = await this.reader.extractFromJsonFiles("resource_pack/models/<all>.json", sources, "model", (json) => {
            const formatVersion = json?.format_version;
            if (typeof formatVersion !== "string") {
                return undefined;
            }

            if (VersionResolver.compare(formatVersion, "1.8.0") >= 0 && VersionResolver.compare(formatVersion, "1.12.0") < 0) {
                return Object.keys(json).filter(key => key.startsWith("geometry.") && typeof json[key] === "object");
            }

            if (VersionResolver.compare(formatVersion, "1.12.0") >= 0) {
                const geometries = json?.["minecraft:geometry"];
                if (Array.isArray(geometries)) {
                    return geometries
                        .map((entry: any) => entry?.description?.identifier)
                        .filter((id: unknown): id is string => typeof id === "string");
                }
            }

            return undefined;
        });

        return [...vanilla, ...custom];
    }

    public getMusicReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractFromJsonFiles("resource_pack/sounds/music_definitions.json", sources, "music references", (json) => {
            if (!json || typeof json !== "object") {
                return undefined;
            }

            const refs: string[] = [];
            for (const key of Object.keys(json)) {
                if (typeof json[key] === "object" && typeof json[key]?.event_name === "string") {
                    refs.push(json[key].event_name);
                }
            }
            return refs;
        });
    }

    public getParticleEffectIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "resource_pack/particles/<all>.json",
            sources,
            "particle_effect",
            "particle effect"
        );
    }

    public getProjectTextureFilePaths(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractRelativePaths(
            "resource_pack/textures/*.{tga,png,jpg,jpeg}",
            sources,
            DynamicResourcePackExtractor.TEXTURE_PATH_REGEX
        );
    }

    public getProjectUiFilePaths(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractRelativePaths("resource_pack/ui/<all>.json", sources, /[\/\\](ui[\/\\].+\.json)$/i);
    }

    public getRenderControllerIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/render_controllers/<all>.json",
            sources,
            "render controller",
            json => json?.render_controllers
        );
    }

    public getResourceAnimationControllerIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/animation_controllers/<all>.json",
            sources,
            "resource animation controller",
            json => json?.animation_controllers
        );
    }

    public getResourceAnimationIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/animations/<all>.json",
            sources,
            "resource animation",
            json => json?.animations
        );
    }

    public getSoundFilePathsWithoutExtension(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractRelativePaths(
            "resource_pack/sounds/*.{wav,mp3,ogg,fsb}",
            sources,
            /[\/\\](sounds[\/\\].+?)(?:\.(ogg|wav|mp3|fsb))?$/i
        );
    }

    public getSoundReferences(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/sounds/sound_definitions.json",
            sources,
            "sound references",
            json => json?.sound_definitions
        );
    }

    public getTextureFilePaths(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractRelativePaths(
            "resource_pack/textures/*.{tga,png,jpg,jpeg}",
            sources,
            DynamicResourcePackExtractor.TEXTURE_PATH_REGEX
        );
    }

    public getVanillaUiGlobalVariables(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractObjectKeys(
            "resource_pack/ui/_global_variables.json",
            sources.filter(source => source instanceof MinecraftGame),
            "vanilla UI global variables",
            json => json,
            key => key.startsWith("$")
        );
    }

    public getWaterSettingsIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "resource_pack/water/<all>.json",
            sources,
            "minecraft:water_settings",
            "water settings"
        );
    }

    public getCubemapSettingsIds(sources: DynamicFileSource[]): Promise<string[]> {
        return this.reader.extractDescriptionIdentifier(
            "resource_pack/cubemaps/<all>.json",
            sources,
            "minecraft:cubemap_settings",
            "cubemap settings"
        );
    }
}
