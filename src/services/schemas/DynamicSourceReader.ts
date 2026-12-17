import * as vscode from "vscode";
import { ExtensionLogger } from "../logging/ExtensionLogger";
import { BrArchiveUtils } from "../../core/minecraft/BrArchiveUtils";
import { MinecraftFileId } from "../../core/minecraft/fileTypes/MinecraftFileId";
import { MinecraftGame } from "../../core/minecraft/models/games/MinecraftGame";
import { MinecraftProject } from "../../core/minecraft/models/projects/MinecraftProject";
import { MinecraftFileResolverService } from "../minecraft/MinecraftFileResolverService";
import { RemoteDataService } from "../network/RemoteDataService";

export type DynamicFileSource = MinecraftGame | MinecraftProject;

/**
 * Helpers communs de lecture et d'extraction JSON / chemins sur les sources Minecraft (projet + vanilla).
 */
export class DynamicSourceReader {
    private readonly fileResolver: MinecraftFileResolverService;
    private readonly remoteDataService: RemoteDataService;

    public constructor(
        fileResolver: MinecraftFileResolverService,
        remoteDataService: RemoteDataService
    ) {
        this.fileResolver = fileResolver;
        this.remoteDataService = remoteDataService;
    }

    public async getVanillaIdentifiers(): Promise<Record<string, any>> {
        return this.remoteDataService.fetchVanillaIdentifiers();
    }

    public async getFiles(fileId: MinecraftFileId, sources: DynamicFileSource[]): Promise<vscode.Uri[]> {
        const files: vscode.Uri[] = [];
        for (const source of sources) {
            const resolvedFiles = await this.fileResolver.getDataDrivenFiles(fileId, source);
            files.push(...resolvedFiles);
        }
        return files;
    }

    public async readJsonFile(file: vscode.Uri): Promise<any> {
        let buffer: Buffer;
        if (BrArchiveUtils.isBrArchiveEntryUri(file)) {
            const params = new URLSearchParams(file.query);
            const offset = Number(params.get("offset"));
            const length = Number(params.get("length"));
            buffer = await BrArchiveUtils.readEntryBuffer(file.fsPath, offset, length);
        } else {
            const rawData = await vscode.workspace.fs.readFile(file);
            buffer = Buffer.from(rawData.buffer, rawData.byteOffset, rawData.byteLength);
        }

        if (BrArchiveUtils.isMcbBuffer(buffer)) {
            return BrArchiveUtils.parseMcbToMinimalJson(buffer);
        }

        const rawText = buffer.toString("utf8");
        const cleanJson = rawText.replace(/\\"|"(?:\\"|[^"])*"|(\/\/.*|\/\*[\s\S]*?\*\/)/g, (m, g) => (g ? "" : m));
        return JSON.parse(cleanJson);
    }

    public async extractFromJsonFiles(
        fileId: MinecraftFileId,
        sources: DynamicFileSource[],
        label: string,
        extractor: (json: any) => string | string[] | undefined
    ): Promise<string[]> {
        const values: string[] = [];
        const files = await this.getFiles(fileId, sources);

        for (const file of files) {
            try {
                const json = await this.readJsonFile(file);
                const extracted = extractor(json);
                if (typeof extracted === "string") {
                    values.push(extracted);
                } else if (Array.isArray(extracted)) {
                    for (const item of extracted) {
                        if (typeof item === "string") {
                            values.push(item);
                        }
                    }
                }
            } catch (error) {
                ExtensionLogger.warn(`Impossible de lire ou parser ${label} depuis ${file.toString()}`, error);
            }
        }

        return values;
    }

    public async extractDescriptionIdentifier(
        fileId: MinecraftFileId,
        sources: DynamicFileSource[],
        rootKey: string,
        label: string
    ): Promise<string[]> {
        return this.extractFromJsonFiles(fileId, sources, label, json => json?.[rootKey]?.description?.identifier);
    }

    public async extractObjectKeys(
        fileId: MinecraftFileId,
        sources: DynamicFileSource[],
        label: string,
        selector: (json: any) => Record<string, any> | undefined,
        valuePredicate: (key: string, value: any) => boolean = (_key, value) => typeof value === "object"
    ): Promise<string[]> {
        return this.extractFromJsonFiles(fileId, sources, label, (json) => {
            const record = selector(json);
            if (!record || typeof record !== "object") {
                return undefined;
            }

            return Object.keys(record).filter(key => valuePredicate(key, record[key]));
        });
    }

    public async extractRelativePaths(
        fileId: MinecraftFileId,
        sources: DynamicFileSource[],
        regex: RegExp
    ): Promise<string[]> {
        const results: string[] = [];
        const files = await this.getFiles(fileId, sources);

        for (const file of files) {
            const targetPath = BrArchiveUtils.getVirtualOrFsPath(file);
            const match = regex.exec(targetPath);
            if (match?.[1]) {
                results.push(match[1].replace(/\\/g, "/"));
            }
        }

        return results;
    }
}
