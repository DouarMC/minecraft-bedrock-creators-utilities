import * as vscode from "vscode";
import { MinecraftGame } from "../../minecraft/models/games/MinecraftGame";
import { MinecraftProject } from "../../minecraft/models/projects/MinecraftProject";
import { BrArchiveUtils } from "../../minecraft/BrArchiveUtils";
import { VersionResolver } from "../../minecraft/versioning/VersionResolver";
import { DynamicSourceDataReader } from "./DynamicSourceDataReader";
/** Extrait les valeurs dynamiques du resource pack et des données vanilla. */
export class DynamicResourcePackSourceHandlers extends DynamicSourceDataReader {
    public static async getAtmosphereSettingsIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const atmosphereSettingsIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/atmospherics/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:atmosphere_settings"]?.description?.identifier;
                if (typeof id === "string") {
                    atmosphereSettingsIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse atmosphere settings from ${file.toString()}:`, error);
            }
        }
        return atmosphereSettingsIds;
    }
    public static async getAttachableIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const attachableIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/attachables/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:attachable"]?.description?.identifier;
                if (typeof id === "string") {
                    attachableIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse attachable from ${file.toString()}:`, error);
            }
        }
        return attachableIds;
    }
    public static async getBaseBlockSoundReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const baseBlockSoundReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/sounds.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const blockSoundsProperty = json?.["block_sounds"];
                if (typeof blockSoundsProperty === "object") {
                    for (const key of Object.keys(blockSoundsProperty)) {
                        if (typeof blockSoundsProperty[key] === "object") {
                            baseBlockSoundReferences.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse base block sound references from ${file.toString()}:`, error);
            }
        }
        return baseBlockSoundReferences;
    }
    public static async getBlockCullingRulesIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const blockCullingRulesIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/block_culling/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:block_culling_rules"]?.description?.identifier;
                if (typeof id === "string") {
                    blockCullingRulesIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse block culling rules from ${file.toString()}:`, error);
            }
        }
        return blockCullingRulesIds;
    }
    public static async getBlockSoundReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const blockSoundReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/sounds.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const blockSoundsProperty = json?.["block_sounds"];
                if (typeof blockSoundsProperty === "object") {
                    for (const key of Object.keys(blockSoundsProperty)) {
                        if (typeof blockSoundsProperty[key] === "object") {
                            blockSoundReferences.push(key);
                        }
                    }
                }
                const interactiveBlockSoundsProperty = json?.["interactive_sounds"]?.block_sounds;
                if (typeof interactiveBlockSoundsProperty === "object") {
                    for (const key of Object.keys(interactiveBlockSoundsProperty)) {
                        if (typeof interactiveBlockSoundsProperty[key] === "object") {
                            blockSoundReferences.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse block sound references from ${file.toString()}:`, error);
            }
        }
        return blockSoundReferences;
    }
    public static async getBlockTextureReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const blockTextureReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/textures/terrain_texture.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const textureDataProperty = json?.texture_data;
                if (typeof textureDataProperty === "object") {
                    for (const key of Object.keys(textureDataProperty)) {
                        if (typeof textureDataProperty[key] === "object" && textureDataProperty[key].textures) {
                            blockTextureReferences.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse block texture references from ${file.toString()}:`, error);
            }
        }
        return blockTextureReferences;
    }
    public static async getColorGradingSettingsIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const colorGradingSettingsIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/color_grading/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:color_grading_settings"]?.description?.identifier;
                if (typeof id === "string") {
                    colorGradingSettingsIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse color grading settings from ${file.toString()}:`, error);
            }
        }
        return colorGradingSettingsIds;
    }
    public static async getFogIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const fogIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/fogs/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:fog_settings"]?.description?.identifier;
                if (typeof id === "string") {
                    fogIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse fog settings from ${file.toString()}:`, error);
            }
        }
        return fogIds;
    }
    public static async getIndividualEventSoundReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const individualEventSoundReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/sounds.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const individualEventSoundsProperty = json?.individual_event_sounds?.events;
                if (typeof individualEventSoundsProperty === "object") {
                    for (const key of Object.keys(individualEventSoundsProperty)) {
                        if (typeof individualEventSoundsProperty[key] === "object") {
                            individualEventSoundReferences.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse individual event sound references from ${file.toString()}:`, error);
            }
        }
        return individualEventSoundReferences;
    }
    public static async getIndividualNamedSoundReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const individualNamedSoundReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/sounds.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const individualNamedSoundsProperty = json?.individual_named_sounds?.sounds;
                if (typeof individualNamedSoundsProperty === "object") {
                    for (const key of Object.keys(individualNamedSoundsProperty)) {
                        if (typeof individualNamedSoundsProperty[key] === "object") {
                            individualNamedSoundReferences.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse individual named sound references from ${file.toString()}:`, error);
            }
        }
        return individualNamedSoundReferences;
    }
    public static async getInteractiveBlockSoundReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const interactiveBlockSoundReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/sounds.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const interactiveBlockSoundsProperty = json?.["interactive_sounds"]?.block_sounds;
                if (typeof interactiveBlockSoundsProperty === "object") {
                    for (const key of Object.keys(interactiveBlockSoundsProperty)) {
                        if (typeof interactiveBlockSoundsProperty[key] === "object") {
                            interactiveBlockSoundReferences.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse interactive block sound references from ${file.toString()}:`, error);
            }
        }
        return interactiveBlockSoundReferences;
    }
    public static async getItemTextureReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const itemTextureReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/textures/item_texture.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const textureDataProperty = json?.texture_data;
                if (typeof textureDataProperty === "object") {
                    for (const key of Object.keys(textureDataProperty)) {
                        if (typeof textureDataProperty[key] === "object" && textureDataProperty[key].textures) {
                            itemTextureReferences.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse item texture references from ${file.toString()}:`, error);
            }
        }
        return itemTextureReferences;
    }
    public static async getLanguageIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const languageIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/texts/languages.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                if (Array.isArray(json)) {
                    for (const langEntry of json) {
                        if (typeof langEntry === "string") {
                            languageIds.push(langEntry);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse language IDs from ${file.toString()}:`, error);
            }
        }
        return languageIds;
    }
    public static async getLightingSettingsIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const lightingSettingsIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/lighting/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:lighting_settings"]?.description?.identifier;
                if (typeof id === "string") {
                    lightingSettingsIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse lighting settings from ${file.toString()}:`, error);
            }
        }
        return lightingSettingsIds;
    }
    public static async getModelIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const modelIds: string[] = [...(await this.getVanillaIdentifiersDist()).VANILLA_MODEL_IDS];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/models/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const formatVersion = json?.format_version;
                if (typeof formatVersion !== "string")
                    continue;
                if (VersionResolver.compare(formatVersion, "1.8.0") >= 0 && VersionResolver.compare(formatVersion, "1.12.0") < 0) {
                    const keys = Object.keys(json);
                    for (const key of keys) {
                        if (key.startsWith("geometry.") && typeof json[key] === "object") {
                            modelIds.push(key);
                        }
                    }
                }
                else if (VersionResolver.compare(formatVersion, "1.12.0") >= 0) {
                    const minecraftGeometry = json?.["minecraft:geometry"];
                    if (Array.isArray(minecraftGeometry)) {
                        for (const geometryEntry of minecraftGeometry) {
                            const identifier = geometryEntry?.description?.identifier;
                            if (typeof identifier === "string") {
                                modelIds.push(identifier);
                            }
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse model from ${file.toString()}:`, error);
            }
        }
        return modelIds;
    }
    public static async getMusicReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const musicReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/sounds/music_definitions.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const keys = Object.keys(json);
                for (const key of keys) {
                    if (typeof json[key] !== "object")
                        continue;
                    const eventName = json[key]?.event_name;
                    if (typeof eventName === "string") {
                        musicReferences.push(eventName);
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse music references from ${file.toString()}:`, error);
            }
        }
        return musicReferences;
    }
    public static async getParticleEffectIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const particleEffectIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/particles/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["particle_effect"]?.description?.identifier;
                if (typeof id === "string") {
                    particleEffectIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse particle effect from ${file.toString()}:`, error);
            }
        }
        return particleEffectIds;
    }
    public static async getProjectTextureFilePaths(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        function getTextureRelativePath(uri: vscode.Uri): string | null {
            const targetPath = BrArchiveUtils.getVirtualOrFsPath(uri);
            const match = /[\/\\](textures[\/\\].+\.(tga|png|jpg|jpeg))$/i.exec(targetPath);
            if (!match) {
                return null;
            }
            return match[1].replace(/\\/g, '/');
        }
        const textureFilePaths: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/textures/*.{tga,png,jpg,jpeg}", fileSources);
        for (const file of files) {
            const relativePath = getTextureRelativePath(file);
            if (relativePath) {
                textureFilePaths.push(relativePath);
            }
        }
        return textureFilePaths;
    }
    public static async getProjectUiFilePaths(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        function getUiRelativePath(uri: vscode.Uri): string | null {
            const targetPath = BrArchiveUtils.getVirtualOrFsPath(uri);
            const match = /[\/\\](ui[\/\\].+\.json)$/i.exec(targetPath);
            if (!match) {
                return null;
            }
            return match[1].replace(/\\/g, '/');
        }
        const uiFilePaths: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/ui/<all>.json", fileSources);
        for (const file of files) {
            const relativePath = getUiRelativePath(file);
            if (relativePath) {
                uiFilePaths.push(relativePath);
            }
        }
        return uiFilePaths;
    }
    public static async getRenderControllerIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const renderControllerIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/render_controllers/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const renderControllers = json?.render_controllers;
                if (typeof renderControllers === "object") {
                    for (const key of Object.keys(renderControllers)) {
                        if (typeof renderControllers[key] === "object") {
                            renderControllerIds.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse render controller from ${file.toString()}:`, error);
            }
        }
        return renderControllerIds;
    }
    public static async getResourceAnimationControllerIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const resourceAnimationControllerIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/animation_controllers/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const animationControllers = json?.animation_controllers;
                if (typeof animationControllers === "object") {
                    for (const key of Object.keys(animationControllers)) {
                        if (typeof animationControllers[key] === "object") {
                            resourceAnimationControllerIds.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse resource animation controller from ${file.toString()}:`, error);
            }
        }
        return resourceAnimationControllerIds;
    }
    public static async getResourceAnimationIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const resourceAnimationIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/animations/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const animations = json?.animations;
                if (typeof animations === "object") {
                    for (const key of Object.keys(animations)) {
                        if (typeof animations[key] === "object") {
                            resourceAnimationIds.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse resource animation from ${file.toString()}:`, error);
            }
        }
        return resourceAnimationIds;
    }
    public static async getSoundFilePathsWithoutExtension(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        function getSoundRelativePath(uri: vscode.Uri): string | null {
            const targetPath = BrArchiveUtils.getVirtualOrFsPath(uri);
            const match = /[\/\\](sounds[\/\\].+?)(?:\.(ogg|wav|mp3|fsb))?$/i.exec(targetPath);
            if (!match) {
                return null;
            }
            return match[1].replace(/\\/g, '/');
        }
        const soundFilePaths: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/sounds/*.{wav,mp3,ogg,fsb}", fileSources);
        for (const file of files) {
            const relativePath = getSoundRelativePath(file);
            if (relativePath) {
                soundFilePaths.push(relativePath);
            }
        }
        return soundFilePaths;
    }
    public static async getSoundReferences(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const soundReferences: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/sounds/sound_definitions.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const soundDefinitionsProperty = json?.sound_definitions;
                if (typeof soundDefinitionsProperty === "object") {
                    for (const key of Object.keys(soundDefinitionsProperty)) {
                        if (typeof soundDefinitionsProperty[key] === "object") {
                            soundReferences.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse sound references from ${file.toString()}:`, error);
            }
        }
        return soundReferences;
    }
    public static async getTextureFilePaths(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        function getTextureRelativePath(uri: vscode.Uri): string | null {
            const targetPath = BrArchiveUtils.getVirtualOrFsPath(uri);
            const match = /[\/\\](textures[\/\\].+\.(tga|png|jpg|jpeg))$/i.exec(targetPath);
            if (!match) {
                return null;
            }
            return match[1].replace(/\\/g, '/');
        }
        const textureFilePaths: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/textures/*.{tga,png,jpg,jpeg}", fileSources);
        for (const file of files) {
            const relativePath = getTextureRelativePath(file);
            if (relativePath) {
                textureFilePaths.push(relativePath);
            }
        }
        return textureFilePaths;
    }
    public static async getVanillaUiGlobalVariables(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const uiGlobalVariables: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/ui/_global_variables.json", fileSources.filter(source => source instanceof MinecraftGame));
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                if (typeof json === "object") {
                    for (const key of Object.keys(json)) {
                        if (key.startsWith("$") === true) {
                            uiGlobalVariables.push(key);
                        }
                    }
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse vanilla UI global variables from ${file.toString()}:`, error);
            }
        }
        return uiGlobalVariables;
    }
    public static async getWaterSettingsIds(fileSources: (MinecraftGame | MinecraftProject)[]): Promise<string[]> {
        const waterSettingsIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/water/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:water_settings"]?.description?.identifier;
                if (typeof id === "string") {
                    waterSettingsIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse water settings from ${file.toString()}:`, error);
            }
        }
        return waterSettingsIds;
    }
    public static async getCubemapSettingsIds(fileSources: (MinecraftProject | MinecraftGame)[]): Promise<string[]> {
        const cubemapSettingsIds: string[] = [];
        const files = await this.getDataDrivenFilesFromSources("resource_pack/cubemaps/<all>.json", fileSources);
        for (const file of files) {
            try {
                const json = await this.getFileContent(file);
                const id = json?.["minecraft:cubemap_settings"]?.description?.identifier;
                if (typeof id === "string") {
                    cubemapSettingsIds.push(id);
                }
            }
            catch (error) {
                console.warn(`⚠️ Failed to read or parse cubemap settings from ${file.toString()}:`, error);
            }
        }
        return cubemapSettingsIds;
    }
}

