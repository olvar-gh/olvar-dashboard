export const RAW_MIN = 0;
export const RAW_MAX = 4095;
export const MIN_DRY_WET_GAP = 100;
export const STABLE_COUNT = 3;
export const STABLE_TOLERANCE = 0.02;

export type DeviceCalibration = {
  soil_dry_raw: number | null;
  soil_wet_raw: number | null;
};

export function isCalibrated(device: DeviceCalibration | null | undefined): boolean {
  return device?.soil_dry_raw != null && device.soil_wet_raw != null;
}

export function calibrationMismatch(
  device: DeviceCalibration | null | undefined,
  statusSoilCalibrated: boolean | null | undefined,
): boolean {
  return statusSoilCalibrated != null && statusSoilCalibrated !== isCalibrated(device);
}

export type SoilCardState = {
  value: 'pct' | 'raw' | 'none';
  readFailed: boolean;
  notCalibrated: boolean;
};

export function soilCardState(calibrated: boolean, soilRaw: number | null | undefined): SoilCardState {
  const readFailed = soilRaw == null;
  return {
    value: readFailed ? 'none' : calibrated ? 'pct' : 'raw',
    readFailed,
    notCalibrated: !calibrated,
  };
}

function median(values: readonly number[]): number {
  return [...values].sort((a, b) => a - b)[values.length >> 1];
}

function lastReadings(raws: readonly (number | null)[]): number[] | null {
  const last = raws.slice(-STABLE_COUNT);
  if (last.length < STABLE_COUNT || last.some((v) => v == null)) return null;
  return last as number[];
}

export function isStable(raws: readonly (number | null)[]): boolean {
  const last = lastReadings(raws);
  if (!last) return false;
  const m = median(last);
  return last.every((v) => Math.abs(v - m) <= STABLE_TOLERANCE * m);
}

export function captureValue(raws: readonly (number | null)[]): number | null {
  return isStable(raws) ? Math.round(median(lastReadings(raws) as number[])) : null;
}

export type CalibrationError = 'dry_out_of_range' | 'wet_out_of_range' | 'too_close';

export type CalibrationCheck = { ok: true } | { ok: false; error: CalibrationError; message: string };

function inRange(v: number): boolean {
  return Number.isInteger(v) && v >= RAW_MIN && v <= RAW_MAX;
}

export function validateCalibration(dry: number, wet: number): CalibrationCheck {
  if (!inRange(dry)) {
    return { ok: false, error: 'dry_out_of_range', message: `Dry value must be between ${RAW_MIN} and ${RAW_MAX}.` };
  }
  if (!inRange(wet)) {
    return { ok: false, error: 'wet_out_of_range', message: `Wet value must be between ${RAW_MIN} and ${RAW_MAX}.` };
  }
  if (!(dry > wet + MIN_DRY_WET_GAP)) {
    return {
      ok: false,
      error: 'too_close',
      message: `Dry must read more than ${MIN_DRY_WET_GAP} above wet. Check the probe was dry, then in water.`,
    };
  }
  return { ok: true };
}
