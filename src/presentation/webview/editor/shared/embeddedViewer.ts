import { useEffect, useRef } from "react";
import type { NavigationRequestDto } from "../../../../application/navigation/resolveNavigationTarget";
import type { UnitListDocumentDto } from "../../../../application/unit-list/unitListDocument";

export type EmbeddedViewer = Readonly<{
  document: UnitListDocumentDto | null | undefined;
  revision: number;
  active: boolean;
  regions?: EmbeddedViewerRegions;
  reveal?: NavigationRequestDto;
  onSelectionChange: (absolutePath: string | undefined) => void;
  onOpenDefinition: (absolutePath: string) => void;
  onOpenCounterpart: (absolutePath: string) => void;
  onRevealHandled: (request: NavigationRequestDto, available: boolean) => void;
}>;

export type EmbeddedViewerRegions = Readonly<{
  toolbar: HTMLElement;
  tree: HTMLElement;
  detail: HTMLElement;
}>;

export const isEmbeddedViewerActive = (
  embedding: EmbeddedViewer | undefined,
): boolean => embedding?.active ?? true;

export const useEmbeddedSelection = (
  embedding: EmbeddedViewer | undefined,
  absolutePath: string | undefined,
): void => {
  const report = embedding?.onSelectionChange;
  useEffect(() => {
    report?.(absolutePath);
  }, [absolutePath, report]);
};

export const useEmbeddedReveal = (
  embedding: EmbeddedViewer | undefined,
  revealUnit: (request: NavigationRequestDto) => boolean,
): void => {
  const handled = useRef<NavigationRequestDto | undefined>(undefined);
  useEffect(() => {
    const reveal = embedding?.reveal;
    if (!embedding?.active || !reveal || handled.current === reveal) return;
    handled.current = reveal;
    embedding.onRevealHandled(reveal, revealUnit(reveal));
  }, [embedding, revealUnit]);
};
