import * as assert from "assert";
import {
  startViewerRegexSearch,
  viewerRegexLimits,
  type RegexWorkerRequest,
  type RegexWorkerResponse,
  type ViewerRegexRuntime,
} from "../../presentation/webview/editor/shared/viewerRegexSearchClient";
import { createFlowTestUnit } from "../support/flowUnits";

class ControlledWorker
  implements ReturnType<ViewerRegexRuntime["createWorker"]>
{
  readonly requests: RegexWorkerRequest[] = [];
  private readonly listeners = new Map<string, EventListener>();
  inFlight = false;
  terminated = false;
  breakTransport = false;

  addEventListener(type: string, listener: EventListener): void {
    this.listeners.set(type, listener);
  }

  removeEventListener(type: string): void {
    this.listeners.delete(type);
  }

  postMessage(request: RegexWorkerRequest): void {
    if (this.breakTransport) throw new Error("message failed");
    assert.equal(this.inFlight, false, "only one message may await a reply");
    this.inFlight = true;
    this.requests.push(request);
  }

  answer(response: RegexWorkerResponse): void {
    assert.equal(this.inFlight, true);
    this.inFlight = false;
    this.listeners.get("message")?.({ data: response } as MessageEvent);
  }

  answerSuccess(): void {
    const request = this.requests.at(-1)!;
    if (request.type === "start") {
      this.answer({ type: "ready" });
      return;
    }
    const tokens: number[] = [];
    for (const field of request.fields) {
      if (field.text.startsWith("hit") && !tokens.includes(field.token))
        tokens.push(field.token);
    }
    this.answer({ type: "matches", tokens });
  }

  transportError(): void {
    this.listeners.get("messageerror")?.({} as Event);
  }

  terminate(): void {
    this.terminated = true;
  }
}

class ControlledRuntime {
  readonly timers = new Map<
    number,
    { callback: VoidFunction; delay: number }
  >();
  readonly created: string[] = [];
  readonly revoked: string[] = [];
  readonly workers: ControlledWorker[] = [];
  now = 0;
  private timerId = 0;
  private workerId = 0;
  readSource: ViewerRegexRuntime["readSource"] = async () => new Blob([]);
  createWorker: ViewerRegexRuntime["createWorker"] = () => {
    const worker = new ControlledWorker();
    this.workers.push(worker);
    return worker;
  };
  readonly runtime: ViewerRegexRuntime = {
    readSource: (signal) => this.readSource(signal),
    createURL: () => {
      const url = "blob:test/" + ++this.workerId;
      this.created.push(url);
      return url;
    },
    revokeURL: (url) => this.revoked.push(url),
    createWorker: (url) => this.createWorker(url),
    now: () => this.now,
    setTimer: (callback, delay) => {
      const id = ++this.timerId;
      this.timers.set(id, { callback, delay });
      return id;
    },
    clearTimer: (id) => this.timers.delete(id),
  };

  fireTimers(delay: number): void {
    for (const [id, timer] of [...this.timers]) {
      if (timer.delay !== delay) continue;
      this.timers.delete(id);
      timer.callback();
    }
  }

  assertClean(): void {
    assert.deepStrictEqual(this.revoked, this.created);
    assert.equal(this.timers.size, 0);
    assert.ok(this.workers.every(({ terminated }) => terminated));
  }
}

const flushMicrotasks = async (): Promise<void> => {
  for (let i = 0; i < 160; i += 1) await Promise.resolve();
};

const driveReplies = async (
  job: ReturnType<typeof startViewerRegexSearch>,
  harness: ControlledRuntime,
) => {
  let complete = false;
  void job.result.then(() => {
    complete = true;
  });
  for (let i = 0; !complete && i < 1_000; i += 1) {
    await flushMicrotasks();
    const worker = harness.workers.at(-1);
    if (worker?.inFlight && !worker.terminated) worker.answerSuccess();
    harness.fireTimers(0);
  }
  assert.ok(complete, "the search completes without reaching its deadline");
  return job.result;
};

suite("Viewer regex search client", () => {
  test("sends one bounded field batch at a time and indexes a large ordered result", async () => {
    const harness = new ControlledRuntime();
    const roots = Array.from({ length: 1_300 }, (_, index) => ({
      ...createFlowTestUnit({
        name: "hit-name",
        absolutePath: "/unit-" + index,
        parameters: [
          {
            key: "command",
            value: "hit-" + "x".repeat(index === 5 ? 70_000 : 600),
          },
        ],
      }),
      comment: "hit-comment",
    }));
    const search = startViewerRegexSearch(roots, "hit", harness.runtime);
    const result = await driveReplies(search, harness);
    assert.equal(result.status, "complete");
    if (result.status !== "complete") assert.fail();
    assert.deepStrictEqual(
      result.results.map(({ absolutePath }) => absolutePath),
      roots.map(({ absolutePath }) => absolutePath),
    );
    assert.equal(result.indexByPath.get("/unit-1299"), 1299);
    const batches = harness.workers[0].requests.flatMap((request) =>
      request.type === "batch" ? [request.fields] : [],
    );
    assert.equal(batches.flat().length, 5_200);
    assert.ok(
      batches.some(
        (fields) =>
          fields.length === 1 &&
          fields[0].text.length > viewerRegexLimits.batchText,
      ),
    );
    for (const fields of batches) {
      assert.ok(fields.length <= viewerRegexLimits.batchFields);
      if (fields.length > 1) {
        assert.ok(
          fields.reduce((size, field) => size + field.text.length, 0) <=
            viewerRegexLimits.batchText,
        );
      }
    }
    harness.assertClean();
    search.cancel();
    harness.assertClean();
  });

  test("distinguishes empty results, invalid patterns, field and pattern limits, and transport failure", async () => {
    const harness = new ControlledRuntime();
    const invalid = startViewerRegexSearch([], "[", harness.runtime);
    await flushMicrotasks();
    harness.workers.at(-1)!.answer({ type: "invalid" });
    assert.equal((await invalid.result).status, "regexInvalid");
    assert.equal(
      (
        await startViewerRegexSearch(
          [],
          "x".repeat(viewerRegexLimits.pattern + 1),
          harness.runtime,
        ).result
      ).status,
      "regexLimit",
    );
    const large = createFlowTestUnit({
      name: "x".repeat(viewerRegexLimits.field + 1),
    });
    const largeJob = startViewerRegexSearch([large], "x", harness.runtime);
    assert.equal((await driveReplies(largeJob, harness)).status, "regexLimit");

    const failed = startViewerRegexSearch([], "x", harness.runtime);
    await flushMicrotasks();
    harness.workers.at(-1)!.transportError();
    assert.equal((await failed.result).status, "regexUnavailable");
    harness.assertClean();

    const create = harness.createWorker;
    harness.createWorker = (url) => {
      const worker = create(url) as ControlledWorker;
      worker.breakTransport = true;
      return worker;
    };
    const rejected = startViewerRegexSearch([], "x", harness.runtime);
    assert.equal((await rejected.result).status, "regexUnavailable");
    harness.assertClean();
    harness.createWorker = create;

    const empty = startViewerRegexSearch([], "x", harness.runtime);
    assert.deepStrictEqual(await driveReplies(empty, harness), {
      status: "complete",
      results: [],
      indexByPath: new Map(),
    });
    harness.assertClean();
  });

  test("uses one deadline from source loading through final response", async () => {
    const harness = new ControlledRuntime();
    let loading: AbortSignal | undefined;
    harness.readSource = (signal) =>
      new Promise((_resolve, reject) => {
        loading = signal;
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        });
      });
    const loadingJob = startViewerRegexSearch([], "x", harness.runtime);
    harness.fireTimers(viewerRegexLimits.deadline);
    assert.ok(loading?.aborted);
    assert.equal((await loadingJob.result).status, "regexLimit");
    harness.assertClean();

    harness.readSource = async () => new Blob([]);
    const evaluation = startViewerRegexSearch(
      [createFlowTestUnit()],
      "x",
      harness.runtime,
    );
    await flushMicrotasks();
    harness.workers.at(-1)!.answerSuccess();
    await flushMicrotasks();
    harness.now = viewerRegexLimits.deadline;
    harness.workers.at(-1)!.answerSuccess();
    assert.equal(
      (await evaluation.result).status,
      "regexLimit",
      "expire even if the host has delayed the timer",
    );
    harness.assertClean();
  });

  test("cancels during projection and delivery, cleans up worker creation errors, and permits retry", async () => {
    const harness = new ControlledRuntime();
    const withParameters = createFlowTestUnit({
      parameters: Array.from({ length: 300 }, () => ({
        key: "command",
        value: "hit",
      })),
    });
    const projection = startViewerRegexSearch(
      [withParameters],
      "hit",
      harness.runtime,
    );
    await flushMicrotasks();
    harness.workers.at(-1)!.answerSuccess();
    await flushMicrotasks();
    assert.ok([...harness.timers.values()].some((timer) => timer.delay === 0));
    projection.cancel();
    assert.equal((await projection.result).status, "cancelled");
    harness.assertClean();

    const delivery = startViewerRegexSearch(
      [createFlowTestUnit({ name: "hit" })],
      "hit",
      harness.runtime,
    );
    await flushMicrotasks();
    harness.workers.at(-1)!.answerSuccess();
    await flushMicrotasks();
    harness.workers.at(-1)!.answerSuccess();
    delivery.cancel();
    assert.equal((await delivery.result).status, "cancelled");
    harness.assertClean();

    const create = harness.createWorker;
    harness.createWorker = () => {
      throw new Error("worker refused");
    };
    assert.equal(
      (await startViewerRegexSearch([], "x", harness.runtime).result).status,
      "regexUnavailable",
    );
    harness.assertClean();
    harness.createWorker = create;
    assert.equal(
      (
        await driveReplies(
          startViewerRegexSearch([], "x", harness.runtime),
          harness,
        )
      ).status,
      "complete",
    );
    harness.assertClean();
  });
});
