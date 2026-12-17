import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { describe, it } from "node:test";
import { PlatformUtils } from "../src/utils/PlatformUtils";

describe("PlatformUtils", () => {
    it("reports whether the current platform is Windows", () => {
        assert.equal(PlatformUtils.isWindows(), process.platform === "win32");
    });

    it("rejects opening a missing path or a regular file in the explorer", async () => {
        const workDir = await mkdtemp(path.join(tmpdir(), "mbcu-platform-utils-"));
        try {
            const filePath = path.join(workDir, "sample.txt");
            await writeFile(filePath, "not a directory", "utf8");

            await assert.rejects(
                PlatformUtils.openFolderInExplorer(path.join(workDir, "missing-folder")),
                /Erreur lors de l'accès au dossier/
            );
            await assert.rejects(
                PlatformUtils.openFolderInExplorer(filePath),
                /n'est pas un dossier/
            );
        } finally {
            await rm(workDir, { recursive: true, force: true });
        }
    });
});
