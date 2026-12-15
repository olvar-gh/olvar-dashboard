import { configure, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { renderApp, renderWithFixtures } from '@/components/shell/testing/render-app';
import { EditPlantForm } from '@/features/profile/EditPlantForm';

import { AccountPane } from '../web/AccountPane';

configure({ asyncUtilTimeout: 5000 });

const metrics = { frame: { x: 0, y: 0, width: 1512, height: 982 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const FROM_TODAY = /^From today, .* follow this zone\. Past days stay as recorded\.$/;

describe('time zone hints say a change applies from today', () => {
  it('on the iPhone time zone screen', async () => {
    await renderApp('/settings/timezone');
    expect(await screen.findByText(FROM_TODAY)).toBeTruthy();
  });

  it('in the desktop account pane', async () => {
    await renderWithFixtures(
      <SafeAreaProvider initialMetrics={metrics}>
        <AccountPane />
      </SafeAreaProvider>,
    );
    expect(await screen.findByText(FROM_TODAY)).toBeTruthy();
  });

  it('in the desktop plant profile editor', async () => {
    await renderWithFixtures(
      <SafeAreaProvider initialMetrics={metrics}>
        <EditPlantForm onDone={jest.fn()} />
      </SafeAreaProvider>,
    );
    expect(await screen.findByText(FROM_TODAY)).toBeTruthy();
  });
});
