import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AddonManifestService } from "../src/services/projects/scaffolding/AddonManifestService";
import { MinecraftProjectMetadata } from "../src/core/minecraft/models/projects/MinecraftProjectConfig";

const metadata: MinecraftProjectMetadata = {
    type: "addon",
    id: "test-addon",
    displayName: "Test Add-on",
    author: "Test Author",
    minecraftProduct: "stable"
};

describe("AddonManifestService", () => {
    it("creates package metadata for the project", () => {
        assert.deepEqual(AddonManifestService.createPackageJson(metadata), {
            name: "test-addon",
            version: "0.0.1",
            description: "Package for Test Add-on project.",
            license: "MIT",
            dependencies: {},
            type: "module"
        });
    });

    it("declares a local TypeScript compiler for Script API projects", () => {
        const packageJson = AddonManifestService.createPackageJson(metadata, true);

        assert.deepEqual(packageJson.devDependencies, { typescript: "^5.8.3" });
    });

    it("creates selected behavior modules, including the Script API entry point", () => {
        const manifest = AddonManifestService.createBehaviorPackManifest(["data", "script", "script"]);
        const scriptModule = manifest.modules.find(module => module.type === "script");

        assert.equal(manifest.format_version, 2);
        assert.deepEqual(manifest.modules.map(module => module.type), ["data", "script"]);
        assert.ok(scriptModule);
        assert.equal(scriptModule.language, "javascript");
        assert.equal(scriptModule.entry, "scripts/main.js");
    });

    it("does not add cross-pack dependencies to a behavior-only project", () => {
        const behaviorManifest = AddonManifestService.createBehaviorPackManifest(["data"]);

        AddonManifestService.configurePackDependencies(behaviorManifest, undefined);

        assert.equal(behaviorManifest.dependencies, undefined);
    });

    it("sets resource-only packs to a world-independent scope", () => {
        const resourceManifest = AddonManifestService.createResourcePackManifest();

        AddonManifestService.configurePackDependencies(undefined, resourceManifest);

        assert.equal(resourceManifest.header.pack_scope, "any");
        assert.equal(resourceManifest.dependencies, undefined);
    });

    it("links behavior and resource packs in both manifests", () => {
        const behaviorManifest = AddonManifestService.createBehaviorPackManifest(["data"]);
        const resourceManifest = AddonManifestService.createResourcePackManifest();

        AddonManifestService.configurePackDependencies(behaviorManifest, resourceManifest);

        assert.deepEqual(behaviorManifest.dependencies, [{
            uuid: resourceManifest.header.uuid,
            version: resourceManifest.header.version
        }]);
        assert.deepEqual(resourceManifest.dependencies, [{
            uuid: behaviorManifest.header.uuid,
            version: behaviorManifest.header.version
        }]);
        assert.equal(resourceManifest.header.pack_scope, "world");
    });

    it("adds Script API manifest and npm dependencies without duplicating manifest entries", () => {
        const behaviorManifest = AddonManifestService.createBehaviorPackManifest(["data"]);
        behaviorManifest.dependencies = [{ module_name: "@minecraft/server", version: "1.0.0" }];
        const packageJson = AddonManifestService.createPackageJson(metadata);
        packageJson.dependencies["@minecraft/server"] = "^1.0.0";

        AddonManifestService.addScriptApiModules(behaviorManifest, packageJson, {
            "@minecraft/server": { version: "2.0.0", npmVersion: "^2.0.0" },
            "@minecraft/server-ui": { version: "1.0.0", npmVersion: "^1.0.0" }
        });

        assert.deepEqual(behaviorManifest.dependencies, [
            { module_name: "@minecraft/server", version: "1.0.0" },
            { module_name: "@minecraft/server-ui", version: "1.0.0" }
        ]);
        assert.deepEqual(packageJson.dependencies, {
            "@minecraft/server": "^2.0.0",
            "@minecraft/server-ui": "^1.0.0"
        });
    });

    it("accepts a behavior manifest with modules and supported dependencies", () => {
        const manifest: unknown = {
            modules: [{ type: "data" }, { type: "script" }],
            dependencies: [
                { uuid: "resource-pack-id", version: [1, 0, 0] },
                { module_name: "@minecraft/server", version: "1.0.0" }
            ]
        };

        assert.equal(AddonManifestService.isScriptApiBehaviorPackManifest(manifest), true);
    });

    it("accepts manifests without optional modules or dependencies", () => {
        assert.equal(AddonManifestService.isScriptApiBehaviorPackManifest({}), true);
    });

    it("rejects malformed module and dependency collections", () => {
        assert.equal(AddonManifestService.isScriptApiBehaviorPackManifest({ modules: {} }), false);
        assert.equal(AddonManifestService.isScriptApiBehaviorPackManifest({ modules: [{ type: 1 }] }), false);
        assert.equal(AddonManifestService.isScriptApiBehaviorPackManifest({ dependencies: [{ module_name: "x", version: 1 }] }), false);
        assert.equal(AddonManifestService.isScriptApiBehaviorPackManifest({ dependencies: [{ uuid: "x", version: [1, -1, 0] }] }), false);
    });

    it("accepts only package dependency objects with string versions", () => {
        assert.equal(AddonManifestService.isPackageJsonWithDependencies({ dependencies: { "@minecraft/server": "^1.0.0" } }), true);
        assert.equal(AddonManifestService.isPackageJsonWithDependencies({ dependencies: { "@minecraft/server": 1 } }), false);
        assert.equal(AddonManifestService.isPackageJsonWithDependencies({ dependencies: { "@minecraft/server": "" } }), false);
        assert.equal(AddonManifestService.isPackageJsonWithDependencies({ dependencies: [] }), false);
    });

    it("extracts installed Script API modules while ignoring pack UUID dependencies", () => {
        const installed = AddonManifestService.extractInstalledScriptApiModules({
            dependencies: [
                { uuid: "resource-pack-id", version: [1, 0, 0] },
                { module_name: "@minecraft/server", version: "2.11.0" },
                { module_name: "@minecraft/server-ui", version: "2.4.0" }
            ]
        });

        assert.deepEqual(installed, [
            { moduleName: "@minecraft/server", version: "2.11.0" },
            { moduleName: "@minecraft/server-ui", version: "2.4.0" }
        ]);
    });

    it("updates existing Script API module versions in place and syncs package.json", () => {
        const manifest = {
            dependencies: [
                { uuid: "resource-pack-id", version: [1, 0, 0] as [number, number, number] },
                { module_name: "@minecraft/server", version: "2.11.0" }
            ]
        };
        const packageJson = { dependencies: { "@minecraft/server": "2.11.0" } };

        AddonManifestService.updateScriptApiModules(manifest, packageJson, {
            "@minecraft/server": { version: "2.13.0-beta", npmVersion: "2.13.0-beta.1.26.71-stable" }
        });

        assert.deepEqual(manifest.dependencies, [
            { uuid: "resource-pack-id", version: [1, 0, 0] },
            { module_name: "@minecraft/server", version: "2.13.0-beta" }
        ]);
        assert.deepEqual(packageJson.dependencies, {
            "@minecraft/server": "2.13.0-beta.1.26.71-stable"
        });
    });
});
