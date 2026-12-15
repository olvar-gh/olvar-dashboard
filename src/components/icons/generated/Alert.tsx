import * as React from "react";
import Svg, { G, Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgAlert = (props: SvgProps) => (
  <Svg
    width={24}
    height={24}
    fill="none"
    preserveAspectRatio="none"
    viewBox="0 0 24 24"
    {...props}
  >
    <G fill="currentColor">
      <Path d="M12 15.525c.608 0 1.083.418 1.083 1.007 0 .588-.494 1.025-1.083 1.025-.59 0-1.083-.436-1.083-1.025 0-.57.475-1.007 1.083-1.007M12 8.228c.55 0 .969.4.95.932l-.152 4.502c0 .532-.304.818-.798.818-.532 0-.817-.286-.836-.818L11.05 9.14c-.02-.532.361-.911.95-.912" />
      <Path
        fillRule="evenodd"
        d="M12 3.098c.893 0 1.748.438 2.261 1.312l7.163 12.52c.247.418.38.893.38 1.33 0 1.463-1.026 2.641-2.641 2.641H4.837c-1.634 0-2.641-1.178-2.641-2.64 0-.437.114-.894.361-1.33L9.74 4.41a2.56 2.56 0 0 1 2.26-1.312m0 1.844a.95.95 0 0 0-.817.436l-7.01 12.274a1.1 1.1 0 0 0-.134.533c0 .513.361.969.95.969h14.003c.589 0 .95-.456.95-.97 0-.151-.038-.36-.133-.512L12.798 5.378A.92.92 0 0 0 12 4.942"
        clipRule="evenodd"
      />
    </G>
  </Svg>
);
export default SvgAlert;
