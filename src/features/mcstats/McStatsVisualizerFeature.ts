import * as vscode from "vscode";
import { ExtensionLogger } from "../../services/logging/ExtensionLogger";
import { Feature } from "../Feature";
import { McStatsParser, McStatsTickData } from "../../core/minecraft/McStatsParser";
import { VscodeUtils } from "../../utils/VscodeUtils";
import { McStatsWebview } from "./McStatsWebview";

export class McStatsVisualizerFeature extends Feature {
    private static readonly MCSTATS_VISUALIZER_COMMAND_ID = "minecraft-bedrock-creators-utilities.visualizeMcStats";

    public register(): void {
        const disposable = vscode.commands.registerCommand(McStatsVisualizerFeature.MCSTATS_VISUALIZER_COMMAND_ID, async () => {
            const mcstatsFileUri = await vscode.window.showOpenDialog({
                canSelectFolders: false,
                canSelectFiles: true,
                filters: {
                    "Fichiers McStats": ["mcstats"]
                },
                openLabel: "Choisir le fichier .mcstats à visualiser.",
                canSelectMany: false,
                title: "Sélectionner un fichier .mcstats pour visualiser les statistiques Minecraft"
            });

            if (mcstatsFileUri === undefined || mcstatsFileUri.length === 0) {
                vscode.window.showWarningMessage("Aucun fichier sélectionné. La visualisation a été annulée.");
                return;
            }

            try {
                const content = await VscodeUtils.readTextFile(mcstatsFileUri[0]);
                let allStats: McStatsTickData[] = [];

                await vscode.window.withProgress(
                    {
                        location: vscode.ProgressLocation.Notification,
                        title: "Analyse du fichier .mcstats...",
                        cancellable: false
                    },
                    async (progress) => {
                        let lastPercent = 0;
                        allStats = await McStatsParser.parse(content, (processed, total) => {
                            const nextPercent = (processed / total) * 100;
                            progress.report({
                                increment: nextPercent - lastPercent,
                                message: `${processed}/${total} ticks`
                            });
                            lastPercent = nextPercent;
                        });
                    }
                );

                ExtensionLogger.info(`Analyse McStats terminée : ${allStats.length} points de données prêts.`);
                McStatsWebview.show(allStats);
            } catch (error) {
                const detail = error instanceof Error ? error.message : String(error);
                vscode.window.showErrorMessage(`Erreur de structure .mcstats : ${detail}`);
            }
        });

        this.extensionContext.subscriptions.push(disposable);
    }
}
