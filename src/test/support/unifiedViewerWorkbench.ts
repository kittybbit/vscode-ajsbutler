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
const documentContent = [
  "unit=unified-check,,jp1admin,;{ty=g;",
  "el=main-net,n,+0+0;",
  "unit=main-net,,jp1admin,;{ty=n;",
  "el=primary-job,j,+0+0;",
  "el=secondary-job,j,+240+144;",
  "unit=primary-job,,jp1admin,;{ty=j;}",
  "unit=secondary-job,,jp1admin,;{ty=j;}",
  "}",
  ...Array.from(
    { length: 180 },
    (_, index) => `unit=list-row-${index},,jp1admin,;{ty=g;}`,
  ),
  "}",
].join("\n");

const showLargeDefinition = async (page: Page): Promise<void> => {
  await runWorkbenchCommand(page, "New Untitled Text File");
  const editor = page.locator(".editor-instance .monaco-editor").last();
  await editor.waitFor({ state: "visible" });
  await editor.locator(".view-lines").click();
  await page.keyboard.insertText(documentContent);
  await runWorkbenchCommand(page, "Change Language Mode");
  const picker = await waitForQuickInput(page, "language picker");
  await picker.fill("JP1/AJS");
  await assertQuickInputHasResults(page, "JP1/AJS language mode");
  await page.keyboard.press("Enter");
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
    name: "primary-job",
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
  await frame.getByRole("group", { name: "primary-job", exact: true }).waitFor({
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

  await listSwitch.click();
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
  await listSwitch.click();

  const scroller = frame.locator("[data-table-grid-scroller]");
  await scroller.evaluate((element) => {
    element.scrollTop = 0;
  });
  const cell = frame.getByRole("gridcell", {
    name: "primary-job",
    exact: true,
  });
  await cell.press("Enter");
  const row = frame
    .getByRole("row", { selected: true })
    .filter({ hasText: "primary-job" });
  await row.waitFor({ state: "visible" });
  await flowSwitch.press("Enter");
  await frame.waitForFunction(
    () =>
      Boolean(document.activeElement?.closest('[data-viewer-mode="flow"]')) &&
      document.activeElement?.textContent?.includes("primary-job"),
  );
  await listSwitch.press("Enter");
  await row.waitFor({ state: "visible" });
  await frame.waitForFunction(() =>
    Boolean(
      document.activeElement?.closest('[role="row"][aria-selected="true"]'),
    ),
  );
};

export const exerciseUnifiedViewerWorkbench = async (
  page: Page,
): Promise<void> => {
  await showLargeDefinition(page);
  await runWorkbenchCommand(page, "Open JP1/AJS Unified Viewer");
  const frame = await waitForWebviewFrame(page, [listLabel, flowLabel]);
  await exerciseNoRevealRoundTrip(page, frame);
  await exerciseValidReveal(frame);
};
