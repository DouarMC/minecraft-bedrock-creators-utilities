import * as vscode from "vscode";

import { VscodeUtils } from "./vscode-utils/VscodeUtils";
import { Feature } from "./features/Feature";
import { InitProjectFeature } from "./features/projectInit/InitProjectFeature";
import { MinecraftProjectManager } from "./services/projects/MinecraftProjectManager";
import { MinecraftGameManager } from "./services/minecraft/MinecraftGameManager";
import { DeployProjectFeature } from "./features/projectDeploy/DeployProjectFeature";
import { ToggleAutoDeployFeature } from "./features/projectDeploy/ToggleAutoDeployFeature";
import { ExploreMinecraftFoldersFeature } from "./features/exploreMinecraftFolders/ExploreMinecraftFoldersFeature";
import { ExportProjectFeature } from "./features/projectExport/ExportProjectFeature";
import { AddScriptApiFeature } from "./features/projectManage/AddScriptApiFeature";
import { MinecraftSchemaFeature } from "./features/schema/MinecraftSchemaFeature";
import { McStatsVisualizerFeature } from "./features/mcstats/McStatsVisualizerFeature";
import { BrArchiveExtractorFeature } from "./features/mcstats/BrArchiveExtractorFeature";

export async function activate(context: vscode.ExtensionContext) {
    console.log("[MBCU] Activating Minecraft Bedrock Code Utils extension...");

    // Initialise le contexte de l'extension pour qu'il soit accessible dans d'autres classes et fonctions
    VscodeUtils.initializeContext(context);

    // Initialise le gestionnaire de projet Minecraft pour gérer le projet actuellement chargé dans l'extension
    await MinecraftProjectManager.initialize(context.subscriptions);

    // Initialise le gestionnaire de jeu Minecraft pour vérifier les installations de Minecraft Bedrock (Stable et Preview)
    await MinecraftGameManager.initialize();

    /**
     * Enregistre toutes les fonctionnalités de l'extension. Chaque fonctionnalité est une instance de la classe abstraite Feature, qui doit implémenter la méthode register() pour s'enregistrer auprès de VSCode.
     */
    const features: Feature[] = [
        new InitProjectFeature(context),
        new DeployProjectFeature(context),
        new ToggleAutoDeployFeature(context),
        new ExploreMinecraftFoldersFeature(context),
        new ExportProjectFeature(context),
        new AddScriptApiFeature(context),
        new MinecraftSchemaFeature(context),
        new McStatsVisualizerFeature(context),
        new BrArchiveExtractorFeature(context)
    ];

    for (const feature of features) {
        feature.register();
        console.log(`[MBCU] Feature registered: ${feature.constructor.name}`);
    }
}

export function deactivate() {
    MinecraftProjectManager.dispose();
    VscodeUtils.clearContext();
}