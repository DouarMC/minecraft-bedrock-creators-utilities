import * as vscode from "vscode";
import { FolderPickItem, PromptItems } from "./PromptItems";
import { MinecraftAddonPackType, MinecraftProduct } from "../../core/minecraft/models/MinecraftTypes";
import { MinecraftProjectMetadata } from "../../core/minecraft/models/projects/MinecraftProjectConfig";
import { AddonScriptApiModules } from "../../core/minecraft/models/projects/AddonSetupTypes";
import { RemoteDataService } from "../network/RemoteDataService";
import { InstalledScriptApiModule } from "../projects/scaffolding/AddonManifestService";
import { ScriptApiService } from "../projects/scaffolding/ScriptApiService";

/**
 * Classe de service responsable de l'affichage des différentes boîtes de dialogue (prompts) pour interagir avec l'utilisateur et récupérer les informations nécessaires à la création et la configuration des projets Minecraft Bedrock. Cette classe utilise les éléments de sélection rapide (Quick Pick) définis dans la classe PromptItems pour afficher les différentes options à l'utilisateur.
 */
export class PromptService {
    /**
     * Affiche une boîte de dialogue pour sélectionner les types de packs d'un addon à créer.
     * @returns Les types de packs sélectionnés, ou undefined si l'utilisateur annule la sélection.
     */
    public static async askAddonPackTypes(): Promise<MinecraftAddonPackType[] | undefined> {
        const packAddonItems = await vscode.window.showQuickPick(
            PromptItems.ADDON_PACK_TYPE_ITEMS,
            {
                title: "Types de packs de l'addon",
                placeHolder: "Sélectionnez le/les types de packs pour l'addon",
                canPickMany: true,
                ignoreFocusOut: true
            }
        );

        return packAddonItems?.map(item => item.label as MinecraftAddonPackType);
    }

    /**
     * Affiche une série de boîtes de dialogue pour récupérer les métadonnées du projet.
     * @returns Renvoie un objet contenant les métadonnées du projet ou undefined si l'utilisateur a annulé la saisie.
     * @verified
     */
    public static async askProjectMetadata(): Promise<MinecraftProjectMetadata | undefined> {
        // Demande de l'ID du projet avec validation pour n'accepter que les caractères valides (lettres minuscules, chiffres, tirets, underscores)
        // Anlève les espaces inutiles et convertit en minuscules pour éviter les erreurs de format
        const id = (await vscode.window.showInputBox({
            title: "ID du projet",
            prompt: "Entrez l'id du projet",
            placeHolder: "mon_pack",
            ignoreFocusOut: true,
            validateInput: (value: string) => {
                const trimmed = value.trim(); // Enlève les espaces inutiles
                if (trimmed.length === 0) { // Vérifie que l'ID n'est pas vide après avoir enlevé les espaces
                    return "L'ID ne peut pas être vide.";
                }
                if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) { // Vérifie que l'ID ne contient que des caractères valides
                    return "L'ID ne peut contenir que des lettres minuscules, des chiffres, des tirets (-) et des underscores (_).";
                }
                return undefined; // Retourne undefined si l'ID est valide
            }
        }))?.trim().toLowerCase();
        // Si l'utilisateur annule la saisie ou si l'ID est vide après validation, on retourne undefined pour indiquer que l'opération a été annulée
        if (id === undefined) {
            return;
        }

        // Demande du nom d'affichage du projet (optionnel, fallback à l'ID si vide)
        const displayNameInput = await vscode.window.showInputBox({
            title: "Nom d'affichage du projet",
            prompt: "Entrez le nom d'affichage du projet",
            placeHolder: id,
            ignoreFocusOut: true
        });
        if (displayNameInput === undefined) {
            return;
        }
        const displayName = displayNameInput.trim() || id;

        // Demande de l'auteur du projet (optionnel, fallback à "Unknown Author" si vide)
        const authorInput = await vscode.window.showInputBox({
            title: "Auteur du projet",
            prompt: "Entrez l'auteur du projet",
            placeHolder: "Mon Nom",
            ignoreFocusOut: true
        });
        if (authorInput === undefined) {
            return;
        }
        const author = authorInput.trim() || "Unknown Author";

        // Selection du produit Minecraft ciblé (Stable ou Preview)
        const selectedMinecraftProductItem = await vscode.window.showQuickPick(
            PromptItems.MINECRAFT_PRODUCT_ITEMS,
            {
                title: "Produit Minecraft",
                placeHolder: "Sélectionnez le produit Minecraft",
                canPickMany: false,
                ignoreFocusOut: true
            }
        );
        // Si l'utilisateur annule la sélection, on retourne undefined pour indiquer que l'opération a été annulée
        if (selectedMinecraftProductItem === undefined) {
            return;
        }

        return {
            type: "addon",
            id: id,
            displayName: displayName,
            author: author,
            minecraftProduct: selectedMinecraftProductItem.label as MinecraftProduct
        };
    }

    /**
     * Demande à l'utilisateur les modules de l'API Script à inclure et leurs versions.
     * @param minecraftProduct Le produit Minecraft ciblé (Stable ou Preview).
     * @param remoteDataService Le service réseau utilisé pour charger le catalogue des modules.
     */
    public static async askScriptApiModules(
        minecraftProduct: MinecraftProduct,
        remoteDataService: RemoteDataService = new RemoteDataService()
    ): Promise<AddonScriptApiModules | undefined> {
        const modulesCatalog = await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: "Chargement des modules de l'API Script..."
            },
            () => remoteDataService.fetchScriptApiModules()
        );
        const moduleNames = Object.keys(modulesCatalog);

        if (moduleNames.length === 0) {
            throw new Error("Aucun module de l'API Script trouvé sur le serveur.");
        }

        const selectedModules = await vscode.window.showQuickPick(moduleNames, {
            title: "Modules de l'API Script",
            placeHolder: "Sélectionnez les modules à inclure",
            canPickMany: true,
            ignoreFocusOut: true
        });

        if (!selectedModules || selectedModules.length === 0) {
            return;
        }

        const selectedWithVersions: AddonScriptApiModules = {};
        for (const moduleName of selectedModules) {
            const { versions, versionMap } = ScriptApiService.resolveSelectableModuleVersions(
                modulesCatalog[moduleName],
                minecraftProduct
            );

            if (versions.length === 0) {
                vscode.window.showWarningMessage(`Aucune version trouvée pour le module ${moduleName}`);
                continue;
            }

            const version = await vscode.window.showQuickPick(versions, {
                title: `Version du module ${moduleName}`,
                placeHolder: `Sélectionnez la version du module ${moduleName}`,
                ignoreFocusOut: true
            });

            if (version) {
                selectedWithVersions[moduleName] = {
                    version,
                    npmVersion: versionMap[version]
                };
            }
        }

        return selectedWithVersions;
    }

    /**
     * Propose à l'utilisateur de mettre à jour un ou plusieurs modules de l'API Script déjà installés.
     */
    public static async askScriptApiModuleUpdates(
        installedModules: InstalledScriptApiModule[],
        minecraftProduct: MinecraftProduct,
        remoteDataService: RemoteDataService = new RemoteDataService()
    ): Promise<AddonScriptApiModules | undefined> {
        const modulesCatalog = await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: "Chargement des versions de l'API Script..."
            },
            () => remoteDataService.fetchScriptApiModules()
        );

        const pickItems: vscode.QuickPickItem[] = installedModules.map(mod => ({
            label: mod.moduleName,
            description: `actuelle : ${mod.version}`,
            picked: true
        }));

        const selectedItems = await vscode.window.showQuickPick(pickItems, {
            title: "Mettre à jour les modules de l'API Script",
            placeHolder: "Sélectionnez les modules à mettre à jour",
            canPickMany: true,
            ignoreFocusOut: true
        });

        if (!selectedItems || selectedItems.length === 0) {
            return undefined;
        }

        const installedByName = new Map(installedModules.map(mod => [mod.moduleName, mod.version]));
        const updatedModules: AddonScriptApiModules = {};

        for (const item of selectedItems) {
            const moduleName = item.label;
            const catalogEntry = modulesCatalog[moduleName];
            if (!catalogEntry) {
                vscode.window.showWarningMessage(`Le module ${moduleName} n'a pas été trouvé dans le catalogue distant.`);
                continue;
            }

            const { versions, versionMap } = ScriptApiService.resolveSelectableModuleVersions(
                catalogEntry,
                minecraftProduct
            );
            if (versions.length === 0) {
                vscode.window.showWarningMessage(`Aucune version trouvée pour le module ${moduleName}.`);
                continue;
            }

            const currentVersion = installedByName.get(moduleName);
            const versionItems: vscode.QuickPickItem[] = versions.map(version => ({
                label: version,
                description: version === currentVersion ? "(actuelle)" : undefined
            }));

            const pickedVersion = await vscode.window.showQuickPick(versionItems, {
                title: `Nouvelle version pour ${moduleName}`,
                placeHolder: currentVersion
                    ? `Version actuelle : ${currentVersion} — sélectionnez la nouvelle version`
                    : `Sélectionnez la version du module ${moduleName}`,
                ignoreFocusOut: true
            });

            if (pickedVersion) {
                updatedModules[moduleName] = {
                    version: pickedVersion.label,
                    npmVersion: versionMap[pickedVersion.label]
                };
            }
        }

        return Object.keys(updatedModules).length > 0 ? updatedModules : undefined;
    }

    /**
     * Affiche une boîte de dialogue pour sélectionner les types de modules du pack de comportement.
     * @returns Les types de modules sélectionnés, un tableau vide si aucun n'est sélectionné, ou undefined si l'utilisateur annule.
     */
    public static async askBehaviorPackModuleTypes(): Promise<("data" | "script")[] | undefined> {
        const selectedModuleItems = await vscode.window.showQuickPick(
            PromptItems.BEHAVIOR_PACK_MODULE_TYPES,
            {
                title: "Modules du pack de comportement",
                placeHolder: "Sélectionnez les modules à inclure dans le pack de comportement",
                canPickMany: true,
                ignoreFocusOut: true
            }
        );

        return selectedModuleItems?.map(item => item.label as "data" | "script");
    }

    /**
     * Affiche une boîte de dialogue pour sélectionner un dossier Minecraft à ouvrir.
     * @returns 
     */
    public static async askMinecraftFolderToOpen(): Promise<FolderPickItem | undefined> {
        const selectedFolderItem = await vscode.window.showQuickPick(
            PromptItems.MINECRAFT_FOLDERS_TO_OPEN,
            {
                title: "Ouvrir un dossier Minecraft",
                placeHolder: "Sélectionnez le dossier Minecraft à ouvrir",
                canPickMany: false,
                ignoreFocusOut: true
            }
        );

        return selectedFolderItem;
    }
}