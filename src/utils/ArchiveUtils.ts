import * as fs from "fs/promises";
import * as zipLib from "zip-lib";

/**
 * Représente une entrée (dossier ou fichier) à inclure dans une archive ZIP.
 */
export interface ArchiveEntry {
    /**
     * Chemin du dossier ou fichier sur le disque.
     */
    sourcePath: string;

    /**
     * Chemin cible dans l'archive ("" = contenu du dossier à la racine).
     */
    archivePath?: string;
}

/**
 * Classe utilitaire sans état pour la création d'archives ZIP.
 */
export class ArchiveUtils {
    /**
     * Crée une archive ZIP à partir d'une liste de dossiers ou fichiers.
     * @param entries Entrées à inclure dans l'archive.
     * @param destinationPath Chemin du fichier ZIP de destination.
     * @throws {Error} Si une entrée est introuvable ou d'un type non pris en charge.
     */
    public static async createZip(entries: ArchiveEntry[], destinationPath: string): Promise<void> {
        const zip = new zipLib.Zip();

        for (const entry of entries) {
            const stats = await fs.stat(entry.sourcePath);

            if (stats.isDirectory()) {
                zip.addFolder(entry.sourcePath, entry.archivePath);
            } else if (stats.isFile()) {
                zip.addFile(entry.sourcePath, entry.archivePath);
            } else {
                throw new Error(`Entrée d'archive non prise en charge : ${entry.sourcePath}`);
            }
        }

        await zip.archive(destinationPath);
    }
}
