import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgLock = (props: SvgProps) => (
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
      d="M7.659 21.234h8.683c1.406 0 2.146-.76 2.146-2.28v-6.555c0-1.52-.74-2.261-2.146-2.261H7.659c-1.406 0-2.147.741-2.147 2.261v6.555c0 1.52.74 2.28 2.147 2.28m.266-1.653c-.38 0-.609-.247-.609-.684v-6.441c0-.437.229-.665.609-.665h8.15c.4 0 .608.228.608.665v6.441c0 .437-.209.684-.607.684zm-.703-8.683H8.95V7.782c0-2.166 1.388-3.363 3.04-3.363 1.672 0 3.079 1.197 3.079 3.363v3.116h1.728V7.953c0-3.42-2.26-5.187-4.806-5.187-2.527 0-4.77 1.767-4.77 5.187z"
    />
  </Svg>
);
export default SvgLock;
