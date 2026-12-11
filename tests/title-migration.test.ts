import "fake-indexeddb/auto";
import Dexie from "dexie";
import { expect, test } from "vitest";
import { makeResume } from "../src/domain";
import { db } from "../src/storage";

test("upgrading a v2 library names existing untitled CVs and preserves custom titles", async () => {
    const untitled = makeResume();
    delete untitled.titleMode;
    Object.assign(untitled.personal, { first: "Jan", last: "Novák" });
    const custom = { ...untitled, id: crypto.randomUUID(), title: "Brno" };
    const old = new Dexie("CVLokal");
    old.version(1).stores({ resumes: "id,updated" });
    old.version(2).stores({ packs: "pair" });
    await old.table("resumes").bulkAdd([custom, untitled]);
    old.close();
    expect((await db.resumes.get(untitled.id))?.title).toBe("Jan Novák - 1 - EN");
    expect((await db.resumes.get(custom.id))?.title).toBe("Brno");
});
