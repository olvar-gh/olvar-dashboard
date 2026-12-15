import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgCheck = (props: SvgProps) => (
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
      d="M10.072 20.047c.494 0 .855-.21 1.12-.608l8.721-13.585c.21-.304.285-.57.285-.817 0-.627-.456-1.083-1.102-1.083-.456 0-.721.151-1.006.589l-8.056 12.806-4.143-5.34c-.285-.36-.57-.513-.968-.513-.646 0-1.122.476-1.122 1.102 0 .285.095.57.343.836l4.788 6.024c.341.399.684.589 1.14.589"
    />
  </Svg>
);
export default SvgCheck;
