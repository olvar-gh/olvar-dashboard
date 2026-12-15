#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const { Resvg } = require('@resvg/resvg-js');

const root = path.resolve(__dirname, '..');
const iconDir = path.join(root, 'assets/olvar.icon');
const images = path.join(root, 'assets/images');

function iconFill(iconJson) {
  const solid = iconJson.fill?.solid;
  const match = /^srgb:([\d.]+),([\d.]+),([\d.]+)/.exec(solid ?? '');
  if (!match) throw new Error(`assets/olvar.icon/icon.json: expected a solid srgb fill, got ${JSON.stringify(iconJson.fill)}`);
  return `#${match.slice(1, 4).map((c) => Math.round(Number(c) * 255).toString(16).padStart(2, '0')).join('')}`;
}

function readMark(svg) {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1];
  const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
  if (!viewBox || paths.length === 0) throw new Error('assets/olvar.icon: the mark SVG has no viewBox or path');
  return { viewBox, paths };
}

function svgDoc({ viewBox, paths }, { fill, background }) {
  const [x, y, w, h] = viewBox.split(/\s+/).map(Number);
  const bg = background ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${background}"/>` : '';
  const marks = paths.map((d) => `<path d="${d}" fill="${fill}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${bg}${marks}</svg>`;
}

function render(svg, width) {
  return new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng();
}

function cropped(mark) {
  const box = new Resvg(svgDoc(mark, { fill: '#000' })).getBBox();
  if (!box) throw new Error('assets/olvar.icon: the mark is empty');
  const pad = 1;
  return { ...mark, viewBox: [box.x - pad, box.y - pad, box.width + 2 * pad, box.height + 2 * pad].map((n) => +n.toFixed(3)).join(' ') };
}

function build() {
  const iconJson = JSON.parse(fs.readFileSync(path.join(iconDir, 'icon.json'), 'utf8'));
  const layer = iconJson.groups?.[0]?.layers?.[0]?.['image-name'];
  if (!layer) throw new Error('assets/olvar.icon/icon.json: no image layer');
  const mark = readMark(fs.readFileSync(path.join(iconDir, 'Assets', layer), 'utf8'));
  const sage = iconFill(iconJson);
  return {
    'icon.png': render(svgDoc(mark, { fill: '#ffffff', background: sage }), 1024),
    'favicon.png': render(svgDoc(mark, { fill: '#ffffff', background: sage }), 48),
    'splash-icon.png': render(svgDoc(cropped(mark), { fill: sage }), 228),
    'notification-icon.png': render(svgDoc(mark, { fill: '#ffffff' }), 96),
  };
}

module.exports = { build, iconFill, readMark };

if (require.main === module) {
  const check = process.argv.includes('--check');
  const stale = [];
  for (const [name, png] of Object.entries(build())) {
    const file = path.join(images, name);
    if (check) {
      if (!fs.existsSync(file) || !fs.readFileSync(file).equals(png)) stale.push(name);
    } else {
      fs.writeFileSync(file, png);
      console.log(`✓ assets/images/${name}`);
    }
  }
  if (stale.length) {
    console.error(`✗ out of date, run node scripts/make-icons.js: ${stale.join(', ')}`);
    process.exit(1);
  }
}
