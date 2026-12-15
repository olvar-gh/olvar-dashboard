import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { renderWithFixtures } from '@/components/shell/testing/render-app';

import { ProfilePanel as DesktopProfilePanel } from '../ProfilePanel.web';

configure({ asyncUtilTimeout: 5000 });

const drawerProps = { onClose: jest.fn(), params: {}, presentation: 'drawer' as const };

const metrics = { frame: { x: 0, y: 0, width: 1512, height: 982 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function renderDrawer() {
  return renderWithFixtures(
    <SafeAreaProvider initialMetrics={metrics}>
      <DesktopProfilePanel {...drawerProps} />
    </SafeAreaProvider>,
  );
}

describe('profile drawer (web)', () => {
  it('lets stacked sections take their content height at phone width so they never overlap', async () => {
    await renderWithFixtures(
      <SafeAreaProvider initialMetrics={{ ...metrics, frame: { x: 0, y: 0, width: 402, height: 874 } }}>
        <DesktopProfilePanel {...drawerProps} presentation="bottom-sheet" />
      </SafeAreaProvider>,
    );
    const columns = await screen.findAllByTestId('profile-column');
    expect(columns).toHaveLength(2);
    for (const column of columns) expect(StyleSheet.flatten(column.props.style)).not.toHaveProperty('flex');
  });

  it('keeps the two sections side by side with equal columns in the drawer', async () => {
    await renderDrawer();
    const columns = await screen.findAllByTestId('profile-column');
    for (const column of columns) expect(StyleSheet.flatten(column.props.style)).toMatchObject({ flex: 1 });
  });

  it('renders the drawer sections and a true sensor caption', async () => {
    await renderDrawer();
    expect(await screen.findByText('Edit plant profile')).toBeTruthy();
    expect(await screen.findByText('Peace lily, living room window. ' + 'Living with you since', { exact: false })).toBeTruthy();
    expect(screen.getByText('From my sensors, a new reading every minute.')).toBeTruthy();
    expect(screen.queryByText(/15 minutes/)).toBeNull();
  });

  it('edits name, spot and time zone through the plant update flow', async () => {
    const { source } = await renderDrawer();
    await fireEvent.press(await screen.findByTestId('profile-edit'));
    await fireEvent.changeText(await screen.findByTestId('profile-edit-name'), 'Leafy');
    await fireEvent.changeText(screen.getByTestId('profile-edit-spot'), 'Kitchen');
    await fireEvent.press(screen.getByTestId('profile-edit-timezone'));
    await fireEvent.press(await screen.findByText(/Europe\/Berlin|Berlin/));
    await fireEvent.press(screen.getByTestId('profile-edit-save'));
    await waitFor(async () => {
      const plant = await source.getPlant();
      expect(plant).toMatchObject({ nickname: 'Leafy', location: 'Kitchen', timezone: 'Europe/Berlin' });
    });
    await waitFor(() => expect(screen.queryByTestId('profile-edit-form')).toBeNull());
    expect(await screen.findByText(/^Peace lily, kitchen\./)).toBeTruthy();
  });

  it('keeps the form open with the reason when the name is empty', async () => {
    const { source } = await renderDrawer();
    const update = jest.spyOn(source, 'updatePlant');
    await fireEvent.press(await screen.findByTestId('profile-edit'));
    await fireEvent.changeText(await screen.findByTestId('profile-edit-name'), '  ');
    await fireEvent.press(screen.getByTestId('profile-edit-save'));
    expect(await screen.findByText('Give your plant a name.')).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
    expect(screen.getByTestId('profile-edit-form')).toBeTruthy();
  });
});
