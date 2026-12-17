import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { describe, it } from "node:test";
import * as zipLib from "zip-lib";
import { ArchiveUtils } from "../src/utils/ArchiveUtils";

describe("ArchiveUtils", () => {
    it("archives both folders and individual files into a zip archive", async () => {
        const workDir = await mkdtemp(path.join(tmpdir(), "mbcu-archive-utils-"));
        try {
            const packDir = path.join(workDir, "pack");
            const extraFile = path.join(workDir, "readme.txt");
            const zipPath = path.join(workDir, "output.zip");
            const extractDir = path.join(workDir, "extracted");

            await mkdir(packDir, { recursive: true });
            await writeFile(path.join(packDir, "manifest.json"), "{\"ok\":true}", "utf8");
            await writeFile(extraFile, "hello archive", "utf8");

            await ArchiveUtils.createZip(
                [
                    { sourcePath: packDir, archivePath: "bp" },
                    { sourcePath: extraFile, archivePath: "readme.txt" }
                ],
                zipPath
            );

            await zipLib.extract(zipPath, extractDir);

            assert.equal(await readFile(path.join(extractDir, "bp", "manifest.json"), "utf8"), "{\"ok\":true}");
            assert.equal(await readFile(path.join(extractDir, "readme.txt"), "utf8"), "hello archive");
        } finally {
            await rm(workDir, { recursive: true, force: true });
        }
    });
});
