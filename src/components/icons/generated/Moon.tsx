import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgMoon = (props: SvgProps) => (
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
      d="M12.398 21.402a9.74 9.74 0 0 0 8.835-5.605c.36-.798-.171-1.292-.874-1.045a9.3 9.3 0 0 1-2.907.513c-5.434 0-8.531-3.097-8.531-8.512 0-1.045.247-2.223.589-3.078.342-.798-.228-1.311-1.007-.97C5.14 4.17 2.65 7.59 2.65 11.656c0 5.377 4.37 9.747 9.747 9.747m0-1.71c-4.427 0-8.037-3.61-8.037-8.037 0-2.565 1.292-4.75 3.02-6.1a7 7 0 0 0-.151 1.407c.076 6.175 3.819 9.918 9.975 9.994.418 0 .836-.038 1.178-.095a7.7 7.7 0 0 1-5.985 2.83"
    />
  </Svg>
);
export default SvgMoon;
