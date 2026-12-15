import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgSprout = (props: SvgProps) => (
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
      fillRule="evenodd"
      d="M19.41 2.899c.462 0 .836.374.836.836 0 2.467-.825 4.602-2.375 6.07-1.367 1.295-3.232 2.007-5.415 2.017v8.443a.836.836 0 0 1-1.672 0v-6.15c-1.987.042-3.65-.363-4.878-1.247-1.444-1.04-2.152-2.645-2.152-4.573 0-.462.374-.836.836-.836 2.467 0 4.428.49 5.791 1.492q.302.222.56.473C11.684 5.808 15.02 2.9 19.41 2.9M5.492 9.157c.167 1.046.651 1.822 1.392 2.355.837.602 2.099.965 3.834.933a3.27 3.27 0 0 0-1.327-2.146c-.831-.611-2.102-1.036-3.9-1.142M18.53 4.619c-3.322.366-5.636 2.78-6.018 5.531 1.786-.022 3.205-.608 4.21-1.56.99-.937 1.64-2.29 1.808-3.97"
      clipRule="evenodd"
    />
  </Svg>
);
export default SvgSprout;
