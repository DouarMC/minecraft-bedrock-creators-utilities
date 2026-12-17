import * as vscode from 'vscode';
import * as JsonParser from 'jsonc-parser';
import { MinecraftJsonSchema } from '../../../common/types/MinecraftJsonSchema';
import { ApplicableSchema } from './collectors/ApplicableSchema';
import { SchemaCollector } from './collectors/SchemaCollector';
import { SchemaValidator } from './SchemaValidator';
import { ValidationContext } from './ValidationContext';
import { ValidationResult } from './ValidationResult';

/**
 * Boîte à outils sans état pour la navigation dans l'AST JSONC, la résolution `$ref` et les utilitaires de texte.
 */
export class SchemaUtils {
    public static getNodeFromOffset(rootNode: JsonParser.Node | undefined, offset: number, includeRightBound = false): JsonParser.Node | undefined {
        if (rootNode) {
            return JsonParser.findNodeAtOffset(rootNode, offset, includeRightBound);
        }

        return undefined;
    }

    public static isInComment(document: vscode.TextDocument, start: number, offset: number): boolean {
        const scanner = JsonParser.createScanner(document.getText(), false);
        scanner.setPosition(start);
        let token = scanner.scan();
        while (token !== JsonParser.SyntaxKind.EOF && (scanner.getTokenOffset() + scanner.getTokenLength() < offset)) {
            token = scanner.scan();
        }
        return (token === JsonParser.SyntaxKind.LineCommentTrivia || token === JsonParser.SyntaxKind.BlockCommentTrivia)
            && scanner.getTokenOffset() <= offset;
    }

    public static getCurrentWord(document: vscode.TextDocument, offset: number): string {
        let i = offset - 1;
        const text = document.getText();
        while (i >= 0 && ' \t\n\r\v":{[,]}'.indexOf(text.charAt(i)) === -1) {
            i--;
        }
        return text.substring(i + 1, offset);
    }

    public static getMatchingSchemas(
        schema: MinecraftJsonSchema,
        document: vscode.TextDocument,
        rootNode?: JsonParser.Node,
        focusOffset = -1,
        exclude?: JsonParser.Node
    ): ApplicableSchema[] {
        if (!rootNode) {
            return [];
        }

        const matchingSchemas = new SchemaCollector(focusOffset, exclude);
        const validationContext: ValidationContext = {
            document,
            rootSchema: schema,
            collector: matchingSchemas
        };
        SchemaValidator.validate(rootNode, schema, new ValidationResult(), validationContext);
        return matchingSchemas.schemas;
    }

    public static contains(node: JsonParser.Node, offset: number, includeRightBound = false): boolean {
        return (offset >= node.offset && offset < (node.offset + node.length))
            || (includeRightBound && offset === (node.offset + node.length));
    }

    public static isNumber(value: unknown): value is number {
        return typeof value === 'number';
    }

    public static isBoolean(value: unknown): value is boolean {
        return typeof value === 'boolean';
    }

    public static isString(value: unknown): value is string {
        return typeof value === 'string';
    }

    public static stringLength(str: string): number {
        let count = 0;
        for (let i = 0; i < str.length; i++) {
            count++;
            const code = str.charCodeAt(i);
            if (0xD800 <= code && code <= 0xDBFF) {
                i++;
            }
        }
        return count;
    }

    public static extendedRegExp(pattern: string): RegExp | undefined {
        let flags = '';
        if (this.startsWith(pattern, '(?i)')) {
            pattern = pattern.substring(4);
            flags = 'i';
        }
        try {
            return new RegExp(pattern, flags + 'u');
        } catch {
            try {
                return new RegExp(pattern, flags);
            } catch {
                return undefined;
            }
        }
    }

    public static startsWith(haystack: string, needle: string): boolean {
        if (haystack.length < needle.length) {
            return false;
        }

        for (let i = 0; i < needle.length; i++) {
            if (haystack[i] !== needle[i]) {
                return false;
            }
        }

        return true;
    }

    public static resolveRef(schemaRoot: MinecraftJsonSchema, ref: string): MinecraftJsonSchema | undefined {
        if (!ref.startsWith('#/')) {
            return undefined;
        }

        const segments = ref.substring(2).split('/');
        let current: any = schemaRoot;
        for (const segment of segments) {
            if (current && typeof current === 'object') {
                current = current[segment];
            } else {
                return undefined;
            }
        }

        return current;
    }

    public static getOverwriteRange(
        document: vscode.TextDocument,
        node: JsonParser.Node | undefined,
        position: vscode.Position,
        currentWord: string
    ): vscode.Range {
        const text = document.getText();
        if (node && (node.type === 'string' || node.type === 'number' || node.type === 'boolean' || node.type === 'null')) {
            return new vscode.Range(
                document.positionAt(node.offset),
                document.positionAt(node.offset + node.length)
            );
        }

        let overwriteStart = document.offsetAt(position) - currentWord.length;
        if (overwriteStart > 0 && text[overwriteStart - 1] === '"') {
            overwriteStart--;
        }

        return new vscode.Range(document.positionAt(overwriteStart), position);
    }

    public static evaluateSeparatorAfter(document: vscode.TextDocument, offset: number): string {
        const scanner = JsonParser.createScanner(document.getText(), true);
        scanner.setPosition(offset);
        const token = scanner.scan();
        switch (token) {
            case JsonParser.SyntaxKind.CommaToken:
            case JsonParser.SyntaxKind.CloseBraceToken:
            case JsonParser.SyntaxKind.CloseBracketToken:
            case JsonParser.SyntaxKind.EOF:
                return '';
            default:
                return ', ';
        }
    }

    public static findItemAtOffset(node: JsonParser.Node, document: vscode.TextDocument, offset: number): number {
        const scanner = JsonParser.createScanner(document.getText(), true);
        const children = node.children!;
        for (let i = children.length - 1; i >= 0; i--) {
            const child = children[i];
            if (offset > child.offset + child.length) {
                scanner.setPosition(child.offset + child.length);
                const token = scanner.scan();
                if (token === JsonParser.SyntaxKind.CommaToken && offset >= scanner.getTokenOffset() + scanner.getTokenLength()) {
                    return i + 1;
                }
                return i;
            } else if (offset >= child.offset) {
                return i;
            }
        }
        return 0;
    }

    public static collectTypes(schema: MinecraftJsonSchema, types: { [type: string]: boolean }): void {
        if (Array.isArray(schema.enum) || schema.const !== undefined) {
            return;
        }
        const type = schema.type;
        if (Array.isArray(type)) {
            type.forEach(t => { types[t] = true; });
        } else if (type) {
            types[type] = true;
        }
    }
}
