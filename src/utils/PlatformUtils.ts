import { execFile } from "child_process";
import * as fs from "fs/promises";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

/**
 * Classe utilitaire sans état pour les opérations liées au système d'exploitation.
 */
export class PlatformUtils {
    /**
     * Indique si le système d'exploitation courant est Windows.
     */
    public static isWindows(): boolean {
        return process.platform === "win32";
    }

    /**
     * Retourne le binaire et les arguments permettant d'ouvrir un dossier dans l'explorateur système.
     */
    private static getExplorerCommand(folderPath: string): { command: string; args: string[] } | undefined {
        switch (process.platform) {
            case "win32":
                return { command: "explorer", args: [folderPath] };
            case "darwin":
                return { command: "open", args: [folderPath] };
            case "linux":
                return { command: "xdg-open", args: [folderPath] };
            default:
                return undefined;
        }
    }

    /**
     * Ouvre un dossier existant dans l'explorateur de fichiers du système.
     * @param folderPath Chemin du dossier à ouvrir.
     * @throws {Error} Si le dossier est inaccessible, n'est pas un dossier, ou si la plateforme n'est pas prise en charge.
     */
    public static async openFolderInExplorer(folderPath: string): Promise<void> {
        let stats: Awaited<ReturnType<typeof fs.stat>>;
        try {
            stats = await fs.stat(folderPath);
        } catch (error) {
            throw new Error(
                `Erreur lors de l'accès au dossier ${folderPath} : ${error instanceof Error ? error.message : String(error)}`,
                { cause: error }
            );
        }

        if (!stats.isDirectory()) {
            throw new Error(`Le chemin spécifié n'est pas un dossier : ${folderPath}`);
        }

        const explorerCommand = this.getExplorerCommand(folderPath);
        if (!explorerCommand) {
            throw new Error(`Plateforme non prise en charge (${process.platform}).`);
        }

        try {
            await execFileAsync(explorerCommand.command, explorerCommand.args);
        } catch (error) {
            // Sous Windows, explorer.exe renvoie fréquemment un code de sortie non nul même lorsque l'ouverture réussit.
            if (this.isWindows() && !(error instanceof Error && "code" in error && error.code === "ENOENT")) {
                return;
            }

            throw new Error(
                `Impossible d'ouvrir l'explorateur de fichiers pour ${folderPath} : ${error instanceof Error ? error.message : String(error)}`,
                { cause: error }
            );
        }
    }
}
