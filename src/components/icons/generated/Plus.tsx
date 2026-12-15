import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgPlus = (props: SvgProps) => (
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
      d="M13.036 18.736V5.283c0-.57-.457-1.045-1.027-1.045s-1.045.474-1.045 1.045v13.452c0 .55.476 1.026 1.045 1.026.57 0 1.027-.476 1.027-1.027m-7.752-5.7h13.452c.55 0 1.026-.457 1.026-1.027s-.476-1.045-1.027-1.045H5.284c-.57 0-1.045.476-1.045 1.045 0 .57.474 1.027 1.045 1.027"
    />
  </Svg>
);
export default SvgPlus;
