import * as zlib from "zlib";
import { promisify } from "util";

const gunzip = promisify(zlib.gunzip);

export interface McStatsTickData {
    tick: number;
    scriptTime: number; // en microsecondes
    ramUsed: number;    // en octets
}

/**
 * Parseur sans état pour les fichiers de télémétrie `.mcstats` encodés en `base64-gzip`.
 */
export class McStatsParser {
    /**
     * Analyse le contenu texte d'un fichier `.mcstats` et retourne les métriques par tick.
     */
    public static async parse(
        content: string,
        onProgress?: (processed: number, total: number) => void
    ): Promise<McStatsTickData[]> {
        const lines = content.split(/\r?\n/).filter(line => line.trim() !== "");
        if (lines.length === 0) {
            throw new Error("Le fichier est vide.");
        }

        const header = JSON.parse(lines[0]);
        if (header.encoding !== "base64-gzip") {
            throw new Error("Le fichier .mcstats doit être encodé en base64-gzip.");
        }

        const dataBlocks = lines.slice(1);
        if (dataBlocks.length === 0) {
            throw new Error("Aucun bloc de données trouvé dans le fichier.");
        }

        const stats: McStatsTickData[] = [];
        const total = dataBlocks.length;

        for (let i = 0; i < total; i++) {
            const decoded = await this.decodeBlock(dataBlocks[i]);
            if (decoded) {
                const metrics = this.extractMetrics(decoded);
                if (metrics) {
                    stats.push(metrics);
                }
            }

            if (onProgress && (i % 50 === 0 || i === total - 1)) {
                onProgress(i + 1, total);
            }
        }

        return stats;
    }

    public static async decodeBlock(base64Data: string): Promise<any> {
        try {
            const buffer = Buffer.from(base64Data, "base64");
            const decompressed = await gunzip(buffer);
            return JSON.parse(decompressed.toString("utf-8"));
        } catch (error) {
            console.error("Échec du décodage d'un bloc :", error);
            return null;
        }
    }

    public static extractMetrics(decodedBlock: any): McStatsTickData | null {
        try {
            const tick = decodedBlock.tick;

            const timings = decodedBlock.stats.find((s: any) => s.name === "server_tick_timings");
            const scriptTickEntry = timings?.children?.find((c: any) => c.name === "script_tick");
            const scriptTime = scriptTickEntry?.values ? scriptTickEntry.values[0] : 0;

            const runtimeMem = decodedBlock.stats.find((s: any) => s.name === "runtime_memory");
            const ramUsedEntry = runtimeMem?.children?.find((c: any) => c.name === "used");
            const ramUsed = ramUsedEntry?.values ? ramUsedEntry.values[0] : 0;

            return { tick, scriptTime, ramUsed };
        } catch {
            return null;
        }
    }
}
