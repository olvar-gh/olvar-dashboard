export type WhenFieldProps = {
  value?: Date;
  now: Date;
  zone: string;
  disabled: boolean;
  onChange: (value?: Date) => void;
};
