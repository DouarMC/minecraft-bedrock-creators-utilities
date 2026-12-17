import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as JsonParser from "jsonc-parser";
import { DynamicDocumentExtractor } from "../src/core/jsonSchema/DynamicDocumentExtractor";

describe("DynamicDocumentExtractor", () => {
    const sampleEntityJson = JSON.stringify({
        "format_version": "1.21.0",
        "minecraft:entity": {
            "description": {
                "identifier": "my_pack:custom_mob",
                "properties": {
                    "my_pack:variant": {
                        "type": "enum",
                        "values": ["red", "blue", "green"]
                    }
                }
            },
            "component_groups": {
                "my_pack:angry": {},
                "my_pack:calm": {}
            },
            "events": {
                "minecraft:entity_spawned": {},
                "my_pack:become_angry": {}
            }
        }
    });

    it("extracts object keys from a nested document path", () => {
        const root = JsonParser.parseTree(sampleEntityJson);

        const events = DynamicDocumentExtractor.extract(root, "minecraft:entity/events", "keys");
        const groups = DynamicDocumentExtractor.extract(root, "minecraft:entity/component_groups");

        assert.deepEqual(events, ["minecraft:entity_spawned", "my_pack:become_angry"]);
        assert.deepEqual(groups, ["my_pack:angry", "my_pack:calm"]);
    });

    it("extracts array string values through wildcard segments", () => {
        const root = JsonParser.parseTree(sampleEntityJson);

        const enumValues = DynamicDocumentExtractor.extract(
            root,
            "minecraft:entity/description/properties/*/values",
            "values"
        );

        assert.deepEqual(enumValues, ["red", "blue", "green"]);
    });

    it("returns an empty array when the document root or path is missing", () => {
        const root = JsonParser.parseTree(sampleEntityJson);

        assert.deepEqual(DynamicDocumentExtractor.extract(undefined, "minecraft:entity/events"), []);
        assert.deepEqual(DynamicDocumentExtractor.extract(root, "minecraft:block/events"), []);
    });
});
