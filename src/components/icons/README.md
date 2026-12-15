# Icons

`<Icon name size color style />` uses the same 31 medium-weight SF Symbols and `custom.sprout`
on both platforms. iOS uses native `expo-symbols` for system symbols. Web uses SVGs exported
from [Agent space frame 300:196](https://www.figma.com/design/ZMGAYBFUZjGsECpL54uEJg/olvar-dashboard?node-id=300-196).
Both renderers use the exported SVG for `custom.sprout`.

Each exported symbol has a 24 px square viewBox. Both renderers size it to the supplied `size`
or the existing `iconSize(name)` default. The default tint is text/secondary.

## Semantic names

| Name | Symbol | Web glyph |
| --- | --- | --- |
| `settings` | gearshape | settings |
| `chevron-down` | chevron.down | chevDown |
| `chevron-right` | chevron.right | chevRight |
| `back` | chevron.left | chevLeft |
| `close` | xmark | close |
| `sparkle` | sparkle | sparkle |
| `water` | drop | droplet |
| `humidity` | humidity | droplets |
| `light` | sun.max | sun |
| `temperature` | thermometer.medium | thermo |
| `clock` | clock | clock |
| `history` | clock.arrow.circlepath | history |
| `check` | checkmark | check |
| `plus` | plus | plus |
| `send` | arrow.up | arrowUp |
| `offline` | wifi.slash | wifiOff |
| `wifi` | wifi | wifi |
| `alert` | exclamationmark.triangle | alert |
| `move` | arrow.right | arrowRight |
| `moon` | moon | moon |
| `chat` | bubble.left | chat |
| `bell` | bell | bell |
| `leaf` | leaf | leaf |
| `target` | target | target |
| `spot` | mappin.and.ellipse | spot |
| `calendar` | calendar | calendar |
| `person` | person | user |
| `sliders` | slider.horizontal.3 | sliders |
| `lock` | lock | lock |
| `mail` | envelope | mail |
| `cpu` | cpu | cpu |
| `sprout` | custom.sprout (SVG) | sprout |

The v0.1.0 names remain available. Aliases use the matching exported symbol, including
`gear` for `gearshape`. Legacy icons outside the set keep their original web SVGs.

## Regenerating the components

Keep the symbol group ID in each file under `svg/` so the registry tests can compare the
exported name to the iOS symbol. Run the following from the project root.

```bash
npx svgr --native --typescript --no-index --filename-case pascal \
  --replace-attr-values "#646A5C=currentColor,#000=currentColor,black=currentColor" \
  --svgo-config '{"plugins":[{"name":"preset-default","params":{"overrides":{"removeViewBox":false}}},"removeXMLNS",{"name":"removeAttrs","params":{"attrs":"svg:(style|overflow)"}}]}' \
  --out-dir src/components/icons/generated src/components/icons/svg
```
