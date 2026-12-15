import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgChat = (props: SvgProps) => (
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
      d="M7.573 21.766c.532 0 .912-.247 1.539-.817l3.192-2.812h5.719c2.793 0 4.37-1.596 4.37-4.351V6.585c0-2.755-1.577-4.351-4.37-4.351H5.958c-2.774 0-4.351 1.596-4.351 4.351v7.201c0 2.755 1.615 4.351 4.294 4.351h.494v2.28c0 .836.437 1.349 1.178 1.349m.456-2.033v-2.66c0-.551-.228-.741-.76-.741H6.015c-1.748 0-2.584-.893-2.584-2.603V6.642c0-1.691.836-2.584 2.584-2.584h11.951c1.767 0 2.603.893 2.603 2.584v7.087c0 1.71-.836 2.603-2.603 2.603H12.19c-.551 0-.817.095-1.216.494z"
    />
  </Svg>
);
export default SvgChat;
