import { MinecraftProduct, MinecraftProjectType } from "../MinecraftTypes";

/**
 * Métadonnées d'un projet Minecraft Bedrock (type, ID, nom d'affichage, auteur, produit ciblé).
 */
export interface MinecraftProjectMetadata {
    type: MinecraftProjectType;
    id: string;
    displayName: string;
    author: string;
    minecraftProduct: MinecraftProduct;
}

/**
 * Options spécifiques à un projet Minecraft Bedrock (déploiement, etc.).
 */
export interface MinecraftProjectOptions {
    deploy: {
        prompt_to_launch_minecraft: boolean;
    };
}

/**
 * Représente la configuration d'un projet Minecraft Bedrock, avec les métadonnées et les options spécifiques au projet.
 */
export class MinecraftProjectConfig {
    /**
     * Nom du fichier de configuration d'un projet Minecraft Bedrock à la racine du dossier projet.
     */
    public static readonly CONFIG_FILE_NAME = ".mcbe_project.json";

    /**
     * Les métadonnées du projet, incluant le type de projet, l'ID, le nom d'affichage, l'auteur et le produit Minecraft ciblé.
     * @verified
     */
    public metadata: MinecraftProjectMetadata;

    /**
     * Les options spécifiques au projet.
     * @verified
     */
    public options: MinecraftProjectOptions;

    /**
     * Crée une instance de MinecraftProjectConfig à partir d'un objet brut
     * @param rawConfig Le contenu brut de la configuration
     * @throws {Error} Si la configuration est invalide
     * @verified
     */
    public constructor(rawConfig: unknown) {
        // Vérifie que la configuration est un objet (Record<string, unknown> et pas un tableau ou null).
        if (! MinecraftProjectConfig.isRecord(rawConfig)) {
            throw new Error("Configuration de projet invalide : objet JSON attendu.");
        }

        // Vérifie que la configuration contient un champ "metadata" valide, qui est un objet avec les champs requis.
        const metadata = rawConfig.metadata;
        if (! MinecraftProjectConfig.isRecord(metadata)) {
            throw new Error("Configuration de projet invalide : 'metadata' manquant ou invalide.");
        }

        // Vérifie que le champ "metadata.type" est une chaîne de caractères et qu'il correspond à un type de projet Minecraft reconnu.
        const type = metadata.type;
        if (typeof type !== "string") {
            throw new Error("Configuration de projet invalide : 'metadata.type' n'est pas une chaîne de caractères.");
        }
        if (type !== "addon" && type !== "skin_pack" && type !== "world_template") {
            throw new Error(`Configuration de projet invalide : 'metadata.type' a une valeur non reconnue : ${type}`);
        }

        // Vérifie que les champs "metadata.id", "metadata.displayName", "metadata.author" et "metadata.minecraftProduct" sont des chaînes de caractères valides.
        const { id, displayName, author } = metadata;
        if (typeof id !== "string") {
            throw new Error("Configuration de projet invalide : 'metadata.id' n'est pas une chaîne de caractères.");
        }
        if (id.trim().length === 0) {
            throw new Error("Configuration de projet invalide : 'metadata.id' est une chaîne vide.");
        }
        if (typeof displayName !== "string") {
            throw new Error("Configuration de projet invalide : 'metadata.displayName' n'est pas une chaîne de caractères.");
        }
        if (typeof author !== "string") {
            throw new Error("Configuration de projet invalide : 'metadata.author' n'est pas une chaîne de caractères.");
        }

        // Vérifie que le champ "metadata.minecraftProduct" est une chaîne de caractères et qu'il correspond à un produit Minecraft reconnu.
        const minecraftProduct = metadata.minecraftProduct;
        if (typeof minecraftProduct !== "string") {
            throw new Error("Configuration de projet invalide : 'metadata.minecraftProduct' n'est pas une chaîne de caractères.");
        }
        if (minecraftProduct !== "stable" && minecraftProduct !== "preview") {
            throw new Error(`Configuration de projet invalide : 'metadata.minecraftProduct' a une valeur non reconnue : ${minecraftProduct}`);
        }

        const rawOptions = rawConfig.options;
        // Si le champ "options" est présent, il doit être un objet. Sinon, on lève une erreur.
        if (rawOptions !== undefined && ! MinecraftProjectConfig.isRecord(rawOptions)) {
            throw new Error("Configuration de projet invalide : 'options' doit être un objet.");
        }

        const rawDeployOptions = rawOptions?.deploy;
        // Si le champ "options.deploy" est présent, il doit être un objet. Sinon, on lève une erreur.
        if (rawDeployOptions !== undefined && ! MinecraftProjectConfig.isRecord(rawDeployOptions)) {
            throw new Error("Configuration de projet invalide : 'options.deploy' doit être un objet.");
        }

        const promptToLaunchMinecraft = rawDeployOptions?.prompt_to_launch_minecraft;
        // Si le champ "options.deploy.prompt_to_launch_minecraft" est présent, il doit être un booléen. Sinon, on lève une erreur.
        if (promptToLaunchMinecraft !== undefined && typeof promptToLaunchMinecraft !== "boolean") {
            throw new Error("Configuration de projet invalide : 'options.deploy.prompt_to_launch_minecraft' doit être un booléen.");
        }

        this.metadata = {
            type,
            id,
            displayName,
            author,
            minecraftProduct
        };

        // Initialise les options du projet, en utilisant les valeurs par défaut si elles ne sont pas spécifiées dans la configuration.
        this.options = {
            ...rawOptions,
            deploy: {
                ...rawDeployOptions,
                prompt_to_launch_minecraft: promptToLaunchMinecraft ?? false
            }
        };
    }

    /**
     * Verifie si une valeur est un objet de type Record<string, unknown>
     * @param value La valeur à vérifier
     * @verified
     */
    private static isRecord(value: unknown): value is Record<string, unknown> {
        return typeof value === "object" && value !== null && !Array.isArray(value);
    }

    /**
     * Crée une instance de MinecraftProjectConfig à partir d'une chaîne JSON ou d'un objet
     * @param json La chaîne JSON ou l'objet brut
     * @throws {Error} Si la configuration est invalide
     * @verified
     */
    public static fromJSON(json: string | object): MinecraftProjectConfig {
        const data = typeof json === "string" ? JSON.parse(json) : json;
        return new MinecraftProjectConfig(data);
    }

    /**
     * Exporte en JSON lisible (pour sauvegarde, debug, etc.)
     * @returns 
     */
    public toJSON(): object {
        return {
            metadata: this.metadata,
            options: this.options
        };
    }
}