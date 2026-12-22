import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { renderApp } from '@/components/shell/testing/render-app';

describe('route error boundary', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the fallback when a route in the app shell throws and Try again renders it again', async () => {
    const render = { fails: true };
    function FlakyProfile() {
      if (render.fails) throw new Error('profile render failed');
      return <Text testID="recovered-profile">Recovered</Text>;
    }

    await renderApp('/profile', { overrides: { '(app)/profile': FlakyProfile } });

    expect(await screen.findByTestId('route-error')).toBeTruthy();
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('This screen couldn’t be shown. Try again to reload it.')).toBeTruthy();
    expect(screen.queryByText(/profile render failed/)).toBeNull();

    render.fails = false;
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByTestId('recovered-profile')).toBeTruthy();
    expect(screen.queryByTestId('route-error')).toBeNull();
  });
});
