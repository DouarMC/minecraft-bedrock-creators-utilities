import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RemoteDataService } from "../src/services/network/RemoteDataService";
import { ScriptApiService } from "../src/services/projects/scaffolding/ScriptApiService";

describe("RemoteDataService", () => {
    it("normalizes URLs without double slashes and caches versioned schemas", async () => {
        const requestedUrls: string[] = [];
        const fakeFetch: typeof fetch = async (input) => {
            requestedUrls.push(String(input));
            return new Response(
                JSON.stringify({ baseSchema: { type: "object" }, versionedChanges: [] }),
                { status: 200 }
            );
        };

        const service = new RemoteDataService("https://example.test/mbcu/", fakeFetch);
        const first = await service.fetchVersionedSchema("/behavior_pack/blocks/_block.json");
        const second = await service.fetchVersionedSchema("behavior_pack/blocks/_block.json");

        assert.deepEqual(requestedUrls, ["https://example.test/mbcu/behavior_pack/blocks/_block.json"]);
        assert.deepEqual(first, second);
    });

    it("caches vanilla identifiers and Script API modules in memory", async () => {
        let fetchCount = 0;
        const fakeFetch: typeof fetch = async (input) => {
            fetchCount++;
            const url = String(input);
            if (url.endsWith("vanillaIdentifiers.json")) {
                return new Response(JSON.stringify({ VANILLA_BLOCK_IDS: ["minecraft:stone"] }), { status: 200 });
            }
            if (url.endsWith("scriptApiModules.json")) {
                return new Response(JSON.stringify({ "@minecraft/server": { stable_versions: ["1.0.0"] } }), { status: 200 });
            }
            throw new Error(`Unexpected URL: ${url}`);
        };

        const service = new RemoteDataService("https://example.test/mbcu", fakeFetch);

        const vanilla1 = await service.fetchVanillaIdentifiers();
        const vanilla2 = await service.fetchVanillaIdentifiers();
        const scripts1 = await service.fetchScriptApiModules();
        const scripts2 = await service.fetchScriptApiModules();

        assert.equal(fetchCount, 2);
        assert.deepEqual(vanilla1, vanilla2);
        assert.deepEqual(scripts1, scripts2);
    });

    it("invokes fetch without binding this to the RemoteDataService instance", async () => {
        let receivedThis: unknown = "unset";
        const fakeFetch = async function (this: unknown) {
            receivedThis = this;
            return new Response(JSON.stringify({ "@minecraft/server": { stable_versions: ["1.0.0"] } }), { status: 200 });
        } as unknown as typeof fetch;

        const service = new RemoteDataService("https://example.test/mbcu/", fakeFetch);
        await service.fetchScriptApiModules();

        assert.notEqual(receivedThis, service);
    });
});

describe("ScriptApiService.resolveSelectableModuleVersions", () => {
    const sampleModule = {
        stable_versions: ["1.0.0", "1.1.0"],
        last_beta_version_stable: { "1.2.0-beta": "1.2.0-beta.1.21.0-stable" },
        last_release_candidate_version_preview: { "1.2.0-rc": "1.2.0-rc.1.21.10-preview" },
        last_beta_version_preview: { "1.3.0-beta": "1.3.0-beta.1.21.10-preview" }
    };

    it("orders stable beta first followed by newest stable versions for stable product", () => {
        const result = ScriptApiService.resolveSelectableModuleVersions(sampleModule, "stable");

        assert.deepEqual(result.versions, ["1.2.0-beta", "1.1.0", "1.0.0"]);
        assert.equal(result.versionMap["1.2.0-beta"], "1.2.0-beta.1.21.0-stable");
        assert.equal(result.versionMap["1.1.0"], "1.1.0");
    });

    it("orders preview beta, preview rc, then newest stable versions for preview product", () => {
        const result = ScriptApiService.resolveSelectableModuleVersions(sampleModule, "preview");

        assert.deepEqual(result.versions, ["1.3.0-beta", "1.2.0-rc", "1.1.0", "1.0.0"]);
        assert.equal(result.versionMap["1.3.0-beta"], "1.3.0-beta.1.21.10-preview");
        assert.equal(result.versionMap["1.2.0-rc"], "1.2.0-rc.1.21.10-preview");
    });
});
