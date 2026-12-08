import type React from 'react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type IslandDockEdge = 'top' | 'left' | 'right';

const STORAGE_KEY = 'rustdesk.webClient.islandDock';
const EDGE_SNAP_PX = 84;
const EDGE_MARGIN_PX = 8;
const TOP_CLEARANCE_PX = 52;
const DRAG_THRESHOLD_PX = 6;
const MIN_OFFSET = 0.1;
const MAX_OFFSET = 0.9;

export interface IslandDockConfig {
  edge: IslandDockEdge;
  offset: number;
}

const DEFAULT_CONFIG: IslandDockConfig = {
  edge: 'top',
  offset: 0.5,
};

function clampOffset(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(MAX_OFFSET, Math.max(MIN_OFFSET, value));
}

export function readIslandDock(): IslandDockConfig {
  try {
    if (typeof window === 'undefined' || !window.localStorage)
      return DEFAULT_CONFIG;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw);
    const edge: IslandDockEdge =
      parsed?.edge === 'left' ||
      parsed?.edge === 'right' ||
      parsed?.edge === 'top'
        ? parsed.edge
        : 'top';
    return {
      edge,
      offset: clampOffset(
        typeof parsed?.offset === 'number' ? parsed.offset : 0.5,
      ),
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function writeIslandDock(config: IslandDockConfig) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors.
  }
}

export function resolveDockSnap(
  clientX: number,
  clientY: number,
  bounds: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
  topInset = 0,
): { edge: IslandDockEdge; offset: number } {
  const x = clientX - bounds.left;
  const y = clientY - bounds.top;
  const width = Math.max(1, bounds.width);
  const height = Math.max(1, bounds.height);
  const snap = Math.min(EDGE_SNAP_PX, width / 3);

  // Snap to left/right vertical dock when near side edges and clear of top corner
  if (y > topInset + TOP_CLEARANCE_PX && x <= snap) {
    return { edge: 'left', offset: clampOffset(y / height) };
  }
  if (y > topInset + TOP_CLEARANCE_PX && x >= width - snap) {
    return { edge: 'right', offset: clampOffset(y / height) };
  }
  return { edge: 'top', offset: clampOffset(x / width) };
}

function computePositionStyle(
  config: IslandDockConfig,
  topInset: number,
  layout: { parentW: number; parentH: number; selfW: number; selfH: number },
): React.CSSProperties {
  const { parentW, parentH, selfW, selfH } = layout;
  if (config.edge === 'top') {
    if (parentW > 0) {
      const halfW = selfW / 2;
      const minX = Math.min(parentW / 2, halfW + EDGE_MARGIN_PX);
      const maxX = Math.max(minX, parentW - halfW - EDGE_MARGIN_PX);
      const left = Math.round(
        Math.min(maxX, Math.max(minX, config.offset * parentW)),
      );
      return { top: topInset, left, transform: 'translateX(-50%)' };
    }
    return {
      top: topInset,
      left: `${Math.round(config.offset * 100)}%`,
      transform: 'translateX(-50%)',
    };
  }
  const side = config.edge === 'left' ? { left: 0 } : { right: 0 };
  if (parentH > 0) {
    const halfH = selfH / 2;
    const minFit = topInset + halfH + EDGE_MARGIN_PX;
    const maxFit = parentH - halfH - EDGE_MARGIN_PX;
    const top =
      minFit <= maxFit
        ? Math.round(
            Math.min(maxFit, Math.max(minFit, config.offset * parentH)),
          )
        : Math.round((topInset + parentH) / 2);
    return { ...side, top, transform: 'translateY(-50%)' };
  }
  return {
    ...side,
    top: `max(${topInset + 12}px, ${Math.round(config.offset * 100)}%)`,
    transform: 'translateY(-50%)',
  };
}

export function useIslandDock(
  containerRef?: React.RefObject<HTMLElement | null>,
  topInset = 0,
) {
  const [config, setConfig] = useState<IslandDockConfig>(() =>
    readIslandDock(),
  );
  const [pinned, setPinned] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [snapPreview, setSnapPreview] = useState<IslandDockEdge>();
  const [nodes, setNodes] = useState<{
    container: HTMLElement | null;
    parent: HTMLElement | null;
  }>({ container: null, parent: null });
  const containerElRef = useRef<HTMLElement | null>(null);
  const mountedRef = useRef(true);
  const [layout, setLayout] = useState({
    parentW: 0,
    parentH: 0,
    selfW: 0,
    selfH: 0,
  });
  const configRef = useRef<IslandDockConfig>(config);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const syncNode = useCallback((node: HTMLElement | null) => {
    containerElRef.current = node;
    const parent = node?.parentElement ?? null;
    setNodes((prev) =>
      prev.container === node && prev.parent === parent
        ? prev
        : { container: node, parent },
    );
  }, []);

  const setContainer = useCallback(
    (node: HTMLElement | null) => {
      if (containerRef) {
        (containerRef as React.MutableRefObject<HTMLElement | null>).current =
          node;
      }
      containerElRef.current = node;
      if (node) {
        syncNode(node);
      } else {
        queueMicrotask(() => {
          if (mountedRef.current && containerElRef.current === null) {
            syncNode(null);
          }
        });
      }
    },
    [containerRef, syncNode],
  );

  // Sync external RefObject mounts, unmounts, replacements, and reparenting.
  useIsomorphicLayoutEffect(() => {
    const current = containerRef
      ? (containerRef.current ?? null)
      : containerElRef.current;
    const parent = current?.parentElement ?? null;
    if (
      containerElRef.current !== current ||
      nodes.container !== current ||
      nodes.parent !== parent
    ) {
      syncNode(current);
    }
  });

  const gesture = useRef<{
    id: number;
    startX: number;
    startY: number;
    moved: boolean;
    target: HTMLElement;
  }>(undefined);
  const justDragged = useRef(false);
  const justDraggedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  const applyConfig = useCallback(
    (next: IslandDockConfig, persist: boolean) => {
      configRef.current = next;
      setConfig(next);
      if (persist) writeIslandDock(next);
    },
    [],
  );

  const setEdge = useCallback(
    (edge: IslandDockEdge) => {
      applyConfig({ ...configRef.current, edge, offset: 0.5 }, true);
    },
    [applyConfig],
  );

  const nudge = useCallback(
    (delta: number) => {
      applyConfig(
        {
          ...configRef.current,
          offset: clampOffset(configRef.current.offset + delta),
        },
        true,
      );
    },
    [applyConfig],
  );

  const finishDrag = useCallback((persist: boolean) => {
    const active = gesture.current;
    gesture.current = undefined;
    try {
      if (active?.target.hasPointerCapture?.(active.id)) {
        active.target.releasePointerCapture(active.id);
      }
    } catch {
      // Ignore already-released pointer captures.
    }
    if (active?.moved) {
      if (persist) writeIslandDock(configRef.current);
      justDragged.current = true;
      if (justDraggedTimer.current !== undefined) {
        clearTimeout(justDraggedTimer.current);
      }
      justDraggedTimer.current = setTimeout(() => {
        justDraggedTimer.current = undefined;
        justDragged.current = false;
      }, 60);
    }
    setDragging(false);
    setSnapPreview(undefined);
  }, []);

  useEffect(() => {
    const onBlur = () => finishDrag(false);
    const onVisibility = () => {
      if (document.hidden) finishDrag(false);
    };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      finishDrag(false);
      if (justDraggedTimer.current !== undefined) {
        clearTimeout(justDraggedTimer.current);
        justDraggedTimer.current = undefined;
      }
    };
  }, [finishDrag]);

  useIsomorphicLayoutEffect(() => {
    const el = nodes.container;
    const parent = nodes.parent ?? el?.parentElement ?? null;
    const measure = () => {
      const selfRect = el?.getBoundingClientRect();
      const parentRect = (el?.parentElement ?? parent)?.getBoundingClientRect();
      const next = {
        parentW: parentRect && parentRect.width > 0 ? parentRect.width : 0,
        parentH: parentRect && parentRect.height > 0 ? parentRect.height : 0,
        selfW: selfRect && selfRect.width > 0 ? selfRect.width : 0,
        selfH: selfRect && selfRect.height > 0 ? selfRect.height : 0,
      };
      setLayout((prev) =>
        prev.parentW === next.parentW &&
        prev.parentH === next.parentH &&
        prev.selfW === next.selfW &&
        prev.selfH === next.selfH
          ? prev
          : next,
      );
    };
    measure();
    if (!el) return;
    window.addEventListener('resize', measure);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(el);
      if (parent) observer.observe(parent);
    }
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [nodes.container, nodes.parent]);

  const onDragPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || event.isPrimary === false) return;
      if (gesture.current) finishDrag(false);
      event.stopPropagation();
      gesture.current = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        moved: false,
        target: event.currentTarget,
      };
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        // Ignore synthetic or non-capturable pointer events.
      }
    },
    [finishDrag],
  );

  const onDragPointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const active = gesture.current;
      if (!active || active.id !== event.pointerId) return;
      const dist = Math.hypot(
        event.clientX - active.startX,
        event.clientY - active.startY,
      );
      if (!active.moved && dist < DRAG_THRESHOLD_PX) return;
      active.moved = true;
      setDragging(true);
      event.preventDefault();
      event.stopPropagation();
      const rawParent = (
        containerElRef.current ?? containerRef?.current
      )?.parentElement?.getBoundingClientRect();
      const parent =
        rawParent && rawParent.width > 0 && rawParent.height > 0
          ? rawParent
          : ({
              left: 0,
              top: 0,
              width: window.innerWidth || 1280,
              height: window.innerHeight || 720,
            } as DOMRect);
      const next = resolveDockSnap(
        event.clientX,
        event.clientY,
        parent,
        topInset,
      );
      setSnapPreview(next.edge);
      applyConfig(
        { ...configRef.current, edge: next.edge, offset: next.offset },
        false,
      );
    },
    [applyConfig, containerRef, topInset],
  );

  const onDragPointerUp = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (gesture.current?.id === event.pointerId) {
        finishDrag(true);
      }
    },
    [finishDrag],
  );

  const onDragPointerCancel = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (gesture.current?.id === event.pointerId) {
        finishDrag(false);
      }
    },
    [finishDrag],
  );

  const consumeJustDragged = useCallback(() => {
    if (justDragged.current) {
      justDragged.current = false;
      if (justDraggedTimer.current !== undefined) {
        clearTimeout(justDraggedTimer.current);
        justDraggedTimer.current = undefined;
      }
      return true;
    }
    return false;
  }, []);

  const positionStyle = computePositionStyle(config, topInset, layout);

  return {
    edge: config.edge,
    offset: config.offset,
    pinned,
    dragging,
    snapPreview,
    positionStyle,
    setContainer,
    setEdge,
    setPinned,
    nudge,
    consumeJustDragged,
    dragHandlers: {
      onPointerDown: onDragPointerDown,
      onPointerMove: onDragPointerMove,
      onPointerUp: onDragPointerUp,
      onPointerCancel: onDragPointerCancel,
      onLostPointerCapture: onDragPointerCancel,
    },
  };
}
