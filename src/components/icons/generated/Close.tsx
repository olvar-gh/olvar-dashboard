import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgClose = (props: SvgProps) => (
  <Svg
    width={24}
    height={24}
    fill="none"
    preserveAspectRatio="none"
    viewBox="0 0 24 24"
    {...props}
  >
    <Path
      fill="currentColor"
      d="M17.706 4.824 4.824 17.706c-.38.38-.399 1.064 0 1.463.418.399 1.083.38 1.463 0L19.169 6.287c.399-.38.399-1.064 0-1.463-.399-.38-1.064-.399-1.463 0m1.463 12.882L6.287 4.824c-.38-.38-1.064-.399-1.463 0s-.38 1.083 0 1.463l12.882 12.882a1.044 1.044 0 0 0 1.463 0c.399-.418.399-1.083 0-1.463"
    />
  </Svg>
);
export default SvgClose;
