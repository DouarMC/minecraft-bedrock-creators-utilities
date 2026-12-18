import * as vscode from "vscode";
import { Feature } from "./features/Feature";
import { ExtensionLogger } from "./services/logging/ExtensionLogger";
import { InitProjectFeature } from "./features/projectInit/InitProjectFeature";
import { MinecraftProjectManager } from "./services/projects/MinecraftProjectManager";
import { MinecraftGameManager } from "./services/minecraft/MinecraftGameManager";
import { MinecraftFileResolverService } from "./services/minecraft/MinecraftFileResolverService";
import { RemoteDataService } from "./services/network/RemoteDataService";
import { MinecraftSchemaService } from "./services/schemas/MinecraftSchemaService";
import { DynamicSourceResolver } from "./services/schemas/DynamicSourceResolver";
import { DeployProjectFeature } from "./features/projectDeploy/DeployProjectFeature";
import { ToggleAutoDeployFeature } from "./features/projectDeploy/ToggleAutoDeployFeature";
import { ExploreMinecraftFoldersFeature } from "./features/exploreMinecraftFolders/ExploreMinecraftFoldersFeature";
import { ExportProjectFeature } from "./features/projectExport/ExportProjectFeature";
import { AddScriptApiFeature } from "./features/projectManage/AddScriptApiFeature";
import { UpdateScriptApiFeature } from "./features/projectManage/UpdateScriptApiFeature";
import { MinecraftSchemaFeature } from "./features/schema/MinecraftSchemaFeature";
import { McStatsVisualizerFeature } from "./features/mcstats/McStatsVisualizerFeature";
import { BrArchiveExtractorFeature } from "./features/brarchive/BrArchiveExtractorFeature";
import { MinecraftSidebarFeature } from "./features/sidebar/MinecraftSidebarFeature";

export interface ExtensionApi {
    readonly projectManager: MinecraftProjectManager;
    readonly gameManager: MinecraftGameManager;
    readonly fileResolver: MinecraftFileResolverService;
    readonly remoteDataService: RemoteDataService;
}

export async function activate(context: vscode.ExtensionContext): Promise<ExtensionApi> {
    const logger = new ExtensionLogger();
    context.subscriptions.push(logger);
    ExtensionLogger.info("Activating Minecraft Bedrock Creators Utilities extension...");

    // Initialise le gestionnaire de projet Minecraft pour gérer le projet actuellement chargé dans l'extension
    const minecraftProjectManager = new MinecraftProjectManager();
    context.subscriptions.push(minecraftProjectManager);
    await minecraftProjectManager.initialize();

    // Initialise le gestionnaire de jeu Minecraft pour vérifier les installations de Minecraft Bedrock (Stable et Preview)
    const minecraftGameManager = new MinecraftGameManager();
    await minecraftGameManager.initialize();

    // Initialise le résolveur de fichiers Minecraft (cache des packs et résolution des fichiers data-driven)
    const minecraftFileResolver = new MinecraftFileResolverService(minecraftGameManager);
    context.subscriptions.push(minecraftFileResolver);
    minecraftFileResolver.initialize();

    // Initialise le client réseau avec cache pour les schémas et catalogues distants
    const remoteDataService = new RemoteDataService();

    // Initialise les services de résolution de schémas et de suggestions dynamiques
    const minecraftSchemaService = new MinecraftSchemaService(minecraftFileResolver, remoteDataService);
    const dynamicSourceResolver = new DynamicSourceResolver(
        minecraftProjectManager,
        minecraftGameManager,
        minecraftFileResolver,
        remoteDataService
    );

    const toggleAutoDeployFeature = new ToggleAutoDeployFeature(
        context,
        minecraftProjectManager,
        minecraftGameManager,
        minecraftFileResolver
    );

    /**
     * Enregistre toutes les fonctionnalités de l'extension. Chaque fonctionnalité est une instance de la classe abstraite Feature, qui doit implémenter la méthode register() pour s'enregistrer auprès de VSCode.
     */
    const features: Feature[] = [
        new InitProjectFeature(context, remoteDataService),
        new DeployProjectFeature(context, minecraftProjectManager, minecraftGameManager, minecraftFileResolver),
        toggleAutoDeployFeature,
        new ExploreMinecraftFoldersFeature(context, minecraftGameManager),
        new ExportProjectFeature(context, minecraftProjectManager, minecraftFileResolver),
        new AddScriptApiFeature(context, minecraftProjectManager, minecraftFileResolver, remoteDataService),
        new UpdateScriptApiFeature(context, minecraftProjectManager, minecraftFileResolver, remoteDataService),
        new MinecraftSchemaFeature(context, minecraftSchemaService, dynamicSourceResolver),
        new McStatsVisualizerFeature(context),
        new BrArchiveExtractorFeature(context),
        new MinecraftSidebarFeature(context, minecraftProjectManager, toggleAutoDeployFeature)
    ];

    for (const feature of features) {
        feature.register();
        ExtensionLogger.info(`Feature registered: ${feature.constructor.name}`);
    }

    return {
        projectManager: minecraftProjectManager,
        gameManager: minecraftGameManager,
        fileResolver: minecraftFileResolver,
        remoteDataService
    };
}

export function deactivate() {
    // Les ressources sont libérées via context.subscriptions
}