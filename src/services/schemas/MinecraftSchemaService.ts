import * as vscode from "vscode";
import { ExtensionLogger } from "../logging/ExtensionLogger";
import * as JsonParser from "jsonc-parser";
import { MinecraftJsonSchema } from "../../../common/types/MinecraftJsonSchema";
import { VersionResolver } from "../../core/minecraft/versioning/VersionResolver";
import { MinecraftFileResolverService } from "../minecraft/MinecraftFileResolverService";
import { RemoteDataService } from "../network/RemoteDataService";

/**
 * Résout le schéma JSON Minecraft correspondant à un document ouvert dans VS Code,
 * adapté à sa `format_version`.
 */
export class MinecraftSchemaService {
    private readonly fileResolver: MinecraftFileResolverService;
    private readonly remoteDataService: RemoteDataService;

    public constructor(
        fileResolver: MinecraftFileResolverService,
        remoteDataService: RemoteDataService
    ) {
        this.fileResolver = fileResolver;
        this.remoteDataService = remoteDataService;
    }

    /**
     * Renvoie le schéma Minecraft adapté au document donné, ou `undefined` s'il n'est pas reconnu.
     */
    public async getSchemaForDocument(document: vscode.TextDocument): Promise<MinecraftJsonSchema | undefined> {
        const fileType = await this.fileResolver.resolveFileType(document.uri);
        if (!fileType || !fileType.schemaPath) {
            return undefined;
        }

        const versionedSchema = await this.remoteDataService.fetchVersionedSchema(fileType.schemaPath);
        if (!versionedSchema) {
            ExtensionLogger.warn(`Aucun schéma versionné trouvé pour le chemin : ${fileType.schemaPath}`);
            return undefined;
        }

        const formatVersion = this.extractFormatVersion(document);
        return VersionResolver.resolve(versionedSchema, formatVersion);
    }

    private extractFormatVersion(document: vscode.TextDocument): string | number | undefined {
        const text = document.getText();

        try {
            const json = JsonParser.parse(text);
            return json?.format_version || undefined;
        } catch {
            const match = text.match(/"format_version"\s*:\s*"([^"]+)"/);
            return match ? match[1] : undefined;
        }
    }
}
