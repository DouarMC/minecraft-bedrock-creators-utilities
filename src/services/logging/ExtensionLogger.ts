import * as vscode from "vscode";

/**
 * Logger centralisé basé sur un `LogOutputChannel` VS Code dédié ("Minecraft Bedrock Utilities").
 * Permet d'afficher les traces, avertissements et erreurs dans le panneau Output de VS Code
 * avec horodatage et niveaux natifs (info / warn / error).
 */
export class ExtensionLogger implements vscode.Disposable {
    private static readonly CHANNEL_NAME = "Minecraft Bedrock Utilities";
    private static instance: ExtensionLogger | undefined;

    private readonly channel: vscode.LogOutputChannel;

    public constructor() {
        this.channel = vscode.window.createOutputChannel(ExtensionLogger.CHANNEL_NAME, { log: true });
        ExtensionLogger.instance = this;
    }

    public static info(message: string): void {
        if (this.instance) {
            this.instance.channel.info(message);
        } else {
            console.log(`[MBCU] ${message}`);
        }
    }

    public static warn(message: string, error?: unknown): void {
        const formatted = this.formatWithError(message, error);
        if (this.instance) {
            this.instance.channel.warn(formatted);
        } else {
            console.warn(`[MBCU] ${formatted}`);
        }
    }

    public static error(message: string, error?: unknown): void {
        const formatted = this.formatWithError(message, error);
        if (this.instance) {
            this.instance.channel.error(formatted);
        } else {
            console.error(`[MBCU] ${formatted}`);
        }
    }

    public static show(preserveFocus = true): void {
        this.instance?.channel.show(preserveFocus);
    }

    public dispose(): void {
        if (ExtensionLogger.instance === this) {
            ExtensionLogger.instance = undefined;
        }
        this.channel.dispose();
    }

    private static formatWithError(message: string, error?: unknown): string {
        if (error === undefined) {
            return message;
        }
        const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);
        return `${message} — ${detail}`;
    }
}
