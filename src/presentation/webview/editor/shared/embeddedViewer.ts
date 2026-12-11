import { useEffect, useRef } from "react";
import type { NavigationRequestDto } from "../../../../application/navigation/resolveNavigationTarget";
import type { ViewerSearchProjection } from "./useViewerSearch";
import type { UnitListDocumentDto } from "../../../../application/unit-list/unitListDocument";

export type ViewerPathReveal = NavigationRequestDto &
  Readonly<{ revision: number; source: "navigation" | "search" }>;

export type ViewerRevealHandler = (request: ViewerPathReveal) => boolean;
export type ViewerRevealCompletion = (
  request: ViewerPathReveal,
  available: boolean,
) => void;

export type EmbeddedViewer = Readonly<{
  document: UnitListDocumentDto | null | undefined;
  revision: number;
  active: boolean;
  regions?: EmbeddedViewerRegions;
  reveal?: ViewerPathReveal;
  search: ViewerSearchProjection;
  onSelectionChange: (absolutePath: string | undefined) => void;
  onOpenDefinition: (absolutePath: string) => void;
  onOpenCounterpart: (absolutePath: string) => void;
  onRevealHandled: ViewerRevealCompletion;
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

export const useViewerPathReveal = ({
  active,
  revision,
  reveal,
  onRevealHandled,
  revealUnit,
}: {
  active: boolean;
  revision: number;
  reveal?: ViewerPathReveal;
  onRevealHandled?: ViewerRevealCompletion;
  revealUnit: ViewerRevealHandler;
}): void => {
  const handled = useRef<ViewerPathReveal | undefined>(undefined);
  useEffect(() => {
    if (!active || reveal?.revision !== revision || handled.current === reveal)
      return;
    handled.current = reveal;
    onRevealHandled?.(reveal, revealUnit(reveal));
  }, [active, onRevealHandled, reveal, revealUnit, revision]);
};
