import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { describe, it } from "node:test";
import { AddonProjectScaffolder } from "../src/services/projects/scaffolding/AddonProjectScaffolder";
import { AddonStructureOptions } from "../src/core/minecraft/models/projects/AddonSetupTypes";
import { MinecraftProjectMetadata } from "../src/core/minecraft/models/projects/MinecraftProjectConfig";

const extensionRoot = path.resolve(__dirname, "..");

const metadata: MinecraftProjectMetadata = {
    type: "addon",
    id: "test-addon",
    displayName: "Test Add-on",
    author: "Test Author",
    minecraftProduct: "stable"
};

describe("AddonProjectScaffolder", () => {
    it("creates selected packs, manifests, texts, icons, and Script API files", async () => {
        const projectFolder = await mkdtemp(path.join(tmpdir(), "mbcu-addon-scaffolder-"));
        try {
            const options: AddonStructureOptions = {
                packTypes: ["behavior_pack", "resource_pack"],
                behaviorPackModuleTypes: ["data", "script"],
                scriptApiModules: {
                    "@minecraft/server": { version: "1.0.0", npmVersion: "^1.0.0" }
                }
            };

            await AddonProjectScaffolder.createVSCodeSettings(projectFolder, extensionRoot);
            await AddonProjectScaffolder.createMinecraftProjectFile(projectFolder, metadata);
            await AddonProjectScaffolder.createAddonStructure(projectFolder, metadata, options, extensionRoot, {
                skipNpmInstall: true
            });

            const behaviorPackFolder = path.join(projectFolder, "addon", "behavior_pack");
            const resourcePackFolder = path.join(projectFolder, "addon", "resource_pack");
            const behaviorManifest = JSON.parse(await readFile(path.join(behaviorPackFolder, "manifest.json"), "utf8"));
            const resourceManifest = JSON.parse(await readFile(path.join(resourcePackFolder, "manifest.json"), "utf8"));
            const packageJson = JSON.parse(await readFile(path.join(projectFolder, "package.json"), "utf8"));
            const defaultIcon = await readFile(path.join(extensionRoot, "assets", "icons", "default_pack_icon.png"));

            assert.deepEqual(behaviorManifest.modules.map((module: any) => module.type), ["data", "script"]);
            assert.ok(behaviorManifest.dependencies.some((dependency: any) => dependency.module_name === "@minecraft/server"));
            assert.ok(behaviorManifest.dependencies.some((dependency: any) => dependency.uuid === resourceManifest.header.uuid));
            assert.deepEqual(resourceManifest.dependencies, [{
                uuid: behaviorManifest.header.uuid,
                version: behaviorManifest.header.version
            }]);
            assert.equal(resourceManifest.header.pack_scope, "world");
            assert.equal(packageJson.dependencies["@minecraft/server"], "^1.0.0");
            assert.equal(packageJson.devDependencies.typescript, "^5.8.3");
            assert.equal(
                await readFile(path.join(behaviorPackFolder, "texts", "en_US.lang"), "utf8"),
                "pack.name=Test Add-on BP [v0.0.1] - by Test Author\npack.description=Pack for Test Add-on - Created by Test Author"
            );
            assert.equal(
                await readFile(path.join(resourcePackFolder, "texts", "en_US.lang"), "utf8"),
                "pack.name=Test Add-on RP [v0.0.1] - by Test Author\npack.description=Pack for Test Add-on - Created by Test Author"
            );
            assert.deepEqual(
                JSON.parse(await readFile(path.join(behaviorPackFolder, "texts", "languages.json"), "utf8")),
                ["en_US"]
            );
            assert.deepEqual(await readFile(path.join(behaviorPackFolder, "pack_icon.png")), defaultIcon);
            assert.deepEqual(await readFile(path.join(resourcePackFolder, "pack_icon.png")), defaultIcon);
            assert.ok((await stat(path.join(projectFolder, ".vscode", "settings.json"))).isFile());
            assert.ok((await stat(path.join(projectFolder, ".mcbe_project.json"))).isFile());
            assert.ok((await stat(path.join(projectFolder, "addon", "scripts", "main.ts"))).isFile());
            assert.ok((await stat(path.join(projectFolder, "tsconfig.json"))).isFile());
            assert.ok((await stat(path.join(projectFolder, "types", "minecraft-env", "index.d.ts"))).isFile());
        } finally {
            await rm(projectFolder, { recursive: true, force: true });
        }
    });

    it("removes all generated entries including tsconfig.json and types while keeping unrelated files", async () => {
        const projectFolder = await mkdtemp(path.join(tmpdir(), "mbcu-addon-cleanup-"));
        try {
            await AddonProjectScaffolder.createVSCodeSettings(projectFolder, extensionRoot);
            await AddonProjectScaffolder.createMinecraftProjectFile(projectFolder, metadata);
            await AddonProjectScaffolder.createAddonStructure(
                projectFolder,
                metadata,
                { packTypes: ["behavior_pack"], behaviorPackModuleTypes: ["data", "script"] },
                extensionRoot,
                { skipNpmInstall: true }
            );
            await writeFile(path.join(projectFolder, "keep-me.txt"), "keep", "utf8");

            await AddonProjectScaffolder.removeGeneratedEntries(projectFolder);

            for (const entry of [".vscode", ".mcbe_project.json", "addon", "package.json", "tsconfig.json", "types"]) {
                await assert.rejects(stat(path.join(projectFolder, entry)));
            }
            assert.equal(await readFile(path.join(projectFolder, "keep-me.txt"), "utf8"), "keep");
        } finally {
            await rm(projectFolder, { recursive: true, force: true });
        }
    });
});
