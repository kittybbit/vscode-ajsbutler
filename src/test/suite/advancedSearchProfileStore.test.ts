import * as assert from "assert";
import type { Memento } from "vscode";
import {
  AdvancedSearchProfileStore,
  advancedSearchProfileStorageKey,
} from "../../presentation/vscode/webview/advancedSearchProfileStore";
import type {
  AdvancedSearchProfileOperation,
  AdvancedSearchProfileResult,
} from "../../application/viewer-search/advancedSearchProfiles";

const profile = (name: string, operand = "needle") => ({
  name,
  query: {
    combine: "all" as const,
    conditions: [
      {
        field: "name" as const,
        parameterKey: "",
        operator: "equals" as const,
        operand,
        negated: false,
      },
    ],
  },
});
const save = (
  name: string,
  overwrite = false,
  operand = "needle",
): AdvancedSearchProfileOperation => ({
  kind: "save",
  profile: profile(name, operand),
  overwrite,
});

const fixture = (initial?: unknown) => {
  let value = initial;
  const writes: unknown[] = [];
  let beforeWrite: ((next: unknown) => Promise<void>) | undefined;
  const storage = {
    get: (key: string) => {
      assert.equal(key, advancedSearchProfileStorageKey);
      return value;
    },
    update: async (key: string, next: unknown) => {
      assert.equal(key, advancedSearchProfileStorageKey);
      writes.push(next);
      value = next;
      await beforeWrite?.(next);
    },
  } as Pick<Memento, "get" | "update">;
  return {
    storage,
    writes,
    read: () => value,
    setHook: (hook: typeof beforeWrite) => {
      beforeWrite = hook;
    },
  };
};

const names = (result: AdvancedSearchProfileResult): readonly string[] => {
  assert.equal(result.status, "success");
  if (result.status !== "success") throw Error("Expected success");
  return result.record.profiles.map((item) => item.name);
};

const deferred = () => {
  let resolve!: VoidFunction;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

suite("Advanced search workspace profile store", () => {
  test("serializes concurrent updates, lists latest state and reloads only this workspace", async () => {
    const backing = fixture();
    const entered = deferred(),
      release = deferred();
    backing.setHook(async () => {
      if (backing.writes.length === 1) {
        entered.resolve();
        await release.promise;
      }
    });
    const store = new AdvancedSearchProfileStore(backing.storage);
    const first = store.execute(save("First"));
    const second = store.execute(save("Second"));
    const list = store.execute({ kind: "list" });
    await entered.promise;
    assert.equal(backing.writes.length, 1);
    release.resolve();
    assert.deepStrictEqual(names(await first), ["First"]);
    assert.deepStrictEqual(names(await second), ["First", "Second"]);
    assert.deepStrictEqual(names(await list), ["First", "Second"]);
    const reopened = new AdvancedSearchProfileStore(backing.storage);
    assert.deepStrictEqual(names(await reopened.execute({ kind: "list" })), [
      "First",
      "Second",
    ]);
    const separate = new AdvancedSearchProfileStore(fixture().storage);
    assert.deepStrictEqual(names(await separate.execute({ kind: "list" })), []);
  });

  test("requires explicit overwrite and preserves confirmed records after failed writes", async () => {
    const backing = fixture();
    const store = new AdvancedSearchProfileStore(backing.storage);
    await store.execute(save("Daily"));
    assert.deepStrictEqual(await store.execute(save("daily")), {
      status: "error",
      code: "duplicate",
    });
    assert.deepStrictEqual(await store.execute(save("missing", true)), {
      status: "error",
      code: "missing",
    });
    backing.setHook(async () => {
      throw Error("private failure detail");
    });
    assert.deepStrictEqual(await store.execute(save("daily", true, "change")), {
      status: "error",
      code: "writeFailed",
    });
    assert.deepStrictEqual(backing.read(), {
      version: 1,
      profiles: [profile("daily", "change")],
    });
    assert.deepStrictEqual(await store.execute({ kind: "list" }), {
      status: "success",
      record: { version: 1, profiles: [profile("Daily")] },
    });
    backing.setHook(undefined);
    const overwritten = await store.execute(save("daily", true, "change"));
    assert.deepStrictEqual(overwritten, {
      status: "success",
      record: { version: 1, profiles: [profile("daily", "change")] },
    });
    backing.setHook(async () => {
      throw Error("private failure detail");
    });
    assert.deepStrictEqual(
      await store.execute({ kind: "delete", name: "DAILY" }),
      { status: "error", code: "writeFailed" },
    );
    assert.deepStrictEqual(backing.read(), { version: 1, profiles: [] });
    assert.deepStrictEqual(await store.execute({ kind: "list" }), overwritten);
    backing.setHook(undefined);
    assert.deepStrictEqual(
      names(await store.execute({ kind: "delete", name: "DAILY" })),
      [],
    );
    assert.deepStrictEqual(
      await store.execute({ kind: "delete", name: "DAILY" }),
      { status: "error", code: "missing" },
    );
  });

  test("rejects unknown persisted versions and capacity without overwriting stored data", async () => {
    const raw = { version: 2, profiles: [] };
    const invalid = fixture(raw);
    const inaccessible = new AdvancedSearchProfileStore(invalid.storage);
    assert.deepStrictEqual(await inaccessible.execute({ kind: "list" }), {
      status: "error",
      code: "unavailable",
    });
    assert.deepStrictEqual(await inaccessible.execute(save("new")), {
      status: "error",
      code: "unavailable",
    });
    assert.deepStrictEqual(invalid.writes, []);
    assert.equal(invalid.read(), raw);

    const full = fixture({
      version: 1,
      profiles: Array.from({ length: 24 }, (_, i) => profile(String(i))),
    });
    const store = new AdvancedSearchProfileStore(full.storage);
    assert.deepStrictEqual(await store.execute(save("new")), {
      status: "error",
      code: "capacity",
    });
    assert.equal(full.writes.length, 0);
  });
});
