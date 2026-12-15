import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgChevRight = (props: SvgProps) => (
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
      d="M16.712 12c0-.323-.114-.589-.361-.836l-7.22-7.068a1.02 1.02 0 0 0-.76-.304c-.608 0-1.083.475-1.083 1.064 0 .304.133.57.323.779L14.147 12l-6.536 6.365c-.19.209-.323.475-.323.779 0 .589.475 1.064 1.083 1.064.304 0 .551-.095.76-.304l7.22-7.068c.266-.247.361-.532.361-.836"
    />
  </Svg>
);
export default SvgChevRight;
