import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { ReducedMotionProvider } from '@/components/motion';
import { renderApp, renderWithFixtures } from '@/components/shell/testing/render-app';

import { OnboardingScreen } from '..';

it('greets the paired plant by name and remembers Not now across app launches', async () => {
  const first = await renderApp('/', { scenario: 'empty' });
  expect(await screen.findByText("Hi, I'm Sparks")).toBeTruthy();
  expect(await screen.findByText(/I'm your peace lily/)).toBeTruthy();
  expect(screen.getByText("I tell you when I'm thirsty, cold or need light.")).toBeTruthy();
  expect(screen.getByText('I only message you when it matters.')).toBeTruthy();
  expect(screen.getByText('Log care in one tap, right in our chat.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Say hello to Sparks' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Not now' }));
  expect(await screen.findByTestId('conversation-screen')).toBeTruthy();
  await first.unmount();

  await renderApp('/', { scenario: 'empty' });
  expect(await screen.findByTestId('conversation-screen')).toBeTruthy();
  expect(screen.queryByTestId('onboarding-screen')).toBeNull();
});

it('accepts a single action during the reduced motion entrance', async () => {
  const start = jest.fn();
  const skip = jest.fn();
  await renderWithFixtures(
    <ReducedMotionProvider reduced>
      <OnboardingScreen name="Fern" onStart={start} onSkip={skip} />
    </ReducedMotionProvider>,
    { scenario: 'empty' },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Say hello to Fern' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Not now' }));
  await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
  expect(skip).not.toHaveBeenCalled();
});

it.each(['Pair sensor', 'How pairing works'])('%s opens gateway setup help for an unpaired plant', async (name) => {
  const app = await renderApp('/', { scenario: 'not_paired' });
  expect(await screen.findByTestId('no-sensor')).toBeTruthy();
  expect(screen.queryByTestId('onboarding-screen')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name }));
  expect(await screen.findByTestId('pairing-panel')).toBeTruthy();
  expect(app.getPathname()).toBe('/pairing');
  expect(screen.getByText(/Flash the ESP32 with olvar-firmware/)).toBeTruthy();
  expect(screen.getByText(/olvar-gateway setup/)).toBeTruthy();
  expect(screen.getByText(/a reading every minute/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Open the firmware README' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Open the gateway README' })).toBeTruthy();
  await fireEvent.press(screen.getByTestId('pairing-panel-close'));
  await waitFor(() => expect(app.getPathname()).toBe('/'));
  expect(screen.getByTestId('no-sensor')).toBeTruthy();
});

it('keeps the gateway instructions and sign out action when the account has no plant', async () => {
  const app = await renderApp('/', { noPlant: true });
  expect(await screen.findByText('No plant set up yet')).toBeTruthy();
  expect(screen.getByText('Run the gateway setup to add your plant and its sensors, then reload this page.')).toBeTruthy();
  expect(screen.queryByTestId('onboarding-screen')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
  await waitFor(() => expect(app.getPathname()).toBe('/sign-in'));
});
