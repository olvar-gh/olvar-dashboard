import * as React from "react";
import Svg, { G, Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgTarget = (props: SvgProps) => (
  <Svg
    width={24}
    height={24}
    fill="none"
    preserveAspectRatio="none"
    viewBox="0 0 24 24"
    {...props}
  >
    <G fill="currentColor">
      <Path d="M11.99 9.682A2.303 2.303 0 0 1 14.31 12a2.315 2.315 0 0 1-2.318 2.318A2.327 2.327 0 0 1 9.673 12a2.315 2.315 0 0 1 2.318-2.318" />
      <Path
        fillRule="evenodd"
        d="M11.99 6.148A5.855 5.855 0 0 1 17.844 12a5.855 5.855 0 0 1-5.852 5.852A5.855 5.855 0 0 1 6.139 12a5.855 5.855 0 0 1 5.852-5.852m0 1.71A4.15 4.15 0 0 0 7.849 12a4.14 4.14 0 0 0 4.143 4.142A4.13 4.13 0 0 0 16.133 12a4.14 4.14 0 0 0-4.142-4.142"
        clipRule="evenodd"
      />
      <Path
        fillRule="evenodd"
        d="M11.99 2.424c5.301 0 9.596 4.294 9.596 9.576 0 5.301-4.294 9.576-9.595 9.576-5.282 0-9.576-4.275-9.577-9.576 0-5.282 4.295-9.576 9.577-9.576m0 1.881A7.687 7.687 0 0 0 4.297 12a7.687 7.687 0 0 0 7.695 7.695A7.687 7.687 0 0 0 19.686 12a7.687 7.687 0 0 0-7.695-7.695"
        clipRule="evenodd"
      />
    </G>
  </Svg>
);
export default SvgTarget;
