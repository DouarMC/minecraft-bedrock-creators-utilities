import * as vscode from 'vscode';
import { AddonMinecraftProject } from '../../core/minecraft/models/projects/AddonMinecraftProject';
import { MinecraftFileResolverService } from '../minecraft/MinecraftFileResolverService';
import { VscodeUtils } from '../../vscode-utils/VscodeUtils';

/** Génère les fichiers requis avant le déploiement ou l'export d'un add-on. */
export class AddonPackOutputFiles {
    /** Crée contents.json dans le pack si le fichier est absent. */
    public static async ensureContentsJsonFile(packPath: vscode.Uri): Promise<void> {
        const contentsJsonUri = vscode.Uri.joinPath(packPath, 'contents.json');
        if (await VscodeUtils.isFile(contentsJsonUri)) {
            return;
        }

        await VscodeUtils.writeFile(contentsJsonUri, JSON.stringify({}, null, 4));
    }

    /** Génère textures_list.json à partir des textures du resource pack. */
    public static async createTexturesListFile(project: AddonMinecraftProject): Promise<void> {
        const resourcePackFolder = VscodeUtils.getUriFromPath(project.getResourcePackPath());
        if (!await VscodeUtils.isDirectory(resourcePackFolder)) {
            throw new Error(`Le chemin du pack de ressources existe mais n'est pas un dossier : ${resourcePackFolder.fsPath}`);
        }

        const textureFilePaths: string[] = [];
        const textureUris = await MinecraftFileResolverService.getDataDrivenFiles(
            'resource_pack/textures/*.{tga,png,jpg,jpeg}',
            project
        );
        for (const uri of textureUris) {
            const match = /[\/\\](textures[\/\\].+\.(tga|png|jpg|jpeg))$/i.exec(uri.fsPath);
            if (match) {
                textureFilePaths.push(match[1].replace(/\\/g, '/'));
            }
        }

        const texturesFolder = vscode.Uri.joinPath(resourcePackFolder, 'textures');
        if (!await VscodeUtils.isDirectory(texturesFolder)) {
            await vscode.workspace.fs.createDirectory(texturesFolder);
        }

        const texturesListUri = vscode.Uri.joinPath(texturesFolder, 'textures_list.json');
        await VscodeUtils.writeFile(texturesListUri, JSON.stringify(textureFilePaths, null, 4));
    }
}
