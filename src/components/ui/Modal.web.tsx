import { useRef } from 'react';
import { Modal as RNModal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, radius, typography } from '@/theme';

import { Button } from './Button';
import { scrim } from './color';
import { MODAL_WIDTH, type ModalCardProps, type ModalProps } from './Modal.types';
import { useReturnFocusToOpener } from './openerFocus';

export { MODAL_WIDTH } from './Modal.types';
export type { ModalAction, ModalCardProps, ModalProps } from './Modal.types';

export function ModalCard({ title, subtitle, children, cancel, confirm, style, testID }: ModalCardProps) {
  return (
    <View testID={testID} style={[styles.card, style]}>
      <View style={styles.titles}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {children}
      {cancel || confirm ? (
        <View style={styles.footer}>
          {cancel ? <Button variant="secondary" {...cancel} /> : null}
          {confirm ? <Button variant={confirm.destructive ? 'destructive' : 'primary'} {...confirm} /> : null}
        </View>
      ) : null}
    </View>
  );
}

type BackdropEvent = { target: unknown; currentTarget: unknown };

export function Modal({ visible, onDismiss, ...card }: ModalProps) {
  const returnFocus = useReturnFocusToOpener(visible);
  const pressedOnScrim = useRef(false);
  const backdropHandlers = {
    onPointerDown: (e: BackdropEvent) => {
      pressedOnScrim.current = e.target === e.currentTarget;
    },
    onClick: (e: BackdropEvent) => {
      const dismiss = pressedOnScrim.current && e.target === e.currentTarget;
      pressedOnScrim.current = false;
      if (dismiss) onDismiss();
    },
  } as object;
  return (
    <RNModal transparent visible={visible} animationType="none" onRequestClose={onDismiss} onDismiss={returnFocus}>
      <View accessibilityViewIsModal onAccessibilityEscape={onDismiss} style={styles.overlay}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll}>
          <View
            testID={card.testID && `${card.testID}-backdrop`}
            {...backdropHandlers}
            style={styles.backdrop}
          >
            <ModalCard {...card} style={[styles.floating, card.style]} />
          </View>
        </ScrollView>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: MODAL_WIDTH,
    alignSelf: 'center',
    gap: 20,
    padding: 24,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radius.card,
  },
  floating: { boxShadow: '0px 24px 60px 0px rgba(30, 34, 25, 0.18)' },
  titles: { gap: 2 },
  title: { ...typography.cardTitle, color: colors.text.primary },
  subtitle: { ...typography.cardSubtitle, color: colors.text.tertiary },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  overlay: {
    flex: 1,
    backgroundColor: scrim,
    animationKeyframes: [{ from: { opacity: 0 }, to: { opacity: 1 } }],
    animationDuration: '300ms',
    animationTimingFunction: 'ease-in',
  } as object,
  scrollView: { flex: 1 },
  scroll: { flexGrow: 1 },
  backdrop: { flexGrow: 1, justifyContent: 'center', padding: 16 },
});
