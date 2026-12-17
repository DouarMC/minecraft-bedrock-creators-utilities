import * as vscode from 'vscode';
import { AddonMinecraftProject } from '../../../core/minecraft/models/projects/AddonMinecraftProject';
import { MinecraftProject } from '../../../core/minecraft/models/projects/MinecraftProject';
import { ArchiveEntry, ArchiveUtils } from '../../../utils/ArchiveUtils';
import { VscodeUtils } from '../../../utils/VscodeUtils';
import { MinecraftFileResolverService } from '../../minecraft/MinecraftFileResolverService';
import { ProjectOutputPreparer } from './ProjectOutputPreparer';

/**
 * Exporte un projet Minecraft Bedrock sous forme d'archives `.mcpack` et `.mcaddon` dans le dossier `export/`.
 */
export class ProjectExporter {
    public static async exportProject(
        minecraftProject: MinecraftProject,
        fileResolver?: MinecraftFileResolverService
    ): Promise<void> {
        try {
            await ProjectOutputPreparer.prepareProjectForOutput(minecraftProject, fileResolver);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Échec de la préparation du projet pour l'exportation : ${errorMessage}`, { cause: error });
        }

        if (!(minecraftProject instanceof AddonMinecraftProject)) {
            return;
        }

        const { behaviorPack, resourcePack } = await ProjectOutputPreparer.resolveAddonPacks(minecraftProject);
        if (!behaviorPack && !resourcePack) {
            throw new Error("Le projet ne contient ni pack de comportement ni pack de ressources à exporter.");
        }

        const exportFolder = vscode.Uri.joinPath(vscode.Uri.file(minecraftProject.folderPath), 'export');
        await VscodeUtils.ensureDirectory(exportFolder);

        const addonEntries: ArchiveEntry[] = [];

        if (behaviorPack) {
            const behaviorPackExportPath = vscode.Uri.joinPath(exportFolder, `${minecraftProject.id}_bp.mcpack`);
            await ArchiveUtils.createZip(
                [{ sourcePath: behaviorPack.fsPath, archivePath: '' }],
                behaviorPackExportPath.fsPath
            );
            addonEntries.push({ sourcePath: behaviorPack.fsPath, archivePath: `${minecraftProject.id}_bp` });
        }

        if (resourcePack) {
            const resourcePackExportPath = vscode.Uri.joinPath(exportFolder, `${minecraftProject.id}_rp.mcpack`);
            await ArchiveUtils.createZip(
                [{ sourcePath: resourcePack.fsPath, archivePath: '' }],
                resourcePackExportPath.fsPath
            );
            addonEntries.push({ sourcePath: resourcePack.fsPath, archivePath: `${minecraftProject.id}_rp` });
        }

        if (addonEntries.length > 0) {
            const mcaddonExportPath = vscode.Uri.joinPath(exportFolder, `${minecraftProject.id}.mcaddon`);
            await ArchiveUtils.createZip(addonEntries, mcaddonExportPath.fsPath);
        }
    }
}
