import { DynamicSource } from "../../shared/DynamicSource";
import { MinecraftJsonSchema } from "../../../common/types/MinecraftJsonSchema";
import { VersionedSchema } from "../../../common/types/VersionedSchema";

const baseSchema: MinecraftJsonSchema = {
    description: "Ce fichier sert à créer des références de Musiques à utiliser dans divers contextes.",
    type: "object",
    propertyNames: {
        "x-dynamic-source": DynamicSource.game("music_references")
    },
    additionalProperties: {
        type: "object",
        required: ["event_name"],
        properties: {
            event_name: {
                description: "La référence de son à utiliser pour cette musique. Les références de son sont définies dans le fichier `sound_definitions.json`.",
                type: "string",
                "x-dynamic-source": "sound_references"
            },
            min_delay: {
                description: "Le temps minimum en tick avant que la musique se joue/rejoue.",
                type: "integer"
            },
            max_delay: {
                description: "Le temps maximum en tick avant que la musique se joue/rejoue.",
                type: "integer"
            }
        }
    }
};

export const versionedSchema: VersionedSchema = {
    baseSchema: baseSchema,
    versionedChanges: []
};

export default versionedSchema;