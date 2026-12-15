import { LineArea, type LineAreaProps } from './LineArea';

export type StepLineProps = Omit<LineAreaProps, 'curve'>;

export function StepLine(props: StepLineProps) {
  return <LineArea testID="step-line" {...props} curve="step" />;
}
