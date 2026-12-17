import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as zlib from "node:zlib";
import { promisify } from "node:util";
import { McStatsParser } from "../src/core/minecraft/McStatsParser";

const gzip = promisify(zlib.gzip);

describe("McStatsParser", () => {
    it("parses base64-gzip encoded tick blocks and extracts scriptTime and ramUsed", async () => {
        const block = {
            tick: 42,
            stats: [
                { name: "server_tick_timings", children: [{ name: "script_tick", values: [1250] }] },
                { name: "runtime_memory", children: [{ name: "used", values: [2097152] }] }
            ]
        };
        const encodedBlock = (await gzip(Buffer.from(JSON.stringify(block), "utf8"))).toString("base64");
        const content = `${JSON.stringify({ encoding: "base64-gzip" })}\n${encodedBlock}\n`;

        const parsed = await McStatsParser.parse(content);

        assert.deepEqual(parsed, [{ tick: 42, scriptTime: 1250, ramUsed: 2097152 }]);
    });

    it("rejects empty files and unsupported encodings", async () => {
        await assert.rejects(McStatsParser.parse("   "), /Le fichier est vide/);
        await assert.rejects(
            McStatsParser.parse(`${JSON.stringify({ encoding: "plain" })}\nabc`),
            /base64-gzip/
        );
    });
});
