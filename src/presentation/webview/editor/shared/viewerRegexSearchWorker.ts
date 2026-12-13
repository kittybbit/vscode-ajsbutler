import {
  compileDefinitionSearchPattern,
  matchesDefinitionSearchField,
} from "../../../../application/viewer-search/searchDefinitionUnits";
import type {
  RegexWorkerRequest,
  RegexWorkerResponse,
} from "./viewerRegexSearchClient";

const worker = self as typeof globalThis & {
  postMessage: (value: RegexWorkerResponse) => void;
};
let pattern: RegExp | undefined;
let lastMatch = 0;

type BatchFields = Extract<RegexWorkerRequest, { type: "batch" }>["fields"];

const matchField = (
  { token, text }: BatchFields[number],
  expression: RegExp,
  tokens: number[],
): void => {
  if (token > lastMatch && matchesDefinitionSearchField(expression, text)) {
    tokens.push(token);
    lastMatch = token;
  }
};

const searchBatch = (fields: BatchFields, expression: RegExp): number[] => {
  const tokens: number[] = [];
  for (const field of fields) matchField(field, expression, tokens);
  return tokens;
};

worker.addEventListener(
  "message",
  (event: MessageEvent<RegexWorkerRequest>) => {
    const request = event.data;
    if (request.type === "start") {
      pattern = compileDefinitionSearchPattern(request.source);
      worker.postMessage({ type: pattern ? "ready" : "invalid" });
    } else if (pattern) {
      worker.postMessage({
        type: "matches",
        tokens: searchBatch(request.fields, pattern),
      });
    }
  },
);
