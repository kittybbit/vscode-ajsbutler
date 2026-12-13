import * as assert from "assert";
import {
  focusHeaderSearchFromShortcut,
  formatHeaderSearchPlaceholder,
  isHeaderSearchShortcut,
  isMacBrowserPlatform,
  resolveHeaderSearchHelperText,
  resolveViewerSearchCopy,
} from "../../presentation/webview/editor/shared/headerSearchControlModel";

suite("Header Search Field", () => {
  test("recognizes macOS browser platforms and otherwise falls back safely", () => {
    assert.strictEqual(isMacBrowserPlatform("MacIntel"), true);
    assert.strictEqual(isMacBrowserPlatform("macOS"), true);
    assert.strictEqual(isMacBrowserPlatform("Win32"), false);
    assert.strictEqual(isMacBrowserPlatform(""), false);
    assert.strictEqual(isMacBrowserPlatform(undefined), false);
  });

  test("uses the platform shortcut without intercepting other keys", () => {
    assert.strictEqual(
      isHeaderSearchShortcut(
        { ctrlKey: true, metaKey: false, key: "f" },
        false,
      ),
      true,
    );
    assert.strictEqual(
      isHeaderSearchShortcut({ ctrlKey: false, metaKey: true, key: "f" }, true),
      true,
    );
    assert.strictEqual(
      isHeaderSearchShortcut({ ctrlKey: true, metaKey: false, key: "f" }, true),
      false,
    );
    assert.strictEqual(
      isHeaderSearchShortcut(
        { ctrlKey: true, metaKey: false, key: "g" },
        false,
      ),
      false,
    );
    assert.strictEqual(
      isHeaderSearchShortcut(
        { ctrlKey: true, metaKey: false, key: "F" },
        false,
      ),
      false,
    );
  });

  test("formats the platform shortcut in the placeholder", () => {
    assert.strictEqual(
      formatHeaderSearchPlaceholder("Search", false),
      "Search...(CTRL+F)",
    );
    assert.strictEqual(
      formatHeaderSearchPlaceholder("Search current scope", true),
      "Search current scope...(\u2318F)",
    );
  });

  test("prevents browser find and focuses the search input", () => {
    let prevented = false;
    let focused = false;
    const handled = focusHeaderSearchFromShortcut(
      {
        ctrlKey: true,
        metaKey: false,
        key: "f",
        preventDefault: () => {
          prevented = true;
        },
      } as globalThis.KeyboardEvent,
      false,
      {
        current: {
          focus: () => {
            focused = true;
          },
        } as HTMLInputElement,
      },
    );

    assert.strictEqual(handled, true);
    assert.strictEqual(prevented, true);
    assert.strictEqual(focused, true);
  });

  test("resolves helper text from shared search state", () => {
    const labels = {
      noResults: "No results.",
      matched: "Matched target.",
      idle: "Search targets.",
    };

    assert.strictEqual(
      resolveHeaderSearchHelperText(undefined, undefined, labels),
      "Search targets.",
    );
    assert.strictEqual(
      resolveHeaderSearchHelperText(
        undefined,
        { current: 0, total: 0 },
        labels,
      ),
      "No results.",
    );
    assert.strictEqual(
      resolveHeaderSearchHelperText("target", { current: 1, total: 3 }, labels),
      "Matched target.",
    );
    assert.strictEqual(
      resolveHeaderSearchHelperText(
        undefined,
        { current: 0, total: 3 },
        labels,
      ),
      "Search targets.",
    );
    assert.strictEqual(
      resolveHeaderSearchHelperText("target", { current: 0, total: 0 }, labels),
      "No results.",
    );
  });

  test("distinguishes pattern feedback from no hits in English and Japanese", () => {
    const english = resolveViewerSearchCopy(
      { unavailable: "regexInvalid" },
      "en",
    );
    assert.equal(english.patternMode, "Use regular expression");
    assert.equal(english.helperText, "Invalid regular expression.");
    const japanese = resolveViewerSearchCopy(
      { unavailable: "regexInvalid" },
      "ja",
    );
    assert.equal(japanese.patternMode, "正規表現を使用する");
    assert.equal(japanese.helperText, "無効な正規表現です。");
    assert.equal(
      resolveViewerSearchCopy({ unavailable: "regexPending" }, "ja").helperText,
      "正規表現で検索しています…",
    );
    assert.equal(
      resolveViewerSearchCopy({ unavailable: "regexLimit" }, "ja").helperText,
      "正規表現検索の処理上限に達しました。",
    );
    assert.equal(
      resolveViewerSearchCopy({ unavailable: "regexUnavailable" }, "ja")
        .helperText,
      "正規表現検索を開始できませんでした。",
    );
    assert.notEqual(
      japanese.helperText,
      resolveViewerSearchCopy(
        { resultPosition: { current: 0, total: 0 } },
        "ja",
      ).helperText,
    );
  });
});
