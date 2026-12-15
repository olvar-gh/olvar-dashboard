import { createFixtureSource } from '../source/fixtures';
import { historyControls, withHistoryControls } from '../source/fixtureControls';

function params(values: Record<string, string>) {
  return (name: string) => values[name] ?? null;
}

describe('fixture history controls', () => {
  it('reads a delay and a withheld count from the URL and ignores anything else', () => {
    expect(historyControls(params({ historyDelay: '550', withhold: '1' }))).toEqual({ delayMs: 550, withheldNewest: 1 });
    expect(historyControls(params({ historyDelay: 'soon', withhold: '-2' }))).toEqual({ delayMs: 0, withheldNewest: 0 });
  });

  it('withholds the newest rows from the first latest page only, as a missed Realtime event would', async () => {
    const source = createFixtureSource({ scenario: 'default' });
    const plantId = source.world.plant.id;
    const newest = source.world.chat.at(-1)!.id;
    const controlled = withHistoryControls(source, { delayMs: 0, withheldNewest: 1 });
    const first = await controlled.getChatPage(plantId, 50);
    expect(first.some((m) => m.id === newest)).toBe(false);
    const again = await controlled.getChatPage(plantId, 50);
    expect(again[0].id).toBe(newest);
  });

  it('delays every history read', async () => {
    jest.useFakeTimers();
    const source = withHistoryControls(createFixtureSource({ scenario: 'default' }), { delayMs: 550, withheldNewest: 0 });
    let done = false;
    const read = source.getChatPage(source.world.plant.id, 50).then(() => {
      done = true;
    });
    await jest.advanceTimersByTimeAsync(549);
    expect(done).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    await read;
    expect(done).toBe(true);
    jest.useRealTimers();
  });
});
