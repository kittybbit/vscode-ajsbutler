import * as assert from "assert";
import { toUnitListDocumentDto } from "../../application/unit-list/unitListDocument";
import type { AjsDocument } from "../../domain/models/ajs/AjsDocument";
import {
  createViewerDocumentChangedMessage,
  createViewerAdvancedSearchProfileResultMessage,
  createViewerResourceStateMessage,
  createViewerRevealUnitMessage,
  parseViewerHostMessage,
  viewerHostMessageTypes,
  type ViewerHostMessage,
} from "../../presentation/webview/viewerHostMessages";
import { assertPlainJsonValue } from "../support/plainJson";

const document: AjsDocument = {
  rootUnits: [
    {
      id: "root-id",
      name: "root",
      unitAttribute: "root,,jp1admin,",
      unitType: "n",
      absolutePath: "/root",
      depth: 0,
      isRoot: true,
      isRootJobnet: true,
      hasSchedule: false,
      hasWaitedFor: false,
      layout: { h: 0, v: 0 },
      parameters: [{ key: "ty", value: "n" }],
      relations: [],
      children: [],
    },
  ],
  warnings: [],
};

const createEveryViewerHostMessage = (): ViewerHostMessage[] => [
  createViewerResourceStateMessage({
    isDarkMode: true,
    lang: "ja",
    scrollType: "table",
  }),
  createViewerDocumentChangedMessage(toUnitListDocumentDto(document)),
  createViewerRevealUnitMessage("/root"),
  createViewerAdvancedSearchProfileResultMessage(1, {
    status: "success",
    record: { version: 1, profiles: [] },
  }),
];

const messagesResourceData = (): Record<string, unknown> => ({
  isDarkMode: true,
  lang: "ja",
  scrollType: "table",
});

suite("Viewer host messages", () => {
  test("reports unusable correlated profile results without exposing data", () => {
    const success = createViewerAdvancedSearchProfileResultMessage(2, {
      status: "success",
      record: { version: 1, profiles: [] },
    });
    const failure = createViewerAdvancedSearchProfileResultMessage(2, {
      status: "error",
      code: "writeFailed",
    });
    assert.deepStrictEqual(parseViewerHostMessage(failure), failure);
    for (const data of [
      {
        ...success.data,
        result: { status: "success", record: { version: 2, profiles: [] } },
      },
      {
        ...success.data,
        result: {
          status: "success",
          record: { version: 1, profiles: [], results: [] },
        },
      },
      { ...failure.data, result: { status: "error", code: "private-error" } },
      {
        ...failure.data,
        result: { status: "error", code: "writeFailed", detail: "private" },
      },
    ])
      assert.deepStrictEqual(
        parseViewerHostMessage({ ...success, data }),
        createViewerAdvancedSearchProfileResultMessage(2, {
          status: "error",
          code: "unavailable",
        }),
      );
    assert.equal(
      parseViewerHostMessage({
        ...success,
        data: { ...success.data, requestId: 0 },
      }),
      undefined,
    );
  });

  test("inventories every builder and round-trips plain JSON", () => {
    const messages = createEveryViewerHostMessage();

    assert.deepStrictEqual(
      messages.map(({ type }) => type),
      viewerHostMessageTypes,
    );
    messages.forEach((message) => {
      assertPlainJsonValue(message);
      const restored = JSON.parse(JSON.stringify(message)) as unknown;
      assert.deepStrictEqual(restored, message);
      assert.deepStrictEqual(parseViewerHostMessage(restored), message);
    });
  });

  test("uses explicit null for an unavailable document", () => {
    const message = createViewerDocumentChangedMessage(undefined);

    assert.deepStrictEqual(message, { type: "changeDocument", data: null });
    assertPlainJsonValue(message);
    assert.deepStrictEqual(parseViewerHostMessage(message), message);
  });

  test("validates the optional Flow save mode and retains old resource states", () => {
    const legacy = {
      type: "resource",
      data: messagesResourceData(),
    };
    assert.deepStrictEqual(parseViewerHostMessage(legacy), legacy);
    for (const flowSaveMode of ["dialog", "download"] as const) {
      const message = {
        type: "resource",
        data: { ...messagesResourceData(), flowSaveMode },
      };
      assert.deepStrictEqual(parseViewerHostMessage(message), message);
    }
    for (const flowSaveMode of ["clipboard", null, 1]) {
      assert.strictEqual(
        parseViewerHostMessage({
          type: "resource",
          data: { ...messagesResourceData(), flowSaveMode },
        }),
        undefined,
      );
    }
  });

  test("round-trips a state-only semantic diff overlay through changeDocument", () => {
    const base = toUnitListDocumentDto(document);
    const overlayDocument = {
      ...base,
      semanticDiffOverlay: {
        nodes: [
          {
            id: "root-id",
            kind: "changed" as const,
            changeIds: ["change:1"],
            confirmationIds: [],
          },
        ],
        relations: [],
      },
    };
    const message = createViewerDocumentChangedMessage(overlayDocument);
    assert.deepStrictEqual(parseViewerHostMessage(message), message);
    assert.strictEqual(
      parseViewerHostMessage({
        ...message,
        data: {
          ...message.data!,
          semanticDiffOverlay: { nodes: [], relations: [], extra: true },
        },
      }),
      undefined,
    );
  });

  test("round-trips a bounded large document as plain JSON", () => {
    const childCount = 500;
    const rootUnit = document.rootUnits[0]!;
    const largeDocument: AjsDocument = {
      ...document,
      rootUnits: [
        {
          ...rootUnit,
          children: Array.from({ length: childCount }, (_, index) => ({
            ...rootUnit,
            id: `job-${index}`,
            name: `job-${index}`,
            unitAttribute: `job-${index},,jp1admin,`,
            unitType: "j",
            absolutePath: `/root/job-${index}`,
            depth: 1,
            parentId: rootUnit.id,
            isRoot: false,
            isRootJobnet: false,
            parameters: [{ key: "ty", value: "j" }],
            children: [],
          })),
        },
      ],
    };
    const message = createViewerDocumentChangedMessage(
      toUnitListDocumentDto(largeDocument),
    );
    const payload = message.data;
    assert.ok(payload);
    assert.strictEqual(payload.rootUnits[0]?.children.length, childCount);
    assert.strictEqual(payload.unitList.rows.length, childCount + 1);
    assert.strictEqual(payload.unitList.units.length, childCount + 1);

    assertPlainJsonValue(message);
    const restored = JSON.parse(JSON.stringify(message)) as unknown;
    assert.deepStrictEqual(parseViewerHostMessage(restored), message);
  });

  test("rejects unknown, malformed, and non-plain envelopes", () => {
    class MessageEnvelope {
      readonly type = "revealUnit";
      readonly data = { absolutePath: "/root" };
    }

    for (const value of [
      undefined,
      { type: "unknown", data: {} },
      { type: "resource", data: { ...messagesResourceData(), extra: true } },
      { type: "revealUnit", data: {} },
      { type: "revealUnit", data: { absolutePath: "/root", extra: true } },
      { type: "resource", data: {} },
      { type: "changeDocument", data: [] },
      { type: "changeDocument", data: {} },
      {
        type: "changeDocument",
        data: {
          rootUnits: ["not-a-unit"],
          warnings: [],
          unitDefinitions: [],
          unitList: { rows: [], units: [] },
        },
      },
      new MessageEnvelope(),
    ]) {
      assert.strictEqual(parseViewerHostMessage(value), undefined);
    }

    class NestedPayload {}
    const validMessage = createViewerDocumentChangedMessage(
      toUnitListDocumentDto(document),
    );
    const invalidNestedPayload = {
      type: "changeDocument",
      data: {
        ...validMessage.data,
        warnings: [new NestedPayload()],
      },
    };
    assert.strictEqual(parseViewerHostMessage(invalidNestedPayload), undefined);
  });

  test("plain JSON assertion rejects prohibited runtime values", () => {
    class Payload {}
    const circular: { self?: unknown } = {};
    circular.self = circular;

    for (const value of [
      { value: undefined },
      { value: Number.NaN },
      { value: BigInt(1) },
      { value: () => undefined },
      { value: Symbol("value") },
      { value: new Payload() },
      circular,
    ]) {
      assert.throws(() => assertPlainJsonValue(value));
    }
  });
});
