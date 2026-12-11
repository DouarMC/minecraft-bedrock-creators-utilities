import { MinecraftProduct, MinecraftProjectType } from "../core/minecraft/models/MinecraftTypes";

/**
 * Interface représentant les métadonnées d'un projet Minecraft Bedrock, incluant le type de projet, l'ID, le nom d'affichage, l'auteur et le produit Minecraft ciblé.
 * @verified
 */
export interface MinecraftProjectMetadata {
    /**
     * Le type de projet Minecraft, qui peut être "addon", "skin_pack" ou "world_template".
     */
    type: MinecraftProjectType;
    /**
     * L'identifiant unique du projet, utilisé pour le nom du package et d'autres références.
     */
    id: string;
    /**
     * Le nom d'affichage du projet, utilisé pour l'affichage dans l'interface utilisateur.
     */
    displayName: string;
    /**
     * Le nom de l'auteur du projet, utilisé pour l'affichage dans l'interface utilisateur et pour les métadonnées du package.
     */
    author: string;
    /**
     * Le produit Minecraft ciblé par le projet, qui peut être "stable" ou "preview". Cela détermine la compatibilité du projet avec les différentes versions de Minecraft Bedrock.
     */
    minecraftProduct: MinecraftProduct;
};

/**
 * Interface représentant les options spécifiques à un projet Minecraft Bedrock, incluant les options liées au déploiement du projet.
 * @verified
 */
export interface MinecraftProjectOptions {
    /***
     * Catégorie d'options liées au déploiement du projet.
     */
    deploy: {
        /**
         * Indique si l'extension demandera à l'utilisateur de lancer Minecraft après le déploiement du projet, si Minecraft n'est pas déjà en cours d'exécution.
         */
        prompt_to_launch_minecraft: boolean;
    };
}

