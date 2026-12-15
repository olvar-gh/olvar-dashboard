import * as React from "react";
import Svg, { G, Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgClock = (props: SvgProps) => (
  <Svg
    width={24}
    height={24}
    fill="none"
    preserveAspectRatio="none"
    viewBox="0 0 24 24"
    {...props}
  >
    <G fill="currentColor">
      <Path d="M11.99 5.616c.418 0 .741.304.741.722v6.08a.73.73 0 0 1-.74.741H7.298c-.418 0-.722-.323-.722-.741s.304-.74.722-.74h3.951v-5.34c0-.418.324-.722.742-.722" />
      <Path
        fillRule="evenodd"
        d="M11.99 2.424c5.301 0 9.596 4.294 9.596 9.576 0 5.301-4.294 9.576-9.595 9.576-5.282 0-9.576-4.275-9.577-9.576 0-5.282 4.295-9.576 9.577-9.576m0 1.881A7.687 7.687 0 0 0 4.297 12a7.687 7.687 0 0 0 7.695 7.695A7.687 7.687 0 0 0 19.686 12a7.687 7.687 0 0 0-7.695-7.695"
        clipRule="evenodd"
      />
    </G>
  </Svg>
);
export default SvgClock;
