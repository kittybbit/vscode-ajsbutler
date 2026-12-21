import * as assert from "assert";
import type { AdvancedSearchQuery } from "../../application/viewer-search/advancedSearchQuery";
import {
  startAdvancedSearchSuggestions,
  startAdvancedViewerSearch,
  type AdvancedSearchRuntime,
} from "../../presentation/webview/editor/shared/runAdvancedViewerSearch";
import { createFlowTestUnit } from "../support/flowUnits";

const search: AdvancedSearchQuery = {
  combine: "all",
  conditions: [
    {
      field: "name",
      operator: "contains",
      operand: "test",
      negated: false,
      parameterKey: "",
    },
  ],
};

const runtimeForTest = (perRead = 0) => {
  let time = 0;
  let sequence = 0;
  const timers = new Map<number, VoidFunction>();
  const runTurn = (): void => {
    const next = timers.entries().next();
    assert.ok(!next.done, "expected a scheduled scan turn");
    const [id, action] = next.value;
    timers.delete(id);
    action();
  };
  const runtime: AdvancedSearchRuntime = {
    now: () => (time += perRead),
    setTimer(action) {
      timers.set(++sequence, action);
      return sequence;
    },
    clearTimer: (id) => {
      timers.delete(id);
    },
  };
  return {
    runtime,
    runTurn,
    flush: () => {
      while (timers.size) runTurn();
    },
    waiting: () => timers.size > 0,
    advance: (ms: number) => {
      time += ms;
    },
  };
};

const matchingUnits = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    createFlowTestUnit({ name: "test", absolutePath: `/test-${index}` }),
  );

suite("Cooperative Advanced Search", () => {
  test("yields at the step and time boundaries and indexes ordered results", async () => {
    for (const perRead of [0, 1]) {
      const clock = runtimeForTest(perRead);
      const roots = matchingUnits(175);
      let visits = 0;
      for (const unit of roots) {
        Object.defineProperty(unit, "comment", {
          get: () => {
            visits++;
            return "test";
          },
        });
      }
      const query: AdvancedSearchQuery = {
        ...search,
        conditions: [{ ...search.conditions[0], field: "comment" }],
      };
      const job = startAdvancedViewerSearch(roots, query, clock.runtime);
      clock.runTurn();
      assert.ok(clock.waiting());
      assert.equal(visits, perRead === 0 ? 128 : 4);
      clock.flush();
      const result = await job.result;
      assert.equal(result.status, "complete");
      if (result.status !== "complete") throw new Error(result.status);
      assert.equal(result.results.length, 175);
      assert.equal(result.indexByPath.get("/test-174"), 174);
    }
  });

  test("yields during repeated parameter visits and cancels without publishing previous hits", async () => {
    const clock = runtimeForTest();
    const [first, repeated] = matchingUnits(2);
    repeated.parameters = Array.from({ length: 200 }, () => ({
      key: "cm",
      value: "test",
    }));
    const query: AdvancedSearchQuery = {
      ...search,
      combine: "any",
      conditions: [
        ...search.conditions,
        { ...search.conditions[0], field: "parameterText", parameterKey: "cm" },
      ],
    };
    const job = startAdvancedViewerSearch(
      [first, repeated],
      query,
      clock.runtime,
    );
    clock.runTurn();
    assert.ok(clock.waiting());
    job.cancel();
    assert.equal(clock.waiting(), false);
    assert.deepEqual(await job.result, { status: "cancelled" });
  });

  test("discards unpublished work past ten seconds or a selected field size limit", async () => {
    const elapsed = runtimeForTest();
    const pending = startAdvancedViewerSearch(
      matchingUnits(200),
      search,
      elapsed.runtime,
    );
    elapsed.runTurn();
    elapsed.advance(10_000);
    elapsed.flush();
    assert.deepEqual(await pending.result, { status: "advancedLimit" });

    const clock = runtimeForTest();
    const [first, huge] = matchingUnits(2);
    huge.name = "x".repeat(16_385);
    const job = startAdvancedViewerSearch([first, huge], search, clock.runtime);
    clock.flush();
    assert.deepEqual(await job.result, { status: "advancedLimit" });
  });

  test("accepts 20,000 matches and fails atomically on the next one", async () => {
    const units = matchingUnits(20_001);
    const clock = runtimeForTest();
    const full = startAdvancedViewerSearch(
      units.slice(1),
      search,
      clock.runtime,
    );
    clock.flush();
    const complete = await full.result;
    assert.equal(complete.status, "complete");
    if (complete.status !== "complete") throw new Error(complete.status);
    assert.equal(complete.results.length, 20_000);

    const overflow = startAdvancedViewerSearch(units, search, clock.runtime);
    clock.flush();
    assert.deepEqual(await overflow.result, { status: "advancedLimit" });
  });

  test("limits suggestions to 64 distinct keys and the first 5,000 scan steps", async () => {
    const keys = (
      "ab abr ar cd cftd cgs cl cm cmaif cmsts cond cty cy da de ed ega ej " +
      "ejc ejf ejg ejh eji ejl ejm ejn ejs ejt eju ejv el env etm etn ets eu " +
      "eun ev evdet evesc evgid evgrp evhst evipa evpid evsfr evsid evsms " +
      "evspl evsrc evsrt evssv evtmc evuid evusr evwfr evwid evwms evwsv ex " +
      "ey f fd flco flwc flwf flwi fxg"
    ).split(" ");
    const clock = runtimeForTest();
    const [root] = matchingUnits(1);
    root.parameters = ["fake-key", keys[0], ...keys].map((key) => ({
      key,
      value: "",
    }));
    const suggestions = startAdvancedSearchSuggestions([root], clock.runtime);
    clock.flush();
    assert.deepEqual(await suggestions.result, {
      status: "complete",
      keys: keys.slice(0, 64),
    });

    root.parameters = Array.from({ length: 5_000 }, () => ({
      key: "cm",
      value: "",
    }));
    root.parameters.push({ key: "flwf", value: "" });
    const bounded = startAdvancedSearchSuggestions([root], clock.runtime);
    clock.runTurn();
    assert.ok(clock.waiting());
    clock.flush();
    assert.deepEqual(await bounded.result, {
      status: "complete",
      keys: ["cm"],
    });
  });
});
