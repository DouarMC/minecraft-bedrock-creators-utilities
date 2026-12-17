import { DynamicSource } from "../../shared/DynamicSource";
import { MinecraftJsonSchema } from "../../../common/types/MinecraftJsonSchema";
import { VersionedSchema } from "../../../common/types/VersionedSchema";

const baseSchema: MinecraftJsonSchema = {
    description: "Ce fichier sert à créer des variables globales pour l'ensemble des fichiers d'UI.",
    type: "object",
    propertyNames: {
        pattern: "^\\$.*$",
        "x-dynamic-source": DynamicSource.vanilla("ui_global_variables")
    }
};

export const versionedSchema: VersionedSchema = {
    baseSchema: baseSchema,
    versionedChanges: []
};

export default versionedSchema;