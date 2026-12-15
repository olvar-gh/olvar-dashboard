let keyboardModality = false;

if (typeof document !== 'undefined') {
  const onKey = (event: KeyboardEvent) => {
    if (!event.metaKey && !event.altKey && !event.ctrlKey) keyboardModality = true;
  };
  const onPointer = () => {
    keyboardModality = false;
  };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('mousedown', onPointer, true);
}

export function isFocusVisible(): boolean {
  return keyboardModality;
}
