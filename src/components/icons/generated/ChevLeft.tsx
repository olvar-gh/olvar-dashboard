import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgChevLeft = (props: SvgProps) => (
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
      d="M7.288 12c0 .304.114.589.361.836l7.239 7.068c.19.209.456.304.76.304a1.05 1.05 0 0 0 1.064-1.064c0-.304-.114-.57-.323-.779L9.872 12l6.517-6.365c.209-.209.323-.475.323-.779a1.05 1.05 0 0 0-1.064-1.064c-.304 0-.57.095-.76.304l-7.239 7.068c-.247.247-.361.513-.361.836"
    />
  </Svg>
);
export default SvgChevLeft;
