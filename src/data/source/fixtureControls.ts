import type { DataSource } from './index';

export function withProfileSaveControls(source: DataSource, param: (name: string) => string | null): DataSource {
  const delay = Number(param('profileSaveDelay'));
  if (!Number.isFinite(delay) || delay <= 0) return source;
  const fail = param('profileSaveError') === '1';
  const updatePlant = source.updatePlant.bind(source);
  source.updatePlant = async (id, patch) => {
    await new Promise((done) => setTimeout(done, delay));
    if (fail) throw new Error('Profile save failed');
    return updatePlant(id, patch);
  };
  return source;
}

export type HistoryControls = { delayMs: number; withheldNewest: number };

export function historyControls(param: (name: string) => string | null): HistoryControls {
  const count = (name: string) => {
    const value = Number(param(name));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  };
  return { delayMs: count('historyDelay'), withheldNewest: count('withhold') };
}

export function withHistoryControls<T extends Pick<DataSource, 'getChatPage'>>(source: T, controls: HistoryControls): T {
  if (controls.delayMs === 0 && controls.withheldNewest === 0) return source;
  const getChatPage = source.getChatPage.bind(source);
  let withholding = controls.withheldNewest > 0;
  source.getChatPage = async (plantId, limit, before) => {
    if (controls.delayMs > 0) await new Promise((done) => setTimeout(done, controls.delayMs));
    const page = await getChatPage(plantId, limit, before);
    if (!withholding || before) return page;
    withholding = false;
    return page.slice(controls.withheldNewest);
  };
  return source;
}
