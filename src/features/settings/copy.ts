export function checkInsCopy(name: string) {
  return {
    modeHeader: `How often ${name} checks in`,
    modeFooter: `${name} always messages right away when it needs help, like when it is thirsty or too cold.`,
    modeSubtitle: `${name} always messages right away when it needs help.`,
    quietFooter: `During quiet hours ${name} waits and sends one summary in the morning.`,
    quietSubtitle: `${name} waits and sends one summary in the morning.`,
  };
}

export function notificationsCopy(name: string) {
  return {
    reachHeader: `${name} can reach you`,
    sendsHeader: `What ${name} sends`,
    browserTitle: 'Notifications in this browser',
    browserSubtitle: `Proactive messages from ${name} while Olvar is open or in the background.`,
    sendsSubtitle: 'Choose which messages also reach you outside the chat.',
  };
}
