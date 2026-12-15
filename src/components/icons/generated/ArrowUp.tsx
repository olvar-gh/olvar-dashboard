import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgArrowUp = (props: SvgProps) => (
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
      d="M5.787 11.364c.285 0 .532-.115.722-.286l2.109-2.09 3.363-3.78 3.401 3.78 2.109 2.09c.171.172.437.286.722.286.551 0 .969-.419.969-.989 0-.265-.114-.512-.323-.74l-6.118-6.118A1.02 1.02 0 0 0 12 3.193c-.285 0-.551.115-.76.324L5.141 9.634a1.01 1.01 0 0 0-.323.742c0 .57.418.988.969.988M12 20.806c.589 0 1.007-.418 1.007-1.026V8.268l-.114-3.021c0-.552-.361-.932-.893-.932s-.893.38-.893.931l-.133 3.022V19.78c0 .608.418 1.026 1.026 1.026"
    />
  </Svg>
);
export default SvgArrowUp;
