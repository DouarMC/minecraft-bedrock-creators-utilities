import * as path from 'path';
import * as vscode from 'vscode';
import { ExtensionLogger } from '../logging/ExtensionLogger';
import * as JsonParser from 'jsonc-parser';
import { minimatch } from 'minimatch';
import { MinecraftFileType } from '../../core/minecraft/fileTypes/MinecraftFileType';
import { minecraftFileRegistry } from '../../core/minecraft/fileTypes/minecraftFileRegistry';
import { MinecraftFileId } from '../../core/minecraft/fileTypes/MinecraftFileId';
import { MinecraftPack } from '../../core/minecraft/models/MinecraftPack';
import { MinecraftGame } from '../../core/minecraft/models/games/MinecraftGame';
import { AddonMinecraftProject } from '../../core/minecraft/models/projects/AddonMinecraftProject';
import { MinecraftProject } from '../../core/minecraft/models/projects/MinecraftProject';
import { BrArchiveUtils } from '../../core/minecraft/BrArchiveUtils';
import { VscodeUtils } from '../../utils/VscodeUtils';
import { MinecraftGameManager } from './MinecraftGameManager';

/**
 * Résout les types de fichiers Minecraft à partir d'un URI et recherche les fichiers data-driven
 * associés à un projet utilisateur ou à une installation vanilla de Minecraft Bedrock.
 */
export class MinecraftFileResolverService implements vscode.Disposable {
    private static readonly MINIMATCH_OPTIONS = { dot: true, nocase: true };

    private readonly gameManager: MinecraftGameManager;
    private readonly packCache = new Map<string, MinecraftPack>();
    private readonly listeners: vscode.Disposable[] = [];
    private isDisposed = false;

    public constructor(gameManager: MinecraftGameManager) {
        this.gameManager = gameManager;
    }

    /**
     * Démarre la surveillance des fichiers `manifest.json` pour invalider automatiquement le cache des packs.
     */
    public initialize(): void {
        if (this.isDisposed) {
            throw new Error("Impossible d'initialiser un MinecraftFileResolverService déjà libéré.");
        }

        this.disposeListeners();

        const watcher = vscode.workspace.createFileSystemWatcher('**/manifest.json');
        const invalidate = (uri: vscode.Uri) => this.invalidatePackCache(uri);

        this.listeners.push(
            watcher,
            watcher.onDidChange(invalidate),
            watcher.onDidCreate(invalidate),
            watcher.onDidDelete(invalidate)
        );
    }

    /**
     * Libère les watchers enregistrés et vide le cache des packs.
     */
    public dispose(): void {
        if (this.isDisposed) {
            return;
        }

        this.isDisposed = true;
        this.disposeListeners();
        this.clearPackCache();
    }

    /**
     * Retourne tous les types de fichiers Minecraft déclarés dans `minecraftFileRegistry`.
     */
    public getAllFileTypes(): MinecraftFileType[] {
        return Object.values(minecraftFileRegistry);
    }

    /**
     * Invalide l'entrée de cache associée à un `manifest.json` donné.
     */
    public invalidatePackCache(manifestUri: vscode.Uri): void {
        this.packCache.delete(manifestUri.toString());
    }

    /**
     * Vide entièrement le cache des packs.
     */
    public clearPackCache(): void {
        this.packCache.clear();
    }

    /**
     * Détermine le type de fichier Minecraft correspondant à un URI donné.
     */
    public async resolveFileType(fileUri: vscode.Uri): Promise<MinecraftFileType | undefined> {
        if (!await VscodeUtils.isFile(fileUri)) {
            ExtensionLogger.warn(`L'URI fourni ne correspond pas à un fichier : ${fileUri.fsPath}`);
            return undefined;
        }

        const pack = await this.resolvePack(fileUri);
        if (!pack) {
            ExtensionLogger.info("Ce fichier ne fait partie d'aucun pack Minecraft connu (pas de manifest).");
            return undefined;
        }

        const candidateTypes = this.getAllFileTypes().filter(type => type.packType === pack.packType);
        const relativePath = path.relative(pack.rootUri, fileUri.fsPath).replace(/\\/g, '/');

        for (const fileType of candidateTypes) {
            if (this.matchesPatterns(relativePath, fileType.patterns, fileType.excludePatterns)) {
                return fileType;
            }
        }

        ExtensionLogger.info(`Aucun type de fichier Minecraft ne correspond à ce fichier : ${relativePath}`);
        return undefined;
    }

    /**
     * Récupère tous les fichiers data-driven d'un type donné associés à un projet ou au jeu vanilla.
     */
    public async getDataDrivenFiles(
        minecraftFileId: MinecraftFileId,
        target: MinecraftGame | MinecraftProject
    ): Promise<vscode.Uri[]> {
        const fileType = minecraftFileRegistry[minecraftFileId];
        if (!fileType) {
            return [];
        }

        const searchFolders = await this.resolveSearchFolders(fileType, target);
        if (searchFolders.length === 0) {
            return [];
        }

        const results = await Promise.all(
            searchFolders.map(folder => this.findFilesInFolder(folder, fileType))
        );

        return results.flat();
    }

    /**
     * Remonte l'arborescence à partir d'un fichier jusqu'à trouver le `manifest.json` de son pack.
     */
    private async resolvePack(fileUri: vscode.Uri): Promise<MinecraftPack | undefined> {
        let currentFolder = vscode.Uri.joinPath(fileUri, '..');
        const workspaceFolder = vscode.workspace.getWorkspaceFolder(fileUri);
        const rootPath = workspaceFolder ? workspaceFolder.uri.fsPath : undefined;

        while (true) {
            const manifestUri = vscode.Uri.joinPath(currentFolder, 'manifest.json');
            const cacheKey = manifestUri.toString();

            const cachedPack = this.packCache.get(cacheKey);
            if (cachedPack) {
                return cachedPack;
            }

            try {
                const contentString = await VscodeUtils.readTextFile(manifestUri);
                const manifestJson = JsonParser.parse(contentString);
                const packType = MinecraftPack.determinePackType(manifestJson);
                if (packType) {
                    const pack = new MinecraftPack(currentFolder.fsPath, manifestJson, packType);
                    this.packCache.set(cacheKey, pack);
                    return pack;
                }
            } catch {
                // Pas de manifest ici ou fichier invalide : on continue de remonter.
            }

            if (rootPath && currentFolder.fsPath === rootPath) {
                break;
            }

            const parent = vscode.Uri.joinPath(currentFolder, '..');
            if (parent.fsPath === currentFolder.fsPath) {
                break;
            }

            currentFolder = parent;
        }

        return undefined;
    }

    /**
     * Détermine les dossiers racines à explorer selon le type de pack et la cible (jeu vanilla ou projet).
     */
    private async resolveSearchFolders(
        fileType: MinecraftFileType,
        target: MinecraftGame | MinecraftProject
    ): Promise<vscode.Uri[]> {
        if (fileType.packType !== 'behavior_pack' && fileType.packType !== 'resource_pack') {
            return [];
        }

        if (target instanceof MinecraftGame) {
            const vanillaFolders = fileType.packType === 'behavior_pack'
                ? await this.gameManager.getVanillaBehaviorPackFolders(target)
                : await this.gameManager.getVanillaResourcePackFolders(target);

            if (fileType.searchInDefinitionsFolder) {
                vanillaFolders.push(await this.gameManager.getDefinitionsFolder(target));
            }

            return vanillaFolders;
        }

        if (!(target instanceof AddonMinecraftProject)) {
            ExtensionLogger.warn("Le projet fourni n'est pas un AddonMinecraftProject. Impossible de récupérer les fichiers data-driven.");
            return [];
        }

        const isBehaviorPack = fileType.packType === 'behavior_pack';
        const packPath = isBehaviorPack ? target.getBehaviorPackPath() : target.getResourcePackPath();
        const packLabel = isBehaviorPack ? 'Behavior Pack' : 'Resource Pack';
        const packUri = vscode.Uri.file(packPath);

        try {
            return await VscodeUtils.isDirectory(packUri) ? [packUri] : [];
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(
                    `Erreur lors de l'accès au dossier de ${packLabel} du projet : ${error.message}`,
                    { cause: error }
                );
            }

            throw error;
        }
    }

    private async findFilesInFolder(folder: vscode.Uri, fileType: MinecraftFileType): Promise<vscode.Uri[]> {
        const foundFiles: vscode.Uri[] = [];
        const isIndexed = vscode.workspace.getWorkspaceFolder(folder) !== undefined;
        const excludeGlob = fileType.excludePatterns ? `{${fileType.excludePatterns.join(',')}}` : null;

        for (const pattern of fileType.patterns) {
            if (isIndexed) {
                const relativePattern = new vscode.RelativePattern(folder, pattern);
                const matches = await vscode.workspace.findFiles(relativePattern, excludeGlob);
                foundFiles.push(...matches);
            } else {
                const matches = await this.findFilesManual(folder, pattern, fileType.excludePatterns);
                foundFiles.push(...matches);
            }
        }

        return foundFiles;
    }

    /**
     * Scanne récursivement un dossier externe (Vanilla) pour trouver les fichiers classiques et les entrées `.brarchive`.
     */
    private async findFilesManual(root: vscode.Uri, pattern: string, excludes?: string[]): Promise<vscode.Uri[]> {
        const results: vscode.Uri[] = [];
        const patternKeywords = pattern
            .split('/')
            .filter(segment => segment && !segment.includes('*') && !segment.includes('?') && !segment.includes('.'));

        const walk = async (currentUri: vscode.Uri): Promise<void> => {
            try {
                const entries = await vscode.workspace.fs.readDirectory(currentUri);

                for (const [name, type] of entries) {
                    const entryUri = vscode.Uri.joinPath(currentUri, name);
                    const relativePath = path.relative(root.fsPath, entryUri.fsPath).replace(/\\/g, '/');

                    if (type === vscode.FileType.Directory) {
                        if (excludes && excludes.some(ex => minimatch(`${relativePath}/`, ex, MinecraftFileResolverService.MINIMATCH_OPTIONS))) {
                            continue;
                        }
                        await walk(entryUri);
                    } else if (type === vscode.FileType.File) {
                        if (name.endsWith('.brarchive')) {
                            const archiveMatches = await this.collectBrArchiveEntries(
                                entryUri,
                                relativePath,
                                pattern,
                                patternKeywords,
                                excludes
                            );
                            results.push(...archiveMatches);
                        } else if (this.matchesPatterns(relativePath, [pattern], excludes)) {
                            results.push(entryUri);
                        }
                    }
                }
            } catch (error) {
                ExtensionLogger.error(`Erreur lors de la lecture du répertoire ${currentUri.fsPath}`, error);
            }
        };

        await walk(root);
        return results;
    }

    private async collectBrArchiveEntries(
        archiveUri: vscode.Uri,
        relativeArchivePath: string,
        pattern: string,
        patternKeywords: string[],
        excludes?: string[]
    ): Promise<vscode.Uri[]> {
        let virtualFolder = relativeArchivePath
            .replace(/^__brarchive\//, '')
            .slice(0, -'.brarchive'.length);

        if (virtualFolder === '__root__') {
            virtualFolder = '';
        }

        const lowerVirtualFolder = virtualFolder.toLowerCase();
        const isRelevantArchive = patternKeywords.length === 0 || patternKeywords.some((keyword) => {
            const lowerKeyword = keyword.toLowerCase();
            return lowerVirtualFolder.includes(lowerKeyword) || lowerKeyword.includes(lowerVirtualFolder);
        });

        if (!isRelevantArchive && virtualFolder !== '') {
            return [];
        }

        const archiveEntries = await BrArchiveUtils.readIndex(archiveUri.fsPath);
        const matchedUris: vscode.Uri[] = [];

        for (const entry of archiveEntries) {
            const virtualRelativePath = virtualFolder ? `${virtualFolder}/${entry.name}` : entry.name;
            if (this.matchesPatterns(virtualRelativePath, [pattern], excludes)) {
                matchedUris.push(BrArchiveUtils.createEntryUri(archiveUri, entry, virtualRelativePath));
            }
        }

        return matchedUris;
    }

    private matchesPatterns(relativePath: string, patterns: string[], excludePatterns?: string[]): boolean {
        const matchesInclude = patterns.some(pattern =>
            minimatch(relativePath, pattern, MinecraftFileResolverService.MINIMATCH_OPTIONS)
        );
        if (!matchesInclude) {
            return false;
        }

        if (!excludePatterns) {
            return true;
        }

        return !excludePatterns.some(excludePattern =>
            minimatch(relativePath, excludePattern, MinecraftFileResolverService.MINIMATCH_OPTIONS)
        );
    }

    private disposeListeners(): void {
        while (this.listeners.length > 0) {
            this.listeners.pop()?.dispose();
        }
    }
}
