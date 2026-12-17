import * as vscode from "vscode";
import { McStatsTickData } from "../../core/minecraft/McStatsParser";

/**
 * Affiche les courbes de performance `.mcstats` dans une Webview VS Code.
 */
export class McStatsWebview {
    public static show(data: McStatsTickData[]): vscode.WebviewPanel {
        const panel = vscode.window.createWebviewPanel(
            "mcStatsVisualizer",
            "Minecraft Stats Visualizer",
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        panel.webview.html = this.buildHtml(data);
        return panel;
    }

    private static buildHtml(data: McStatsTickData[]): string {
        const chartData = JSON.stringify(data);

        return `
            <!DOCTYPE html>
            <html>
            <head>
                <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
                <style>
                    body { background-color: #1e1e1e; color: white; padding: 20px; font-family: sans-serif; }
                    .container { width: 100%; max-width: 1000px; margin: auto; }
                    canvas { background-color: #252526; border-radius: 8px; margin-bottom: 30px; }
                    h2 { color: #007acc; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h2>Statistiques de Script (μs)</h2>
                    <canvas id="scriptChart"></canvas>
                    
                    <h2>Utilisation RAM (Mo)</h2>
                    <canvas id="ramChart"></canvas>
                </div>

                <script>
                    const data = ${chartData};
                    const labels = data.map(d => d.tick);

                    new Chart(document.getElementById('scriptChart'), {
                        type: 'line',
                        data: {
                            labels: labels,
                            datasets: [{
                                label: 'Temps de Script (μs)',
                                data: data.map(d => d.scriptTime),
                                borderColor: '#007acc',
                                backgroundColor: 'rgba(0, 122, 204, 0.2)',
                                fill: true,
                                borderWidth: 1,
                                pointRadius: 0
                            }]
                        },
                        options: {
                            scales: {
                                y: {
                                    beginAtZero: true,
                                    grid: { color: '#333' }
                                }
                            }
                        }
                    });

                    new Chart(document.getElementById('ramChart'), {
                        type: 'line',
                        data: {
                            labels: labels,
                            datasets: [{
                                label: 'RAM (Mo)',
                                data: data.map(d => (d.ramUsed / 1024 / 1024).toFixed(2)),
                                borderColor: '#4ec9b0',
                                backgroundColor: 'rgba(78, 201, 176, 0.2)',
                                fill: true,
                                borderWidth: 1,
                                pointRadius: 0
                            }]
                        }
                    });
                </script>
            </body>
            </html>
        `;
    }
}
