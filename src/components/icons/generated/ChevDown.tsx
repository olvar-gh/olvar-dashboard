import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgChevDown = (props: SvgProps) => (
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
      d="M12.01 16.722c.303-.02.588-.134.835-.38l7.05-7.24a.96.96 0 0 0 .323-.74 1.07 1.07 0 0 0-1.084-1.083c-.285 0-.57.133-.779.322l-6.802 6.993h.893L5.646 7.602a1.2 1.2 0 0 0-.78-.324 1.07 1.07 0 0 0-1.082 1.084c0 .303.114.55.304.76l7.087 7.22c.228.247.513.38.835.38"
    />
  </Svg>
);
export default SvgChevDown;
