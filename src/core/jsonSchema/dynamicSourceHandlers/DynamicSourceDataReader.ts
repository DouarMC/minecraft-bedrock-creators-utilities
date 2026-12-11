import * as vscode from "vscode";
import { MinecraftFileResolverService } from "../../../services/minecraft/MinecraftFileResolverService";
import { MinecraftGame } from "../../minecraft/models/games/MinecraftGame";
import { MinecraftProject } from "../../minecraft/models/projects/MinecraftProject";
import { MinecraftFileId } from "../../minecraft/fileTypes/MinecraftFileId";
import { ExtensionConfig } from "../../ExtensionConfig";
import { BrArchiveUtils } from "../../minecraft/BrArchiveUtils";
/** Fournit la lecture commune des fichiers et des sources Minecraft. */
export abstract class DynamicSourceDataReader {
    protected static async getVanillaIdentifiersDist(): Promise<any> {
        const vanillaDistFile = await fetch(ExtensionConfig.SCHEMA_BASE_URL + "minecraftVanillaIdentifiers/stable.json");
        if (!vanillaDistFile.ok) {
            throw new Error(`Failed to fetch vanilla identifiers distribution: ${vanillaDistFile.statusText}`);
        }
        return await vanillaDistFile.json();
    }
    protected static async getFileContent(file: vscode.Uri): Promise<any> {
        let buffer: Buffer;
        if (BrArchiveUtils.isBrArchiveEntryUri(file)) {
            const params = new URLSearchParams(file.query);
            const offset = Number(params.get("offset"));
            const length = Number(params.get("length"));
            buffer = await BrArchiveUtils.readEntryBuffer(file.fsPath, offset, length);
        }
        else {
            const rawData = await vscode.workspace.fs.readFile(file);
            buffer = Buffer.from(rawData.buffer, rawData.byteOffset, rawData.byteLength);
        }
        // NOUVEAU : Si l'entrée est compilée au format binaire MCB (\x7FMCB)
        if (BrArchiveUtils.isMcbBuffer(buffer)) {
            return BrArchiveUtils.parseMcbToMinimalJson(buffer);
        }
        // Sinon, c'est un fichier JSON texte classique
        const rawText = buffer.toString("utf8");
        const cleanJson = rawText.replace(/\\"|"(?:\\"|[^"])*"|(\/\/.*|\/\*[\s\S]*?\*\/)/g, (m, g) => g ? "" : m);
        return JSON.parse(cleanJson);
    }
    protected static async getDataDrivenFilesFromSources(minecraftFileId: MinecraftFileId, fileSources: (MinecraftGame | MinecraftProject)[]): Promise<vscode.Uri[]> {
        const files: vscode.Uri[] = [];
        for (const fileSource of fileSources) {
            const resolvedFiles = await MinecraftFileResolverService.getDataDrivenFiles(minecraftFileId, fileSource);
            files.push(...resolvedFiles);
        }
        return files;
    }
}

