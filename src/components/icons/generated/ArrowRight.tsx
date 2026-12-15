import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgArrowRight = (props: SvgProps) => (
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
      d="M13.596 19.182c.247 0 .494-.114.722-.323l6.118-6.118a1 1 0 0 0 .323-.741c0-.285-.114-.551-.323-.76l-6.099-6.099c-.228-.209-.494-.323-.741-.323-.57 0-.988.418-.988.969 0 .285.095.532.285.722l2.071 2.109L18.669 12l-3.705 3.382-2.071 2.109c-.19.171-.285.437-.285.722 0 .551.418.969.988.969m-9.329-6.156h11.267l3.211-.209c.513-.019.855-.323.855-.817s-.342-.798-.836-.817l-3.23-.209H4.267c-.608 0-1.026.418-1.026 1.026 0 .589.418 1.026 1.026 1.026"
    />
  </Svg>
);
export default SvgArrowRight;
