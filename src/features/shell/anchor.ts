import type { AnchorRect } from './panels';

type Measurable = { getBoundingClientRect: () => { left: number; top: number; width: number; height: number } };

function isMeasurable(value: unknown): value is Measurable {
  return !!value && typeof (value as Measurable).getBoundingClientRect === 'function';
}

export function anchorOf(node: unknown): AnchorRect | null {
  if (!isMeasurable(node)) return null;
  const rect = node.getBoundingClientRect();
  return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
}
