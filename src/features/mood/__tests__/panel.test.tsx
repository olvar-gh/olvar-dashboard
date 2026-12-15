import { fireEvent, screen } from 'expo-router/testing-library';

import { renderApp } from '@/components/shell/testing/render-app';

describe('How I feel', () => {
  it('shows a single avatar, all four readings and spoken chart summaries', async () => {
    await renderApp('/mood', { scenario: 'default' });
    expect(await screen.findByText('Updated 2 min ago from my soil sensor')).toBeTruthy();
    expect(await screen.findByTestId('chart-soil')).toBeTruthy();
    expect(screen.getAllByTestId('mood-avatar', { includeHiddenElements: true })).toHaveLength(1);
    expect(screen.getAllByTestId(/^reading-/)).toHaveLength(4);
    expect(screen.getAllByLabelText(/over the last 7 days/)).toHaveLength(4);
    expect(screen.getByText(/I read my sensor every minute/)).toBeTruthy();
  });

  it('offers local reconnect help alongside offline trends', async () => {
    await renderApp('/mood', { scenario: 'offline' });
    expect(await screen.findByText(/^Sensor offline since/)).toBeTruthy();
    expect(await screen.findByTestId('chart-temperature')).toBeTruthy();
    expect(screen.getAllByText(/^Last known:/)).toHaveLength(4);
    await fireEvent.press(screen.getByTestId('reconnect-sensor'));
    expect(screen.getByText(/soil sensor and gateway have power/)).toBeTruthy();
  });

  it('retries a failed week without losing the current readings', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    const widget = await screen.findByTestId('widget-mood');
    jest.spyOn(app.source, 'getHourly').mockRejectedValueOnce(new Error('Disconnected'));
    await fireEvent.press(widget);
    const retry = await screen.findByText('Retry loading the last 7 days');
    expect(screen.getByTestId('reading-light')).toBeTruthy();
    await fireEvent.press(retry);
    expect(await screen.findByTestId('chart-light')).toBeTruthy();
  });

  it('offers pairing help without waiting for disabled sensor queries', async () => {
    await renderApp('/mood', { scenario: 'not_paired' });
    expect(await screen.findByText('Pair sensor')).toBeTruthy();
    expect(screen.queryByTestId('chart-soil')).toBeNull();
  });
});
