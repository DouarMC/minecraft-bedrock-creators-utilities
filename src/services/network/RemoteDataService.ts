import { VersionedSchema } from "../../../common/types/VersionedSchema";
import { ExtensionConfig } from "../../core/ExtensionConfig";
import { ScriptApiModulesCatalog } from "../projects/scaffolding/ScriptApiService";

/**
 * Client réseau avec cache en mémoire pour récupérer les ressources distantes
 * (schémas versionnés, catalogue des modules Script API, identifiants vanilla).
 */
export class RemoteDataService {
    private static readonly SCRIPT_API_MODULES_PATH = "scriptApiModules.json";
    private static readonly VANILLA_IDENTIFIERS_PATH = "vanillaIdentifiers.json";
    private static readonly REQUEST_TIMEOUT_MS = 10_000;

    private readonly baseUrl: string;
    private readonly fetchFn: (input: string, init?: RequestInit) => Promise<Response>;

    private readonly schemaCache = new Map<string, VersionedSchema>();
    private scriptApiModulesCache: ScriptApiModulesCatalog | undefined;
    private vanillaIdentifiersCache: Record<string, any> | undefined;

    public constructor(
        baseUrl: string = ExtensionConfig.SCHEMA_BASE_URL,
        fetchFn: typeof fetch = fetch
    ) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
        this.fetchFn = (input: string, init?: RequestInit) => fetchFn(input, init);
    }

    /**
     * Récupère un schéma versionné depuis GitHub Pages, avec mise en cache en mémoire.
     */
    public async fetchVersionedSchema(relativePath: string): Promise<VersionedSchema | undefined> {
        const url = this.buildUrl(relativePath);

        const cached = this.schemaCache.get(url);
        if (cached) {
            return cached;
        }

        try {
            const response = await this.fetchWithTimeout(url);
            if (!response.ok) {
                throw new Error(response.statusText);
            }

            const schemaData = await response.json() as VersionedSchema;
            this.schemaCache.set(url, schemaData);
            return schemaData;
        } catch (error) {
            console.error(`[RemoteDataService] Error fetching ${url}:`, error);
            return undefined;
        }
    }

    /**
     * Récupère le catalogue des modules de l'API Script (avec cache en mémoire).
     * @throws {Error} Si la requête échoue ou que le serveur retourne une erreur HTTP.
     */
    public async fetchScriptApiModules(): Promise<ScriptApiModulesCatalog> {
        if (this.scriptApiModulesCache) {
            return this.scriptApiModulesCache;
        }

        const url = this.buildUrl(RemoteDataService.SCRIPT_API_MODULES_PATH);
        let response: Response;
        try {
            response = await this.fetchWithTimeout(url);
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(
                    `Erreur lors de la récupération des modules de l'API Script depuis le serveur : ${error.message}`,
                    { cause: error }
                );
            }

            throw error;
        }

        if (!response.ok) {
            throw new Error("Impossible de récupérer les modules de l'API Script depuis le serveur.");
        }

        const catalog = await response.json() as ScriptApiModulesCatalog;
        this.scriptApiModulesCache = catalog;
        return catalog;
    }

    /**
     * Récupère la distribution des identifiants vanilla (blocs, items, entités, etc.) avec cache en mémoire.
     */
    public async fetchVanillaIdentifiers(): Promise<Record<string, any>> {
        if (this.vanillaIdentifiersCache) {
            return this.vanillaIdentifiersCache;
        }

        const url = this.buildUrl(RemoteDataService.VANILLA_IDENTIFIERS_PATH);
        const response = await this.fetchWithTimeout(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch vanilla identifiers distribution: ${response.statusText}`);
        }

        const data = await response.json() as Record<string, any>;
        this.vanillaIdentifiersCache = data;
        return data;
    }

    /**
     * Vide tous les caches mémoire du service réseau.
     */
    public clearCache(): void {
        this.schemaCache.clear();
        this.scriptApiModulesCache = undefined;
        this.vanillaIdentifiersCache = undefined;
    }

    private async fetchWithTimeout(url: string): Promise<Response> {
        const controller = new AbortController();
        let timeoutId: ReturnType<typeof setTimeout> | undefined;

        const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => {
                controller.abort();
                reject(new Error(`Délai d'attente dépassé (${RemoteDataService.REQUEST_TIMEOUT_MS / 1000}s) pour ${url}`));
            }, RemoteDataService.REQUEST_TIMEOUT_MS);
        });

        try {
            return await Promise.race([
                this.fetchFn(url, { signal: controller.signal }),
                timeoutPromise
            ]);
        } finally {
            if (timeoutId !== undefined) {
                clearTimeout(timeoutId);
            }
        }
    }

    private buildUrl(relativePath: string): string {
        const normalizedPath = relativePath.replace(/^\/+/, "");
        return new URL(normalizedPath, this.baseUrl).toString();
    }
}
