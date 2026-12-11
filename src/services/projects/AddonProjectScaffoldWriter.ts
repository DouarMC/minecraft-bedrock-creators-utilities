import { AddonManifestFactory } from './AddonManifestFactory';
import { AddonPackTextFileWriter } from './AddonPackTextFileWriter';
import { AddonStructureOptions } from '../../types/addonProjectSetup';
import { MinecraftAddonPackType } from '../../core/minecraft/models/MinecraftTypes';
import { MinecraftProjectMetadata } from '../../types/projectConfig';

/**
 * Interface représentant les dépendances nécessaires pour créer la structure d'un projet d'add-on Minecraft Bedrock. Elle définit les méthodes pour créer des répertoires, écrire des fichiers, copier des icônes et gérer les modules de l'API Script.
 * @verified
 */
export interface AddonProjectScaffoldDependencies<TUri> {
    /**
     * La fonction pour joindre des segments de chemin à un chemin de base. Elle est utilisée pour construire les chemins vers les dossiers et fichiers du projet.
     * @param base L'URI de base à partir duquel les segments de chemin seront joints.
     * @param pathSegments Les segments de chemin à joindre à l'URI de base.
     * @verified
     */
    joinPath(base: TUri, ...pathSegments: string[]): TUri;

    /**
     * La fonction pour créer un répertoire à l'emplacement spécifié. Elle est utilisée pour créer les dossiers nécessaires à la structure du projet.
     * @param uri L'URI du répertoire à créer.
     * @verified
     */
    createDirectory(uri: TUri): Promise<void>;

    /**
     * La fonction pour vérifier si une erreur est due à l'existence d'un fichier ou d'un répertoire. Elle est utilisée pour gérer les erreurs lors de la création de fichiers et de dossiers.
     * @param error L'erreur à vérifier.
     * @verified
     */
    isFileExistsError(error: unknown): boolean;

    /**
     * La fonction pour copier l'icône par défaut du pack dans le dossier du pack spécifié. Elle est utilisée pour ajouter une icône par défaut au pack de comportement ou au pack de ressources.
     * @param packFolder L'URI du dossier du pack dans lequel l'icône par défaut sera copiée.
     * @verified
     */
    copyDefaultPackIcon(packFolder: TUri): Promise<void>;

    /**
     * La fonction pour écrire du contenu dans un fichier à l'emplacement spécifié. Elle est utilisée pour créer les fichiers nécessaires à la structure du projet, tels que les fichiers manifest.json et package.json.
     * @param uri L'URI du fichier dans lequel le contenu sera écrit.
     * @param content Le contenu à écrire dans le fichier.
     * @verified
     */
    writeFile(uri: TUri, content: string): Promise<void>;

    /**
     * La fonction pour créer la structure de l'API Script dans le dossier du projet. Elle est utilisée pour ajouter les fichiers et dossiers nécessaires à l'API Script si le type de module "script" est sélectionné.
     * @param projectFolder L'URI du dossier du projet dans lequel la structure de l'API Script sera créée.
     * @verified
     */
    createScriptApiStructure(projectFolder: TUri): Promise<void>;

    /**
     * La fonction pour installer les dépendances npm dans le dossier du projet. Elle est utilisée pour installer les modules npm nécessaires à l'API Script si le type de module "script" est sélectionné.
     * @param projectFolder L'URI du dossier du projet dans lequel les dépendances npm seront installées.
     * @verified
     */
    installNpmDependencies(projectFolder: TUri): Promise<void>;
}

/**
 * Classe responsable de la création de la structure d'un projet d'add-on Minecraft Bedrock. Elle utilise les métadonnées du projet, les options de configuration et les dépendances pour créer les dossiers, fichiers et configurations nécessaires à l'add-on.
 * @verified
 */
export class AddonProjectScaffoldWriter {
    /**
     * Crée la structure de l'add-on dans le dossier du projet, en fonction des métadonnées et des options fournies.
     * @param projectFolder L'URI du dossier du projet où l'add-on sera créé.
     * @param dependencies Les dépendances nécessaires pour effectuer les opérations de création de fichiers et de dossiers.
     * @verified
     */
    private static async createAddonFolder<TUri>(
        projectFolder: TUri,
        dependencies: AddonProjectScaffoldDependencies<TUri>
    ): Promise<TUri> {
        // Crée le dossier "addon" s'il n'existe pas déjà.
        const addonFolder = dependencies.joinPath(projectFolder, 'addon');
        try {
            await dependencies.createDirectory(addonFolder);
        } catch (error) {
            if (! dependencies.isFileExistsError(error)) {
                if (error instanceof Error) {
                    throw new Error(`Erreur lors de la création du dossier "addon" : ${error.message}`, { cause: error });
                }

                throw error;
            }
        }

        return addonFolder;
    }

    /**
     * Crée le dossier du pack de comportement dans le dossier du projet, en fonction des métadonnées et des options fournies.
     * @param projectFolder L'URI du dossier du projet où le pack de comportement sera créé.
     * @param dependencies Les dépendances nécessaires pour effectuer les opérations de création de fichiers et de dossiers.
     * @verified
     */
    private static async createBehaviorPackFolder<TUri>(
        projectFolder: TUri,
        dependencies: AddonProjectScaffoldDependencies<TUri>
    ): Promise<TUri> {
        const behaviorPackFolder = dependencies.joinPath(projectFolder, 'addon', 'behavior_pack');
        try {
            await dependencies.createDirectory(behaviorPackFolder);
        } catch (error) {
            if (! dependencies.isFileExistsError(error)) {
                if (error instanceof Error) {
                    throw new Error(
                        `Erreur lors de la création du dossier du pack de comportement : ${error.message}`,
                        { cause: error }
                    );
                }

                throw error;
            }
        }

        return behaviorPackFolder;
    }

    /**
     * Crée le dossier du pack de ressources dans le dossier du projet, en fonction des métadonnées et des options fournies.
     * @param projectFolder
     * @param dependencies 
     * @verified
     */
    private static async createResourcePackFolder<TUri>(
        projectFolder: TUri,
        dependencies: AddonProjectScaffoldDependencies<TUri>
    ): Promise<TUri> {
        const resourcePackFolder = dependencies.joinPath(projectFolder, 'addon', 'resource_pack');
        try {
            await dependencies.createDirectory(resourcePackFolder);
        } catch (error) {
            if (! dependencies.isFileExistsError(error)) {
                if (error instanceof Error) {
                    throw new Error(
                        `Erreur lors de la création du dossier du pack de ressources : ${error.message}`,
                        { cause: error }
                    );
                }

                throw error;
            }
        }

        return resourcePackFolder;
    }

    /**
     * Crée le fichier pack_icon.png par défaut dans le dossier du pack spécifié. Si le fichier existe déjà, il ne sera pas écrasé.
     * @param packFolder 
     * @param dependencies
     * @verified
     */
    private static async createPackIconFile<TUri>(
        packFolder: TUri,
        dependencies: AddonProjectScaffoldDependencies<TUri>
    ): Promise<void> {
        try {
            await dependencies.copyDefaultPackIcon(packFolder);
        } catch (error) {
            if (! dependencies.isFileExistsError(error)) {
                throw error;
            }
        }
    }

    /**
     * Crée le fichier en_US.lang dans le dossier du pack spécifié, avec les traductions par défaut pour le nom et la description du pack. Si le fichier existe déjà, il ne sera pas écrasé.
     * @param packFolder
     * @param metadata 
     * @param packType 
     * @param dependencies
     * @verified 
     */
    private static async createEnUsLangFile<TUri>(
        packFolder: TUri,
        metadata: MinecraftProjectMetadata,
        packType: MinecraftAddonPackType,
        dependencies: AddonProjectScaffoldDependencies<TUri>
    ): Promise<void> {
        await AddonPackTextFileWriter.create(packFolder, metadata, packType, {
            joinPath: dependencies.joinPath,
            createDirectory: dependencies.createDirectory,
            isDirectoryAlreadyExists: dependencies.isFileExistsError,
            writeFile: dependencies.writeFile
        });
    }

    /**
     * Crée la structure de l'add-on dans le dossier du projet, en fonction des métadonnées et des options fournies.
     * @param projectFolder L'URI du dossier du projet où l'add-on sera créé.
     * @param metadata Les métadonnées du projet Minecraft, incluant l'ID, le nom d'affichage, l'auteur et le type de produit Minecraft.
     * @param options Les options de configuration de la structure de l'add-on, incluant les types de packs et les types de modules.
     * @param dependencies Les dépendances nécessaires pour effectuer les opérations de création de fichiers et de dossiers.
     * @verified
     */
    public static async create<TUri>(
        projectFolder: TUri,
        metadata: MinecraftProjectMetadata,
        options: AddonStructureOptions,
        dependencies: AddonProjectScaffoldDependencies<TUri>
    ): Promise<void> {
        // Si aucun type de pack n'est sélectionné, ou si le pack de comportement est sélectionné mais aucun type de module n'est choisi, on lance une erreur.
        if (options.packTypes.length === 0) {
            throw new Error('Aucun type de pack sélectionné pour l\'addon.');
        }
        if (options.packTypes.includes('behavior_pack') && options.behaviorPackModuleTypes.length === 0) {
            throw new Error('Aucun type de module sélectionné pour le pack de comportement.');
        }

        // Variable pour déterminer si l'API Script est incluse dans le projet, en fonction des options sélectionnées.
        const includesScriptApi = options.packTypes.includes('behavior_pack')
            && options.behaviorPackModuleTypes.includes('script');

        // Crée le contenu de package.json pour l'add-on en fonction des métadonnées du projet et de l'inclusion éventuelle de l'API Script.
        const packageJsonContent = AddonManifestFactory.createPackageJson(metadata, includesScriptApi);

        const addonFolder = await this.createAddonFolder(projectFolder, dependencies);

        const isBehaviorPack = options.packTypes.includes('behavior_pack');
        const isResourcePack = options.packTypes.includes('resource_pack');
        let behaviorManifest: any = undefined;
        let resourceManifest: any = undefined;

        if (isBehaviorPack) {
            const behaviorPackFolder = await this.createBehaviorPackFolder(projectFolder, dependencies);

            behaviorManifest = AddonManifestFactory.createBehaviorPackManifest(options.behaviorPackModuleTypes);

            if (options.behaviorPackModuleTypes.includes('script')) {
                try {
                    await dependencies.createScriptApiStructure(projectFolder);
                } catch (error) {
                    if (error instanceof Error) {
                        throw new Error(
                            `Erreur lors de la création de la structure de l'API Script : ${error.message}`,
                            { cause: error }
                        );
                    }

                    throw error;
                }

                if (options.scriptApiModules !== undefined) {
                    AddonManifestFactory.addScriptApiModules(behaviorManifest, packageJsonContent, options.scriptApiModules);
                }
            }

            try {
                await this.createPackIconFile(behaviorPackFolder, dependencies);
            } catch (error) {
                if (error instanceof Error) {
                    throw new Error(
                        `Erreur lors de la création du fichier pack_icon.png du pack de comportement : ${error.message}`,
                        { cause: error }
                    );
                }

                throw error;
            }

            try {
                await this.createEnUsLangFile(behaviorPackFolder, metadata, 'behavior_pack', dependencies);
            } catch (error) {
                if (error instanceof Error) {
                    throw new Error(
                        `Erreur lors de la création du fichier en_US.lang du pack de comportement : ${error.message}`,
                        { cause: error }
                    );
                }

                throw error;
            }
        }

        if (isResourcePack) {
            const resourcePackFolder = await this.createResourcePackFolder(projectFolder, dependencies);

            resourceManifest = AddonManifestFactory.createResourcePackManifest();

            try {
                await this.createPackIconFile(resourcePackFolder, dependencies);
            } catch (error) {
                if (error instanceof Error) {
                    throw new Error(
                        `Erreur lors de la création du fichier pack_icon.png du pack de ressources : ${error.message}`,
                        { cause: error }
                    );
                }

                throw error;
            }

            try {
                await this.createEnUsLangFile(resourcePackFolder, metadata, 'resource_pack', dependencies);
            } catch (error) {
                if (error instanceof Error) {
                    throw new Error(
                        `Erreur lors de la création du fichier en_US.lang du pack de ressources : ${error.message}`,
                        { cause: error }
                    );
                }

                throw error;
            }
        }

        AddonManifestFactory.configurePackDependencies(behaviorManifest, resourceManifest);

        if (behaviorManifest !== undefined) {
            const behaviorManifestPath = dependencies.joinPath(addonFolder, 'behavior_pack', 'manifest.json');
            try {
                await dependencies.writeFile(behaviorManifestPath, JSON.stringify(behaviorManifest, null, 4));
            } catch (error) {
                if (error instanceof Error) {
                    throw new Error(
                        `Erreur lors de l'écriture du manifeste du pack de comportement : ${error.message}`,
                        { cause: error }
                    );
                }

                throw error;
            }
        }

        if (resourceManifest !== undefined) {
            const resourceManifestPath = dependencies.joinPath(addonFolder, 'resource_pack', 'manifest.json');
            try {
                await dependencies.writeFile(resourceManifestPath, JSON.stringify(resourceManifest, null, 4));
            } catch (error) {
                if (error instanceof Error) {
                    throw new Error(
                        `Erreur lors de l'écriture du manifeste du pack de ressources : ${error.message}`,
                        { cause: error }
                    );
                }

                throw error;
            }
        }

        try {
            await dependencies.writeFile(
                dependencies.joinPath(projectFolder, 'package.json'),
                JSON.stringify(packageJsonContent, null, 4)
            );
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la création du fichier package.json : ${error.message}`, { cause: error });
            }

            throw error;
        }

        if (includesScriptApi) {
            try {
                await dependencies.installNpmDependencies(projectFolder);
            } catch (error) {
                if (error instanceof Error) {
                    throw new Error(`Erreur lors de l'installation des dépendances npm : ${error.message}`, { cause: error });
                }

                throw error;
            }
        }
    }
}