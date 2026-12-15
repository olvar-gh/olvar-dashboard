export type TimeFieldProps = {
  label: string;
  value: string;
  timeZone: string;
  onChange: (clock: string) => void;
  disabled?: boolean;
  testID?: string;
};
