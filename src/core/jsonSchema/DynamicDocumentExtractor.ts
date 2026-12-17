import * as JsonParser from "jsonc-parser";

/**
 * Extrait des clés ou des valeurs directement depuis un arbre JSON (`jsonc-parser`)
 * pour les sources dynamiques locales au document (`{ document: "...", extract?: "keys" | "values" }`).
 */
export class DynamicDocumentExtractor {
    /**
     * Suit un chemin séparé par `/` (le joker `*` parcourt tous les enfants d'un objet ou tableau)
     * et retourne les clés ou valeurs chaînes uniques trouvées.
     */
    public static extract(
        rootNode: JsonParser.Node | undefined,
        documentPath: string,
        mode: "keys" | "values" = "keys"
    ): string[] {
        if (!rootNode) {
            return [];
        }

        const segments = documentPath.split("/").filter(segment => segment.length > 0);
        let currentNodes: JsonParser.Node[] = [rootNode];

        for (const segment of segments) {
            const nextNodes: JsonParser.Node[] = [];
            for (const node of currentNodes) {
                if (segment === "*") {
                    if (node.type === "object" && node.children) {
                        for (const prop of node.children) {
                            if (prop.children?.[1]) {
                                nextNodes.push(prop.children[1]);
                            }
                        }
                    } else if (node.type === "array" && node.children) {
                        nextNodes.push(...node.children);
                    }
                } else {
                    const found = JsonParser.findNodeAtLocation(node, [segment]);
                    if (found) {
                        nextNodes.push(found);
                    }
                }
            }

            currentNodes = nextNodes;
            if (currentNodes.length === 0) {
                return [];
            }
        }

        const extracted: string[] = [];
        for (const node of currentNodes) {
            if (mode === "keys") {
                if (node.type === "object" && node.children) {
                    for (const prop of node.children) {
                        const keyValue = prop.children?.[0]?.value;
                        if (typeof keyValue === "string") {
                            extracted.push(keyValue);
                        }
                    }
                }
            } else if (node.type === "array" && node.children) {
                for (const item of node.children) {
                    if (typeof item.value === "string") {
                        extracted.push(item.value);
                    }
                }
            } else if (node.type === "object" && node.children) {
                for (const prop of node.children) {
                    const propValue = prop.children?.[1]?.value;
                    if (typeof propValue === "string") {
                        extracted.push(propValue);
                    }
                }
            } else if (typeof node.value === "string") {
                extracted.push(node.value);
            }
        }

        return Array.from(new Set(extracted));
    }
}
