import { sampleResume } from "./sample-resume";
import { test, expect } from "vitest";
import { seal, unseal } from "../src/encrypted-backup";

test("encrypted backups restore the original records and authenticate the password", async () => {
    const resume = sampleResume();
    const data = await (
        await seal([resume], "sample long test password")
    ).arrayBuffer();
    expect(await unseal(data, "sample long test password")).toEqual([resume]);
    await expect(unseal(data, "another password")).rejects.toThrow();
});
