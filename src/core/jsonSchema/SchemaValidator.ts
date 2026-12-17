import * as vscode from 'vscode';
import * as JsonParser from 'jsonc-parser';
import { MinecraftJsonSchema, MinecraftJsonSchemaType } from '../../../common/types/MinecraftJsonSchema';
import { NoOpSchemaCollector } from './collectors/NoOpSchemaCollector';
import { SchemaCollectorLike } from './collectors/SchemaCollectorLike';
import { ErrorCode } from './ErrorCode';
import { SchemaUtils } from './SchemaUtils';
import { ValidationContext } from './ValidationContext';
import { ValidationResult } from './ValidationResult';

/**
 * Moteur de validation récursif d'un AST JSONC contre un schéma `MinecraftJsonSchema`.
 */
export class SchemaValidator {
    public static validate(
        node: JsonParser.Node,
        schema: MinecraftJsonSchema,
        validationResult: ValidationResult,
        validationContext: ValidationContext
    ): void {
        if (schema.$ref !== undefined) {
            const resolvedSchema = SchemaUtils.resolveRef(validationContext.rootSchema, schema.$ref);
            if (resolvedSchema) {
                this.validate(node, resolvedSchema, validationResult, validationContext);
                return;
            }
        }

        if (node.type === 'property') {
            if (schema["x-deprecated"] && node.children?.[0]) {
                validationResult.problems.push({
                    location: this.getNodeRange(validationContext.document, node.children[0]),
                    severity: vscode.DiagnosticSeverity.Hint,
                    message: `"${String(node.children[0].value)}" est obsolète.`,
                    tags: [vscode.DiagnosticTag.Deprecated]
                });
            }
            this.validate(node.children![1], schema, validationResult, validationContext);
            return;
        }

        this.validateNode(node, schema, validationResult, validationContext);

        switch (node.type) {
            case 'object':
                this.validateObjectNode(node, schema, validationResult, validationContext);
                break;
            case 'array':
                this.validateArrayNode(node, schema, validationResult, validationContext);
                break;
            case 'string':
                this.validateStringNode(node, schema, validationResult, validationContext);
                break;
            case 'number':
                this.validateNumberNode(node, schema, validationResult, validationContext);
                break;
        }

        validationContext.collector.add({ node, schema });
    }

    private static validateNode(
        node: JsonParser.Node,
        schema: MinecraftJsonSchema,
        validationResult: ValidationResult,
        validationContext: ValidationContext
    ): void {
        if (schema.type !== undefined && !this.matchesType(node, schema.type)) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Incorrect type. Expected "${schema.type}".`,
                code: ErrorCode.Undefined
            });
        }

        if (Array.isArray(schema.oneOf)) {
            this.testAlternatives(node, schema.oneOf, true, validationResult, validationContext);
        }

        if (Array.isArray(schema.enum)) {
            const value = node.value;
            const enumValueMatch = schema.enum.some(entry => entry === value);
            validationResult.enumValues = schema.enum;
            validationResult.enumValueMatch = enumValueMatch;
            if (!enumValueMatch) {
                validationResult.problems.push({
                    location: this.getNodeRange(validationContext.document, node),
                    message: `Value is not accepted. Valid values: ${schema.enum.map(v => JSON.stringify(v)).join(', ')}.`,
                    code: ErrorCode.EnumValueMismatch
                });
            }
        }

        if (schema.const !== undefined) {
            if (schema.const !== node.value) {
                validationResult.problems.push({
                    location: this.getNodeRange(validationContext.document, node),
                    message: `Value must be ${JSON.stringify(schema.const)}.`
                });
                validationResult.enumValueMatch = false;
            } else {
                validationResult.enumValueMatch = true;
            }
            validationResult.enumValues = [schema.const];
        }
    }

    private static matchesType(node: JsonParser.Node, type: MinecraftJsonSchemaType): boolean {
        switch (type) {
            case 'string': return node.type === 'string';
            case 'number': return node.type === 'number';
            case 'integer': return node.type === 'number' && Number.isInteger(node.value);
            case 'boolean': return node.type === 'boolean';
            case 'object': return node.type === 'object';
            case 'array': return node.type === 'array';
            case 'null': return node.type === 'null';
            case 'molang': return node.type === 'string' || node.type === 'number' || node.type === 'boolean';
            default: return true;
        }
    }

    private static testAlternatives(
        node: JsonParser.Node,
        alternatives: MinecraftJsonSchema[],
        maxOneMatch: boolean,
        validationResult: ValidationResult,
        validationContext: ValidationContext
    ): number {
        const matches: MinecraftJsonSchema[] = [];

        let bestMatch: {
            schema: MinecraftJsonSchema;
            validationResult: ValidationResult;
            matchingSchemas: SchemaCollectorLike;
        } | undefined;

        for (const subSchema of alternatives) {
            const subValidationResult = new ValidationResult();
            const subMatchingSchemas = validationContext.collector.newSub();
            const subContext: ValidationContext = {
                ...validationContext,
                collector: subMatchingSchemas
            };
            this.validate(node, subSchema, subValidationResult, subContext);

            if (!subValidationResult.hasProblems()) {
                matches.push(subSchema);
            }

            if (!bestMatch) {
                bestMatch = {
                    schema: subSchema,
                    validationResult: subValidationResult,
                    matchingSchemas: subMatchingSchemas
                };
            } else if (!maxOneMatch && !subValidationResult.hasProblems() && !bestMatch.validationResult.hasProblems()) {
                bestMatch.matchingSchemas.merge(subMatchingSchemas);
                bestMatch.validationResult.propertiesMatches += subValidationResult.propertiesMatches;
                bestMatch.validationResult.propertiesValueMatches += subValidationResult.propertiesValueMatches;
                bestMatch.validationResult.mergeProcessedProperties(subValidationResult);
            } else {
                const compareResult = subValidationResult.compare(bestMatch.validationResult);
                if (compareResult > 0) {
                    bestMatch = {
                        schema: subSchema,
                        validationResult: subValidationResult,
                        matchingSchemas: subMatchingSchemas
                    };
                } else if (compareResult === 0) {
                    bestMatch.matchingSchemas.merge(subMatchingSchemas);
                    bestMatch.validationResult.mergeEnumValues(subValidationResult);
                }
            }
        }

        if (matches.length > 1 && maxOneMatch) {
            validationResult.problems.push({
                location: new vscode.Range(
                    validationContext.document.positionAt(node.offset),
                    validationContext.document.positionAt(node.offset + 1)
                ),
                message: 'Matches multiple schemas when only one must validate.',
                code: ErrorCode.SchemaResolveError
            });
        }

        if (bestMatch) {
            bestMatch.validationResult.updateEnumMismatchProblemMessages();
            validationResult.merge(bestMatch.validationResult);
            validationContext.collector.merge(bestMatch.matchingSchemas);
        }

        return matches.length;
    }

    private static validateNumberNode(
        node: JsonParser.Node,
        schema: MinecraftJsonSchema,
        validationResult: ValidationResult,
        validationContext: ValidationContext
    ): void {
        const value = node.value;

        if (SchemaUtils.isNumber(schema.multipleOf)) {
            let remainder = -1;
            if (Number.isInteger(schema.multipleOf)) {
                remainder = value % schema.multipleOf;
            } else {
                const normMultipleOf = this.normalizeFloat(schema.multipleOf);
                const normValue = this.normalizeFloat(value);
                if (normMultipleOf && normValue) {
                    const multiplier = 10 ** Math.abs(normValue.multiplier - normMultipleOf.multiplier);
                    if (normValue.multiplier < normMultipleOf.multiplier) {
                        normValue.value *= multiplier;
                    } else {
                        normMultipleOf.value *= multiplier;
                    }
                    remainder = normValue.value % normMultipleOf.value;
                }
            }

            if (remainder !== 0) {
                validationResult.problems.push({
                    location: this.getNodeRange(validationContext.document, node),
                    message: `Value is not divisible by ${schema.multipleOf}.`,
                    code: ErrorCode.SchemaUnsupportedFeature
                });
            }
        }

        const exclusiveMinimum = this.getExclusiveLimit(schema.minimum, schema.exclusiveMinimum);
        if (SchemaUtils.isNumber(exclusiveMinimum) && value <= exclusiveMinimum) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Value is below the exclusive minimum of ${exclusiveMinimum}.`,
                code: ErrorCode.ValueExpected
            });
        }

        const exclusiveMaximum = this.getExclusiveLimit(schema.maximum, schema.exclusiveMaximum);
        if (SchemaUtils.isNumber(exclusiveMaximum) && value >= exclusiveMaximum) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Value is above the exclusive maximum of ${exclusiveMaximum}.`,
                code: ErrorCode.ValueExpected
            });
        }

        const minimum = this.getLimit(schema.minimum, schema.exclusiveMinimum);
        if (SchemaUtils.isNumber(minimum) && value < minimum) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Value is below the minimum of ${minimum}.`,
                code: ErrorCode.ValueExpected
            });
        }

        const maximum = this.getLimit(schema.maximum, schema.exclusiveMaximum);
        if (SchemaUtils.isNumber(maximum) && value > maximum) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Value is above the maximum of ${maximum}.`,
                code: ErrorCode.ValueExpected
            });
        }
    }

    private static validateStringNode(
        node: JsonParser.Node,
        schema: MinecraftJsonSchema,
        validationResult: ValidationResult,
        validationContext: ValidationContext
    ): void {
        if (SchemaUtils.isNumber(schema.minLength) && SchemaUtils.stringLength(node.value) < schema.minLength) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `String is shorter than the minimum length of ${schema.minLength}.`,
                code: ErrorCode.ValueExpected
            });
        }

        if (SchemaUtils.isNumber(schema.maxLength) && SchemaUtils.stringLength(node.value) > schema.maxLength) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `String is longer than the maximum length of ${schema.maxLength}.`,
                code: ErrorCode.ValueExpected
            });
        }

        if (SchemaUtils.isString(schema.pattern)) {
            const regExp = SchemaUtils.extendedRegExp(schema.pattern);
            if (regExp && !regExp.test(node.value)) {
                validationResult.problems.push({
                    location: this.getNodeRange(validationContext.document, node),
                    message: `String does not match the pattern of ${schema.pattern}.`,
                    code: ErrorCode.InvalidCharacter
                });
            }
        }
    }

    private static validateArrayNode(
        node: JsonParser.Node,
        schema: MinecraftJsonSchema,
        validationResult: ValidationResult,
        validationContext: ValidationContext
    ): void {
        const children = node.children ?? [];

        if (schema.items) {
            if (Array.isArray(schema.items)) {
                for (let i = 0; i < schema.items.length; i++) {
                    const subSchema = schema.items[i];
                    const itemValidationResult = new ValidationResult();
                    const item = children[i];
                    if (item) {
                        this.validate(item, subSchema, itemValidationResult, validationContext);
                        validationResult.mergePropertyMatch(itemValidationResult);
                    }
                    validationResult.processedProperties.add(String(i));
                }
            } else if (typeof schema.items === 'object') {
                for (let i = 0; i < children.length; i++) {
                    const itemValidationResult = new ValidationResult();
                    this.validate(children[i], schema.items, itemValidationResult, validationContext);
                    validationResult.mergePropertyMatch(itemValidationResult);
                    validationResult.processedProperties.add(String(i));
                }
            }
        }

        if (SchemaUtils.isNumber(schema.minItems) && children.length < schema.minItems) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Array has too few items. Expected ${schema.minItems} or more.`,
                code: ErrorCode.ValueExpected
            });
        }

        if (SchemaUtils.isNumber(schema.maxItems) && children.length > schema.maxItems) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Array has too many items. Expected ${schema.maxItems} or fewer.`,
                code: ErrorCode.ValueExpected
            });
        }
    }

    private static validateObjectNode(
        node: JsonParser.Node,
        schema: MinecraftJsonSchema,
        validationResult: ValidationResult,
        validationContext: ValidationContext
    ): void {
        const seenKeys: { [key: string]: JsonParser.Node | undefined } = Object.create(null);
        const unprocessedProperties = new Set<string>();

        for (const propertyNode of node.children ?? []) {
            if (propertyNode.type !== 'property' || !propertyNode.children || propertyNode.children.length < 2) {
                continue;
            }
            const key = propertyNode.children[0].value;
            seenKeys[key] = propertyNode.children[1];
            unprocessedProperties.add(key);
        }

        if (Array.isArray(schema.required)) {
            for (const propertyName of schema.required) {
                if (!seenKeys[propertyName]) {
                    validationResult.problems.push({
                        location: new vscode.Range(
                            validationContext.document.positionAt(node.offset),
                            validationContext.document.positionAt(node.offset + 1)
                        ),
                        message: `Missing property "${propertyName}".`,
                        code: ErrorCode.PropertyExpected
                    });
                }
            }
        }

        const markPropertyProcessed = (prop: string) => {
            unprocessedProperties.delete(prop);
            validationResult.processedProperties.add(prop);
        };

        if (schema.properties) {
            for (const propertyName of Object.keys(schema.properties)) {
                markPropertyProcessed(propertyName);
                const propertySchema = schema.properties[propertyName];
                const child = seenKeys[propertyName];
                if (!child) {
                    continue;
                }

                if (SchemaUtils.isBoolean(propertySchema)) {
                    if (!propertySchema) {
                        for (const propertyNode of node.children ?? []) {
                            if (propertyNode.type === 'property' && propertyNode.children && propertyNode.children[0].value === propertyName) {
                                const keyNode = propertyNode.children[0];
                                validationResult.problems.push({
                                    location: this.getNodeRange(validationContext.document, keyNode),
                                    message: `Property ${propertyName} is not allowed.`,
                                    code: ErrorCode.DuplicateKey
                                });
                                break;
                            }
                        }
                    } else {
                        validationResult.propertiesMatches++;
                        validationResult.propertiesValueMatches++;
                    }
                } else {
                    const propertyValidationResult = new ValidationResult();
                    this.validate(child, propertySchema, propertyValidationResult, validationContext);
                    validationResult.mergePropertyMatch(propertyValidationResult);
                }
            }
        }

        if (schema.additionalProperties !== undefined) {
            for (const propertyName of unprocessedProperties) {
                markPropertyProcessed(propertyName);
                const child = seenKeys[propertyName];
                if (child && typeof schema.additionalProperties === 'object') {
                    const propertyValidationResult = new ValidationResult();
                    this.validate(child, schema.additionalProperties, propertyValidationResult, validationContext);
                    validationResult.mergePropertyMatch(propertyValidationResult);
                }
            }
        }

        if (SchemaUtils.isNumber(schema.maxProperties) && (node.children?.length ?? 0) > schema.maxProperties) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Object has more properties than the limit of ${schema.maxProperties}.`,
                code: ErrorCode.ValueExpected
            });
        }

        if (SchemaUtils.isNumber(schema.minProperties) && (node.children?.length ?? 0) < schema.minProperties) {
            validationResult.problems.push({
                location: this.getNodeRange(validationContext.document, node),
                message: `Object has fewer properties than the minimum of ${schema.minProperties}.`,
                code: ErrorCode.ValueExpected
            });
        }

        if (schema.propertyNames !== undefined) {
            for (const propertyNode of node.children ?? []) {
                if (propertyNode.type === 'property' && propertyNode.children && propertyNode.children.length > 0) {
                    const keyNode = propertyNode.children[0];
                    const subContext: ValidationContext = {
                        ...validationContext,
                        collector: NoOpSchemaCollector.instance
                    };
                    this.validate(keyNode, schema.propertyNames, validationResult, subContext);
                }
            }
        }
    }

    private static getNodeRange(document: vscode.TextDocument, node: JsonParser.Node): vscode.Range {
        return new vscode.Range(
            document.positionAt(node.offset),
            document.positionAt(node.offset + node.length)
        );
    }

    private static normalizeFloat(float: number): { value: number; multiplier: number } | null {
        const parts = /^(-?\d+)(?:\.(\d+))?(?:e([-+]\d+))?$/.exec(float.toString());
        return parts && {
            value: Number(parts[1] + (parts[2] || '')),
            multiplier: (parts[2]?.length || 0) - (parseInt(parts[3]) || 0)
        };
    }

    private static getExclusiveLimit(limit: number | undefined, exclusive: boolean | number | undefined): number | undefined {
        if (SchemaUtils.isNumber(exclusive)) {
            return exclusive;
        }
        if (SchemaUtils.isBoolean(exclusive) && exclusive) {
            return limit;
        }
        return undefined;
    }

    private static getLimit(limit: number | undefined, exclusive: boolean | number | undefined): number | undefined {
        if (!SchemaUtils.isBoolean(exclusive) || !exclusive) {
            return limit;
        }
        return undefined;
    }
}
