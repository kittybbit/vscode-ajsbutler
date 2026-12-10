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
import React from "react";
import { VirtuosoMockContext } from "react-virtuoso";
import { toUnitListDocumentDto } from "../../application/unit-list/unitListDocument";
import {
  createViewerDocumentChangedMessage,
  createViewerResourceStateMessage,
} from "../../presentation/webview/viewerHostMessages";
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

const secondHierarchy = `
unit=other,,jp1admin,;{ty=g;
  el=other-net,n,+0+0;
  unit=other-net,,jp1admin,;{ty=n;
    el=inner-net,n,+0+0;
    el=.CONDITION,rc,+240+144;
    unit=inner-net,,jp1admin,;{ty=n;
      el=inner-job,j,+0+0;
      unit=inner-job,,jp1admin,;{ty=j;}
    }
    unit=.CONDITION,,jp1admin,;{ty=rc;
      el=start-job,j,+0+0;
      unit=start-job,,jp1admin,;{ty=j;}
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

  test("uses stable shared regions and routes search shortcuts to the active mode", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition));
    const frame = view.getByRole("banner");
    assert.ok(frame.contains(list) && frame.contains(flow));
    assert.ok(frame.contains(view.getByPlaceholderText(/search unit list/i)));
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
    assert.equal(searches.length, 2);
    const [tableSearch, flowSearch] = searches;

    const focusCounts = new Map<HTMLInputElement, number>();
    for (const search of searches) {
      focusCounts.set(search, 0);
      const focus = search.focus.bind(search);
      search.focus = () => {
        focusCounts.set(search, (focusCounts.get(search) ?? 0) + 1);
        focus();
      };
    }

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
    assert.equal(focusCounts.get(tableSearch), 1);
    assert.equal(focusCounts.get(flowSearch), 0);
    assert.equal(window.document.activeElement, tableSearch);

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
    focusCounts.set(tableSearch, 0);
    focusCounts.set(flowSearch, 0);
    triggerSearch();
    assert.equal(focusCounts.get(tableSearch), 0);
    assert.equal(focusCounts.get(flowSearch), 1);
    assert.equal(window.document.activeElement, flowSearch);
  });

  test("retains independent search results through List and Flow round trips", async () => {
    const { view, deliver, list, flow } = await renderUnifiedViewer();
    deliver(toViewerDocument(definition));
    const toolbar = (mode: "table" | "flow") =>
      view.container.querySelector<HTMLElement>(
        `[data-viewer-region="toolbar"] [data-viewer-region-mode="${mode}"]`,
      )!;
    const search = (mode: "table" | "flow") =>
      toolbar(mode).querySelector<HTMLInputElement>("input[placeholder]")!;
    const result = (mode: "table" | "flow") =>
      Array.from(
        toolbar(mode).querySelectorAll<HTMLElement>("[aria-label]"),
      ).find((element) =>
        /^\d+ \/ \d+$/.test(element.getAttribute("aria-label") ?? ""),
      );
    const navigate = (input: HTMLInputElement, query: string) => {
      fireEvent.change(input, { target: { value: query } });
      fireEvent.keyUp(input, { key: "Enter" });
    };

    navigate(search("table"), "main");
    await waitFor(() => assert.ok(result("table")));
    assert.ok(view.getByRole("button", { name: "Previous search result." }));
    assert.ok(view.getByRole("button", { name: "Next search result." }));
    assert.ok(view.getByRole("gridcell", { name: /^main$/ }));
    const tableResult = result("table")?.getAttribute("aria-label");

    fireEvent.click(flow);
    await view.findByRole("group", { name: "job" });
    navigate(search("flow"), "job");
    await waitFor(() => assert.ok(result("flow")));
    assert.ok(view.getByRole("button", { name: "Previous search result." }));
    assert.ok(view.getByRole("button", { name: "Next search result." }));
    assert.ok(view.getByRole("group", { name: /^job$/ }));
    const flowResult = result("flow")?.getAttribute("aria-label");

    fireEvent.click(list);
    await waitFor(() => {
      assert.equal(search("table").value, "main");
      assert.ok(result("table"));
    });
    assert.equal(result("table")?.getAttribute("aria-label"), tableResult);
    assert.equal(search("flow").value, "job");
    assert.ok(view.getByRole("gridcell", { name: /^main$/ }));

    fireEvent.click(flow);
    await waitFor(() => {
      assert.equal(search("flow").value, "job");
      assert.ok(result("flow"));
    });
    assert.equal(result("flow")?.getAttribute("aria-label"), flowResult);
    assert.equal(search("table").value, "main");
    assert.ok(view.getByRole("group", { name: /^job$/ }));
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
      const search = view.getByPlaceholderText(/search unit list/i);
      fireEvent.change(search, { target: { value: name } });
      fireEvent.keyUp(search, { key: "Enter" });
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
    const search = view.getByPlaceholderText(/search unit list/i);
    const selectAndSwitch = (name: string) => {
      fireEvent.change(search, { target: { value: name } });
      fireEvent.keyUp(search, { key: "Enter" });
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
    assert.equal((search as HTMLInputElement).value, "start-job");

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
