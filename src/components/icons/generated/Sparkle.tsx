import * as React from "react";
import Svg, { Path } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
const SvgSparkle = (props: SvgProps) => (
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
      d="M12 21.244c.399 0 .722-.285.798-.723.817-6.174 1.672-7.049 7.695-7.714.437-.056.76-.38.76-.798s-.323-.76-.76-.798c-6.004-.703-6.859-1.558-7.695-7.732-.076-.418-.399-.723-.798-.723s-.722.305-.798.723c-.817 6.193-1.691 7.067-7.695 7.732-.456.038-.76.38-.76.798s.304.742.76.798c6.004.798 6.821 1.559 7.695 7.714.076.438.399.723.798.723"
    />
  </Svg>
);
export default SvgSparkle;
