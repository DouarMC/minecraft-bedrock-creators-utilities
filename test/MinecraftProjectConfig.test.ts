import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MinecraftProjectConfig } from "../src/core/minecraft/models/projects/MinecraftProjectConfig";

const metadata = {
    type: "addon",
    id: "test-addon",
    displayName: "Test Add-on",
    author: "Test Author",
    minecraftProduct: "stable"
};

describe("MinecraftProjectConfig", () => {
    it("validates metadata and defaults the optional deploy setting", () => {
        const config = new MinecraftProjectConfig({ metadata });

        assert.deepEqual(config.metadata, metadata);
        assert.deepEqual(config.options, {
            deploy: { prompt_to_launch_minecraft: false }
        });
    });

    it("preserves valid deploy and additional option values", () => {
        const options = {
            customOption: "preserved",
            deploy: {
                prompt_to_launch_minecraft: true,
                customDeployOption: 42
            }
        };
        const config = new MinecraftProjectConfig({ metadata, options });

        assert.deepEqual(config.options, options);
    });

    it("rejects malformed configuration objects and option values", () => {
        assert.throws(
            () => new MinecraftProjectConfig([]),
            /objet JSON attendu/
        );
        assert.throws(
            () => new MinecraftProjectConfig({ metadata, options: null }),
            /'options' doit être un objet/
        );
        assert.throws(
            () => new MinecraftProjectConfig({
                metadata,
                options: { deploy: { prompt_to_launch_minecraft: "yes" } }
            }),
            /'options\.deploy\.prompt_to_launch_minecraft' doit être un booléen/
        );
    });
});
