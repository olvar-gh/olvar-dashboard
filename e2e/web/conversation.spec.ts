import { expect, test } from '@playwright/test';

import { careWidget, composer, DESKTOP, moodWidget, onlyOn, openAgent, send } from './support';

onlyOn(DESKTOP);

test('the default conversation shows the header, the three widgets, today, quick replies and the composer', async ({ page }) => {
  await openAgent(page);
  await expect(page.getByRole('button', { name: 'Sparks, Feeling great' })).toBeVisible();
  await expect(page.getByTestId('chat-header').getByTestId('plant-avatar-dot')).toBeVisible();
  await expect(moodWidget(page)).toContainText('Feeling great');
  await expect(careWidget(page)).toContainText('days');
  await expect(page.getByRole('button', { name: /^Insight\./ })).toContainText('I dry faster on bright days');
  await expect(page.getByRole('heading', { name: 'Today, Mon Dec 8' })).toBeVisible();
  await expect(page.getByLabel('Sparks said: Good morning! The sun is coming up and I can feel it on my leaves.')).toBeVisible();
  await expect(page.getByLabel('You said: Morning! Enjoy the sun.')).toBeVisible();
  await expect(page.getByLabel('Watered, 18:05').first()).toBeVisible();
  await expect(page.getByRole('toolbar', { name: 'Suggested replies' })).toBeVisible();
  await expect(composer(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send' })).toBeDisabled();
});

test('sending a message shows the bubble, the typing indicator, then the reply with new quick replies', async ({ page }) => {
  await openAgent(page);
  await send(page, 'How are you?');
  await expect(page.getByLabel('You said: How are you?')).toBeVisible();
  await expect(composer(page)).toHaveValue('');
  await expect(page.getByTestId('conversation-typing')).toBeVisible();
  await expect(page.getByText(/Thanks for asking!/)).toBeVisible();
  await expect(page.getByTestId('conversation-typing')).toHaveCount(0);
  const chips = page.getByRole('toolbar', { name: 'Suggested replies' });
  await expect(chips.getByRole('button', { name: 'When do I need water?' })).toBeVisible();
  await expect(chips.getByRole('button', { name: 'Show my readings' })).toBeVisible();
  await expect(page.getByText(/^Based on readings from \d\d:\d\d$/).last()).toBeVisible();
});

test('Shift+Enter adds a new line instead of sending', async ({ page }) => {
  await openAgent(page);
  await composer(page).fill('Line one');
  await composer(page).press('Shift+Enter');
  await composer(page).pressSequentially('Line two');
  await expect(composer(page)).toHaveValue('Line one\nLine two');
  await expect(page.getByLabel(/^You said: Line one/)).toHaveCount(0);
});

test('a send quick reply is sent as a message and an open quick reply opens its panel', async ({ page }) => {
  await openAgent(page);
  await page.getByRole('button', { name: 'What else do you need?' }).click();
  await expect(page.getByLabel('You said: What else do you need?')).toBeVisible();
  await expect(page.getByText(/Thanks for asking!/)).toBeVisible();
  await page.getByRole('button', { name: 'Show my readings' }).click();
  await expect(page).toHaveURL(/panel=mood/);
  await expect(page.getByRole('dialog', { name: 'How I feel' })).toBeVisible();
});

test('thirsty: the care card logs watering, then the event row and thanks appear and the streak grows', async ({ page }) => {
  await openAgent(page, 'thirsty');
  await expect(page.getByRole('button', { name: 'Sparks, A little thirsty' })).toBeVisible();
  await expect(moodWidget(page)).toContainText('A little thirsty');
  await expect(careWidget(page)).toHaveAccessibleName(/12-day care streak/);
  await expect(page.getByRole('heading', { name: 'Water me today?' })).toBeVisible();
  await page.getByRole('button', { name: 'I watered you' }).click();
  await expect(page.getByLabel(/^Logged: Watered, \d\d:\d\d$/)).toBeVisible();
  await expect(page.getByLabel(/^Watered, 15:10$/)).toBeVisible();
  await expect(page.getByText(/That's 13 days in a row/)).toBeVisible();
  await expect(careWidget(page)).toHaveAccessibleName(/13-day care streak/);
  await expect(page.getByRole('button', { name: 'I watered you' })).toHaveCount(0);
});

test('thirsty: Remind me at 18:00 confirms the reminder on the card', async ({ page }) => {
  await openAgent(page, 'thirsty');
  await page.getByRole('button', { name: 'Remind me at 18:00' }).click();
  await expect(page.getByRole('button', { name: 'Reminder set for 18:00' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'I watered you' })).toBeVisible();
});

test('unread: a banner drops in, the divider counts two new messages and fades after reading', async ({ page }) => {
  await openAgent(page, 'unread');
  await expect(page.getByRole('button', { name: 'Sparks, 2 new messages' })).toBeVisible();
  await expect(page.getByTestId('in-app-banner')).toBeVisible();
  await expect(page.getByTestId('in-app-banner')).toContainText('I dry faster on bright days.');
  const divider = page.getByTestId('conversation-unread');
  await expect(divider).toContainText('2 new messages');
  await expect(divider).toHaveCount(0, { timeout: 6000 });
  await expect(page.getByRole('button', { name: 'Sparks, Feeling great' })).toBeVisible();
});

test('unread: tapping the banner dismisses it and keeps the conversation open', async ({ page }) => {
  await openAgent(page, 'unread');
  await page.getByTestId('in-app-banner').click();
  await expect(page.getByTestId('in-app-banner')).toHaveCount(0);
  await expect(page.getByLabel('Sparks said: I dry faster on bright days.')).toBeVisible();
});

test('empty: Meet onboarding leads to the no-messages state with starter chips, once per browser', async ({ page }) => {
  await page.goto('/?scenario=empty');
  await expect(page.getByRole('heading', { name: "Hi, I'm Sparks" })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not now' })).toBeVisible();
  await page.getByRole('button', { name: 'Say hello to Sparks' }).click();
  await expect(page.getByRole('heading', { name: 'Say hi to Sparks' })).toBeVisible();
  const starters = page.getByRole('toolbar', { name: 'Suggested replies' });
  await expect(starters.getByRole('button', { name: 'Hi Sparks!' })).toBeVisible();
  await expect(starters.getByRole('button', { name: 'What do you need?' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Say hi to Sparks' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Say hello to Sparks' })).toHaveCount(0);
  await starters.getByRole('button', { name: 'Hi Sparks!' }).click();
  await expect(page.getByLabel('You said: Hi Sparks!')).toBeVisible();
});

test('not paired: the no-sensor state explains the real setup in the pairing help', async ({ page }) => {
  await page.goto('/?scenario=not_paired');
  await expect(page.getByRole('button', { name: 'Sparks, No sensor yet' })).toBeVisible();
  await expect(page.getByRole('heading', { name: "I can't feel anything yet" })).toBeVisible();
  await page.getByRole('button', { name: 'How pairing works' }).click();
  const help = page.getByRole('dialog', { name: 'How pairing works' });
  await expect(help).toBeVisible();
  await expect(help.getByText(/Flash the ESP32 with olvar-firmware/)).toBeVisible();
  await expect(help.getByRole('link', { name: 'Open the gateway README' })).toHaveAttribute('href', /olvar-gateway/);
  await expect(help.getByText(/a reading every minute/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toHaveCount(0);
  await page.getByRole('button', { name: 'Pair sensor' }).click();
  await expect(page.getByRole('dialog', { name: 'How pairing works' })).toBeVisible();
});
