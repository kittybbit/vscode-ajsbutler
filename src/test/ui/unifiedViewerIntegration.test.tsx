import * as assert from "assert";
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
  within,
} from "@testing-library/react";
import { JSDOM } from "jsdom";
import { compileDefinitionSearchPattern } from "../../application/viewer-search/searchDefinitionUnits";
import type {
  RegexWorkerRequest,
  RegexWorkerResponse,
} from "../../presentation/webview/editor/shared/viewerRegexSearchClient";
import React from "react";
import { VirtuosoMockContext } from "react-virtuoso";
import { toUnitListDocumentDto } from "../../application/unit-list/unitListDocument";
import {
  createViewerDocumentChangedMessage,
  createViewerAdvancedSearchProfileResultMessage,
  createViewerResourceStateMessage,
} from "../../presentation/webview/viewerHostMessages";
import {
  ADVANCED_SEARCH_PROFILE,
  parseViewerRequest,
} from "../../presentation/webview/viewerRequestMessages";
import type {
  AdvancedSearchProfile,
  AdvancedSearchProfileResult,
} from "../../application/viewer-search/advancedSearchProfiles";
import { createViewerEventBridge } from "../../presentation/webview/editor/viewerEventBridge";
import { parseAjsDocumentForTest } from "../support/parseAjs";

const definition = `
unit=group,,jp1admin,;
{
  ty=g;
  el=main,n,+0+0;
  unit=main,,jp1admin,;
  {
    ty=n;
    el=job,j,+0+0;
    unit=job,,jp1admin,;
    {
      ty=j;
      cm=right-now;
    }
  }
}
`;

const loadUnifiedViewer = async () => {
  const cssLoader = require.extensions[".css"];
  require.extensions[".css"] = () => undefined;
  try {
    return (await import("../../presentation/webview/editor/UnifiedViewerApp"))
      .UnifiedViewerApp;
  } finally {
    if (cssLoader) require.extensions[".css"] = cssLoader;
    else delete require.extensions[".css"];
  }
};

const installUnifiedViewerDom = () => {
  const dom = new JSDOM(
    "<!doctype html><html><body><div id='root'></div></body></html>",
    { pretendToBeVisual: true },
  );
  const window = dom.window;
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    SVGElement: window.SVGElement,
    SVGSVGElement: window.SVGSVGElement,
    DocumentFragment: window.DocumentFragment,
    CSS: {
      escape: (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "\\$&"),
    },
    IS_REACT_ACT_ENVIRONMENT: true,
    Element: window.Element,
    Node: window.Node,
    MutationObserver: window.MutationObserver,
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    getComputedStyle: window.getComputedStyle.bind(window),
    requestAnimationFrame: window.requestAnimationFrame.bind(window),
    cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
  };
  window.HTMLElement.prototype.scrollIntoView = () => undefined;
  Object.defineProperty(window, "matchMedia", {
    value: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }),
  });
  const previous = Object.keys(globals).map(
    (name) =>
      [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
  );
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value,
    });
  }
  return () => {
    window.close();
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  };
};

const renderUnifiedViewer = async () => {
  const UnifiedViewerApp = await loadUnifiedViewer();
  const posted: unknown[] = [];
  window.EventBridge = createViewerEventBridge();
  window.vscode = {
    postMessage: (message: unknown) => posted.push(message),
  } as never;
  const deliver = (data: unknown) =>
    act(() =>
      window.EventBridge.dispatch(new window.MessageEvent("message", { data })),
    );
  const view = render(
    <React.StrictMode>
      <VirtuosoMockContext.Provider
        value={{ itemHeight: 36, viewportHeight: 480 }}
      >
        <UnifiedViewerApp />
      </VirtuosoMockContext.Provider>
    </React.StrictMode>,
  );
  deliver(
    createViewerResourceStateMessage({
      isDarkMode: false,
      lang: "en",
      scrollType: "table",
      flowSaveMode: "download",
    }),
  );
  return {
    view,
    deliver,
    posted,
    list: view.getByRole("button", { name: "List" }),
    flow: view.getByRole("button", { name: "Flow" }),
  };
};

const toViewerDocument = (source: string) =>
  createViewerDocumentChangedMessage(
    toUnitListDocumentDto(parseAjsDocumentForTest(source)),
  );

const openListRelationshipFocus = (
  view: Awaited<ReturnType<typeof renderUnifiedViewer>>["view"],
  name: string,
): HTMLElement => {
  fireEvent.keyDown(view.getByRole("gridcell", { name }), {
    key: "d",
  });
  return within(
    view.getByRole("complementary", { name: "Selected list unit details" }),
  ).getByRole("button", { name: "Focus relationships" });
};

type StubReply = Readonly<{
  request: RegexWorkerRequest;
  release: VoidFunction;
}>;

const installRegexTransport = () => {
  const replies: StubReply[] = [];
  class StubWorker {
    private readonly listeners = new Map<string, EventListener>();
    private expression?: RegExp;
    terminated = false;

    addEventListener(type: string, listener: EventListener): void {
      this.listeners.set(type, listener);
    }
    removeEventListener(type: string): void {
      this.listeners.delete(type);
    }
    postMessage(request: RegexWorkerRequest): void {
      if (request.type === "start") {
        this.expression = compileDefinitionSearchPattern(request.source);
        queueMicrotask(() =>
          this.receive({ type: this.expression ? "ready" : "invalid" }),
        );
        return;
      }
      const tokens = [
        ...new Set(
          request.fields
            .filter(({ text }) => this.expression?.test(text))
            .map(({ token }) => token),
        ),
      ];
      replies.push({
        request,
        release: () => this.receive({ type: "matches", tokens }),
      });
    }
    private receive(data: RegexWorkerResponse): void {
      this.listeners.get("message")?.({ data } as MessageEvent);
    }
    terminate(): void {
      this.terminated = true;
    }
  }

  const globals = {
    Worker: StubWorker,
    fetch: async () => new Response("static worker"),
  };
  const root = document.getElementById("root")!;
  root.dataset.viewerRegexWorker =
    "https://worker.invalid/viewerRegexSearchWorker.js";
  const saved = Object.keys(globals).map(
    (name) =>
      [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
  );
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { configurable: true, value });
  }
  return {
    replies,
    restore() {
      for (const [name, descriptor] of saved) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else Reflect.deleteProperty(globalThis, name);
      }
    },
  };
};

const releaseBatch = async (
  transport: ReturnType<typeof installRegexTransport>,
  index = 0,
) => {
  await waitFor(() => assert.ok(transport.replies[index]));
  await act(async () => transport.replies[index].release());
};

const relationshipFocusUnavailable =
  "Relationship focus is unavailable for the selected unit.";

const treeOnlyCondition = `
unit=extra,,jp1admin,;{ty=g;
  unit=extra-net,,jp1admin,;{ty=n;
    unit=first-condition,,jp1admin,;{ty=rc;}
    unit=tree-only-condition,,jp1admin,;{ty=rc;}
  }
}
`;

const secondHierarchy = `
unit=other,,jp1admin,;{ty=g;
  el=other-net,n,+0+0;
  unit=other-net,,jp1admin,;{ty=n;
    el=inner-net,n,+0+0;
    el=.CONDITION,rc,+240+144;
    unit=inner-net,,jp1admin,;{ty=n;
      el=inner-job,j,+0+0;
      unit=inner-job,,jp1admin,;{ty=j;cm=right-now;}
    }
    unit=.CONDITION,,jp1admin,;{ty=rc;
      el=start-job,j,+0+0;
      unit=start-job,,jp1admin,;{ty=j;cm=right-now;}
    }
  }
}
unit=empty-group,,jp1admin,;{ty=g;}
`;

const expansionHierarchy = `
unit=group,,jp1admin,;{ty=g;
  el=main,n,+0+0;
  unit=main,,jp1admin,;{ty=n;
    el=inner-net,n,+0+0;
    el=outside-net,n,+240+144;
    unit=inner-net,,jp1admin,;{ty=n;
      el=scope-job,j,+0+0;
      el=retained-net,n,+240+144;
      unit=scope-job,,jp1admin,;{ty=j;}
      unit=retained-net,,jp1admin,;{ty=n;
        el=retained-leaf,j,+0+0;
        unit=retained-leaf,,jp1admin,;{ty=j;}
      }
    }
    unit=outside-net,,jp1admin,;{ty=n;
      el=outside-leaf,j,+0+0;
      unit=outside-leaf,,jp1admin,;{ty=j;}
    }
  }
}
`;

suite("Unified Viewer integration", function () {
  this.timeout(15_000);
  let restore: () => void;

  setup(() => {
    restore = installUnifiedViewerDom();
  });

  teardown(async () => {
    await act(async () => cleanup());
    restore();
  });

  test("uses one handshake, lazily mounts Flow, and retains List after refresh", async () => {
    const { view, deliver, posted, list, flow } = await renderUnifiedViewer();
    const document = toViewerDocument(definition);
    deliver(document);
    const listGrid = view.getByRole("grid", { name: "Unit list" });
    assert.equal(list.getAttribute("aria-pressed"), "true");
    assert.equal(view.container.querySelector(".react-flow"), null);

    fireEvent.click(flow);
    await waitFor(() =>
      assert.equal(flow.getAttribute("aria-pressed"), "true"),
    );
    assert.ok(view.container.querySelector(".react-flow"));
    assert.ok(listGrid.closest("[inert]"));

    deliver({ type: "changeDocument", data: { wrongShape: true } });
    assert.ok(view.getByRole("group", { name: "job" }));
    deliver(createViewerDocumentChangedMessage(undefined));
    fireEvent.click(list);
    assert.equal(list.getAttribute("aria-pressed"), "false");
    assert.ok(
      view.getByText("This view is unavailable for the current definition."),
    );

    deliver(document);
    fireEvent.click(list);
    assert.equal(view.getByRole("grid", { name: "Unit list" }), listGrid);
    assert.equal(listGrid.closest("[inert]"), null);
    assert.equal(
      posted.filter((message) => (message as { type: string }).type === "ready")
        .length,
      1,
    );
    assert.equal(
      posted.filter(
        (message) => (message as { type: string }).type === "display",
      ).length,
      1,
    );
  });

  test("keeps shared regions stable and clears inactive List details on document replacement", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition));
    const regions = Array.from(
      view.container.querySelectorAll<HTMLElement>("[data-viewer-region]"),
    );
    const job = view.getByRole("gridcell", { name: /^job$/ });
    job.focus();
    fireEvent.keyDown(job, { key: "d" });
    await view.findByRole("complementary", {
      name: "Selected list unit details",
    });

    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    deliver(toViewerDocument(secondHierarchy));
    fireEvent.click(list);
    await view.findByRole("gridcell", { name: /^inner-job$/ });
    assert.equal(view.queryByRole("gridcell", { name: /^job$/ }), null);
    assert.equal(
      view.queryByRole("complementary", {
        name: "Selected list unit details",
      }),
      null,
    );
    assert.equal(view.getAllByRole("tree").length, 1);
    for (const [index, region] of regions.entries()) {
      assert.strictEqual(
        region,
        view.container.querySelectorAll("[data-viewer-region]")[index],
      );
    }

    deliver(toViewerDocument(definition));
    await view.findByRole("gridcell", { name: /^job$/ });
    assert.equal(view.queryByRole("gridcell", { name: /^inner-job$/ }), null);
    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    assert.equal(view.getAllByRole("tree").length, 1);
    for (const [index, region] of regions.entries()) {
      assert.strictEqual(
        region,
        view.container.querySelectorAll("[data-viewer-region]")[index],
      );
    }
  });

  test("uses stable shared regions and routes the shortcut to one persistent search field", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition));
    const frame = view.getByRole("banner");
    assert.ok(frame.contains(list) && frame.contains(flow));
    assert.ok(frame.contains(view.getByPlaceholderText(/search definition/i)));
    const listExports = view.getByRole("group", { name: "Export" });
    assert.ok(
      listExports.contains(view.getByRole("button", { name: /save.*csv/i })),
    );
    fireEvent.click(flow);
    await waitFor(() =>
      assert.equal(flow.getAttribute("aria-pressed"), "true"),
    );
    assert.strictEqual(view.getByRole("banner"), frame);
    const flowExports = view.getByRole("group", { name: "Export" });
    assert.notStrictEqual(flowExports, listExports);
    assert.ok(frame.contains(flowExports));
    assert.equal(view.queryByRole("button", { name: /save.*csv/i }), null);
    fireEvent.click(list);

    const regions = Array.from(
      view.container.querySelectorAll("[data-viewer-region]"),
    );
    assert.equal(view.getAllByRole("tree").length, 1);
    assert.deepEqual(
      regions.map((region) => region.getAttribute("data-viewer-region")),
      ["toolbar", "tree", "detail"],
    );
    const searches = Array.from(
      view.container.querySelectorAll<HTMLInputElement>("input[placeholder]"),
    ).filter((input) => /search/i.test(input.placeholder));
    assert.equal(searches.length, 1);
    const [search] = searches;
    let focusCount = 0;
    const focus = search.focus.bind(search);
    search.focus = () => {
      focusCount += 1;
      focus();
    };

    const triggerSearch = () => {
      const event = new window.KeyboardEvent("keydown", {
        key: "f",
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      window.document.dispatchEvent(event);
      assert.equal(event.defaultPrevented, true);
    };

    triggerSearch();
    assert.equal(focusCount, 1);
    assert.equal(window.document.activeElement, search);

    assert.equal(
      regions[0],
      view.container.querySelector('[data-viewer-region="toolbar"]'),
    );
    assert.equal(
      regions[1],
      view.container.querySelector('[data-viewer-region="tree"]'),
    );
    assert.equal(
      regions[2],
      view.container.querySelector('[data-viewer-region="detail"]'),
    );

    fireEvent.click(flow);
    assert.equal(view.getAllByRole("tree").length, 1);
    triggerSearch();
    assert.equal(focusCount, 2);
    assert.equal(window.document.activeElement, search);
    assert.equal(view.getByPlaceholderText(/search definition/i), search);
  });

  test("shares the result cursor across modes and refreshes only accepted definitions", async () => {
    const { view, deliver, posted, list, flow } = await renderUnifiedViewer();
    const accepted = toViewerDocument(definition + secondHierarchy);
    deliver(accepted);
    const search = view.getByPlaceholderText(
      /search definition/i,
    ) as HTMLInputElement;
    const position = (current: number, total: number) =>
      assert.ok(view.getByLabelText(`${current} / ${total}`));
    const enter = (shiftKey = false) =>
      fireEvent.keyUp(search, { key: "Enter", shiftKey });

    fireEvent.change(search, { target: { value: "  RIGHT-NOW  " } });
    enter(true);
    await waitFor(() => position(1, 3));
    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    position(1, 3);
    enter(true);
    await waitFor(() => position(3, 3));
    await view.findByRole("group", { name: "start-job" });
    enter();
    await waitFor(() => position(1, 3));
    fireEvent.click(list);
    position(1, 3);
    fireEvent.blur(search);
    position(1, 3);

    deliver({ type: "changeDocument", data: { rootUnits: [] } });
    position(1, 3);
    enter(true);
    position(3, 3);
    search.focus();
    deliver(toViewerDocument(secondHierarchy + definition));
    position(2, 3);
    assert.equal(window.document.activeElement, search);
    fireEvent.click(flow);
    await view.findByRole("group", { name: "start-job" });
    position(2, 3);
    deliver(toViewerDocument(definition));
    position(1, 1);
    deliver({ type: "changeDocument", data: null });
    assert.equal(view.queryByLabelText("1 / 1"), null);
    assert.equal(search.value.trim(), "RIGHT-NOW");
    assert.ok(view.getAllByText("Definition is unavailable.").length > 0);
    deliver(accepted);
    position(1, 3);
    assert.equal(view.getByPlaceholderText(/search definition/i), search);

    fireEvent.click(view.getByRole("button", { name: "Clear search." }));
    assert.equal(search.value, "");
    assert.equal(view.queryByLabelText("1 / 3"), null);
    assert.deepEqual(
      posted.filter(
        (message) => (message as { type: string }).type === "search",
      ),
      [{ type: "search", data: { feature: "table" } }],
    );
  });

  test("announces Japanese pattern errors, recovers, and keeps Clear and telemetry private", async () => {
    const transport = installRegexTransport();
    try {
      const { view, deliver, posted } = await renderUnifiedViewer();
      deliver(
        createViewerResourceStateMessage({
          isDarkMode: false,
          lang: "ja",
          scrollType: "table",
        }),
      );
      deliver(toViewerDocument(definition));
      const input = view.getByRole("textbox", {
        name: "定義内を検索",
      }) as HTMLInputElement;
      const toggle = view.getByRole("button", { name: "正規表現を使用する" });
      const submit = (value: string) => {
        fireEvent.change(input, { target: { value } });
        fireEvent.keyUp(input, { key: "Enter" });
      };
      fireEvent.change(input, { target: { value: "[" } });
      fireEvent.blur(input, { relatedTarget: toggle });
      fireEvent.click(toggle);
      assert.equal(toggle.getAttribute("aria-pressed"), "true");
      assert.equal(input.value, "[");
      assert.equal(view.queryByLabelText("0 / 0"), null);
      fireEvent.keyUp(input, { key: "Enter" });
      await waitFor(() => {
        const copy = document.getElementById(
          input.getAttribute("aria-describedby")!,
        );
        assert.equal(copy?.textContent, "無効な正規表現です。");
        assert.ok(
          [...view.container.querySelectorAll("[aria-live]")].some(
            (notice) => notice.textContent === "無効な正規表現です。",
          ),
        );
      });
      assert.equal(
        (
          view.getByRole("button", {
            name: "次の検索結果。",
          }) as HTMLButtonElement
        ).disabled,
        true,
      );

      submit("^RIGHT-NOW$");
      await releaseBatch(transport);
      await view.findByLabelText("1 / 1");
      fireEvent.click(view.getByRole("button", { name: "検索をクリアする。" }));
      assert.equal(input.value, "");
      assert.equal(document.activeElement, input);
      assert.equal(toggle.getAttribute("aria-pressed"), "true");

      delete document.getElementById("root")!.dataset.viewerRegexWorker;
      submit("RIGHT-NOW");
      await waitFor(() => {
        const copy = document.getElementById(
          input.getAttribute("aria-describedby")!,
        );
        assert.equal(copy?.textContent, "正規表現検索を開始できませんでした。");
      });
      fireEvent.click(toggle);
      fireEvent.keyUp(input, { key: "Enter" });
      await view.findByLabelText("1 / 1");
      assert.equal(toggle.getAttribute("aria-pressed"), "false");
      assert.deepEqual(
        posted.filter(
          (message) => (message as { type: string }).type === "search",
        ),
        [
          { type: "search", data: { feature: "table" } },
          { type: "search", data: { feature: "table" } },
          { type: "search", data: { feature: "table" } },
          { type: "search", data: { feature: "table" } },
        ],
      );
    } finally {
      transport.restore();
    }
  });

  test("suppresses reveals after switching away and back and refreshes the regex cursor in place", async () => {
    const transport = installRegexTransport();
    try {
      const { view, deliver, list, flow } = await renderUnifiedViewer();
      const initial = toViewerDocument(definition + secondHierarchy);
      deliver(initial);
      const input = view.getByRole("textbox", {
        name: "Search definition",
      }) as HTMLInputElement;
      fireEvent.click(
        view.getByRole("button", { name: "Use regular expression" }),
      );
      fireEvent.change(input, { target: { value: "^right-now$" } });
      fireEvent.keyUp(input, { key: "Enter" });
      await waitFor(() => assert.equal(transport.replies.length, 1));
      fireEvent.blur(input);
      fireEvent.keyUp(input, { key: "Enter" });
      fireEvent.click(flow);
      fireEvent.click(list);
      await releaseBatch(transport);
      assert.equal(transport.replies.length, 1);
      await view.findByLabelText("1 / 3");
      assert.equal(document.activeElement, list);

      fireEvent.keyUp(input, { key: "Enter", shiftKey: true });
      await view.findByLabelText("3 / 3");
      input.focus();
      deliver(toViewerDocument(secondHierarchy + definition));
      assert.equal(view.queryByLabelText("3 / 3"), null);
      await releaseBatch(transport, 1);
      await view.findByLabelText("2 / 3");
      assert.equal(document.activeElement, input);

      deliver(toViewerDocument(definition));
      await releaseBatch(transport, 2);
      await view.findByLabelText("1 / 1");
      assert.equal(document.activeElement, input);
      deliver({ type: "changeDocument", data: null });
      assert.equal(input.value, "^right-now$");
      assert.equal(view.queryByLabelText("1 / 1"), null);
      deliver(initial);
      await releaseBatch(transport, 3);
      await view.findByLabelText("1 / 3");
      assert.equal(document.activeElement, input);
    } finally {
      transport.restore();
    }
  });

  test("drops pending regex publications on draft change, mode change, and accepted revision replacement", async () => {
    const transport = installRegexTransport();
    try {
      const { view, deliver } = await renderUnifiedViewer();
      deliver(toViewerDocument(definition + secondHierarchy));
      const input = view.getByRole("textbox", { name: "Search definition" });
      const toggle = view.getByRole("button", {
        name: "Use regular expression",
      });
      fireEvent.click(toggle);
      const submit = (value: string) => {
        fireEvent.change(input, { target: { value } });
        fireEvent.keyUp(input, { key: "Enter" });
      };
      submit("^right-now$");
      await waitFor(() => assert.equal(transport.replies.length, 1));
      fireEvent.change(input, { target: { value: "^job$" } });
      await releaseBatch(transport);
      assert.equal(view.queryByLabelText("1 / 3"), null);

      submit("^right-now$");
      await waitFor(() => assert.equal(transport.replies.length, 2));
      fireEvent.click(toggle);
      await releaseBatch(transport, 1);
      assert.equal(view.queryByLabelText("1 / 3"), null);

      fireEvent.click(toggle);
      submit("^right-now$");
      await waitFor(() => assert.equal(transport.replies.length, 3));
      deliver(toViewerDocument(definition));
      await releaseBatch(transport, 2);
      assert.equal(view.queryByLabelText("1 / 3"), null);
      await releaseBatch(transport, 3);
      await view.findByLabelText("1 / 1");
    } finally {
      transport.restore();
    }
  });

  test("reveals the latest Flow search result through mode switches and keeps definition order as List changes", async () => {
    const { view, deliver, posted, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition + secondHierarchy));
    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    const search = view.getByPlaceholderText(/search definition/i);
    const enter = () => fireEvent.keyUp(search, { key: "Enter" });
    fireEvent.change(search, { target: { value: "right-now" } });
    enter();
    enter();
    fireEvent.click(list);
    enter();
    fireEvent.click(flow);
    assert.ok(view.getByLabelText("3 / 3"));
    await view.findByRole("group", { name: "start-job" });
    assert.equal(view.queryByRole("group", { name: "job" }), null);

    fireEvent.click(list);
    const nameHeader = view.getByRole("columnheader", { name: /Unit name/ });
    const sort = within(nameHeader).getByRole("button");
    fireEvent.click(sort);
    fireEvent.click(sort);
    assert.equal(nameHeader.getAttribute("aria-sort"), "descending");

    fireEvent.click(
      view.getByRole("button", { name: "Select display columns." }),
    );
    fireEvent.click(
      view.getAllByText("Unit common definition information").at(-1)!,
    );
    fireEvent.click(view.getByRole("switch", { name: "Comment" }));
    fireEvent.click(
      view.getByRole("button", { name: "Close column selector." }),
    );
    assert.equal(view.queryByRole("columnheader", { name: /Comment/ }), null);
    assert.ok(view.getByLabelText("3 / 3"));

    for (const [index, name] of ["job", "inner-job", "start-job"].entries()) {
      enter();
      assert.ok(view.getByLabelText(`${index + 1} / 3`));
      const cell = view.getByRole("gridcell", { name });
      assert.equal(
        cell
          .closest("[data-search-current]")
          ?.getAttribute("data-search-current"),
        "true",
      );
    }
    assert.deepEqual(
      posted.filter(
        (message) => (message as { type: string }).type === "search",
      ),
      [{ type: "search", data: { feature: "flow" } }],
    );
  });

  test("focuses the exact List selection in lazy and mounted Flow while retaining search", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition + secondHierarchy));
    const search = view.getByPlaceholderText(
      /search definition/i,
    ) as HTMLInputElement;
    fireEvent.change(search, { target: { value: "right-now" } });
    fireEvent.keyUp(search, { key: "Enter" });
    assert.equal(view.container.querySelector(".react-flow"), null);

    fireEvent.click(openListRelationshipFocus(view, "job"));
    await view.findByRole("button", { name: "Exit relationship focus" });
    assert.equal(flow.getAttribute("aria-pressed"), "true");
    assert.equal(
      view.getByRole("group", { name: "main" }).style.opacity,
      "0.18",
    );
    assert.ok(view.getByLabelText("1 / 3"));

    fireEvent.click(list);
    fireEvent.click(openListRelationshipFocus(view, "job"));
    await view.findByRole("button", { name: "Exit relationship focus" });
    assert.equal(
      view.getByRole("group", { name: "main" }).style.opacity,
      "0.18",
    );

    fireEvent.click(list);
    fireEvent.click(openListRelationshipFocus(view, "inner-job"));
    await view.findByRole("button", { name: "Exit relationship focus" });
    const detail = view.getByRole("complementary", {
      name: "Selected flow node details",
    });
    assert.match(
      detail.textContent ?? "",
      /\/other\/other-net\/inner-net\/inner-job/,
    );
    assert.equal(
      view.getByRole("group", { name: "inner-net" }).style.opacity,
      "0.18",
    );
    assert.equal(view.queryByRole("group", { name: "job" }), null);
    assert.equal(search.value, "right-now");
    assert.ok(view.getByLabelText("1 / 3"));
  });

  test("announces unavailable relationship focus without replacing a previous Flow scope", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition + treeOnlyCondition));
    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    fireEvent.click(list);
    fireEvent.click(openListRelationshipFocus(view, "tree-only-condition"));
    await view.findByText(relationshipFocusUnavailable);
    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    assert.equal(
      view.queryByRole("button", { name: "Exit relationship focus" }),
      null,
    );

    fireEvent.click(list);
    deliver(toViewerDocument("unit=only-group,,jp1admin,;{ty=g;}"));
    fireEvent.click(openListRelationshipFocus(view, "only-group"));
    assert.equal(view.getAllByText(relationshipFocusUnavailable).length, 1);
    assert.equal(list.getAttribute("aria-pressed"), "true");
  });

  test("cancels pending relationship focus on refresh, deactivation, or an ordinary reveal", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    const accepted = toViewerDocument(definition + secondHierarchy);
    deliver(accepted);
    const search = view.getByPlaceholderText(
      /search definition/i,
    ) as HTMLInputElement;
    fireEvent.change(search, { target: { value: "right-now" } });
    fireEvent.keyUp(search, { key: "Enter" });

    const focus = flow.focus.bind(flow);
    for (const interrupt of [
      () => deliver(accepted),
      () => fireEvent.click(list),
      () => fireEvent.keyUp(search, { key: "Enter" }),
    ]) {
      const entry = openListRelationshipFocus(view, "job");
      flow.focus = () => {
        flow.focus = focus;
        focus();
        interrupt();
      };
      await act(async () => {
        fireEvent.click(entry);
      });
      assert.equal(flow.focus, focus);
      assert.equal(
        view.queryByRole("button", { name: "Exit relationship focus" }),
        null,
      );
      if (flow.getAttribute("aria-pressed") === "true") fireEvent.click(list);
    }
    assert.equal(search.value, "right-now");
    assert.ok(view.getByLabelText("2 / 3"));
    fireEvent.click(flow);
    await view.findByRole("group", { name: "inner-job" });
    assert.equal(
      view.queryByRole("button", { name: "Exit relationship focus" }),
      null,
    );
  });

  test("keeps an unrenderable result and the previous Flow scope", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition + secondHierarchy));
    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    fireEvent.click(list);
    const search = view.getByPlaceholderText(/search definition/i);
    fireEvent.change(search, { target: { value: "empty-group" } });
    fireEvent.keyUp(search, { key: "Enter" });
    assert.ok(view.getByLabelText("1 / 1"));
    fireEvent.click(flow);
    await waitFor(() => {
      assert.ok(
        view.getAllByText("This result cannot be shown in the current view.")
          .length > 0,
      );
      assert.ok(view.getByRole("group", { name: "job" }));
      assert.ok(view.getByLabelText("1 / 1"));
    });
    fireEvent.click(list);
    assert.equal(
      view.queryByText("This result cannot be shown in the current view."),
      null,
    );
    assert.ok(view.getByLabelText("1 / 1"));

    deliver(toViewerDocument("unit=empty-group,,jp1admin,;{ty=g;}"));
    assert.ok(view.getByLabelText("1 / 1"));
    fireEvent.click(flow);
    assert.equal(list.getAttribute("aria-pressed"), "true");
    assert.ok(view.getByLabelText("1 / 1"));

    fireEvent.change(search, { target: { value: "no such value" } });
    fireEvent.keyUp(search, { key: "Enter" });
    assert.ok(view.getByLabelText("0 / 0"));
    assert.ok(view.getByText("No matching units in the definition."));
  });

  test("selects a Flow group on Advanced publication and only focuses its tree row on explicit navigation", async () => {
    const { view, deliver, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition + secondHierarchy));
    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });

    fireEvent.click(view.getByRole("button", { name: "Advanced search" }));
    const form = view.getByRole("form", { name: "Advanced search" });
    const editor = within(form);
    const operand = editor.getByRole("textbox", { name: "Search text" });
    await act(async () => operand.focus());
    fireEvent.change(operand, { target: { value: "other" } });
    fireEvent.submit(form);
    assert.ok(editor.getByText("Searching the definition…"));

    const group = () =>
      within(view.getByRole("tree")).getByRole("treeitem", { selected: true });
    await editor.findByLabelText("1 / 2");
    await view.findByRole("group", { name: "inner-net" });
    await waitFor(() =>
      assert.equal(group().getAttribute("data-unit-tree-unit-id"), "/other"),
    );
    assert.ok(!view.queryByRole("group", { name: "job" }));
    assert.ok(
      window.document.activeElement === operand,
      "publication retains the focused search operand",
    );

    fireEvent.click(
      editor.getByRole("button", { name: "Next search result." }),
    );
    await editor.findByLabelText("2 / 2");
    fireEvent.click(
      editor.getByRole("button", { name: "Previous search result." }),
    );
    await editor.findByLabelText("1 / 2");
    await waitFor(() =>
      assert.equal(
        window.document.activeElement?.getAttribute("data-unit-tree-unit-id"),
        "/other",
      ),
    );
    assert.equal(group().getAttribute("data-unit-tree-unit-id"), "/other");
  });

  test("selects interpreted parameter operators and displays their search results", async () => {
    const { view, deliver } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition));
    fireEvent.click(view.getByRole("button", { name: "Advanced search" }));
    const editor = within(view.getByRole("form", { name: "Advanced search" }));
    fireEvent.change(editor.getByLabelText("Field"), {
      target: { value: "parameterPresence" },
    });
    fireEvent.change(editor.getByLabelText("Exact JP1 parameter key"), {
      target: { value: "rg" },
    });
    fireEvent.change(editor.getByLabelText("Operator"), {
      target: { value: "missing" },
    });
    const choices = within(editor.getByLabelText("Operator")).getAllByRole(
      "option",
    );
    assert.deepEqual(
      choices.map((option) => option.textContent),
      ["Declared", "Missing"],
    );
    assert.equal(editor.queryByLabelText("Search text"), null);
    fireEvent.click(editor.getByRole("button", { name: "Run search" }));
    await editor.findByLabelText("1 / 1");
    fireEvent.change(editor.getByLabelText("Field"), {
      target: { value: "parameterOrigin" },
    });
    fireEvent.change(editor.getByLabelText("Origin"), {
      target: { value: "default" },
    });
    fireEvent.click(editor.getByRole("button", { name: "Run search" }));
    await editor.findByLabelText("1 / 1");
  });

  test("reuses saved and successful recent searches, preserves confirmation on failure and ignores stale replies", async () => {
    const { view, deliver, posted } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition));
    const openButton = () =>
      view.getByRole("button", { name: "Advanced search" });
    const backButton = () =>
      view.getByRole("button", { name: "Back to basic search" });
    assert.equal(openButton().getAttribute("aria-expanded"), "false");
    const latestRequest = () => {
      const request = posted
        .map(parseViewerRequest)
        .filter((item) => item?.type === ADVANCED_SEARCH_PROFILE)
        .at(-1);
      assert.ok(request?.type === ADVANCED_SEARCH_PROFILE);
      return request.data;
    };
    const reply = (
      result: AdvancedSearchProfileResult,
      id = latestRequest().requestId,
    ) => deliver(createViewerAdvancedSearchProfileResultMessage(id, result));
    const success = (profiles: readonly AdvancedSearchProfile[]) => ({
      status: "success" as const,
      record: { version: 1 as const, profiles },
    });
    fireEvent.click(openButton());
    assert.equal(backButton().getAttribute("aria-expanded"), "true");
    const originalList = latestRequest().requestId;
    fireEvent.click(backButton());
    assert.equal(openButton().getAttribute("aria-expanded"), "false");
    assert.ok(view.getByPlaceholderText(/search definition/i));
    fireEvent.click(openButton());
    assert.equal(backButton().getAttribute("aria-expanded"), "true");
    const editor = within(view.getByRole("form", { name: "Advanced search" }));
    const change = (label: string, value: string) =>
      fireEvent.change(editor.getByLabelText(label), { target: { value } });
    const click = (name: string) =>
      fireEvent.click(editor.getByRole("button", { name }));
    const choices = (label: string) =>
      within(editor.getByLabelText(label))
        .getAllByRole("option")
        .map((option) => option.textContent);
    const assertSelection = (
      label: string,
      value: string,
      emptyOption: string,
    ): void => {
      const select = editor.getByRole("combobox", {
        name: label,
      }) as HTMLSelectElement;
      assert.equal(select.value, value);
      assert.equal(select.labels?.length, 1);
      assert.equal(select.labels?.[0].getAttribute("data-shrink"), "true");
      assert.equal(select.options[0].value, "");
      assert.equal(select.options[0].textContent, emptyOption);
    };
    assertSelection("Saved searches", "", "Select saved search");
    assertSelection("Search history", "", "Select recent search");
    const stale = {
      name: "Stale",
      query: {
        combine: "all" as const,
        conditions: [
          {
            field: "name" as const,
            parameterKey: "",
            operator: "equals" as const,
            operand: "stale",
            negated: false,
          },
        ],
      },
    };
    reply(success([stale]), originalList);
    assert.deepStrictEqual(choices("Saved searches"), ["Select saved search"]);
    reply(success([]));
    change("Operator", "equals");
    change("Search text", "job");
    click("Run search");
    await editor.findByLabelText("1 / 1");
    change("Search name", " Daily ");
    click("Save search");
    const savedOperation = latestRequest().operation;
    assert.equal(savedOperation.kind, "save");
    if (savedOperation.kind !== "save") throw Error("Expected save");
    assert.equal(savedOperation.profile.name, "Daily");
    assert.equal(savedOperation.overwrite, false);
    assert.deepStrictEqual(choices("Saved searches"), ["Select saved search"]);
    reply(success([savedOperation.profile]));
    change("Saved searches", "Daily");
    assertSelection("Saved searches", "Daily", "Select saved search");

    change("Search text", "absent");
    click("Run search");
    await editor.findByLabelText("0 / 0");
    assert.equal(choices("Search history").length, 3);
    deliver(
      toViewerDocument(
        definition
          .replace("unit=job,,", "unit=job2,,")
          .replace("el=job,j", "el=job2,j"),
      ),
    );
    await editor.findByLabelText("0 / 0");
    click("Run saved search");
    await editor.findByLabelText("0 / 0");
    assert.equal(
      (editor.getByLabelText("Search text") as HTMLInputElement).value,
      "job",
    );
    assert.equal(choices("Search history").length, 3);
    const recentValue = (
      editor.getByRole("combobox", {
        name: "Search history",
      }) as HTMLSelectElement
    ).options[2].value;
    change("Search history", recentValue);
    assertSelection("Search history", recentValue, "Select recent search");
    click("Run recent search");
    await editor.findByLabelText("0 / 0");
    assert.equal(
      (editor.getByLabelText("Search text") as HTMLInputElement).value,
      "absent",
    );
    click("Clear search history");
    assert.equal(choices("Search history").length, 1);
    assertSelection("Search history", "", "Select recent search");

    change("Search text", "job2");
    click("Overwrite saved search");
    const overwrite = latestRequest().operation;
    assert.equal(overwrite.kind, "save");
    if (overwrite.kind !== "save") throw Error("Expected overwrite");
    assert.equal(overwrite.overwrite, true);
    reply(success([overwrite.profile]));
    click("Delete saved search");
    reply({ status: "error", code: "writeFailed" });
    assert.ok(editor.getByText("Saved searches could not be updated."));
    assert.ok(choices("Saved searches").includes("Daily"));
    click("Delete saved search");
    reply(success([]));
    assert.deepStrictEqual(choices("Saved searches"), ["Select saved search"]);
    assertSelection("Saved searches", "", "Select saved search");
    deliver(
      createViewerResourceStateMessage({
        isDarkMode: false,
        lang: "ja",
        scrollType: "table",
        flowSaveMode: "download",
      }),
    );
    const japaneseBack = view.getByRole("button", { name: "通常検索に戻る" });
    assert.equal(japaneseBack.getAttribute("aria-expanded"), "true");
    fireEvent.click(japaneseBack);
    assert.equal(
      view
        .getByRole("button", { name: "詳細検索" })
        .getAttribute("aria-expanded"),
      "false",
    );
  });

  test("runs compound searches from Flow and shares cursor, List filtering and ordinary CSV", async () => {
    const { view, deliver, posted, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition + secondHierarchy));
    const copies: string[] = [];
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (csv: string) => {
          copies.push(csv);
        },
      },
    });
    fireEvent.click(flow);
    fireEvent.click(view.getByRole("button", { name: "Advanced search" }));
    const editor = within(view.getByRole("form", { name: "Advanced search" }));
    const saveReport = () =>
      editor.getByRole("button", {
        name: "Save search results CSV",
      }) as HTMLButtonElement;
    const saves = () =>
      (posted as { type: string; data?: { format: string; content: string } }[])
        .filter(({ type, data }) => type === "save" && data?.format === "csv")
        .map(({ data }) => data!.content);
    const report = [
      '"Index","Unit Name","Absolute Path","Unit Type"',
      '"1","job","/group/main/job","j"',
      '"2","inner-job","/other/other-net/inner-net/inner-job","j"',
    ].join("\n");
    assert.equal(saveReport().disabled, true);
    const change = (label: string, value: string) =>
      fireEvent.change(editor.getByLabelText(label), { target: { value } });
    change("Field", "comment");
    change("Search text", "RIGHT-NOW");
    fireEvent.click(editor.getByRole("button", { name: "Add condition" }));
    const second = within(editor.getByRole("group", { name: "Condition 2" }));
    fireEvent.change(second.getByLabelText("Search text"), {
      target: { value: "start" },
    });
    fireEvent.click(second.getByRole("checkbox", { name: "Negate" }));
    fireEvent.click(editor.getByRole("button", { name: "Run search" }));
    assert.equal(saveReport().disabled, true);
    await editor.findByLabelText("1 / 2");
    assert.equal(saveReport().disabled, false);
    fireEvent.click(
      editor.getByRole("button", { name: "Previous search result." }),
    );
    await editor.findByLabelText("2 / 2");
    await view.findByRole("group", { name: "inner-job" });
    fireEvent.click(saveReport());
    assert.deepStrictEqual(saves(), [report]);
    assert.ok(
      !editor.queryByRole("checkbox", { name: "Show only matching rows" }),
    );

    fireEvent.click(list);
    assert.ok(editor.getByLabelText("2 / 2"));
    const header = view.getByRole("columnheader", { name: /Unit name/ });
    const sort = within(header).getByRole("button");
    fireEvent.click(sort);
    fireEvent.click(sort);
    fireEvent.click(
      view.getByRole("button", { name: "Select display columns." }),
    );
    fireEvent.click(
      view.getAllByText("Unit common definition information").at(-1)!,
    );
    fireEvent.click(view.getByRole("switch", { name: "Comment" }));
    fireEvent.click(
      view.getByRole("button", { name: "Close column selector." }),
    );

    const exportCsv = async (): Promise<string> => {
      const count = copies.length;
      const saveCount = saves().length;
      await act(async () => {
        fireEvent.click(
          view.getByRole("button", {
            name: "Copy the contents to clipboard as CSV.",
          }),
        );
        fireEvent.click(
          view.getByRole("button", { name: "Save the contents as CSV." }),
        );
      });
      assert.equal(copies.length, count + 1);
      assert.equal(saves()[saveCount], copies[count]);
      return copies[count];
    };

    const onlyMatches = editor.getByRole("checkbox", {
      name: "Show only matching rows",
    });
    assert.equal((onlyMatches as HTMLInputElement).checked, false);
    const unfiltered = await exportCsv();
    assert.match(unfiltered, /start-job/);
    assert.doesNotMatch(unfiltered, /Comment/);
    fireEvent.click(onlyMatches);
    const filtered = await exportCsv();
    fireEvent.click(saveReport());
    assert.equal(saves().at(-1), report);
    assert.doesNotMatch(filtered, /start-job/);
    const nameCells = [',"job",', ',"inner-job",'];
    const sorted = nameCells.map((name) => filtered.indexOf(name));
    assert.ok(sorted[0] >= 0 && sorted[0] < sorted[1]);
    const stripRowIndex = (line: string) => line.replace(/^"\d+",/, "");
    assert.deepEqual(
      filtered.split("\n").map(stripRowIndex),
      unfiltered
        .split("\n")
        .filter(
          (line) =>
            !/^"\d+",/.test(line) ||
            nameCells.some((name) => line.includes(name)),
        )
        .map(stripRowIndex),
    );
    assert.ok(view.getByRole("gridcell", { name: "inner-job" }));
    assert.ok(!view.queryByRole("gridcell", { name: "start-job" }));
    assert.equal(header.getAttribute("aria-sort"), "descending");
    fireEvent.click(flow);
    assert.ok(editor.getByLabelText("2 / 2"));
    const nonmatch = await view.findByRole("group", { name: "inner-net" });
    fireEvent.keyDown(nonmatch, { key: "d" });
    fireEvent.click(
      await view.findByRole("button", { name: "Open in unit list" }),
    );
    await view.findByText("The selected unit is unavailable in this view.");
    assert.ok(editor.getByLabelText("2 / 2"));
    fireEvent.click(
      editor.getByRole("checkbox", { name: "Show only matching rows" }),
    );
    assert.equal(await exportCsv(), unfiltered);
    fireEvent.click(saveReport());
    const captured = saves().at(-1);
    fireEvent.change(
      within(editor.getByRole("group", { name: "Condition 1" })).getByLabelText(
        "Search text",
      ),
      { target: { value: "different" } },
    );
    assert.equal(saveReport().disabled, true);
    assert.equal(saves().at(-1), captured);
    assert.equal(captured, report);
    fireEvent.click(
      editor.getByRole("button", { name: "Clear advanced search" }),
    );
    assert.equal(saveReport().disabled, true);
    assert.ok(!editor.queryByLabelText("2 / 2"));
    assert.ok(view.getByRole("gridcell", { name: "start-job" }));
    fireEvent.click(view.getByRole("button", { name: "Back to basic search" }));
    assert.ok(view.getByPlaceholderText(/search definition/i));
    assert.equal(
      posted.some((message) => (message as { type: string }).type === "search"),
      false,
    );
  });

  test("invalidates stale queries and suggestions across edits and definition refresh", async () => {
    const { view, deliver, posted } = await renderUnifiedViewer();
    const initial = toViewerDocument(definition + secondHierarchy);
    const replacement = toViewerDocument("unit=new,,jp1admin,;{ty=g;rg=1;}");
    deliver(initial);
    fireEvent.click(view.getByRole("button", { name: "Advanced search" }));
    const editor = within(view.getByRole("form", { name: "Advanced search" }));
    const saveReport = () =>
      editor.getByRole("button", {
        name: "Save search results CSV",
      }) as HTMLButtonElement;
    const field = editor.getByLabelText("Field");
    fireEvent.change(field, { target: { value: "parameterText" } });
    const key = editor.getByLabelText(
      "Exact JP1 parameter key",
    ) as HTMLInputElement;
    const operand = editor.getByLabelText("Search text") as HTMLInputElement;
    const suggestions = () =>
      Array.from(
        window.document
          .getElementById(key.getAttribute("list")!)!
          .querySelectorAll("option"),
        (option) => option.value,
      );
    const enterKey = (value: string) =>
      fireEvent.change(key, { target: { value } });
    const run = () =>
      fireEvent.click(editor.getByRole("button", { name: "Run search" }));
    fireEvent.change(operand, { target: { value: "right-now" } });
    await waitFor(() => assert.ok(suggestions().includes("cm")));
    enterKey("not-registered");
    run();
    await editor.findByText(/Check the search fields/);
    assert.equal(saveReport().disabled, true);
    assert.ok(!editor.queryByLabelText("0 / 0"));
    enterKey("flwf");
    run();
    await editor.findByLabelText("0 / 0");
    assert.equal(saveReport().disabled, true);
    assert.ok(editor.getByText("No matching units in the definition."));

    enterKey("cm");
    run();
    await editor.findByLabelText("1 / 3");
    assert.equal(saveReport().disabled, false);
    fireEvent.click(
      editor.getByRole("button", { name: "Previous search result." }),
    );
    await editor.findByLabelText("3 / 3");
    await act(async () => key.focus());
    deliver(createViewerDocumentChangedMessage(undefined));
    assert.equal(saveReport().disabled, true);
    assert.ok(!editor.queryByLabelText("3 / 3"));
    assert.equal(key.value, "cm");
    assert.deepEqual(suggestions(), []);
    deliver(replacement);
    assert.deepEqual(suggestions(), []);
    deliver(initial);
    await editor.findByLabelText("3 / 3");
    await waitFor(() => assert.ok(suggestions().includes("cm")));
    assert.ok(!suggestions().includes("rg"));
    assert.ok(window.document.activeElement === key);

    run();
    enterKey("flwf");
    deliver(replacement);
    await waitFor(() => assert.ok(suggestions().includes("rg")));
    assert.ok(!suggestions().includes("cm"));
    assert.equal(key.value, "flwf");
    assert.equal(operand.value, "right-now");
    assert.ok(!editor.queryByLabelText("1 / 3"));
    assert.ok(!editor.queryByLabelText("0 / 0"));
    assert.equal(saveReport().disabled, true);
    fireEvent.click(saveReport());
    assert.ok(
      !posted.some((message) => (message as { type: string }).type === "save"),
    );
  });

  test("rejects an oversized current search report before posting a save request", async () => {
    const { view, deliver, posted } = await renderUnifiedViewer();
    const parsed = parseAjsDocumentForTest("unit=root,,jp1admin,;{ty=g;}");
    // A large accepted definition path can exceed a report's byte budget
    // even when the search itself selects a small type field.
    const name = "large";
    const absolutePath = "/" + "あ".repeat(1_400_000);
    const document = {
      ...parsed,
      rootUnits: [
        { ...parsed.rootUnits[0], id: absolutePath, absolutePath, name },
      ],
    };
    deliver(
      createViewerDocumentChangedMessage(toUnitListDocumentDto(document)),
    );
    fireEvent.click(view.getByRole("button", { name: "Advanced search" }));
    const editor = within(view.getByRole("form", { name: "Advanced search" }));
    fireEvent.change(editor.getByLabelText("Field"), {
      target: { value: "unitType" },
    });
    fireEvent.change(editor.getByLabelText("Search text"), {
      target: { value: "g" },
    });
    fireEvent.click(editor.getByRole("button", { name: "Run search" }));
    await editor.findByLabelText("1 / 1");
    fireEvent.click(
      editor.getByRole("button", { name: "Save search results CSV" }),
    );
    assert.ok(
      editor.getByText("Search results CSV exceeds the 4 MiB export limit."),
    );
    assert.ok(
      !posted.some((message) => (message as { type: string }).type === "save"),
    );
  });

  test("routes saves from the active export group with its existing format and content", async () => {
    const { view, deliver, posted, flow } = await renderUnifiedViewer();
    deliver(
      createViewerResourceStateMessage({
        isDarkMode: false,
        lang: "en",
        scrollType: "table",
        flowSaveMode: "dialog",
      }),
    );
    deliver(toViewerDocument(definition));
    const exports = () => within(view.getByRole("group", { name: "Export" }));
    fireEvent.click(exports().getByRole("button", { name: /save.*csv/i }));
    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    fireEvent.click(
      exports().getByRole("button", { name: "Save flow diagram" }),
    );
    fireEvent.click(
      await view.findByRole("menuitem", { name: "Save flow as SVG" }),
    );

    const saves = () =>
      (posted as { type: string; data?: { format: string; content: string } }[])
        .filter(({ type }) => type === "save")
        .map(({ data }) => data!);
    await waitFor(() => assert.equal(saves().length, 2));
    const [csv, svg] = saves();
    assert.equal(csv.format, "csv");
    assert.ok(csv.content.includes("job"));
    assert.equal(svg.format, "svg");
    assert.ok(svg.content.startsWith("<svg ") && svg.content.includes("job"));
  });

  test("closes embedded definition dialogs when the active document is replaced", async () => {
    const { view, deliver, flow } = await renderUnifiedViewer();
    const openDefinition = async () => {
      const action = view.getByRole("button", {
        name: "Open definition details",
      });
      action.focus();
      fireEvent.click(action);
      const dialog = await view.findByRole("dialog");
      assert.equal(view.getAllByRole("dialog").length, 1);
      assert.ok(dialog.textContent?.includes("/group/main/job"));
      return { action, dialog };
    };
    const replaceAndCheck = async (oldDialog: HTMLElement) => {
      deliver(toViewerDocument(secondHierarchy));
      await waitFor(() => {
        assert.equal(oldDialog.isConnected, false);
        assert.equal(view.queryByRole("dialog"), null);
        assert.equal(
          view.queryByRole("button", { name: "Open definition details" }),
          null,
        );
      });
    };

    deliver(toViewerDocument(definition));
    const jobCell = view.getByRole("gridcell", { name: /^job$/ });
    fireEvent.keyDown(jobCell, { key: "d" });
    await view.findByRole("complementary", {
      name: "Selected list unit details",
    });
    const listDefinition = await openDefinition();
    fireEvent.click(view.getByRole("button", { name: "close" }));
    await waitFor(() =>
      assert.strictEqual(document.activeElement, listDefinition.action),
    );
    await replaceAndCheck((await openDefinition()).dialog);

    deliver(toViewerDocument(definition));
    fireEvent.click(flow);
    const jobNode = await view.findByRole("group", { name: /^job$/ });
    fireEvent.keyDown(jobNode, { key: "d" });
    await view.findByRole("complementary", {
      name: "Selected flow node details",
    });
    const flowDefinition = await openDefinition();
    fireEvent.keyDown(flowDefinition.dialog, { key: "Escape" });
    await waitFor(() =>
      assert.strictEqual(document.activeElement, flowDefinition.action),
    );
    await replaceAndCheck((await openDefinition()).dialog);
  });

  test("uses the same definition availability for both embedded detail panes", async () => {
    const { view, deliver, flow } = await renderUnifiedViewer();
    deliver(
      createViewerDocumentChangedMessage({
        ...toUnitListDocumentDto(parseAjsDocumentForTest(definition)),
        unitDefinitions: [],
      }),
    );
    const jobCell = await view.findByRole("gridcell", { name: /^job$/ });
    fireEvent.keyDown(jobCell, { key: "d" });
    const actionName = "Open definition details";
    assert.ok(
      (await view.findByRole("button", { name: actionName })).hasAttribute(
        "disabled",
      ),
    );

    fireEvent.click(flow);
    const jobNode = await view.findByRole("group", { name: /^job$/ });
    fireEvent.keyDown(jobNode, { key: "d" });
    assert.ok(
      (await view.findByRole("button", { name: actionName })).hasAttribute(
        "disabled",
      ),
    );
    assert.equal(view.queryByRole("dialog"), null);
  });

  test("retains applicable nested expansion when a List reveal changes Flow scope", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(expansionHierarchy));
    fireEvent.click(flow);
    fireEvent.click(
      await view.findByRole("button", { name: /Expand all nested jobnets/ }),
    );
    await view.findByRole("group", { name: "retained-leaf" });
    await view.findByRole("group", { name: "outside-leaf" });

    const revealFromList = (name: string) => {
      fireEvent.click(list);
      fireEvent.keyDown(view.getByRole("gridcell", { name }), {
        key: "Enter",
      });
      fireEvent.click(flow);
    };

    revealFromList("scope-job");
    await view.findByRole("group", { name: "scope-job" });
    await view.findByRole("group", { name: "retained-leaf" });
    assert.equal(view.queryByRole("group", { name: "outside-net" }), null);

    revealFromList("group");
    await view.findByRole("group", { name: "outside-net" });
    assert.equal(view.queryByRole("group", { name: "outside-leaf" }), null);
  });

  test("reveals stable paths across hierarchies and preserves valid context when a target is unavailable", async () => {
    const { view, deliver, posted, list, flow } = await renderUnifiedViewer();
    const document = toViewerDocument(`${definition}
${secondHierarchy}`);
    deliver(document);
    const selectAndSwitch = (name: string) => {
      const cell = view.getByRole("gridcell", { name });
      fireEvent.keyDown(cell, { key: "Enter" });
      assert.ok(
        view.getByRole("row", { selected: true }).textContent?.includes(name),
      );
      fireEvent.click(flow);
    };

    selectAndSwitch("other");
    await waitFor(() =>
      assert.ok(view.getByRole("group", { name: "inner-net" })),
    );
    await waitFor(() =>
      assert.equal(
        window.document.activeElement
          ?.closest('[role="treeitem"]')
          ?.getAttribute("data-unit-tree-unit-id"),
        "/other",
      ),
    );
    deliver(
      createViewerResourceStateMessage({
        isDarkMode: true,
        lang: "en",
        scrollType: "table",
        flowSaveMode: "download",
      }),
    );
    assert.equal(flow.getAttribute("aria-pressed"), "true");
    assert.ok(view.getByRole("group", { name: "inner-net" }));
    fireEvent.click(list);

    selectAndSwitch("start-job");
    await waitFor(() =>
      assert.ok(view.getByRole("group", { name: "start-job" })),
    );
    await waitFor(() =>
      assert.ok(view.getByRole("button", { name: "Open in unit list" })),
    );
    fireEvent.click(view.getByRole("button", { name: "Open in unit list" }));
    await waitFor(() =>
      assert.ok(
        view
          .getByRole("row", { selected: true })
          .textContent?.includes("start-job"),
      ),
    );

    const cell = view.getByRole("gridcell", { name: "inner-job" });
    fireEvent.keyDown(cell, { key: "d" });
    fireEvent.click(
      await view.findByRole("button", { name: "Open in flow graph" }),
    );
    await waitFor(() =>
      assert.ok(view.getByRole("group", { name: "inner-job" })),
    );
    fireEvent.click(list);
    selectAndSwitch("empty-group");
    await waitFor(() =>
      assert.ok(
        view.getByText("The selected unit is unavailable in this view."),
      ),
    );
    assert.ok(view.getByRole("group", { name: "inner-job" }));
    assert.equal(window.document.activeElement, flow);
    assert.equal(
      posted.some(
        (message) => (message as { type: string }).type === "navigate",
      ),
      false,
    );

    deliver(toViewerDocument(definition));
    await waitFor(() => assert.ok(view.getByRole("group", { name: "job" })));
    assert.equal(view.queryByRole("group", { name: "inner-job" }), null);
    fireEvent.click(list);
    assert.equal(view.queryByRole("row", { selected: true }), null);
  });
});
