import { clearanceBelow } from '../stickyClearance';

describe('message target clearance', () => {
  it('places the target below the lowest sticky header or widget row', () => {
    expect(clearanceBelow([{ position: 'sticky', bottom: 112 }, { position: 'sticky', bottom: 140 }], 16, 96)).toBe(156);
  });

  it('ignores rows that scroll away with the page', () => {
    expect(clearanceBelow([{ position: 'sticky', bottom: 88 }, { position: 'relative', bottom: 200 }], 16, 96)).toBe(104);
  });

  it('falls back when nothing sticky is on the page', () => {
    expect(clearanceBelow([], 16, 96)).toBe(96);
  });
});
