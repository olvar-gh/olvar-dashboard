import { useRouter } from 'expo-router';
import { useEffect, useLayoutEffect, useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useReduceMotion } from '@/components/motion';
import { agentLayout, agentRadius, boxShadow, colors, elevation, motion, useBreakpoint } from '@/theme';

import { keepFocusInPanelViews } from './focusRecovery';
import { focusFirst, panelKeyAction, panelKeyLayers, restoreFocus, trapTab } from './focusTrap';
import { usePanelHost } from './PanelHost';
import { PANEL_TITLE_ID } from './PanelLayout.types';
import { panelComponents } from './panelRegistry';
import { clearedPanelParams, webPresentation, type AnchorRect, type PanelName, type PanelParams } from './panels';
import { contentFrame, overlayExitMs, overlayFrame, scrimFrame, type OverlayFrame, type OverlayKind } from './overlayMotion';
import { usePanelBackBridge } from './panelHistory';
import { usePanel } from './usePanel';
import { usePanelSwap } from './usePanelSwap';
import { usePresence } from './usePresence';
import { useScrollRegions } from './useScrollRegions';
import { columnLeft } from './webLayout';

const fixed = 'fixed' as ViewStyle['position'];
const drawer = agentLayout.lg.drawer;
const popover = agentLayout.lg.logCarePopover;
const POPOVER_GAP = 8;
const composer = agentLayout.lg.composer;
const LG_AGENT_FRAME_HEIGHT = 1024;
const COMPOSER_BOTTOM_GAP = LG_AGENT_FRAME_HEIGHT - (composer.y + composer.height);
const FALLBACK_BOTTOM = COMPOSER_BOTTOM_GAP + composer.height + POPOVER_GAP;
const COMPOSER_INSET_X = composer.x - agentLayout.lg.conversation.x;

function transition(frame: Pick<OverlayFrame, 'durationMs' | 'easing'>, delayMs = 0): ViewStyle {
  return {
    transitionProperty: 'opacity, transform',
    transitionDuration: `${frame.durationMs}ms`,
    transitionDelay: `${delayMs}ms`,
    transitionTimingFunction: motion.cssEasing(frame.easing),
  } as ViewStyle;
}

function frameStyle(frame: OverlayFrame): ViewStyle {
  return {
    opacity: frame.opacity,
    transform: [{ translateX: frame.translateX }, { translateY: frame.translateY }, { scale: frame.scale }],
    ...transition(frame),
  };
}

export function popoverPosition(anchor: AnchorRect | null, viewportHeight: number, viewportWidth: number): { left: number; bottom: number } {
  if (!anchor) return { left: columnLeft(viewportWidth) + COMPOSER_INSET_X, bottom: FALLBACK_BOTTOM };
  return { left: anchor.x, bottom: Math.max(POPOVER_GAP, viewportHeight - anchor.y + POPOVER_GAP) };
}

function viewportHeight(): number {
  return typeof window === 'undefined' ? 0 : window.innerHeight;
}

function viewportWidth(): number {
  return typeof window === 'undefined' ? 0 : window.innerWidth;
}

function swapStyle(visible: boolean, fadeMs: number): ViewStyle {
  return { opacity: visible ? 1 : 0, ...transition({ durationMs: fadeMs, easing: motion.easing.outSoft }) };
}

type LayerProps = {
  name: PanelName;
  params: PanelParams;
  onClose: () => void;
  presentation: OverlayKind;
  visible: boolean;
  leaving?: boolean;
  fadeMs: number;
};

function PanelLayer({ name, params, onClose, presentation, visible, leaving = false, fadeMs }: LayerProps) {
  const Component = panelComponents[name];
  const layer = useRef<ComponentRef<typeof View>>(null);
  useLayoutEffect(() => {
    const node = layer.current as unknown as HTMLElement | null;
    if (!node || typeof node.toggleAttribute !== 'function') return;
    node.toggleAttribute('inert', leaving);
  }, [leaving]);
  return (
    <View
      ref={layer}
      aria-hidden={leaving || undefined}
      pointerEvents={leaving ? 'none' : 'auto'}
      testID={`panel-content-${name}`}
      style={[leaving ? styles.leavingLayer : styles.swapLayer, swapStyle(visible, fadeMs)]}
    >
      <Component onClose={onClose} params={params} presentation={presentation} />
    </View>
  );
}

function noop() {}

type Layer = { name: PanelName; params: PanelParams; leaving: boolean };

export function swapLayers(name: PanelName, params: PanelParams, leaving: { name: PanelName; params: PanelParams } | null): Layer[] {
  const current = { name, params, leaving: false };
  return leaving && leaving.name !== name ? [current, { ...leaving, leaving: true }] : [current];
}

export function PanelOverlay() {
  const panel = usePanel();
  const host = usePanelHost();
  const reduced = useReduceMotion();
  const phone = useBreakpoint().tier === 'compact';
  const kind = (name: PanelName) => webPresentation(name, phone) as OverlayKind;
  const presence = usePresence(panel.current, panel.current ? overlayExitMs(kind(panel.current), reduced) : overlayExitMs('drawer', reduced));
  const container = useRef<ComponentRef<typeof View>>(null);
  const shownPanel = presence.value;
  const swapMs = reduced ? motion.reducedMotion.fade : motion.duration.base;
  const swap = usePanelSwap(shownPanel, panel.params, swapMs);

  const router = useRouter();
  usePanelBackBridge(() => {
    host?.takePushed();
    if (panel.current) router.setParams(clearedPanelParams());
  });

  const closeRef = useRef(panel.close);
  useEffect(() => {
    closeRef.current = panel.close;
  });

  useEffect(() => {
    if (!shownPanel || typeof document === 'undefined') return;
    const node = container.current as unknown as HTMLElement | null;
    const title = document.getElementById(PANEL_TITLE_ID);
    focusFirst(title, node);
    const layer = panelKeyLayers.push();
    const onKey = (event: KeyboardEvent) => {
      const action = panelKeyAction(event, layer.isTopmost(), node, document.body);
      if (action === 'close') {
        event.preventDefault();
        closeRef.current();
      } else if (action === 'tab' && node) {
        trapTab(event, node);
      }
    };
    document.addEventListener('keydown', onKey, true);
    const stopKeepingFocus = node ? keepFocusInPanelViews(node, PANEL_TITLE_ID) : noop;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      stopKeepingFocus();
      document.removeEventListener('keydown', onKey, true);
      layer.release();
      document.body.style.overflow = overflow;
    };
  }, [shownPanel]);

  useScrollRegions(container, shownPanel, PANEL_TITLE_ID);

  const wasShown = useRef(false);
  useEffect(() => {
    if (shownPanel !== null) {
      wasShown.current = true;
      return;
    }
    if (!wasShown.current) return;
    wasShown.current = false;
    restoreFocus(host?.takeFocus());
  }, [shownPanel, host]);

  if (!shownPanel) return null;
  const presentation = kind(shownPanel);
  const frame = overlayFrame(presentation, presence.phase, reduced);
  const content = contentFrame(presence.phase, reduced);
  const interactive = presence.phase !== 'exiting';
  const body = (
    <View style={[styles.content, { opacity: content.opacity, transform: [{ translateY: content.translateY }] }, transition(content, content.delayMs)]}>
      {swapLayers(shownPanel, panel.params, swap.leaving).map((layer) => (
        <PanelLayer
          key={layer.name}
          name={layer.name}
          params={layer.params}
          onClose={layer.leaving ? noop : panel.close}
          presentation={presentation}
          visible={!layer.leaving && !swap.entering}
          leaving={layer.leaving}
          fadeMs={swapMs}
        />
      ))}
    </View>
  );

  if (presentation === 'popover') {
    const position = popoverPosition(host?.anchor ?? null, viewportHeight(), viewportWidth());
    return (
      <View style={styles.layer} pointerEvents={interactive ? 'auto' : 'none'} testID="panel-overlay">
        <Pressable accessibilityLabel="Close" style={styles.dismiss} onPress={panel.close} testID="panel-dismiss" />
        <View
          ref={container}
          role="dialog"
          aria-labelledby={PANEL_TITLE_ID}
          testID={`panel-${shownPanel}`}
          style={[styles.popover, position, frameStyle(frame)]}
        >
          {body}
        </View>
      </View>
    );
  }

  const scrim = scrimFrame(presence.phase, reduced);
  return (
    <View style={styles.layer} pointerEvents={interactive ? 'auto' : 'none'} testID="panel-overlay">
      <Pressable
        accessibilityLabel="Close"
        style={[styles.scrim, { opacity: scrim.opacity }, transition(scrim)]}
        onPress={panel.close}
        testID="panel-scrim"
      />
      <View
        ref={container}
        role="dialog"
        aria-modal
        aria-labelledby={PANEL_TITLE_ID}
        testID={`panel-${shownPanel}`}
        style={[presentation === 'drawer' ? styles.drawer : styles.sheet, frameStyle(frame)]}
      >
        {body}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: fixed, top: 0, right: 0, bottom: 0, left: 0, zIndex: 20 },
  dismiss: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: `rgba(0, 0, 0, ${drawer.scrim})` },
  drawer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: drawer.width,
    maxWidth: '100%',
    backgroundColor: colors.bg.canvas,
    borderTopLeftRadius: agentRadius.drawer,
    borderBottomLeftRadius: agentRadius.drawer,
    boxShadow: boxShadow(elevation.sheet),
    overflow: 'hidden',
  },
  sheet: {
    position: 'absolute',
    top: 48,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.bg.canvas,
    borderTopLeftRadius: agentRadius.drawer,
    borderTopRightRadius: agentRadius.drawer,
    boxShadow: boxShadow(elevation.sheet),
    overflow: 'hidden',
  },
  popover: {
    position: 'absolute',
    width: popover.width,
    maxWidth: '100%',
    padding: popover.padding,
    borderRadius: popover.radius,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    boxShadow: boxShadow(elevation.floating),
    transformOrigin: 'bottom left',
  },
  content: { flex: 1, minHeight: 0 },
  swapLayer: { flex: 1, minHeight: 0 },
  leavingLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
