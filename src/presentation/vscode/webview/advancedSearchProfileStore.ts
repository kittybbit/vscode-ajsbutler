import type { Memento } from "vscode";
import {
  advancedSearchProfileLimit,
  advancedSearchProfileNameKey,
  advancedSearchProfileRecordFits,
  emptyAdvancedSearchProfileRecord,
  parseAdvancedSearchProfileRecord,
  type AdvancedSearchProfileOperation,
  type AdvancedSearchProfileRecord,
  type AdvancedSearchProfileResult,
} from "../../../application/viewer-search/advancedSearchProfiles";

export const advancedSearchProfileStorageKey = "advancedSearchProfiles";
type WorkspaceStorage = Pick<Memento, "get" | "update">;

const error = (
  code: Extract<AdvancedSearchProfileResult, { status: "error" }>["code"],
): AdvancedSearchProfileResult => ({ status: "error", code });

const success = (
  record: AdvancedSearchProfileRecord,
): AdvancedSearchProfileResult => ({ status: "success", record });

const findProfile = (
  record: AdvancedSearchProfileRecord,
  name: string,
): number => {
  const key = advancedSearchProfileNameKey(name);
  return record.profiles.findIndex(
    (profile) => advancedSearchProfileNameKey(profile.name) === key,
  );
};

const saveProfile = (
  record: AdvancedSearchProfileRecord,
  operation: Extract<AdvancedSearchProfileOperation, { kind: "save" }>,
): AdvancedSearchProfileResult => {
  const index = findProfile(record, operation.profile.name);
  const exists = index >= 0;
  return exists === operation.overwrite
    ? updatedRecord(record, index, operation.profile)
    : saveConflict(exists);
};

const saveConflict = (exists: boolean): AdvancedSearchProfileResult =>
  error(exists ? "duplicate" : "missing");

const updatedRecord = (
  record: AdvancedSearchProfileRecord,
  index: number,
  replacement: AdvancedSearchProfileRecord["profiles"][number],
): AdvancedSearchProfileResult => {
  const profiles = [...record.profiles];
  if (index < 0) profiles.push(replacement);
  else profiles[index] = replacement;
  return boundedResult({ ...record, profiles });
};

const boundedResult = (
  record: AdvancedSearchProfileRecord,
): AdvancedSearchProfileResult =>
  record.profiles.length <= advancedSearchProfileLimit &&
  advancedSearchProfileRecordFits(record)
    ? success(record)
    : error("capacity");

const deleteProfile = (
  record: AdvancedSearchProfileRecord,
  name: string,
): AdvancedSearchProfileResult => {
  const index = findProfile(record, name);
  if (index < 0) return error("missing");
  return success({
    ...record,
    profiles: record.profiles.filter((_, position) => position !== index),
  });
};

const mutations = {
  save: saveProfile,
  delete: (
    record: AdvancedSearchProfileRecord,
    operation: Extract<AdvancedSearchProfileOperation, { kind: "delete" }>,
  ) => deleteProfile(record, operation.name),
};

export class AdvancedSearchProfileStore {
  private queue: Promise<unknown> = Promise.resolve();
  private confirmed?: AdvancedSearchProfileRecord;

  constructor(private readonly storage: WorkspaceStorage) {}

  execute(
    operation: AdvancedSearchProfileOperation,
  ): Promise<AdvancedSearchProfileResult> {
    const result = this.queue.then(() => this.run(operation));
    this.queue = result;
    return result;
  }

  private async run(
    operation: AdvancedSearchProfileOperation,
  ): Promise<AdvancedSearchProfileResult> {
    try {
      const record = this.readConfirmed();
      if (!record) return error("unavailable");
      return await this.apply(record, operation);
    } catch {
      return error("unavailable");
    }
  }

  private readConfirmed(): AdvancedSearchProfileRecord | undefined {
    if (this.confirmed) return this.confirmed;
    const stored = this.storage.get<unknown>(advancedSearchProfileStorageKey);
    this.confirmed =
      stored === undefined
        ? emptyAdvancedSearchProfileRecord()
        : parseAdvancedSearchProfileRecord(stored);
    return this.confirmed;
  }

  private apply(
    record: AdvancedSearchProfileRecord,
    operation: AdvancedSearchProfileOperation,
  ): Promise<AdvancedSearchProfileResult> {
    if (operation.kind === "list") return Promise.resolve(success(record));
    const result = mutations[operation.kind](record, operation as never);
    return this.commit(result);
  }

  private async commit(
    result: AdvancedSearchProfileResult,
  ): Promise<AdvancedSearchProfileResult> {
    if (result.status === "error") return result;
    try {
      await this.storage.update(advancedSearchProfileStorageKey, result.record);
      // Memento updates its in-memory value before the write is confirmed.
      this.confirmed = result.record;
      return result;
    } catch {
      return error("writeFailed");
    }
  }
}
