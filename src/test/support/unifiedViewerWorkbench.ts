import * as assert from "assert";
import type { Frame, Locator, Page } from "playwright";
import { en } from "../../resource/i18n/message_en";
import {
  assertQuickInputHasResults,
  runWorkbenchCommand,
  waitForQuickInput,
  waitForWebviewFrame,
} from "./flowImageWorkbench";

const listLabel = en["unified.table"];
const flowLabel = en["unified.flow"];
const independentCommand = "Open Independent JP1/AJS Unified Viewer";

const runExactCommandWithDiagnostic = async (
  page: Page,
  command: string,
): Promise<void> => {
  const modifier = process.platform === "darwin" ? "Meta" : "Control";
  const showCommands = page.getByRole("button", {
    name: /show all commands|すべてのコマンドを表示/i,
  });
  if (
    (await showCommands.count()) > 0 &&
    (await showCommands.first().isVisible())
  ) {
    await showCommands.first().click();
  } else {
    await page.keyboard.press(`${modifier}+Shift+P`);
  }
  const input = await waitForQuickInput(page, `command ${command}`);
  await input.fill(`>${command}`);
  const rows = page.locator(".quick-input-widget .monaco-list-row");
  let expectedId: string | null = null;
  let rowCount = 0;
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const candidates = await rows.evaluateAll((elements) =>
      elements.map((element) => ({
        id: element.getAttribute("id"),
        label: (element as HTMLElement).innerText
          .split("\n")[0]
          .replace(/^(File|View): /, "")
          .trim(),
      })),
    );
    rowCount = candidates.length;
    const matches = candidates.filter(
      (candidate) => candidate.label === command,
    );
    if (matches.length === 1 && matches[0].id) {
      expectedId = matches[0].id;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  let activeId = await input.getAttribute("aria-activedescendant");
  for (
    let step = 0;
    expectedId && activeId !== expectedId && step < rowCount;
    step += 1
  ) {
    await input.press("ArrowDown");
    activeId = await input.getAttribute("aria-activedescendant");
  }
  console.log(
    `[ui-test] independent command selection ${JSON.stringify({ expectedId, activeId, rowCount, command })}`,
  );
  assert.ok(
    expectedId && activeId === expectedId,
    `command ${command} must be the exact active result`,
  );
  await input.press("Enter");
};

const independentWorkbenchState = (page: Page): Promise<unknown> =>
  page.evaluate(() => ({
    tabs: Array.from(
      document.querySelectorAll(".editor-group-container .tabs-container .tab"),
    ).map((tab) => ({
      text: tab.textContent?.trim(),
      resource: tab.getAttribute("data-resource-name"),
      selected: tab.getAttribute("aria-selected"),
      active: tab.classList.contains("active"),
      groupActive: Boolean(tab.closest(".editor-group-container.active")),
    })),
    notifications: Array.from(
      document.querySelectorAll(
        ".notifications-center, .notifications-toasts, [role=alert]",
      ),
    )
      .map((element) => element.textContent?.trim())
      .filter(Boolean),
    quickInput: document
      .querySelector(".quick-input-widget")
      ?.textContent?.trim(),
    focus: document.activeElement?.outerHTML.slice(0, 1000),
  }));
const documentContent = [
  "unit=unified-check,,jp1admin,;{ty=g;",
  "el=main-net,n,+0+0;",
  "el=rail-branch,n,+480+288;",
  "unit=main-net,,jp1admin,;{ty=n;",
  "el=narrowtarget-primary-job,j,+0+0;",
  "el=narrowtarget-secondary-job,j,+240+144;",
  "unit=narrowtarget-primary-job,,jp1admin,;{ty=j;cm=searchtoken-primary;}",
  "unit=narrowtarget-secondary-job,,jp1admin,;{ty=j;cm=searchtoken-secondary;}",
  "}",
  "unit=rail-branch,,jp1admin,;{ty=n;",
  "el=rail-branch-job,j,+0+0;",
  "unit=rail-branch-job,,jp1admin,;{ty=j;cm=searchtoken-branch;}",
  "}",
  ...Array.from(
    { length: 180 },
    (_, index) => `unit=list-row-${index},,jp1admin,;{ty=g;}`,
  ),
  "}",
].join("\n");

const showLargeDefinition = async (page: Page): Promise<Locator> => {
  await runExactCommandWithDiagnostic(page, "New Untitled Text File");
  const editor = page.locator(".editor-instance .monaco-editor").last();
  await editor.waitFor({ state: "visible" });
  await editor.locator(".view-lines").click();
  await page.keyboard.insertText(documentContent);
  await runWorkbenchCommand(page, "Change Language Mode");
  const picker = await waitForQuickInput(page, "language picker");
  await picker.fill("JP1/AJS");
  await assertQuickInputHasResults(page, "JP1/AJS language mode");
  await page.keyboard.press("Enter");
  const activeGroup = page.locator(".editor-group-container.active");
  const sourceTab = activeGroup.getByRole("tab", { selected: true });
  const label = await sourceTab.getAttribute("aria-label");
  assert.ok(label, "the definition editor has an accessible tab label");
  return page.getByRole("tab", { name: label, exact: true });
};

const readScroll = (scroller: Locator): Promise<number> =>
  scroller.evaluate((element) => element.scrollTop);

const readViewport = (viewport: Locator) =>
  viewport.evaluate((element) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return { x: matrix.e, y: matrix.f, zoom: matrix.a };
  });

const awaitFrames = (frame: Frame): Promise<void> =>
  frame.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );

const visibleBounds = async (element: Locator) => {
  const { width, height } = await element.evaluate(
    (content) =>
      content.getBoundingClientRect().toJSON() as {
        width: number;
        height: number;
      },
  );
  assert.ok(width > 0 && height > 0);
  return { width, height };
};

const activeText = (frame: Frame) =>
  frame.evaluate(() => document.activeElement?.textContent?.trim());

const clickWithWorkbenchDiagnostic = async (
  frame: Frame,
  button: Locator,
): Promise<void> => {
  try {
    await button.click();
  } catch (error) {
    const overlay = await frame.page().evaluate(() => {
      const blocker = document.querySelector(".monaco-dialog-modal-block");
      return {
        body: document.body.innerText.slice(0, 500),
        modal: blocker?.parentElement?.outerHTML.slice(0, 3_000),
      };
    });
    throw new Error(
      `Workbench blocked a mode switch: ${JSON.stringify(overlay)}; ${String(error)}`,
    );
  }
};

const openColorThemePicker = async (page: Page): Promise<Locator> => {
  const modifier = process.platform === "darwin" ? "Meta" : "Control";
  const showCommands = page.getByRole("button", {
    name: /show all commands|すべてのコマンドを表示/i,
  });
  if (
    (await showCommands.count()) > 0 &&
    (await showCommands.first().isVisible())
  ) {
    await showCommands.first().click();
  } else {
    await page.keyboard.press(`${modifier}+Shift+P`);
  }
  const commandInput = await waitForQuickInput(
    page,
    "color theme command palette",
  );
  await commandInput.fill(">Preferences: Color Theme");
  const colorThemeCommand = page
    .locator(".quick-input-widget")
    .getByText("Preferences: Color Theme", { exact: true })
    .first();
  await colorThemeCommand.waitFor({ state: "visible", timeout: 10_000 });
  const colorThemeCommandId = await colorThemeCommand.evaluate((element) =>
    element.closest(".monaco-list-row")?.getAttribute("id"),
  );
  const commandRows = page.locator(".quick-input-widget .monaco-list-row");
  const commandRowCount = await commandRows.count();
  let activeCommandId = await commandInput.getAttribute(
    "aria-activedescendant",
  );
  for (
    let step = 0;
    activeCommandId !== colorThemeCommandId && step < commandRowCount;
    step += 1
  ) {
    await commandInput.press("ArrowDown");
    activeCommandId = await commandInput.getAttribute("aria-activedescendant");
  }
  assert.equal(
    activeCommandId,
    colorThemeCommandId,
    "Color Theme picker command must be the exact active command result",
  );
  await commandInput.press("Enter");
  return waitForQuickInput(page, "color theme picker");
};

const findBuiltInHighContrastTheme = async (
  page: Page,
  picker: Locator,
): Promise<string> => {
  const placeholder = await picker.getAttribute("placeholder");
  assert.match(placeholder ?? "", /^Select Color Theme\b/);
  for (const label of ["Dark High Contrast", "Default High Contrast"]) {
    const themeLabel = page
      .locator(".quick-input-widget")
      .getByText(label, { exact: true })
      .first();
    await picker.fill(label);
    try {
      await themeLabel.waitFor({ state: "visible", timeout: 4_000 });
      return label;
    } catch {
      // The next candidate is the built-in label used by the other VS Code version.
    }
  }
  const state = await page.evaluate(() => {
    const widget = document.querySelector(".quick-input-widget");
    return {
      bodyClass: document.body.className,
      quickInput: widget?.outerHTML.slice(0, 3_000),
      text: widget?.textContent?.trim().slice(0, 1_000),
    };
  });
  throw new Error(
    `The built-in High Contrast theme option was not found after filtering: ${JSON.stringify(state)}`,
  );
};

const selectBuiltInHighContrastTheme = async (
  page: Page,
  picker: Locator,
  label: string,
): Promise<void> => {
  await picker.fill(label);
  const themeLabel = page
    .locator(".quick-input-widget")
    .getByText(label, { exact: true })
    .first();
  await themeLabel.waitFor({ state: "visible", timeout: 10_000 });
  const [activeOptionId, themeOptionId] = await Promise.all([
    picker.getAttribute("aria-activedescendant"),
    themeLabel.evaluate((element) =>
      element.closest(".monaco-list-row")?.getAttribute("id"),
    ),
  ]);
  assert.equal(
    activeOptionId,
    themeOptionId,
    `High Contrast selection must target the exact built-in option ${label}: ${JSON.stringify({ activeOptionId, themeOptionId, focus: await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 800)), quickInput: await page.locator(".quick-input-widget").evaluate((element) => element.outerHTML.slice(0, 2_000)), themeLabel: await themeLabel.evaluate((element) => element.outerHTML) })}`,
  );
  await picker.press("Enter");
};

const panGraph = async (page: Page, pane: Locator) => {
  const bounds = await pane.boundingBox();
  assert.ok(bounds);
  const start = { x: bounds.x + 32, y: bounds.y + 28 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 60, start.y + 45, { steps: 6 });
  await page.mouse.up();
};

const exerciseNoRevealRoundTrip = async (
  page: Page,
  frame: Frame,
): Promise<void> => {
  const listSwitch = frame.getByRole("button", {
    name: listLabel,
    exact: true,
  });
  const flowSwitch = frame.getByRole("button", {
    name: flowLabel,
    exact: true,
  });
  const firstJob = frame.getByRole("gridcell", {
    name: "narrowtarget-primary-job",
    exact: true,
  });
  const listRegion = frame.locator('[data-viewer-mode="table"]');
  const flowRegion = frame.locator('[data-viewer-mode="flow"]');
  const scroller = listRegion.locator("[data-table-grid-scroller]");
  const graphPane = frame.locator(".react-flow__pane");
  const viewport = frame.locator(".react-flow__viewport");
  await firstJob.waitFor({ state: "visible", timeout: 15_000 });
  assert.equal(await listSwitch.getAttribute("aria-pressed"), "true");
  assert.equal(await graphPane.count(), 0);
  assert.ok((await listRegion.getByRole("row").count()) < 180);
  const listBounds = await visibleBounds(listRegion);
  const scrollerBounds = await visibleBounds(scroller);

  await scroller.hover();
  await page.mouse.wheel(0, 940);
  await frame.waitForFunction(() => {
    const scroller = document.querySelector("[data-table-grid-scroller]");
    return scroller && scroller.scrollTop > 300;
  });
  const scrolled = await readScroll(scroller);
  await flowSwitch.press("Enter");
  await frame
    .getByRole("group", { name: "narrowtarget-primary-job", exact: true })
    .waitFor({
      state: "visible",
      timeout: 15_000,
    });
  assert.equal(await activeText(frame), flowLabel);
  assert.equal(await listRegion.getAttribute("inert"), "");
  assert.equal(await frame.getByRole("grid", { name: "Unit list" }).count(), 0);
  await flowSwitch.press("Tab");
  assert.equal(
    await frame.evaluate(() =>
      Boolean(document.activeElement?.closest('[data-viewer-mode="table"]')),
    ),
    false,
  );

  await awaitFrames(frame);
  const initialViewport = await readViewport(viewport);
  await panGraph(page, graphPane);
  const panned = await readViewport(viewport);
  assert.notEqual(panned.x, initialViewport.x);
  assert.notEqual(panned.y, initialViewport.y);
  assert.equal(panned.zoom, initialViewport.zoom);

  await frame
    .getByRole("button", {
      name: en["a11y.flow.reactFlow.zoomIn"],
      exact: true,
    })
    .click();
  await frame.waitForFunction((initialZoom) => {
    const viewport = document.querySelector(".react-flow__viewport");
    return (
      viewport &&
      new DOMMatrixReadOnly(getComputedStyle(viewport).transform).a >
        initialZoom
    );
  }, panned.zoom);
  await awaitFrames(frame);
  const zoomed = await readViewport(viewport);

  await clickWithWorkbenchDiagnostic(frame, listSwitch);
  await awaitFrames(frame);
  assert.equal(await activeText(frame), listLabel);
  assert.equal(
    await flowRegion.evaluate((element) => getComputedStyle(element).opacity),
    "0",
  );
  assert.deepStrictEqual(await visibleBounds(listRegion), listBounds);
  assert.deepStrictEqual(await visibleBounds(scroller), scrollerBounds);
  assert.equal(await readScroll(scroller), scrolled);

  await flowSwitch.click();
  await awaitFrames(frame);
  assert.equal(await activeText(frame), flowLabel);
  assert.deepStrictEqual(await readViewport(viewport), zoomed);
  assert.equal(await flowSwitch.getAttribute("aria-pressed"), "true");
};

const exerciseValidReveal = async (frame: Frame): Promise<void> => {
  const listSwitch = frame.getByRole("button", {
    name: listLabel,
    exact: true,
  });
  const flowSwitch = frame.getByRole("button", {
    name: flowLabel,
    exact: true,
  });
  await clickWithWorkbenchDiagnostic(frame, listSwitch);

  const scroller = frame.locator("[data-table-grid-scroller]");
  await scroller.evaluate((element) => {
    element.scrollTop = 0;
  });
  const cell = frame.getByRole("gridcell", {
    name: "narrowtarget-primary-job",
    exact: true,
  });
  await cell.press("Enter");
  const row = frame
    .getByRole("row", { selected: true })
    .filter({ hasText: "narrowtarget-primary-job" });
  await row.waitFor({ state: "visible" });
  await flowSwitch.press("Enter");
  await frame.waitForFunction(
    () =>
      Boolean(document.activeElement?.closest('[data-viewer-mode="flow"]')) &&
      document.activeElement?.textContent?.includes("narrowtarget-primary-job"),
  );
  await listSwitch.press("Enter");
  await row.waitFor({ state: "visible" });
  await frame.waitForFunction(() =>
    Boolean(
      document.activeElement?.closest('[role="row"][aria-selected="true"]'),
    ),
  );
};

const exerciseListRelationshipFocus = async (
  frame: Frame,
  {
    query,
    target,
    unrelatedTarget,
  }: {
    query: string;
    target: string;
    unrelatedTarget: string;
  },
): Promise<void> => {
  await clickWithWorkbenchDiagnostic(
    frame,
    frame.getByRole("button", {
      name: en["a11y.detail.focusRelationships"],
      exact: true,
    }),
  );
  const exit = frame.getByRole("button", {
    name: en["a11y.detail.exitRelationships"],
    exact: true,
  });
  await exit.waitFor({ state: "visible" });
  await assertModeSearchContext(frame, "flow", query, target);
  const unrelated = frame.getByRole("group", {
    name: unrelatedTarget,
    exact: true,
  });
  assert.equal(
    await unrelated.evaluate((node) => getComputedStyle(node).opacity),
    "0.18",
  );
  await exit.click();
  assert.equal(
    await unrelated.evaluate((node) => getComputedStyle(node).opacity),
    "1",
  );
};

const exerciseNarrowSearch = async (frame: Frame): Promise<void> => {
  for (const mode of ["table", "flow"] as const) {
    const switchButton = frame.getByRole("button", {
      name: mode === "table" ? listLabel : flowLabel,
      exact: true,
    });
    await clickWithWorkbenchDiagnostic(frame, switchButton);
    const search = unifiedSearchToolbar(frame).locator("input[placeholder]");
    await search.waitFor({ state: "attached" });
    assert.equal(await switchButton.getAttribute("aria-pressed"), "true");
    const flowSwitch = frame.getByRole("button", {
      name: flowLabel,
      exact: true,
    });
    await switchButton.focus();
    if (mode === "table") {
      await switchButton.press("Tab");
      assert.equal(
        await flowSwitch.evaluate(
          (element) => element === document.activeElement,
        ),
        true,
        "List mode tab order reaches Flow before its toolbar",
      );
      await flowSwitch.press("Tab");
    } else {
      await switchButton.press("Tab");
    }
    assert.equal(
      await search.evaluate((element) => element === document.activeElement),
      true,
      `${mode} toolbar follows the viewer mode switches in keyboard order`,
    );
    const tree = frame.getByRole("tree");
    const expandTree = frame.getByRole("button", {
      name: en["a11y.tree.expand"].replace("{title}", "unit tree"),
      exact: true,
    });
    if ((await tree.count()) === 0) {
      await expandTree.click();
      await tree.waitFor({ state: "visible" });
      await frame
        .getByRole("button", {
          name: en["a11y.tree.collapse"].replace("{title}", "unit tree"),
          exact: true,
        })
        .click();
      await tree.waitFor({ state: "hidden" });
      await expandTree.click();
      await tree.waitFor({ state: "visible" });
    }
    assert.equal(await tree.count(), 1);
    const searchLayout = await search.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const region = element.closest("[data-viewer-region-mode]");
      return {
        width: bounds.width,
        height: bounds.height,
        regionDisplay: region ? getComputedStyle(region).display : undefined,
        regionWidth: region?.getBoundingClientRect().width,
      };
    });
    const inputWidth = searchLayout.width;
    assert.ok(
      inputWidth >= 96,
      `${mode} search input has insufficient width: ${JSON.stringify(searchLayout)}`,
    );

    await search.fill("searchtoken");
    await search.press("Enter");
    const firstResult = frame.locator('[aria-label^="1 / "]');
    let resultTotal: number;
    try {
      await firstResult.waitFor({ state: "visible" });
      const resultLabel = await firstResult.getAttribute("aria-label");
      resultTotal = Number(resultLabel?.split("/")[1]?.trim());
    } catch (error) {
      const diagnostic = await frame.evaluate(() => ({
        activeMode: document
          .querySelector(
            '[data-viewer-region="toolbar"] [data-viewer-region-mode]:not([aria-hidden="true"])',
          )
          ?.getAttribute("data-viewer-region-mode"),
        inputs: Array.from(document.querySelectorAll("input[placeholder]"))
          .filter((input) =>
            /search/i.test(input.getAttribute("placeholder") ?? ""),
          )
          .map((input) => ({
            placeholder: input.getAttribute("placeholder"),
            value: (input as HTMLInputElement).value,
            width: input.getBoundingClientRect().width,
          })),
        counters: Array.from(document.querySelectorAll("[aria-label]"))
          .map((element) => element.getAttribute("aria-label"))
          .filter((label) => Boolean(label && /^\d+ \/ \d+$/.test(label))),
      }));
      throw new Error(
        `Search results were not announced after submit: ${JSON.stringify(diagnostic)}; ${String(error)}`,
      );
    }
    assert.ok(resultTotal >= 2, `${mode} search must return multiple matches`);
    const secondResult = frame.locator('[aria-label^="2 / "]');
    await frame
      .getByRole("button", { name: en["a11y.search.next"], exact: true })
      .click();
    await secondResult.waitFor({ state: "visible" });
    await frame
      .getByRole("button", { name: en["a11y.search.previous"], exact: true })
      .click();
    await firstResult.waitFor({ state: "visible" });
    await frame
      .getByRole("button", { name: en["a11y.search.clear"], exact: true })
      .click();
    assert.equal(await search.inputValue(), "");
  }
};

const exerciseNarrowAdvancedSearch = async (frame: Frame): Promise<void> => {
  const open = frame.getByRole("button", {
    name: en["advancedSearch.title"],
    exact: true,
  });
  await open.focus();
  await open.press("Enter");
  const editor = frame.getByRole("form", { name: en["advancedSearch.title"] });
  const field = editor.getByLabel(en["advancedSearch.field"], { exact: true });
  await field.focus();
  await field.press("Tab");
  const operator = editor.getByLabel(en["advancedSearch.operator"], {
    exact: true,
  });
  assert.ok(
    await operator.evaluate((element) => element === document.activeElement),
  );
  await operator.press("Tab");
  const operand = editor.getByLabel(en["advancedSearch.operand"], {
    exact: true,
  });
  assert.ok(
    await operand.evaluate((element) => element === document.activeElement),
  );
  const bounds = await editor.evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
  }));
  assert.ok(bounds.scroll <= bounds.client + 1, JSON.stringify(bounds));
  await operand.fill("narrowtarget");
  await operand.press("Enter");
  await editor.locator('[aria-label="1 / 2"]').waitFor({ state: "visible" });
  const previous = editor.getByRole("button", {
    name: en["a11y.search.previous"],
    exact: true,
  });
  await previous.focus();
  await previous.press("Enter");
  await editor.locator('[aria-label="2 / 2"]').waitFor({ state: "visible" });
  const close = frame.getByRole("button", {
    name: en["advancedSearch.backToBasic"],
    exact: true,
  });
  await close.focus();
  await close.press("Enter");
  await editor.waitFor({ state: "hidden" });
};

const exerciseAdvancedFlowGroupFocus = async (frame: Frame): Promise<void> => {
  await frame.getByRole("button", { name: flowLabel, exact: true }).click();
  await ensureTreeExpanded(frame, true);
  const open = frame.getByRole("button", {
    name: en["advancedSearch.title"],
    exact: true,
  });
  await open.click();
  const editor = frame.getByRole("form", { name: en["advancedSearch.title"] });
  const operand = editor.getByLabel(en["advancedSearch.operand"], {
    exact: true,
  });
  await operand.fill("unified-check");
  await operand.press("Enter");

  await editor.locator('[aria-label="1 / 1"]').waitFor({ state: "visible" });
  const group = frame
    .getByRole("tree")
    .locator('[role="treeitem"][data-unit-tree-unit-id="/unified-check"]');
  await group
    .and(frame.locator('[aria-selected="true"]'))
    .waitFor({ state: "visible" });
  await frame
    .getByRole("group", { name: "narrowtarget-primary-job", exact: true })
    .waitFor({ state: "visible" });
  await awaitFrames(frame);
  assert.ok(
    await operand.evaluate((element) => element === document.activeElement),
  );

  const next = editor.getByRole("button", {
    name: en["a11y.search.next"],
    exact: true,
  });
  await next.focus();
  await next.press("Enter");
  await frame.waitForFunction(
    () =>
      document.activeElement?.getAttribute("data-unit-tree-unit-id") ===
      "/unified-check",
  );
  await editor.locator('[aria-label="1 / 1"]').waitFor({ state: "visible" });
  const close = frame.getByRole("button", {
    name: en["advancedSearch.backToBasic"],
    exact: true,
  });
  await close.click();
  await editor.waitFor({ state: "hidden" });
};

const unifiedSearchToolbar = (frame: Frame) =>
  frame.locator('[data-viewer-region="toolbar"]');

const assertModeSearchContext = async (
  frame: Frame,
  mode: "table" | "flow",
  query: string,
  target: string,
): Promise<void> => {
  const toolbar = unifiedSearchToolbar(frame);
  const search = toolbar.locator("input[placeholder]");
  await search.waitFor({ state: "visible" });
  assert.equal(await search.inputValue(), query);
  const firstResult = toolbar.locator('[aria-label^="1 / "]');
  await firstResult.waitFor({ state: "visible" });
  const resultLabel = await firstResult.getAttribute("aria-label");
  assert.match(resultLabel ?? "", /^1 \/ [1-9]\d*$/);
  const match =
    mode === "table"
      ? frame.getByRole("gridcell", { name: target, exact: true })
      : frame.getByRole("group", { name: target, exact: true });
  await match.waitFor({ state: "visible" });
};

const submitModeSearch = async (
  frame: Frame,
  mode: "table" | "flow",
  query: string,
  target: string,
): Promise<void> => {
  const search = unifiedSearchToolbar(frame).locator("input[placeholder]");
  await search.fill(query);
  await search.press("Enter");
  await assertModeSearchContext(frame, mode, query, target);
};

const exerciseCollapsedFlowGroupSearch = async (
  frame: Frame,
): Promise<void> => {
  await clickWithWorkbenchDiagnostic(
    frame,
    frame.getByRole("button", { name: flowLabel, exact: true }),
  );
  await ensureTreeExpanded(frame, false);
  const search = unifiedSearchToolbar(frame).getByPlaceholder(
    en["a11y.search.placeholder"],
  );
  await search.fill("/unified-check");
  await search.press("Enter");
  const result = frame.locator('[aria-label^="1 / "]');
  await result.waitFor({ state: "visible" });
  const position = await result.getAttribute("aria-label");
  await frame.waitForFunction(
    () =>
      document.activeElement
        ?.closest('[role="treeitem"]')
        ?.getAttribute("data-unit-tree-unit-id") === "/unified-check",
  );
  assert.equal(await result.getAttribute("aria-label"), position);
  await search.fill("");
  await search.press("Enter");
};

const assertDefinitionResultOrder = async (
  frame: Frame,
  mode: "table" | "flow",
): Promise<void> => {
  const search = frame.getByPlaceholder(en["a11y.search.placeholder"]);
  assert.equal(await search.inputValue(), "");
  await search.fill("searchtoken");
  for (const [index, name] of [
    "narrowtarget-primary-job",
    "narrowtarget-secondary-job",
    "rail-branch-job",
  ].entries()) {
    await search.press("Enter");
    await frame.locator(`[aria-label="${index + 1} / 3"]`).waitFor();
    const result =
      mode === "table"
        ? frame
            .locator('[data-search-current="true"]')
            .getByRole("gridcell", { name, exact: true })
        : frame.getByRole("group", { name, exact: true });
    await result.waitFor({ state: "visible" });
  }
};

const waitForStandaloneViewer = async (
  page: Page,
  marker: string,
  mode: "table" | "flow",
): Promise<Frame> => {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      const markerButton = frame.getByRole("button", {
        name: marker,
        exact: true,
      });
      const firstUnit = frame.getByRole(
        mode === "table" ? "gridcell" : "group",
        {
          name: "narrowtarget-primary-job",
          exact: true,
        },
      );
      try {
        if (await frame.locator("[data-viewer-region]").count()) continue;
        if ((await markerButton.isVisible()) && (await firstUnit.isVisible()))
          return frame;
      } catch {
        // The workbench can detach a webview while opening the standalone panel.
      }
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(
    `Timed out waiting for the standalone viewer with "${marker}".`,
  );
};

const exerciseStandaloneSearch = async (
  page: Page,
  sourceTab: Locator,
): Promise<void> => {
  for (const [mode, command, marker] of [
    ["table", "Open JP1/AJS table viewer", en["a11y.table.saveCsv"]],
    ["flow", "Open JP1/AJS flow viewer", en["a11y.flow.controls.hideMinimap"]],
  ] as const) {
    await sourceTab.click();
    await runWorkbenchCommand(page, command);
    const frame = await waitForStandaloneViewer(page, marker, mode);
    assert.equal(await frame.locator("[data-viewer-region]").count(), 0);
    if (!isGeometryOnly()) {
      await assertDefinitionResultOrder(frame, mode);
      await searchAction(frame, "clear").click();
    }
    await measureSearchPresentation(
      page,
      frame,
      mode === "table" ? "Standalone List" : "Standalone Flow",
    );
    if (isGeometryOnly()) continue;
    await searchAction(frame, "clear").click();
    await exercisePackagedRegex(frame);
  }
};

const searchAction = (
  frame: Frame,
  action: "regexMode" | "clear" | "previous" | "next",
) =>
  frame.getByRole("button", { name: en["a11y.search." + action], exact: true });

const expectRegexFeedback = async (
  frame: Frame,
  search: Locator,
  status: "regexInvalid" | "regexPending",
): Promise<void> => {
  const id = await search.getAttribute("aria-describedby");
  const text = en["a11y.search." + status];
  await frame.waitForFunction(
    ({ id, text }) =>
      document.getElementById(id ?? "")?.textContent === text &&
      Array.from(document.querySelectorAll("[aria-live]")).some(
        (node) => node.textContent === text,
      ),
    { id, text },
  );
};

const assertWorkerPathPolicy = async (frame: Frame): Promise<void> => {
  const result = await frame.evaluate(async () => {
    const source = document.getElementById("root")?.dataset.viewerRegexWorker;
    if (!source) throw new Error("The viewer worker asset is missing.");
    const worker = await fetch(source, { redirect: "error" });
    const neighbour = new URL("semanticDiffExplorer.js", source);
    const violation = new Promise<string>((resolve) => {
      const timeout = setTimeout(() => resolve("missing"), 2_000);
      document.addEventListener(
        "securitypolicyviolation",
        (event) => {
          clearTimeout(timeout);
          resolve(event.effectiveDirective);
        },
        { once: true },
      );
    });
    await fetch(neighbour, { redirect: "error" }).catch(() => undefined);
    return { workerAvailable: worker.ok, violation: await violation };
  });
  assert.deepEqual(result, { workerAvailable: true, violation: "connect-src" });
};

const exercisePackagedRegex = async (frame: Frame): Promise<void> => {
  const search = frame.getByPlaceholder(en["a11y.search.placeholder"]);
  const toggle = searchAction(frame, "regexMode");
  const previous = searchAction(frame, "previous");
  const next = searchAction(frame, "next");
  const clear = searchAction(frame, "clear");
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");

  const pattern = "^SEARCHTOKEN-(primary|secondary)$";
  await search.fill(pattern);
  await search.press("Tab");
  assert.equal(
    await toggle.evaluate((button) => document.activeElement === button),
    true,
  );
  await toggle.press("Space");
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.equal(await search.inputValue(), pattern);
  assert.equal(
    await frame.locator('[aria-label="0 / 0"]').count(),
    0,
    "tabbing to the mode button must not submit the draft",
  );
  await search.press("Enter");
  await frame.locator('[aria-label="1 / 2"]').waitFor({ timeout: 8_000 });
  await search.press("Shift+Enter");
  await frame.locator('[aria-label="2 / 2"]').waitFor();
  await next.press("Enter");
  await frame.locator('[aria-label="1 / 2"]').waitFor();
  await previous.press("Space");
  await frame.locator('[aria-label="2 / 2"]').waitFor();

  await search.fill("[");
  await search.press("Enter");
  await expectRegexFeedback(frame, search, "regexInvalid");
  assert.equal(await search.inputValue(), "[");
  assert.equal(await next.isDisabled(), true);
  assert.equal(await previous.isDisabled(), true);
  assert.equal(await frame.locator('[aria-label="0 / 0"]').count(), 0);
  await search.fill("^no-such-unit$");
  await search.press("Enter");
  await frame.locator('[aria-label="0 / 0"]').waitFor();
  await search.fill(pattern);
  await search.press("Enter");
  await frame.locator('[aria-label="1 / 2"]').waitFor();
  await clear.click();
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.equal(await search.inputValue(), "");
  assert.equal(
    await search.evaluate((element) => element === document.activeElement),
    true,
  );
  await toggle.press("Enter");
};

const exerciseResponsiveRegex = async (frame: Frame): Promise<void> => {
  const search = frame.getByPlaceholder(en["a11y.search.placeholder"]);
  const toggle = searchAction(frame, "regexMode");
  const clear = searchAction(frame, "clear");
  const flow = frame.getByRole("button", { name: flowLabel, exact: true });
  const list = frame.getByRole("button", { name: listLabel, exact: true });
  await toggle.click();
  // The fixture has long absolute paths. This expression explores their
  // partitions without matching, exercising real worker isolation.
  await search.fill("^/(.+)+(?=$)(?!)");
  await search.press("Enter");
  await expectRegexFeedback(frame, search, "regexPending");
  await flow.press("Enter", { timeout: 2_000 });
  assert.equal(await flow.getAttribute("aria-pressed"), "true");
  await clear.click({ timeout: 2_000 });
  await list.press("Enter", { timeout: 2_000 });
  await search.fill("^searchtoken-primary$");
  await search.press("Enter");
  await frame.locator('[aria-label="1 / 1"]').waitFor({ timeout: 8_000 });
  await clear.click();
  await toggle.click();
};

const ensureTreeExpanded = async (
  frame: Frame,
  expanded: boolean,
): Promise<void> => {
  const expand = frame.getByRole("button", {
    name: en["a11y.tree.expand"].replace("{title}", "unit tree"),
    exact: true,
  });
  const collapse = frame.getByRole("button", {
    name: en["a11y.tree.collapse"].replace("{title}", "unit tree"),
    exact: true,
  });
  const desired = expanded ? collapse : expand;
  if ((await desired.count()) === 0) {
    await (expanded ? expand : collapse).click();
  }
  await frame.getByRole("tree").waitFor({
    state: expanded ? "visible" : "hidden",
  });
  await desired.waitFor({ state: "visible" });
};

const assertTreeExpanded = async (
  frame: Frame,
  expanded: boolean,
): Promise<void> => {
  await frame.getByRole("tree").waitFor({
    state: expanded ? "visible" : "hidden",
  });
  await frame
    .getByRole("button", {
      name: en[expanded ? "a11y.tree.collapse" : "a11y.tree.expand"].replace(
        "{title}",
        "unit tree",
      ),
      exact: true,
    })
    .waitFor({ state: "visible" });
};

const expandTreeBranch = async (
  frame: Frame,
  mode: "table" | "flow",
  branchName: string,
  childName: string,
): Promise<void> => {
  const tree = frame.locator(
    `[data-viewer-region="tree"] [data-viewer-region-mode="${mode}"]`,
  );
  const branch = tree.locator(
    `[role="treeitem"][data-unit-tree-unit-id$="/${branchName}"]`,
  );
  await branch.waitFor({ state: "visible" });
  assert.equal(await branch.getAttribute("aria-expanded"), "false");
  await branch
    .getByRole("button", {
      name: en["a11y.tree.expand"].replace("{title}", branchName),
      exact: true,
    })
    .click();
  await assertTreeBranchExpanded(frame, mode, branchName, childName);
};

const assertTreeBranchExpanded = async (
  frame: Frame,
  mode: "table" | "flow",
  branchName: string,
  childName: string,
): Promise<void> => {
  const tree = frame.locator(
    `[data-viewer-region="tree"] [data-viewer-region-mode="${mode}"]`,
  );
  const branch = tree.locator(
    `[role="treeitem"][data-unit-tree-unit-id$="/${branchName}"]`,
  );
  const child = tree.locator(
    `[role="treeitem"][data-unit-tree-unit-id$="/${branchName}/${childName}"]`,
  );
  await frame.waitForFunction(
    (branchElement) => branchElement?.getAttribute("aria-expanded") === "true",
    await branch.elementHandle(),
  );
  await child.waitFor({ state: "visible" });
};

const collapseSelectedDetail = async (
  frame: Frame,
  mode: "table" | "flow",
  target: string,
): Promise<void> => {
  const detailName =
    mode === "table"
      ? "Selected list unit details"
      : "Selected flow node details";
  const collapseLabel =
    mode === "table"
      ? en["a11y.table.detail.collapse"]
      : en["a11y.flow.detail.collapse"];
  const expandLabel =
    mode === "table"
      ? en["a11y.table.detail.expand"]
      : en["a11y.flow.detail.expand"];
  const targetElement =
    mode === "table"
      ? frame.getByRole("gridcell", { name: target, exact: true })
      : frame.getByRole("group", { name: target, exact: true });
  await targetElement.press("d");
  await frame
    .getByRole("complementary", { name: detailName })
    .waitFor({ state: "visible" });
  await frame.getByRole("button", { name: collapseLabel, exact: true }).click();
  await frame
    .getByRole("button", { name: expandLabel, exact: true })
    .waitFor({ state: "visible" });
};

const expandSelectedDetail = async (
  frame: Frame,
  mode: "table" | "flow",
): Promise<void> => {
  const detailName =
    mode === "table"
      ? "Selected list unit details"
      : "Selected flow node details";
  const expandLabel =
    mode === "table"
      ? en["a11y.table.detail.expand"]
      : en["a11y.flow.detail.expand"];
  await frame.getByRole("button", { name: expandLabel, exact: true }).click();
  await frame
    .getByRole("complementary", { name: detailName, exact: true })
    .waitFor({ state: "visible" });
};

const assertDetailCollapsed = async (
  frame: Frame,
  mode: "table" | "flow",
): Promise<void> => {
  const expandLabel =
    mode === "table"
      ? en["a11y.table.detail.expand"]
      : en["a11y.flow.detail.expand"];
  await frame
    .getByRole("button", { name: expandLabel, exact: true })
    .waitFor({ state: "visible" });
  await frame
    .getByRole("complementary", {
      name:
        mode === "table"
          ? en["a11y.table.detail.collapsed"]
          : en["a11y.flow.detail.collapsed"],
      exact: true,
    })
    .waitFor({ state: "visible" });
};

const assertDetailExpanded = async (
  frame: Frame,
  mode: "table" | "flow",
): Promise<void> => {
  const detailName =
    mode === "table"
      ? "Selected list unit details"
      : "Selected flow node details";
  const collapseLabel =
    mode === "table"
      ? en["a11y.table.detail.collapse"]
      : en["a11y.flow.detail.collapse"];
  await frame
    .getByRole("complementary", { name: detailName, exact: true })
    .waitFor({ state: "visible" });
  await frame
    .getByRole("button", { name: collapseLabel, exact: true })
    .waitFor({ state: "visible" });
};

const exerciseModeRoundTripState = async (frame: Frame): Promise<void> => {
  const listSwitch = frame.getByRole("button", {
    name: listLabel,
    exact: true,
  });
  const flowSwitch = frame.getByRole("button", {
    name: flowLabel,
    exact: true,
  });
  const listQuery = "searchtoken-primary";
  const flowQuery = "searchtoken-secondary";
  const listTarget = "narrowtarget-primary-job";
  const flowTarget = "narrowtarget-secondary-job";

  await clickWithWorkbenchDiagnostic(frame, listSwitch);
  await submitModeSearch(frame, "table", listQuery, listTarget);
  await ensureTreeExpanded(frame, true);
  await expandTreeBranch(frame, "table", "rail-branch", "rail-branch-job");
  await collapseSelectedDetail(frame, "table", listTarget);
  await expandSelectedDetail(frame, "table");

  await exerciseListRelationshipFocus(frame, {
    query: listQuery,
    target: listTarget,
    unrelatedTarget: flowTarget,
  });
  await submitModeSearch(frame, "flow", flowQuery, flowTarget);
  await ensureTreeExpanded(frame, false);
  await collapseSelectedDetail(frame, "flow", flowTarget);

  await clickWithWorkbenchDiagnostic(frame, listSwitch);
  await assertModeSearchContext(frame, "table", flowQuery, flowTarget);
  await assertTreeExpanded(frame, true);
  await assertTreeBranchExpanded(
    frame,
    "table",
    "rail-branch",
    "rail-branch-job",
  );
  await assertDetailExpanded(frame, "table");

  await clickWithWorkbenchDiagnostic(frame, flowSwitch);
  await assertModeSearchContext(frame, "flow", flowQuery, flowTarget);
  await assertTreeExpanded(frame, false);
  await assertDetailCollapsed(frame, "flow");

  const search = unifiedSearchToolbar(frame).locator("input[placeholder]");
  await search.fill("");
  await search.press("Enter");
  await clickWithWorkbenchDiagnostic(frame, listSwitch);
  assert.equal(await search.inputValue(), "");
};

const exerciseNarrowTableDetailFocus = async (frame: Frame): Promise<void> => {
  const row = frame.getByRole("gridcell", {
    name: "narrowtarget-primary-job",
    exact: true,
  });
  await row.press("d");
  const detail = frame.getByRole("complementary", {
    name: "Selected list unit details",
  });
  await detail.waitFor({ state: "visible" });
  await frame.waitForFunction(
    () =>
      document.activeElement?.textContent?.trim() ===
      "narrowtarget-primary-job",
  );

  await frame.page().keyboard.press("r");
  await frame.waitForFunction(() =>
    Boolean(
      document.activeElement
        ?.closest('[role="row"][aria-selected="true"]')
        ?.textContent?.includes("narrowtarget-primary-job"),
    ),
  );

  await frame
    .getByRole("button", {
      name: en["a11y.table.detail.collapse"],
      exact: true,
    })
    .click();
  const expand = frame.getByRole("button", {
    name: en["a11y.table.detail.expand"],
    exact: true,
  });
  await expand.waitFor({ state: "visible" });
  await expand.click();
  await detail.waitFor({ state: "visible" });
};

const exerciseOverlayIsolation = async (frame: Frame): Promise<void> => {
  const listSwitch = frame.getByRole("button", {
    name: listLabel,
    exact: true,
  });
  await clickWithWorkbenchDiagnostic(frame, listSwitch);
  const csvSave = frame.getByRole("button", {
    name: en["a11y.table.saveCsv"],
    exact: true,
  });
  await csvSave.hover();
  const tooltip = frame.getByRole("tooltip", {
    name: en["a11y.table.saveCsv"],
  });
  await tooltip.waitFor({ state: "visible" });
  assert.equal(
    await tooltip.evaluate((element) =>
      Boolean(element.closest('[data-viewer-region-mode="table"]')),
    ),
    true,
  );
  const mainNetCell = frame.getByRole("gridcell", {
    name: "main-net",
    exact: true,
  });
  await mainNetCell.press("Enter");
  await frame.waitForFunction(() =>
    Boolean(
      document.activeElement
        ?.closest('[role="row"][aria-selected="true"]')
        ?.textContent?.includes("main-net"),
    ),
  );
  await frame
    .getByRole("button", { name: en["table.menu.menuItem1"], exact: true })
    .click();
  const hideColumns = frame.getByRole("button", {
    name: en["table.columnSelectSidebar.invisibleAll"],
    exact: true,
  });
  await hideColumns.waitFor({ state: "visible" });
  await hideColumns.focus();
  await frame.page().keyboard.press("Tab");
  assert.equal(
    await frame.evaluate(() =>
      Boolean(document.activeElement?.closest(".MuiPopover-root")),
    ),
    true,
    "the active Table overlay contains keyboard focus",
  );
  await frame
    .locator(`[role="group"][aria-label="${en["unified.modes"]}"] button`)
    .nth(1)
    .evaluate((element) => (element as HTMLButtonElement).click());
  await hideColumns.waitFor({ state: "hidden" });
  await waitForRevealedFocus(frame, "flow", "/unified-check/main-net");

  const saveMenu = frame.getByRole("button", {
    name: en["a11y.flow.controls.saveMenu"],
    exact: true,
  });
  await saveMenu.click();
  const saveSvg = frame.getByRole("menuitem", {
    name: en["a11y.flow.controls.saveSvg"],
    exact: true,
  });
  await saveSvg.waitFor({ state: "visible" });
  assert.equal(
    await frame.evaluate(() =>
      Boolean(document.activeElement?.closest('[role="menu"]')),
    ),
    true,
    "an open Flow menu receives keyboard focus",
  );
  await saveSvg.focus();
  await frame.page().keyboard.press("Tab");
  await saveSvg.waitFor({ state: "hidden" });
  await frame.waitForFunction(
    (label) =>
      document.activeElement ===
      Array.from(document.querySelectorAll("button")).find(
        (button) => button.getAttribute("aria-label") === label,
      ),
    en["a11y.flow.controls.saveMenu"],
  );
  await saveMenu.click();
  await saveSvg.waitFor({ state: "visible" });
  await frame
    .locator(`[role="group"][aria-label="${en["unified.modes"]}"] button`)
    .nth(0)
    .evaluate((element) => (element as HTMLButtonElement).click());
  await saveSvg.waitFor({ state: "hidden" });
  await waitForRevealedFocus(frame, "table", "/unified-check/main-net");
};

const exerciseDefinitionDialog = async (frame: Frame): Promise<void> => {
  const action = frame.getByRole("button", {
    name: en["a11y.detail.openDefinition"],
    exact: true,
  });
  const dialog = frame.getByRole("dialog");
  const nodeName = "narrowtarget-primary-job";
  const listCell = frame.getByRole("gridcell", { name: nodeName, exact: true });
  await listCell.press("d");
  await action.press("Enter");
  await dialog
    .getByText(`/unified-check/main-net/${nodeName}`, { exact: true })
    .waitFor();
  assert.equal(await dialog.count(), 1);
  await frame.page().keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(
    await action.evaluate((element) => document.activeElement === element),
    true,
  );

  await clickWithWorkbenchDiagnostic(
    frame,
    frame.getByRole("button", { name: flowLabel, exact: true }),
  );
  await frame.getByRole("group", { name: nodeName, exact: true }).press("d");
  await action.click();
  await dialog
    .getByText(`/unified-check/main-net/${nodeName}`, { exact: true })
    .waitFor();
  assert.equal(await dialog.count(), 1);
  await frame
    .locator(`[role="group"][aria-label="${en["unified.modes"]}"] button`)
    .first()
    .evaluate((element) => (element as HTMLButtonElement).click());
  await dialog.waitFor({ state: "hidden" });
  await waitForRevealedFocus(
    frame,
    "table",
    `/unified-check/main-net/${nodeName}`,
  );
};

const setWebviewWidth = async (
  page: Page,
  frame: Frame,
  targetWidth: number,
  height: number,
): Promise<void> => {
  let viewportWidth = page.viewportSize()?.width ?? targetWidth;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.setViewportSize({ width: viewportWidth, height });
    await awaitFrames(frame);

    const webviewWidth = await frame.evaluate(
      () => document.documentElement.clientWidth,
    );
    const difference = targetWidth - webviewWidth;
    if (difference === 0) return;
    viewportWidth = Math.max(320, viewportWidth + difference);
  }
  const iframe = await frame.frameElement();
  await iframe.evaluate((element, width) => {
    const frameElement = element as HTMLIFrameElement;
    frameElement.style.width = `${width}px`;
    frameElement.style.minWidth = `${width}px`;
    frameElement.style.maxWidth = `${width}px`;
    frameElement.style.flex = `0 0 ${width}px`;
  }, targetWidth);
  await frame.waitForFunction(
    (width) => document.documentElement.clientWidth === width,
    targetWidth,
    { timeout: 2_000 },
  );
  const actualWidth = await frame.evaluate(
    () => document.documentElement.clientWidth,
  );
  if (actualWidth !== targetWidth) {
    const pageSize = page.viewportSize();
    const parentSize = await page.evaluate(() => ({
      innerWidth: window.innerWidth,
      documentWidth: document.documentElement.clientWidth,
    }));
    throw new Error(
      `Could not set webview width to ${targetWidth}px. Actual width: ${actualWidth}px; page=${JSON.stringify(pageSize)}; outer=${JSON.stringify(parentSize)}.`,
    );
  }
};

type SearchGeometry = Awaited<ReturnType<typeof readSearchGeometry>>;

const readSearchGeometry = (search: Locator) =>
  search.evaluate(
    (input, labels) => {
      const field = input as HTMLInputElement;
      const find = (label: string) =>
        Array.from(document.querySelectorAll("button")).find(
          (button) =>
            button.getAttribute("aria-label") === label &&
            button.getClientRects().length > 0 &&
            !button.closest("[inert]"),
        );
      const bounds = (element?: Element) => {
        if (!element) return undefined;
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height };
      };
      const previous = find(labels.previous)!;
      const next = find(labels.next)!;
      const previousIcon = bounds(previous.querySelector("svg")!);
      const nextIcon = bounds(next.querySelector("svg")!);
      const count = document.querySelector('[aria-label="1 / 3"]');
      const width = document.documentElement.clientWidth;
      const fieldStyle = getComputedStyle(field);
      const controls = {
        input: bounds(field),
        regex: bounds(find(labels.regex)),
        count: bounds(count ?? undefined),
        previous: bounds(previous),
        next: bounds(next),
        clear: bounds(find(labels.clear)),
      };
      const isVisible = (element: Element | undefined | null) => {
        const box = bounds(element ?? undefined);
        if (!box || box.width <= 0 || box.height <= 0) return false;
        return (
          box.x >= 0 &&
          box.x + box.width <= width &&
          box.y >= 0 &&
          box.y + box.height <= window.innerHeight &&
          document
            .elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
            ?.closest("button, input, [aria-label]") === element
        );
      };
      return {
        width,
        theme: document.body.className,
        locale: document.documentElement.lang,
        scale: window.devicePixelRatio,
        host: navigator.userAgent,
        contentWidth:
          controls.input!.width -
          parseFloat(fieldStyle.paddingLeft) -
          parseFloat(fieldStyle.paddingRight),
        gap: nextIcon!.x - previousIcon!.x - previousIcon!.width,
        pitch:
          nextIcon!.x +
          nextIcon!.width / 2 -
          previousIcon!.x -
          previousIcon!.width / 2,
        sameRow: previousIcon!.y === nextIcon!.y,
        controls,
        visible: {
          input: isVisible(field),
          regex: isVisible(find(labels.regex)),
          count: isVisible(count),
          previous: isVisible(previous),
          next: isVisible(next),
          clear: isVisible(find(labels.clear)),
        },
      };
    },
    {
      previous: en["a11y.search.previous"],
      next: en["a11y.search.next"],
      clear: en["a11y.search.clear"],
      regex: en["a11y.search.regexMode"],
    },
  );

const readSearchKeyboard = async (frame: Frame, keyboardFocus = false) => {
  const activate = async (
    direction: "next" | "previous",
    key: string,
    position: string,
  ) => {
    const button = frame.getByRole("button", {
      name: en["a11y.search." + direction],
      exact: true,
    });
    if (keyboardFocus) {
      const next = direction === "next";
      await searchAction(frame, next ? "previous" : "next").press(
        next ? "Tab" : "Shift+Tab",
      );
    } else {
      await button.focus();
    }
    const focus = await button.evaluate((target) => {
      const css = getComputedStyle(target);
      return {
        active:
          target === document.activeElement && target.matches(":focus-visible"),
        outline: css.outlineStyle,
        outlineWidth: css.outlineWidth,
        outlineColor: css.outlineColor,
      };
    });
    await button.press(key);
    await frame
      .locator('[aria-label="' + position + ' / 3"]')
      .waitFor({ timeout: 3000 });
    return focus;
  };
  try {
    return {
      next: await activate("next", "Enter", "2"),
      previous: await activate("previous", "Space", "1"),
    };
  } catch (error) {
    return { error: String(error) };
  }
};

const measureSearchPresentation = async (
  page: Page,
  frame: Frame,
  presentation: string,
): Promise<void> => {
  const viewport = page.viewportSize() ?? { width: 1280, height: 800 };
  const iframe = await frame.frameElement();
  const style = await iframe.getAttribute("style");
  const search = frame.getByPlaceholder(en["a11y.search.placeholder"]);
  try {
    for (const width of [1200, 420]) {
      await setWebviewWidth(page, frame, width, viewport.height);
      if (width === 1200 && (await search.inputValue()) !== "searchtoken") {
        await search.fill("searchtoken");
        await search.press("Enter");
      }
      await frame.locator('[aria-label="1 / 3"]').waitFor();
      await awaitFrames(frame);
      const geometry = await readSearchGeometry(search);
      const isBaseline = process.env.VIEWER_SEARCH_GEOMETRY_BASE === "1";
      const keyboard =
        width === 420
          ? await readSearchKeyboard(frame, !isBaseline)
          : undefined;
      console.log(
        "[viewer-search-geometry] " +
          JSON.stringify({ presentation, ...geometry, keyboard }),
      );
      assert.equal(geometry.width, width);
      assert.equal(geometry.sameRow, true);
      if (!isBaseline) assertSearchGeometry(geometry, keyboard);
    }
  } finally {
    await iframe.evaluate((element, originalStyle) => {
      if (originalStyle === null) (element as Element).removeAttribute("style");
      else (element as Element).setAttribute("style", originalStyle);
    }, style);
    await page.setViewportSize(viewport);
  }
};

const assertSearchGeometry = (
  geometry: SearchGeometry,
  keyboard: Awaited<ReturnType<typeof readSearchKeyboard>> | undefined,
): void => {
  const { width, controls, visible, contentWidth, gap, pitch } = geometry;
  assert.ok(
    contentWidth >= (width === 420 ? 96 : 126),
    JSON.stringify(geometry),
  );
  assert.ok(gap <= 27 && pitch <= 45, JSON.stringify(geometry));
  const { previous, next } = controls;
  assert.ok(previous && next);
  for (const button of [previous, next]) {
    assert.ok(
      button.width >= 44 && button.height >= 44,
      JSON.stringify(geometry),
    );
  }
  assert.ok(previous.x + previous.width <= next.x, JSON.stringify(geometry));
  assert.ok(Object.values(visible).every(Boolean), JSON.stringify(geometry));
  if (!keyboard) return;
  assert.ok(!("error" in keyboard), JSON.stringify(keyboard));
  for (const focus of [keyboard.next, keyboard.previous]) {
    assert.ok(
      focus.active &&
        focus.outline !== "none" &&
        parseFloat(focus.outlineWidth) > 0,
      JSON.stringify(focus),
    );
  }
};

const measureUnifiedSearch = async (
  page: Page,
  frame: Frame,
): Promise<void> => {
  for (const [label, presentation] of [
    [listLabel, "Unified List"],
    [flowLabel, "Unified Flow"],
  ]) {
    await clickWithWorkbenchDiagnostic(
      frame,
      frame.getByRole("button", { name: label, exact: true }),
    );
    await measureSearchPresentation(page, frame, presentation);
  }
  await frame
    .getByRole("button", { name: en["a11y.search.clear"], exact: true })
    .click();
  await clickWithWorkbenchDiagnostic(
    frame,
    frame.getByRole("button", { name: listLabel, exact: true }),
  );
};

const waitForRevealedFocus = async (
  frame: Frame,
  mode: "table" | "flow",
  absolutePath: string,
): Promise<void> => {
  try {
    await frame.waitForFunction(
      ({ mode, absolutePath }) => {
        const active = document.activeElement as HTMLElement | null;
        if (!active?.closest(`[data-viewer-mode="${mode}"]`)) return false;
        if (mode === "flow") {
          return (
            active.closest("[data-id]")?.getAttribute("data-id") ===
            absolutePath
          );
        }
        return Boolean(
          active
            .closest('[role="row"][aria-selected="true"]')
            ?.textContent?.includes("main-net"),
        );
      },
      { mode, absolutePath },
      { timeout: 2_000 },
    );
  } catch (error) {
    const diagnostic = await frame.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return {
        activeElement: active?.outerHTML,
        expectedPath: absolutePath,
        activeMode: active
          ?.closest("[data-viewer-mode]")
          ?.getAttribute("data-viewer-mode"),
        inPopover: Boolean(active?.closest(".MuiPopover-root")),
        inMenu: Boolean(active?.closest('[role="menu"]')),
      };
    });
    throw new Error(
      `Focus did not settle on the ${mode} reveal target: ${JSON.stringify(diagnostic)}; ${String(error)}`,
    );
  }
};

const waitForActiveUnifiedFrame = async (page: Page): Promise<Frame> => {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      try {
        let ancestor: Frame | null = frame;
        let visible = true;
        while (ancestor?.parentFrame()) {
          if (!(await (await ancestor.frameElement()).isVisible()))
            visible = false;
          ancestor = ancestor.parentFrame();
        }
        const input = unifiedSearchToolbar(frame).locator("input[placeholder]");
        if (visible && (await input.count()) && (await input.isVisible()))
          return frame;
      } catch {
        /* Webviews can detach during a switch. */
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("No active Unified Viewer frame");
};

const isGeometryOnly = () =>
  process.env.VIEWER_SEARCH_GEOMETRY_BASE === "1" ||
  process.env.VIEWER_SEARCH_GEOMETRY_FINAL === "1";

export const exerciseUnifiedViewerWorkbench = async (
  page: Page,
  scope: "all" | "standard" | "independent" = "all",
): Promise<void> => {
  const sourceTab = await showLargeDefinition(page);
  const tabIds = async (): Promise<string[]> =>
    page
      .locator(".editor-group-container .tabs-container .tab")
      .evaluateAll((tabs) =>
        tabs
          .map((tab) => tab.getAttribute("data-resource-name"))
          .filter((id): id is string =>
            Boolean(id && id.startsWith("webview-")),
          )
          .sort(),
      );
  const beforeStandard = await tabIds();
  await runExactCommandWithDiagnostic(page, "Open JP1/AJS Unified Viewer");
  let frame = await waitForWebviewFrame(page, [listLabel, flowLabel]);
  const firstStandardId = await page
    .locator(".editor-group-container.active .tabs-container .tab.active")
    .getAttribute("data-resource-name");
  assert.ok(firstStandardId?.startsWith("webview-"));
  const afterStandard = await tabIds();
  assert.deepStrictEqual(
    afterStandard.filter((id) => !beforeStandard.includes(id)),
    [firstStandardId],
  );
  if (isGeometryOnly()) {
    await measureUnifiedSearch(page, frame);
    await exerciseStandaloneSearch(page, sourceTab);
    return;
  }
  if (scope !== "independent") {
    await exerciseNoRevealRoundTrip(page, frame);
    await exerciseValidReveal(frame);
    const originalViewport = page.viewportSize() ?? {
      width: 1280,
      height: 800,
    };
    const iframe = await frame.frameElement();
    const originalIframeStyle = await iframe.getAttribute("style");
    try {
      await setWebviewWidth(page, frame, 420, originalViewport.height);
      await exerciseNarrowTableDetailFocus(frame);
      await exerciseDefinitionDialog(frame);
      await exerciseNarrowSearch(frame);
      await exerciseNarrowAdvancedSearch(frame);
      await exerciseAdvancedFlowGroupFocus(frame);
      await exerciseOverlayIsolation(frame);
      await exerciseModeRoundTripState(frame);
      const themePicker = await openColorThemePicker(page);
      const selectedThemeLabel = await findBuiltInHighContrastTheme(
        page,
        themePicker,
      );
      await selectBuiltInHighContrastTheme(
        page,
        themePicker,
        selectedThemeLabel,
      );
      try {
        await themePicker.waitFor({ state: "hidden", timeout: 10_000 });
        await frame.waitForFunction(
          () =>
            [
              "vscode-high-contrast",
              "vscode-high-contrast-light",
              "vscode-high-contrast-dark",
            ].some((className) => document.body.classList.contains(className)),
          undefined,
          { timeout: 10_000 },
        );
      } catch (error) {
        const diagnostic = {
          viewer: await frame.evaluate(() => ({
            bodyClass: document.body.className,
            rootClass: document.documentElement.className,
          })),
          workbench: await page.evaluate(() => ({
            bodyClass: document.body.className,
            workbenchClass:
              document.querySelector(".monaco-workbench")?.className,
          })),
          selectedThemeLabel,
        };
        throw new Error(
          `High Contrast selection was not applied: ${JSON.stringify(diagnostic)}; ${String(error)}`,
        );
      }
      await exerciseNarrowSearch(frame);
      await exerciseCollapsedFlowGroupSearch(frame);
    } finally {
      await iframe.evaluate((element, style) => {
        const iframeElement = element as HTMLElement;
        if (style === null) iframeElement.removeAttribute("style");
        else iframeElement.setAttribute("style", style);
      }, originalIframeStyle);
      await page.setViewportSize(originalViewport);
    }
    await clickWithWorkbenchDiagnostic(
      frame,
      frame.getByRole("button", { name: listLabel, exact: true }),
    );
    await assertDefinitionResultOrder(frame, "table");
    await searchAction(frame, "clear").click();
    await measureUnifiedSearch(page, frame);
    await assertWorkerPathPolicy(frame);
    await exercisePackagedRegex(frame);
    await exerciseResponsiveRegex(frame);
    await exerciseStandaloneSearch(page, sourceTab);
  }
  if (scope === "standard") return;
  await sourceTab.click();
  const beforeReopen = await tabIds();
  await runExactCommandWithDiagnostic(page, "Open JP1/AJS Unified Viewer");
  frame = await waitForActiveUnifiedFrame(page);
  if (!isGeometryOnly()) {
    const activeTab =
      ".editor-group-container.active .tabs-container .tab.active";
    const standardId = await page
      .locator(activeTab)
      .getAttribute("data-resource-name");
    assert.equal(
      standardId,
      firstStandardId,
      "standard command must reuse the original viewer",
    );
    assert.deepStrictEqual(
      await tabIds(),
      beforeReopen,
      "standard command must not add a viewer tab",
    );
    await unifiedSearchToolbar(frame)
      .locator("input[placeholder]")
      .fill("searchtoken-primary");
    const errors: string[] = [];
    const onConsole = (message: import("playwright").ConsoleMessage): void => {
      if (message.type() === "error") errors.push(message.text());
    };
    const onPageError = (error: Error): void => {
      errors.push(String(error));
    };
    page.on("console", onConsole);
    page.on("pageerror", onPageError);
    try {
      await sourceTab.click();
      console.log(
        `[ui-test] independent before command ${JSON.stringify(await independentWorkbenchState(page))}`,
      );
      await runExactCommandWithDiagnostic(page, independentCommand);
      await page.waitForFunction(
        ({ selector, oldId }) => {
          const id = document
            .querySelector(selector)
            ?.getAttribute("data-resource-name");
          return id?.startsWith("webview-") && id !== oldId;
        },
        { selector: activeTab, oldId: standardId },
      );
      console.log(
        `[ui-test] independent after command ${JSON.stringify(await independentWorkbenchState(page))}`,
      );
    } catch (error) {
      const state = await independentWorkbenchState(page).catch(
        (diagnosticError: unknown) => ({
          diagnosticError: String(diagnosticError),
        }),
      );
      throw new Error(
        `Independent viewer command failed: ${JSON.stringify({ standardId, state, errors })}; ${String(error)}`,
      );
    } finally {
      page.off("console", onConsole);
      page.off("pageerror", onPageError);
    }
    const independentId = await page
      .locator(activeTab)
      .getAttribute("data-resource-name");
    assert.ok(independentId && independentId !== standardId);
    const afterIndependent = await tabIds();
    assert.ok(afterIndependent.includes(standardId));
    assert.deepStrictEqual(
      afterIndependent.filter((id) => !beforeReopen.includes(id)),
      [independentId],
    );
    assert.deepStrictEqual(
      beforeReopen.filter((id) => !afterIndependent.includes(id)),
      [],
    );
    let independentFrame = await waitForActiveUnifiedFrame(page);
    const independentSearch =
      unifiedSearchToolbar(independentFrame).locator("input[placeholder]");
    assert.equal(await independentSearch.inputValue(), "");
    await independentSearch.fill("searchtoken-secondary");
    await page.locator(`[data-resource-name="${standardId}"]`).click();
    await page.waitForFunction(
      ({ selector, id }) =>
        document.querySelector(selector)?.getAttribute("data-resource-name") ===
        id,
      { selector: activeTab, id: standardId },
    );
    frame = await waitForActiveUnifiedFrame(page);
    assert.equal(
      await unifiedSearchToolbar(frame)
        .locator("input[placeholder]")
        .inputValue(),
      "searchtoken-primary",
    );
    await page.locator(`[data-resource-name="${independentId}"]`).click();
    await page.waitForFunction(
      ({ selector, id }) =>
        document.querySelector(selector)?.getAttribute("data-resource-name") ===
        id,
      { selector: activeTab, id: independentId },
    );
    independentFrame = await waitForActiveUnifiedFrame(page);
    assert.equal(
      await unifiedSearchToolbar(independentFrame)
        .locator("input[placeholder]")
        .inputValue(),
      "searchtoken-secondary",
    );
    await page.locator(`[data-resource-name="${standardId}"]`).click();
    await page.waitForFunction(
      ({ selector, id }) =>
        document.querySelector(selector)?.getAttribute("data-resource-name") ===
        id,
      { selector: activeTab, id: standardId },
    );
    frame = await waitForActiveUnifiedFrame(page);
    await unifiedSearchToolbar(frame).locator("input[placeholder]").fill("");
    console.log("[ui-test] independent viewer search state passed");
  }
};
