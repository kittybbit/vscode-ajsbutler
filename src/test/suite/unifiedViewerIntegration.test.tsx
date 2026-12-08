import * as assert from "assert";
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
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

    selectAndSwitch("inner-job");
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
