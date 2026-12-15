import { useEffect, useRef, useState } from 'react';
import { Keyboard, LayoutAnimation, type KeyboardEvent, type KeyboardEventName } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

const KEYBOARD_MS = 250;

export function keyboardOverlap(e: KeyboardEvent, screenBottom: number): number {
  const { height, screenY } = e.endCoordinates;
  if (screenY > 0 && screenY < screenBottom) return Math.min(height, screenBottom - screenY);
  return screenY >= screenBottom ? 0 : height;
}

function followKeyboard(e: KeyboardEvent) {
  LayoutAnimation.configureNext({ duration: e.duration || KEYBOARD_MS, update: { type: 'keyboard' } });
}

const MOVES: readonly KeyboardEventName[] = ['keyboardWillShow', 'keyboardWillChangeFrame'];
const HIDES: readonly KeyboardEventName[] = ['keyboardWillHide', 'keyboardDidHide'];

export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  const current = useRef(0);
  const frame = useSafeAreaFrame();
  const screenBottom = useRef(frame.y + frame.height);
  useEffect(() => {
    screenBottom.current = frame.y + frame.height;
  });
  useEffect(() => {
    const settle = (next: number, e: KeyboardEvent) => {
      if (next === current.current) return;
      if (e.duration) followKeyboard(e);
      current.current = next;
      setHeight(next);
    };
    const move = (e: KeyboardEvent) => settle(keyboardOverlap(e, screenBottom.current), e);
    const hide = (e: KeyboardEvent) => settle(0, e);
    const subscriptions = [
      ...MOVES.map((name) => Keyboard.addListener(name, move)),
      ...HIDES.map((name) => Keyboard.addListener(name, hide)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);
  return height;
}
