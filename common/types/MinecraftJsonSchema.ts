import { DynamicSourceSpec } from "./DynamicSource";
import { BaseSchema, JsonSchemaType } from "./JsonSchema";

export type MinecraftJsonSchemaType = JsonSchemaType | "molang";

export interface MinecraftJsonSchema extends BaseSchema<MinecraftJsonSchemaType, MinecraftJsonSchema> {
    // extensions spécifiques Minecraft
    "x-dynamic-source"?: DynamicSourceSpec;
    "x-experimental_options"?: string[];
    "x-deprecated"?: boolean;
    "x-localized"?: boolean;
}