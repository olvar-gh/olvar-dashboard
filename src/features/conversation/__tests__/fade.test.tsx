import { render } from '@testing-library/react-native';

import { Fade } from '../Fade';

afterEach(() => jest.restoreAllMocks());

it.each(['top', 'bottom'] as const)('renders the %s fade without duplicate keys when the solid section is zero', async (edge) => {
  const errors = jest.spyOn(console, 'error');
  await render(<Fade edge={edge} height={24} solid={0} />);
  expect(errors).not.toHaveBeenCalled();
});
