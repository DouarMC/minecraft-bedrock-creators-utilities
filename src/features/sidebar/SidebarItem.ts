import * as vscode from "vscode";

export interface SidebarItemOptions {
    label: string;
    description?: string;
    tooltip?: string;
    iconId?: string;
    iconColorId?: string;
    command?: vscode.Command;
    children?: SidebarItem[];
    collapsibleState?: vscode.TreeItemCollapsibleState;
}

/**
 * Élément générique affiché dans les TreeViews du panneau latéral Minecraft Bedrock.
 */
export class SidebarItem extends vscode.TreeItem {
    public readonly children: SidebarItem[];

    public constructor(options: SidebarItemOptions) {
        const hasChildren = (options.children?.length ?? 0) > 0;
        const collapsibleState = options.collapsibleState
            ?? (hasChildren ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.None);

        super(options.label, collapsibleState);
        this.description = options.description;
        this.tooltip = options.tooltip ?? options.label;
        this.command = options.command;
        this.children = options.children ?? [];

        if (options.iconId) {
            this.iconPath = options.iconColorId
                ? new vscode.ThemeIcon(options.iconId, new vscode.ThemeColor(options.iconColorId))
                : new vscode.ThemeIcon(options.iconId);
        }
    }
}
