import * as vscode from "vscode";
import { ExtensionConfig } from "../../core/ExtensionConfig";
import { FolderPickItem, PromptItems } from "./PromptItems";
import { MinecraftAddonPackType, MinecraftProduct } from "../../core/minecraft/models/MinecraftTypes";
import { MinecraftProjectMetadata } from "../../types/projectConfig";
import { AddonScriptApiModules } from "../../types/addonProjectSetup";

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
     * @param minecraftProduct Le produit Minecraft ciblé (Stable ou Preview) pour filtrer les versions des modules de l'API Script à proposer à l'utilisateur en fonction de la version de Minecraft ciblée par le projet.
     * @throws {Error} Si aucun projet Minecraft n'est chargé, ou si la récupération des modules de l'API Script depuis le serveur échoue, ou si la création de la structure de l'API Script dans le projet échoue.
     * @returns 
     */
    public static async askScriptApiModules(minecraftProduct: MinecraftProduct): Promise<AddonScriptApiModules | undefined> {
        let minecraftScriptApiModules: Response;
        try { // Tente de récupérer les modules de l'API Script depuis le repo github de mon projet
            minecraftScriptApiModules = await fetch(ExtensionConfig.SCHEMA_BASE_URL + "minecraftScriptApiModules/stable.json");
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Erreur lors de la récupération des modules de l'API Script depuis le serveur : ${error.message}`);
            }

            throw error;
        }

        if (! minecraftScriptApiModules.ok) { // Si la réponse du serveur n'est pas OK (ex: 404, 500, etc.), on considère que la récupération a échoué et on affiche une erreur à l'utilisateur
            throw new Error("Impossible de récupérer les modules de l'API Script depuis le serveur.");
        }

        const minecraftScriptApiModulesData = await minecraftScriptApiModules.json() as Record<string, any>; // On parse la réponse JSON
        const moduleNames = Object.keys(minecraftScriptApiModulesData); // On récupère les noms des modules de l'API Script à partir de la réponse

        if (moduleNames.length === 0) { // Si aucun module n'est trouvé dans la réponse, on affiche une erreur à l'utilisateur
            throw new Error("Aucun module de l'API Script trouvé sur le serveur.");
        }
        
        // Affiche une boîte de dialogue pour sélectionner les modules de l'API Script à inclure
        const selectedModules = await vscode.window.showQuickPick(moduleNames, {
            title: "Modules de l'API Script",
            placeHolder: "Sélectionnez les modules à inclure",
            canPickMany: true
        });

        if (!selectedModules || selectedModules.length === 0) { // Si l'utilisateur n'a sélectionné aucun module, on considère que l'opération a été annulée et on retourne undefined
            return;
        }

        const selectedWithVersions: AddonScriptApiModules = {}; // On prépare un objet pour stocker les modules sélectionnés avec leurs versions correspondantes
        for (const module of selectedModules) { // Pour chaque module sélectionné
            const versions: string[] = []; // Tableau qui va contenir les versions disponibles pour le module sélectionné, à afficher dans la boîte de dialogue de sélection de version. On va ajouter les versions dans cet ordre : stables (de la plus récente à la plus ancienne), puis si le produit Minecraft ciblé est Stable on ajoute la Beta Stable, sinon on ajoute la Release Candidate Preview et la Beta Preview (de la plus récente à la plus ancienne)
            const versionMap: Record<string, string> = {}; // Objet qui va faire le lien entre les versions affichées à l'utilisateur (clés) et les versions npm correspondantes (valeurs), nécessaire pour ensuite ajouter la bonne version npm dans le package.json du projet en fonction de la version sélectionnée par l'utilisateur

            const moduleVersionInfos = minecraftScriptApiModulesData[module]; // On récupère les informations de version pour le module sélectionné à partir de la réponse du serveur
            if (Array.isArray(moduleVersionInfos.stable_versions)) { // Si des versions stables sont disponibles pour le module sélectionné
                // On fait une copie (.slice) pour ne pas modifier l'original, puis reverse
                const stableVersions = moduleVersionInfos.stable_versions.slice().reverse();
                versions.push(...stableVersions); // On ajoute les versions stables à la liste des versions à afficher
                for (const v of stableVersions) { // On ajoute les versions stables dans le versionMap pour faire le lien entre la version affichée et la version npm correspondante
                    versionMap[v] = v;
                }
            }

            if (minecraftProduct === "stable") { // Si le projet cible la version Stable de Minecraft
                // On ajoutee la Beta Stable (Si elle existe)
                if (moduleVersionInfos.last_beta_version_stable) {
                    for (const [v, npmV] of Object.entries(moduleVersionInfos.last_beta_version_stable)) {
                        versions.unshift(v);
                        versionMap[v] = npmV as string;
                    }
                }
            } else { // Si le projet cible la version Preview de Minecraft
                // On ajoute la Release Candidate Preview (Si elle existe)
                if (moduleVersionInfos.last_release_candidate_version_preview) {
                    for (const [v, npmV] of Object.entries(moduleVersionInfos.last_release_candidate_version_preview)) {
                        versions.unshift(v);
                        versionMap[v] = npmV as string;
                    }
                }

                // // On ajoute la Beta Preview (Si elle existe)
                if (moduleVersionInfos.last_beta_version_preview) {
                    for (const [v, npmV] of Object.entries(moduleVersionInfos.last_beta_version_preview)) {
                        versions.unshift(v);
                        versionMap[v] = npmV as string;
                    }
                }
            }

            // Si aucune version n'est disponible pour le module sélectionné, on affiche un message d'avertissement et on passe au module suivant
            if (versions.length === 0) {
                vscode.window.showWarningMessage(`Aucune version trouvée pour le module ${module}`);
                continue;
            }

            // Affiche une boîte de dialogue pour sélectionner la version du module sélectionné à inclure
            const version = await vscode.window.showQuickPick(versions, {
                title: `Version du module ${module}`,
                placeHolder: `Sélectionnez la version du module ${module}`,
                ignoreFocusOut: true
            });

            if (version) { // Si l'utilisateur a sélectionné une version, on l'ajoute à la liste des modules sélectionnés avec la version correspondante
                selectedWithVersions[module] = {
                    version: version,
                    npmVersion: versionMap[version]
                };
            }
        }

        return selectedWithVersions;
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