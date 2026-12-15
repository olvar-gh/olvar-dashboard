import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgDroplet = (props: SvgProps) => (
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
      d="M12 21.548c3.952 0 6.593-2.565 6.593-6.422 0-1.862-.741-3.781-1.368-5.168-.988-2.185-2.489-4.58-3.838-6.632-.361-.55-.779-.873-1.387-.873s-1.045.323-1.387.874C9.245 5.397 7.744 7.79 6.756 9.996c-.627 1.386-1.349 3.287-1.349 5.13 0 3.857 2.641 6.422 6.593 6.422m0-1.843c-2.85 0-4.75-1.824-4.75-4.58 0-1.482.57-2.982 1.14-4.255.988-2.261 2.28-4.18 3.515-6.023.057-.077.133-.096.19 0 1.216 1.842 2.527 3.742 3.496 6.004.57 1.291 1.159 2.773 1.159 4.275 0 2.755-1.9 4.579-4.75 4.579"
    />
  </Svg>
);
export default SvgDroplet;
