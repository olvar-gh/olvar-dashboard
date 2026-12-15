import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { renderApp } from '@/components/shell/testing/render-app';

import type { Insight } from '@/data';
import type { FixtureSource } from '@/data/source/fixtures';

import { careDetail, insightPeriod, insightToOpen, showPhoneCards } from '../model';

describe('Floating widgets', () => {
  it('uses phone cards for mood states when there is room for two columns', () => {
    expect(showPhoneCards('thirsty', 402, 874, 1)).toBe(true);
    expect(showPhoneCards('offline', 402, 874, 1)).toBe(true);
    expect(showPhoneCards('resting', 402, 874, 1.8)).toBe(false);
    expect(showPhoneCards('thriving', 402, 874, 1)).toBe(false);
    expect(showPhoneCards('uneasy', 320, 568, 1)).toBe(false);
  });

  it('distinguishes a due watering from a forecast and a missing estimate', () => {
    const due = { next_water_at: '2025-12-08T09:20:00Z' };
    expect(careDetail({ ...due, next_water_hint: 'Today' })).toBe('Water me today to keep the streak.');
    expect(careDetail({ ...due, next_water_hint: 'In about 4 days' })).toBe('Next water in about 4 days.');
    expect(careDetail({ next_water_at: null, next_water_hint: 'Check my soil' })).toBe('Check my soil');
  });

  it('keeps calendar dates in insight periods across the new year', () => {
    expect(insightPeriod({ period_start: '2025-12-28', period_end: '2026-01-03' })).toBe('Dec 28, 2025 to Jan 3, 2026');
    expect(insightPeriod({ period_start: '2025-12-08', period_end: '2025-12-08' })).toBe('Dec 8, 2025');
  });

  it('opens the latest insight, displays its period and clears the unread badge', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    const widget = await screen.findByTestId('widget-insight');
    expect(widget.props.accessibilityLabel).toContain('1 new insight');
    const mark = jest.spyOn(app.source, 'markInsightRead');
    await fireEvent.press(widget);
    expect(await screen.findByText('Dec 1 to Dec 7, 2025')).toBeTruthy();
    expect(screen.getByText(/My soil dried out faster/)).toBeTruthy();
    await waitFor(() => expect(mark).toHaveBeenCalledWith(1));
    await fireEvent.press(screen.getByTestId('insight-panel-close'));
    await waitFor(() => expect(screen.getByTestId('widget-insight').props.accessibilityLabel).not.toContain('1 new'));
    expect(mark).toHaveBeenCalledTimes(1);
  });

  it('keeps a failed read receipt retryable without looping', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    const widget = await screen.findByTestId('widget-insight');
    const mark = jest.spyOn(app.source, 'markInsightRead').mockRejectedValueOnce(new Error('Disconnected'));
    await fireEvent.press(widget);
    const retry = await screen.findByText('Retry marking as read');
    expect(mark).toHaveBeenCalledTimes(1);
    await fireEvent.press(retry);
    await waitFor(() => expect(mark).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('Retry marking as read')).toBeNull());
  });

  it('picks the newest unread insight, then the latest when all are read', () => {
    const read = { id: 3, read_at: '2025-12-08T10:00:00Z' };
    const unreadNew = { id: 2, read_at: null };
    const unreadOld = { id: 1, read_at: null };
    expect(insightToOpen([read, unreadNew, unreadOld])).toBe(unreadNew);
    expect(insightToOpen([read, { ...unreadNew, read_at: read.read_at }, unreadOld])).toBe(unreadOld);
    expect(insightToOpen([read])).toBe(read);
    expect(insightToOpen([])).toBeUndefined();
    expect(insightToOpen(undefined)).toBeUndefined();
  });

  it('reaches every unread insight from the widget, one per open', async () => {
    const prepare = (source: FixtureSource) => {
      const list = source.listInsights.bind(source);
      let extra: Insight | null = null;
      source.listInsights = async (plantId) => {
        const rows = await list(plantId);
        extra ??= { ...rows[0], id: 2, title: 'Cooler nights by the window', body: 'The window got cold after midnight.', created_at: new Date().toISOString() };
        return [extra, ...rows];
      };
      const mark = source.markInsightRead.bind(source);
      source.markInsightRead = async (id) => {
        if (id !== 2 || !extra) return mark(id);
        extra = { ...extra, read_at: new Date().toISOString() };
        return extra;
      };
    };
    await renderApp('/', { scenario: 'default', prepare });
    const widget = await screen.findByTestId('widget-insight');
    await waitFor(() => expect(widget.props.accessibilityLabel).toContain('2 new insights'));
    await fireEvent.press(widget);
    expect(await screen.findByText('Cooler nights by the window')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('insight-panel-close'));
    await waitFor(() => expect(screen.getByTestId('widget-insight').props.accessibilityLabel).toContain('1 new insight'));
    await fireEvent.press(screen.getByTestId('widget-insight'));
    expect(await screen.findByText(/My soil dried out faster/)).toBeTruthy();
    expect(screen.queryByText('The window got cold after midnight.')).toBeNull();
    await fireEvent.press(screen.getByTestId('insight-panel-close'));
    await waitFor(() => expect(screen.getByTestId('widget-insight').props.accessibilityLabel).not.toContain('new insight'));
  });

  it('never marks a different insight read for a missing deep link', async () => {
    const app = await renderApp('/insight?insight=404', { scenario: 'default' });
    expect(await screen.findByText('This insight is unavailable')).toBeTruthy();
    const [insight] = await app.source.listInsights(app.source.world.plant.id);
    expect(insight.read_at).toBeNull();
  });
});
