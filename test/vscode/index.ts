import assert from 'node:assert/strict';
import { chmod, mkdtemp, mkdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { ExtensionApi } from '../../src/extension';
import { AddonMinecraftProject } from '../../src/core/minecraft/models/projects/AddonMinecraftProject';
import { MinecraftProjectConfig } from '../../src/core/minecraft/models/projects/MinecraftProjectConfig';
import { MinecraftStableGame } from '../../src/core/minecraft/models/games/MinecraftStableGame';
import { DynamicSourceResolver } from '../../src/services/schemas/DynamicSourceResolver';
import { AddonProjectScaffolder } from '../../src/services/projects/scaffolding/AddonProjectScaffolder';
import { MinecraftProjectManager } from '../../src/services/projects/MinecraftProjectManager';
import { MinecraftProjectLoader } from '../../src/services/projects/MinecraftProjectLoader';
import { ProjectDeployer } from '../../src/services/projects/output/ProjectDeployer';
import { ProjectExporter } from '../../src/services/projects/output/ProjectExporter';
import { ProjectOutputPreparer } from '../../src/services/projects/output/ProjectOutputPreparer';
import { MinecraftFileResolverService } from '../../src/services/minecraft/MinecraftFileResolverService';
import { ScriptApiService } from '../../src/services/projects/scaffolding/ScriptApiService';
import { RemoteDataService } from '../../src/services/network/RemoteDataService';
import { MinecraftGameManager } from '../../src/services/minecraft/MinecraftGameManager';
import { PromptService } from '../../src/services/prompts/PromptService';
import { AddonStructureOptions } from '../../src/core/minecraft/models/projects/AddonSetupTypes';
import { MinecraftProjectMetadata } from '../../src/core/minecraft/models/projects/MinecraftProjectConfig';
import { VscodeUtils } from '../../src/utils/VscodeUtils';

const metadata: MinecraftProjectMetadata = {
    type: 'addon',
    id: 'integration-addon',
    displayName: 'Integration Add-on',
    author: 'Integration Test',
    minecraftProduct: 'stable'
};

function getLoadedExtension(): vscode.Extension<ExtensionApi> {
    const extension = vscode.extensions.all.find(
        candidate => candidate.packageJSON.name === 'minecraft-bedrock-creators-utilities'
    ) as vscode.Extension<ExtensionApi> | undefined;
    assert.ok(extension, 'The extension under test must be loaded.');
    return extension;
}

async function linkLocalTypeScript(projectPath: string): Promise<void> {
    const localTypeScriptPath = path.join(projectPath, 'node_modules', 'typescript');
    await mkdir(path.dirname(localTypeScriptPath), { recursive: true });
    await symlink(
        path.join(getLoadedExtension().extensionPath, 'node_modules', 'typescript'),
        localTypeScriptPath,
        process.platform === 'win32' ? 'junction' : 'dir'
    );
}

async function withProcessPath<T>(newPath: string, operation: () => Promise<T>): Promise<T> {
    const originalPath = process.env.PATH;
    process.env.PATH = newPath;

    try {
        return await operation();
    } finally {
        if (originalPath === undefined) {
            delete process.env.PATH;
        } else {
            process.env.PATH = originalPath;
        }
    }
}

async function withoutGlobalTypeScript<T>(projectPath: string, operation: () => Promise<T>): Promise<T> {
    const emptyPath = path.join(projectPath, 'path-without-global-typescript');
    await mkdir(emptyPath);
    return withProcessPath(emptyPath, operation);
}

function quoteShellArgument(value: string): string {
    return `'${value.replace(/'/g, "'\\''")}'`;
}

async function readJson(uri: vscode.Uri): Promise<any> {
    const content = await vscode.workspace.fs.readFile(uri);
    return JSON.parse(Buffer.from(content).toString('utf8'));
}

async function verifyProjectExport(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-export-'));
    try {
        const behaviorPackPath = path.join(projectPath, 'addon', 'behavior_pack');
        await mkdir(behaviorPackPath, { recursive: true });
        await writeFile(path.join(behaviorPackPath, 'sample.txt'), 'archive content', 'utf8');

        const projectConfig = new MinecraftProjectConfig({
            metadata,
            options: { deploy: { prompt_to_launch_minecraft: true } }
        });
        const project = new AddonMinecraftProject(projectPath, projectConfig);

        await ProjectExporter.exportProject(project);

        const contents = JSON.parse(await readFile(path.join(behaviorPackPath, 'contents.json'), 'utf8'));
        const mcpackPath = path.join(projectPath, 'export', `${metadata.id}_bp.mcpack`);
        const mcaddonPath = path.join(projectPath, 'export', `${metadata.id}.mcaddon`);

        assert.deepEqual(contents, {});
        assert.ok((await stat(mcpackPath)).size > 0);
        assert.ok((await stat(mcaddonPath)).size > 0);
    } finally {
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyProjectExportPropagatesFilesystemErrors(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-export-error-'));
    const originalPrepareProjectForOutput = ProjectOutputPreparer.prepareProjectForOutput;
    const originalIsDirectory = VscodeUtils.isDirectory;

    try {
        const projectConfig = new MinecraftProjectConfig({
            metadata,
            options: { deploy: { prompt_to_launch_minecraft: true } }
        });
        const project = new AddonMinecraftProject(projectPath, projectConfig);
        ProjectOutputPreparer.prepareProjectForOutput = async () => ({});
        VscodeUtils.isDirectory = async () => {
            throw new Error('injected filesystem failure');
        };

        await assert.rejects(
            ProjectExporter.exportProject(project),
            /injected filesystem failure/
        );
    } finally {
        ProjectOutputPreparer.prepareProjectForOutput = originalPrepareProjectForOutput;
        VscodeUtils.isDirectory = originalIsDirectory;
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyProjectDeployment(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-deploy-project-'));
    const deployPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-deploy-target-'));

    try {
        const behaviorPackPath = path.join(projectPath, 'addon', 'behavior_pack');
        const deploymentFolder = path.join(deployPath, 'development_behavior_packs');
        await mkdir(behaviorPackPath, { recursive: true });
        await mkdir(deploymentFolder, { recursive: true });
        await writeFile(path.join(behaviorPackPath, 'sample.txt'), 'deployment content', 'utf8');

        const projectConfig = new MinecraftProjectConfig({
            metadata,
            options: { deploy: { prompt_to_launch_minecraft: true } }
        });
        const project = new AddonMinecraftProject(projectPath, projectConfig);
        const gameManager = new MinecraftGameManager();
        gameManager.getGameForProject = () => new MinecraftStableGame();
        gameManager.getComMojangFolder = async () => vscode.Uri.file(deployPath);

        await ProjectDeployer.deployProject(project, gameManager);

        const deployedPackPath = path.join(deploymentFolder, metadata.id);
        assert.equal(await readFile(path.join(deployedPackPath, 'sample.txt'), 'utf8'), 'deployment content');
        assert.deepEqual(JSON.parse(await readFile(path.join(deployedPackPath, 'contents.json'), 'utf8')), {});
    } finally {
        await rm(projectPath, { recursive: true, force: true });
        await rm(deployPath, { recursive: true, force: true });
    }
}

async function verifyResourcePackExportAndDeployment(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-resource-project-'));
    const deployPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-resource-target-'));

    try {
        const resourcePackPath = path.join(projectPath, 'addon', 'resource_pack');
        const texturePath = path.join(resourcePackPath, 'textures', 'blocks', 'sample.png');
        await mkdir(path.dirname(texturePath), { recursive: true });
        await writeFile(texturePath, 'sample texture', 'utf8');

        const resourceMetadata = { ...metadata, id: 'resource-only-addon' };
        const projectConfig = new MinecraftProjectConfig({
            metadata: resourceMetadata,
            options: { deploy: { prompt_to_launch_minecraft: true } }
        });
        const project = new AddonMinecraftProject(projectPath, projectConfig);

        await ProjectExporter.exportProject(project);

        const textureListPath = path.join(resourcePackPath, 'textures', 'textures_list.json');
        assert.deepEqual(JSON.parse(await readFile(textureListPath, 'utf8')), ['textures/blocks/sample.png']);
        assert.deepEqual(JSON.parse(await readFile(path.join(resourcePackPath, 'contents.json'), 'utf8')), {});
        assert.ok((await stat(path.join(projectPath, 'export', `${resourceMetadata.id}_rp.mcpack`))).size > 0);
        assert.ok((await stat(path.join(projectPath, 'export', `${resourceMetadata.id}.mcaddon`))).size > 0);

        const deploymentFolder = path.join(deployPath, 'development_resource_packs');
        await mkdir(deploymentFolder, { recursive: true });
        const gameManager = new MinecraftGameManager();
        gameManager.getGameForProject = () => new MinecraftStableGame();
        gameManager.getComMojangFolder = async () => vscode.Uri.file(deployPath);

        await ProjectDeployer.deployProject(project, gameManager);

        const deployedPackPath = path.join(deploymentFolder, resourceMetadata.id);
        assert.equal(
            await readFile(path.join(deployedPackPath, 'textures', 'blocks', 'sample.png'), 'utf8'),
            'sample texture'
        );
        assert.deepEqual(
            JSON.parse(await readFile(path.join(deployedPackPath, 'textures', 'textures_list.json'), 'utf8')),
            ['textures/blocks/sample.png']
        );
    } finally {
        await rm(projectPath, { recursive: true, force: true });
        await rm(deployPath, { recursive: true, force: true });
    }
}

async function verifyScriptCompilation(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-script-'));
    try {
        await mkdir(path.join(projectPath, 'addon', 'behavior_pack'), { recursive: true });
        await linkLocalTypeScript(projectPath);
        const projectConfig = new MinecraftProjectConfig({
            metadata,
            options: { deploy: { prompt_to_launch_minecraft: true } }
        });
        const project = new AddonMinecraftProject(projectPath, projectConfig);

        await ScriptApiService.createScriptApiStructure(projectPath, getLoadedExtension().extensionPath);
        await withoutGlobalTypeScript(
            projectPath,
            () => ProjectOutputPreparer.prepareProjectForOutput(project)
        );

        const compiledScriptPath = path.join(projectPath, 'addon', 'behavior_pack', 'scripts', 'main.js');
        assert.match(await readFile(compiledScriptPath, 'utf8'), /Hello from main\.ts!/);
        assert.deepEqual(JSON.parse(await readFile(path.join(projectPath, 'addon', 'behavior_pack', 'contents.json'), 'utf8')), {});
    } finally {
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyScriptCompilationFailure(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-script-error-'));
    try {
        const behaviorPackPath = path.join(projectPath, 'addon', 'behavior_pack');
        await mkdir(behaviorPackPath, { recursive: true });
        await linkLocalTypeScript(projectPath);
        const projectConfig = new MinecraftProjectConfig({
            metadata,
            options: { deploy: { prompt_to_launch_minecraft: true } }
        });
        const project = new AddonMinecraftProject(projectPath, projectConfig);

        await ScriptApiService.createScriptApiStructure(projectPath, getLoadedExtension().extensionPath);
        await writeFile(path.join(projectPath, 'addon', 'scripts', 'main.ts'), 'const invalid: string = 42;', 'utf8');

        await withoutGlobalTypeScript(
            projectPath,
            () => assert.rejects(
                ProjectOutputPreparer.prepareProjectForOutput(project),
                /Erreur lors de la compilation TypeScript/
            )
        );
        await assert.rejects(stat(path.join(behaviorPackPath, 'contents.json')));
    } finally {
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyGlobalTypeScriptFallback(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-script-fallback-'));
    try {
        const behaviorPackPath = path.join(projectPath, 'addon', 'behavior_pack');
        const globalBinPath = path.join(projectPath, 'global-bin');
        const fallbackMarkerPath = path.join(projectPath, 'global-tsc-invoked.txt');
        await mkdir(behaviorPackPath, { recursive: true });
        await mkdir(globalBinPath);

        const projectConfig = new MinecraftProjectConfig({
            metadata,
            options: { deploy: { prompt_to_launch_minecraft: true } }
        });
        const project = new AddonMinecraftProject(projectPath, projectConfig);
        await ScriptApiService.createScriptApiStructure(projectPath, getLoadedExtension().extensionPath);
        await assert.rejects(stat(path.join(projectPath, 'node_modules', 'typescript', 'bin', 'tsc')));

        const extensionPath = getLoadedExtension().extensionPath;
        const extensionTypeScriptPath = path.join(extensionPath, 'node_modules', 'typescript', 'bin', 'tsc');
        const fallbackCommandPath = path.join(globalBinPath, process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
        if (process.platform === 'win32') {
            await writeFile(
                fallbackCommandPath,
                [
                    '@echo off',
                    `echo invoked > "${fallbackMarkerPath}"`,
                    `"${process.execPath}" "${extensionTypeScriptPath}" %*`,
                    'exit /b %errorlevel%',
                    ''
                ].join('\r\n'),
                'utf8'
            );
        } else {
            await writeFile(
                fallbackCommandPath,
                [
                    '#!/bin/sh',
                    `printf invoked > ${quoteShellArgument(fallbackMarkerPath)}`,
                    `exec ${quoteShellArgument(process.execPath)} ${quoteShellArgument(extensionTypeScriptPath)} "$@"`,
                    ''
                ].join('\n'),
                'utf8'
            );
            await chmod(fallbackCommandPath, 0o755);
        }

        await withProcessPath(globalBinPath, () => ProjectOutputPreparer.prepareProjectForOutput(project));

        assert.equal((await readFile(fallbackMarkerPath, 'utf8')).trim(), 'invoked');
        assert.match(
            await readFile(path.join(behaviorPackPath, 'scripts', 'main.js'), 'utf8'),
            /Hello from main\.ts!/
        );
    } finally {
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyProjectInitializationCleanup(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-cleanup-'));
    try {
        await mkdir(path.join(projectPath, '.vscode'), { recursive: true });
        await mkdir(path.join(projectPath, 'addon', 'behavior_pack'), { recursive: true });
        await mkdir(path.join(projectPath, 'node_modules', 'typescript'), { recursive: true });
        await writeFile(path.join(projectPath, '.vscode', 'settings.json'), '{}', 'utf8');
        await writeFile(path.join(projectPath, '.mcbe_project.json'), '{}', 'utf8');
        await writeFile(path.join(projectPath, 'addon', 'behavior_pack', 'manifest.json'), '{}', 'utf8');
        await writeFile(path.join(projectPath, 'package.json'), '{}', 'utf8');
        await writeFile(path.join(projectPath, 'package-lock.json'), '{}', 'utf8');
        await writeFile(path.join(projectPath, 'node_modules', 'typescript', 'package.json'), '{}', 'utf8');
        await writeFile(path.join(projectPath, 'keep-me.txt'), 'unrelated content', 'utf8');

        await AddonProjectScaffolder.removeGeneratedEntries(projectPath);

        for (const entry of ['.vscode', '.mcbe_project.json', 'addon', 'package.json', 'package-lock.json', 'node_modules']) {
            await assert.rejects(stat(path.join(projectPath, entry)));
        }
        assert.equal(await readFile(path.join(projectPath, 'keep-me.txt'), 'utf8'), 'unrelated content');
    } finally {
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyProjectLoaderMissingConfigBehavior(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-no-project-'));
    const projectFolder = vscode.Uri.file(projectPath);

    try {
        assert.equal(await MinecraftProjectLoader.loadIfPresent(projectFolder), undefined);
        await assert.rejects(
            MinecraftProjectLoader.load(projectFolder),
            /fichier de configuration manquant/
        );
    } finally {
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyInitCommandRollsBackOnFailure(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-init-failure-'));
    const projectFolder = vscode.Uri.file(projectPath);
    const originalShowOpenDialog = vscode.window.showOpenDialog;
    const originalShowErrorMessage = vscode.window.showErrorMessage;
    const originalAskProjectMetadata = PromptService.askProjectMetadata;
    const originalAskAddonPackTypes = PromptService.askAddonPackTypes;
    const originalAskBehaviorPackModuleTypes = PromptService.askBehaviorPackModuleTypes;
    const originalCreateScaffold = AddonProjectScaffolder.createAddonStructure;
    const errorMessages: string[] = [];

    try {
        vscode.window.showOpenDialog = async () => [projectFolder];
        vscode.window.showErrorMessage = (async (message: string) => {
            errorMessages.push(message);
            return undefined;
        }) as typeof vscode.window.showErrorMessage;
        PromptService.askProjectMetadata = async () => metadata;
        PromptService.askAddonPackTypes = async () => ['behavior_pack'];
        PromptService.askBehaviorPackModuleTypes = async () => ['data'];
        AddonProjectScaffolder.createAddonStructure = async (folderPath) => {
            const partialPackFolder = path.join(folderPath, 'addon', 'behavior_pack');
            await mkdir(partialPackFolder, { recursive: true });
            await writeFile(path.join(partialPackFolder, 'partial.txt'), 'partial scaffolding', 'utf8');
            throw new Error('injected scaffolding failure');
        };

        await vscode.commands.executeCommand('minecraft-bedrock-creators-utilities.initProject');

        assert.ok(errorMessages.some(message => message.includes('injected scaffolding failure')));
        assert.deepEqual(await vscode.workspace.fs.readDirectory(projectFolder), []);
    } finally {
        vscode.window.showOpenDialog = originalShowOpenDialog;
        vscode.window.showErrorMessage = originalShowErrorMessage;
        PromptService.askProjectMetadata = originalAskProjectMetadata;
        PromptService.askAddonPackTypes = originalAskAddonPackTypes;
        PromptService.askBehaviorPackModuleTypes = originalAskBehaviorPackModuleTypes;
        AddonProjectScaffolder.createAddonStructure = originalCreateScaffold;
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyInitScriptApiPromptFlow(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-init-script-prompt-'));
    const projectFolder = vscode.Uri.file(projectPath);
    const originalShowOpenDialog = vscode.window.showOpenDialog;
    const originalShowInputBox = vscode.window.showInputBox;
    const originalShowQuickPick = vscode.window.showQuickPick;
    const originalCreateAddonStructure = AddonProjectScaffolder.createAddonStructure;
    const originalExecuteCommand = vscode.commands.executeCommand;

    const inputValues = ['my_script_addon', 'My Script Add-on', 'Tester'];
    const quickPickTitles: string[] = [];
    let receivedModuleNames: string[] = [];
    let capturedScriptModules: Record<string, { version: string; npmVersion: string }> | undefined;

    try {
        vscode.window.showOpenDialog = async () => [projectFolder];
        vscode.window.showInputBox = async () => inputValues.shift();
        vscode.window.showQuickPick = (async (items: readonly any[] | Thenable<readonly any[]>, options?: vscode.QuickPickOptions) => {
            const resolvedItems = await items;
            const title = options?.title ?? '';
            quickPickTitles.push(title);

            if (title === 'Produit Minecraft') {
                return resolvedItems.find(item => item.label === 'stable');
            }
            if (title === "Types de packs de l'addon") {
                return resolvedItems.filter(item => item.label === 'behavior_pack');
            }
            if (title === 'Modules du pack de comportement') {
                return resolvedItems.filter(item => item.label === 'data' || item.label === 'script');
            }
            if (title === "Modules de l'API Script") {
                receivedModuleNames = [...resolvedItems];
                return ['@minecraft/server'];
            }
            if (title === 'Version du module @minecraft/server') {
                return resolvedItems[0];
            }

            return undefined;
        }) as typeof vscode.window.showQuickPick;

        AddonProjectScaffolder.createAddonStructure = async (_folder, _metadata, options) => {
            capturedScriptModules = options.scriptApiModules;
        };
        vscode.commands.executeCommand = (async (command: string, ...args: any[]) => {
            if (command === 'vscode.openFolder') {
                return undefined;
            }
            return originalExecuteCommand(command, ...args);
        }) as typeof vscode.commands.executeCommand;

        await originalExecuteCommand('minecraft-bedrock-creators-utilities.initProject');

        assert.deepEqual(quickPickTitles, [
            'Produit Minecraft',
            "Types de packs de l'addon",
            'Modules du pack de comportement',
            "Modules de l'API Script",
            'Version du module @minecraft/server'
        ]);
        assert.ok(receivedModuleNames.includes('@minecraft/server'));
        assert.ok(capturedScriptModules?.['@minecraft/server']?.version);
    } finally {
        vscode.window.showOpenDialog = originalShowOpenDialog;
        vscode.window.showInputBox = originalShowInputBox;
        vscode.window.showQuickPick = originalShowQuickPick;
        AddonProjectScaffolder.createAddonStructure = originalCreateAddonStructure;
        vscode.commands.executeCommand = originalExecuteCommand;
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyJsonDiagnosticsActivation(remoteDataService: RemoteDataService): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-json-assistance-'));
    const workspaceIndex = vscode.workspace.workspaceFolders?.length ?? 0;
    const originalFetchVersionedSchema = remoteDataService.fetchVersionedSchema.bind(remoteDataService);
    let workspaceAdded = false;

    try {
        const behaviorPackPath = path.join(projectPath, 'addon', 'behavior_pack');
        const entityPath = path.join(behaviorPackPath, 'entities', 'sample.json');
        await mkdir(path.dirname(entityPath), { recursive: true });
        await writeFile(
            path.join(behaviorPackPath, 'manifest.json'),
            JSON.stringify({ modules: [{ type: 'data' }] }),
            'utf8'
        );
        await writeFile(entityPath, '{}', 'utf8');

        remoteDataService.fetchVersionedSchema = async () => ({
            baseSchema: { type: 'object', required: ['extensionLifecycleProbe'] },
            versionedChanges: []
        });

        workspaceAdded = vscode.workspace.updateWorkspaceFolders(workspaceIndex, 0, {
            uri: vscode.Uri.file(projectPath),
            name: 'JSON assistance integration test'
        });
        assert.equal(workspaceAdded, true);

        const document = await vscode.workspace.openTextDocument(vscode.Uri.file(entityPath));
        let hasExpectedDiagnostic = false;
        for (let attempt = 0; attempt < 50; attempt++) {
            hasExpectedDiagnostic = vscode.languages.getDiagnostics(document.uri)
                .some(diagnostic => diagnostic.message === 'Missing property "extensionLifecycleProbe".');
            if (hasExpectedDiagnostic) {
                break;
            }

            await new Promise(resolve => setTimeout(resolve, 20));
        }

        assert.equal(hasExpectedDiagnostic, true, 'Opening a Minecraft JSON document should trigger schema diagnostics.');
    } finally {
        remoteDataService.fetchVersionedSchema = originalFetchVersionedSchema;
        if (workspaceAdded) {
            vscode.workspace.updateWorkspaceFolders(workspaceIndex, 1);
        }
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyManifestCacheInvalidation(): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-manifest-cache-'));
    const fileResolver = new MinecraftFileResolverService(new MinecraftGameManager());

    try {
        const manifestPath = path.join(projectPath, 'manifest.json');
        const texturePath = path.join(projectPath, 'textures', 'terrain_texture.json');
        await mkdir(path.dirname(texturePath), { recursive: true });
        await writeFile(manifestPath, JSON.stringify({ modules: [{ type: 'data' }] }), 'utf8');
        await writeFile(texturePath, '{}', 'utf8');

        const textureUri = vscode.Uri.file(texturePath);
        let resolvedFileType = await fileResolver.resolveFileType(textureUri);
        assert.equal(resolvedFileType, undefined);

        await writeFile(manifestPath, JSON.stringify({ modules: [{ type: 'resources' }] }), 'utf8');
        fileResolver.invalidatePackCache(vscode.Uri.file(manifestPath));
        resolvedFileType = await fileResolver.resolveFileType(textureUri);

        assert.equal(resolvedFileType?.id, 'resource_pack/textures/terrain_texture.json');
    } finally {
        fileResolver.dispose();
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyAddScriptApiCancellation(
    projectManager: MinecraftProjectManager,
    fileResolver: MinecraftFileResolverService
): Promise<void> {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-add-script-api-cancel-'));
    const behaviorPackPath = path.join(projectPath, 'addon', 'behavior_pack');
    const manifestPath = path.join(behaviorPackPath, 'manifest.json');
    const originalGetProject = projectManager.getProject.bind(projectManager);
    const originalGetDataDrivenFiles = fileResolver.getDataDrivenFiles.bind(fileResolver);
    const originalAskScriptApiModules = PromptService.askScriptApiModules;
    const originalCreateScriptApiStructure = ScriptApiService.createScriptApiStructure;
    let structureCreated = false;

    try {
        await mkdir(behaviorPackPath, { recursive: true });
        const manifest = {
            modules: [{ type: 'data', uuid: 'behavior-pack-id', version: [1, 0, 0] }]
        };
        await writeFile(manifestPath, JSON.stringify(manifest), 'utf8');

        const projectConfig = new MinecraftProjectConfig({
            metadata,
            options: { deploy: { prompt_to_launch_minecraft: true } }
        });
        const project = new AddonMinecraftProject(projectPath, projectConfig);
        projectManager.getProject = () => project;
        fileResolver.getDataDrivenFiles = async () => [vscode.Uri.file(manifestPath)];
        PromptService.askScriptApiModules = async () => undefined;
        ScriptApiService.createScriptApiStructure = async () => {
            structureCreated = true;
        };

        await vscode.commands.executeCommand('minecraft-bedrock-creators-utilities.addScriptApi');

        assert.equal(structureCreated, false);
        assert.deepEqual(JSON.parse(await readFile(manifestPath, 'utf8')), manifest);
    } finally {
        projectManager.getProject = originalGetProject;
        fileResolver.getDataDrivenFiles = originalGetDataDrivenFiles;
        PromptService.askScriptApiModules = originalAskScriptApiModules;
        ScriptApiService.createScriptApiStructure = originalCreateScriptApiStructure;
        await rm(projectPath, { recursive: true, force: true });
    }
}

async function verifyExtensionLifecycle(): Promise<void> {
    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes('minecraft-bedrock-creators-utilities.initProject'));
    assert.ok(commands.includes('minecraft-bedrock-creators-utilities.exportProject'));
    assert.ok(commands.includes('minecraft-bedrock-creators-utilities.toggleAutoDeploy'));
    assert.ok(!commands.includes('minecraft-bedrock-creators-utilities.openMolangEditor'));

    const projectManager = new MinecraftProjectManager();
    const gameManager = new MinecraftGameManager();
    const fileResolver = new MinecraftFileResolverService(gameManager);
    const remoteDataService = new RemoteDataService();
    const dynamicSourceResolver = new DynamicSourceResolver(projectManager, gameManager, fileResolver, remoteDataService);
    const projectChangeEvents: Array<string | undefined> = [];
    const changeSubscription = projectManager.onDidChangeProject((project) => {
        projectChangeEvents.push(project?.id);
    });

    try {
        await projectManager.initialize();
        assert.equal(projectManager.hasProject(), false);
        assert.equal(projectManager.findProject(), undefined);
        assert.deepEqual(projectChangeEvents, []);
        assert.deepEqual(
            await dynamicSourceResolver.getDynamicExampleSourceValues({ source: 'texture_paths', scope: 'project' }),
            []
        );

        const originalVoxelShapeHandler = dynamicSourceResolver.behaviorPack.getVoxelShapeIds.bind(dynamicSourceResolver.behaviorPack);
        const originalWaterSettingsHandler = dynamicSourceResolver.resourcePack.getWaterSettingsIds.bind(dynamicSourceResolver.resourcePack);
        dynamicSourceResolver.behaviorPack.getVoxelShapeIds = async () => ['voxel_shape'];
        dynamicSourceResolver.resourcePack.getWaterSettingsIds = async () => ['water_settings'];
        try {
            assert.deepEqual(
                await dynamicSourceResolver.getDynamicExampleSourceValues('voxel_shape_ids'),
                ['voxel_shape']
            );
        } finally {
            dynamicSourceResolver.behaviorPack.getVoxelShapeIds = originalVoxelShapeHandler;
            dynamicSourceResolver.resourcePack.getWaterSettingsIds = originalWaterSettingsHandler;
        }
    } finally {
        changeSubscription.dispose();
        fileResolver.dispose();
        projectManager.dispose();
        assert.equal(projectManager.hasProject(), false);
        projectManager.dispose();
    }
}

export async function run(): Promise<void> {
    const extension = getLoadedExtension();
    const api = await extension.activate();
    assert.equal(extension.isActive, true);

    const projectPath = await mkdtemp(path.join(tmpdir(), 'mbcu-vscode-addon-'));
    const projectFolder = vscode.Uri.file(projectPath);

    try {
        const options: AddonStructureOptions = {
            packTypes: ['behavior_pack', 'resource_pack'],
            behaviorPackModuleTypes: ['data']
        };
        await AddonProjectScaffolder.createAddonStructure(projectPath, metadata, options, extension.extensionPath);

        const addonFolder = vscode.Uri.joinPath(projectFolder, 'addon');
        const behaviorPackFolder = vscode.Uri.joinPath(addonFolder, 'behavior_pack');
        const resourcePackFolder = vscode.Uri.joinPath(addonFolder, 'resource_pack');
        const behaviorManifest = await readJson(vscode.Uri.joinPath(behaviorPackFolder, 'manifest.json'));
        const resourceManifest = await readJson(vscode.Uri.joinPath(resourcePackFolder, 'manifest.json'));
        const packageJson = await readJson(vscode.Uri.joinPath(projectFolder, 'package.json'));
        const sourceIcon = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(
            extension.extensionUri,
            'assets',
            'icons',
            'default_pack_icon.png'
        ));
        const behaviorIcon = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(behaviorPackFolder, 'pack_icon.png'));
        const resourceIcon = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(resourcePackFolder, 'pack_icon.png'));

        assert.deepEqual(behaviorManifest.dependencies, [{
            uuid: resourceManifest.header.uuid,
            version: resourceManifest.header.version
        }]);
        assert.deepEqual(resourceManifest.dependencies, [{
            uuid: behaviorManifest.header.uuid,
            version: behaviorManifest.header.version
        }]);
        assert.equal(resourceManifest.header.pack_scope, 'world');
        assert.deepEqual(packageJson.dependencies, {});
        assert.deepEqual(behaviorIcon, sourceIcon);
        assert.deepEqual(resourceIcon, sourceIcon);
        assert.equal(
            Buffer.from(await vscode.workspace.fs.readFile(vscode.Uri.joinPath(behaviorPackFolder, 'texts', 'en_US.lang'))).toString('utf8'),
            'pack.name=Integration Add-on BP [v0.0.1] - by Integration Test\npack.description=Pack for Integration Add-on - Created by Integration Test'
        );
    } finally {
        await rm(projectPath, { recursive: true, force: true });
    }

    await verifyProjectExport();
    await verifyProjectExportPropagatesFilesystemErrors();
    await verifyProjectDeployment();
    await verifyResourcePackExportAndDeployment();
    await verifyScriptCompilation();
    await verifyScriptCompilationFailure();
    await verifyGlobalTypeScriptFallback();
    await verifyProjectInitializationCleanup();
    await verifyProjectLoaderMissingConfigBehavior();
    await verifyInitCommandRollsBackOnFailure();
    await verifyInitScriptApiPromptFlow();
    await verifyJsonDiagnosticsActivation(api.remoteDataService);
    await verifyManifestCacheInvalidation();
    await verifyAddScriptApiCancellation(api.projectManager, api.fileResolver);
    await verifyExtensionLifecycle();
    console.log('VS Code Add-on scaffolding, export, deployment, and Script API integration tests passed.');
}
