import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const roots = [join(__dirname, '..'), join(__dirname, '../../motion')];

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === '__tests__') return [];
    const path = join(dir, entry.name);
    return entry.isDirectory() ? sources(path) : /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

const files = roots.flatMap(sources);
const webFiles = files.filter((f) => !/\.ios\.tsx?$/.test(f) && !files.includes(f.replace(/\.tsx?$/, '.web.tsx')) && !files.includes(f.replace(/\.tsx?$/, '.web.ts')));

describe('Agent and motion platform rules', () => {
  it('finds the sources', () => {
    expect(webFiles.length).toBeGreaterThan(20);
  });

  it.each(webFiles.map((f) => [f.split('/src/')[1], f]))('%s has no glass, blur or SF Symbols', (_, file) => {
    const text = readFileSync(file, 'utf8');
    expect(text).not.toMatch(/expo-glass-effect|GlassSurface|GlassButton/);
    expect(text).not.toMatch(/backdropFilter|blur\(/);
    expect(text).not.toMatch(/expo-symbols|sf-symbols/);
  });

  it('has no em dashes', () => {
    for (const file of files) expect(readFileSync(file, 'utf8')).not.toContain('\u2014');
  });
});
