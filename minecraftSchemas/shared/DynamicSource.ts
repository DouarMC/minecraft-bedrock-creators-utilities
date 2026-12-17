import {
    DynamicCatalogKey,
    DynamicCatalogSource,
    DynamicDocumentSource,
    DynamicSourceScope
} from "../../common/types/DynamicSource";

/**
 * Helpers typés pour déclarer des `x-dynamic-source` dans les schémas Minecraft.
 */
export class DynamicSource {
    /**
     * Référence un catalogue dynamique (jeu + projet par défaut, ou avec options).
     */
    public static catalog(
        source: DynamicCatalogKey,
        options?: { scope?: DynamicSourceScope; stripNamespace?: boolean }
    ): DynamicCatalogKey | DynamicCatalogSource {
        if (!options || (options.scope === undefined && options.stripNamespace === undefined)) {
            return source;
        }
        return { source, ...options };
    }

    /**
     * Référence uniquement les entrées data-driven présentes dans les fichiers du jeu Minecraft
     * (utile pour suggérer des identifiants vanilla redéfinissables dans un add-on).
     */
    public static game(
        source: DynamicCatalogKey,
        options?: { stripNamespace?: boolean }
    ): DynamicCatalogSource {
        return { source, scope: "game", ...options };
    }

    /**
     * Référence uniquement les entrées provenant du projet courant.
     */
    public static project(source: DynamicCatalogKey): DynamicCatalogSource {
        return { source, scope: "project" };
    }

    /**
     * Référence uniquement les entrées vanilla (intégrées + fichiers du jeu, sans le projet courant).
     */
    public static vanilla(
        source: DynamicCatalogKey,
        options?: { stripNamespace?: boolean }
    ): DynamicCatalogSource {
        return { source, scope: "vanilla", ...options };
    }

    /**
     * Extrait dynamiquement des clés ou valeurs depuis le document JSON en cours d'édition.
     * Exemple : `DynamicSource.document("minecraft:entity/events")`.
     */
    public static document(
        path: string,
        extract: "keys" | "values" = "keys"
    ): DynamicDocumentSource {
        return extract === "keys" ? { document: path } : { document: path, extract };
    }
}
