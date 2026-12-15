import { execFileSync } from 'node:child_process';
import path from 'node:path';

import tsParser from '@typescript-eslint/parser';
import { Linter } from 'eslint';

const noComments = jest.requireActual('../../eslint-rules/no-comments.js');
const config: { files?: string[]; rules?: Linter.RulesRecord }[] = jest.requireActual('../../eslint.config.js');

function lint(code: string, filename = 'Example.tsx') {
  const messages = new Linter().verify(
    code,
    [
      {
        files: ['**/*.{js,ts,tsx}'],
        languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { local: { rules: { 'no-comments': noComments } } },
        rules: { 'local/no-comments': 'error' },
      },
    ],
    filename,
  );
  return messages.filter((m) => m.ruleId === 'local/no-comments').length;
}

describe('no comments in code', () => {
  it('is on for every JS and TS file in the flat config', () => {
    const block = config.find((c) => c.rules?.['local/no-comments']);
    expect(block?.rules?.['local/no-comments']).toBe('error');
    expect(block?.files).toEqual(['**/*.{js,jsx,mjs,cjs,ts,tsx}']);
  });

  it.each([
    '// says what the code does\nconst a = 1;',
    'const a = 1; // trailing note',
    '/* block */ const a = 1;',
    '/**\n * JSDoc\n */\nexport function f() {}',
    'export const C = () => <div>{/* JSX comment */}</div>;',
    '// TODO: later\nconst a = 1;',
    '// eslint-disable-next-line\nconst a = 1;',
  ])('rejects %j', (code) => {
    expect(lint(code)).toBeGreaterThan(0);
  });

  it.each([
    '// eslint-disable-next-line no-console\nconsole.log(1);',
    'const a = 1; // eslint-disable-line no-unused-vars',
    '// @ts-expect-error untyped prop\nconst a: number = "x";',
    '/// <reference types="node" />\nconst a = 1;',
    '/** @jest-environment node */\nconst a = 1;',
    "const url = 'https://example.com/a#b'; const s = '-- not sql';",
    'export const C = () => <a href="https://example.com">// not a comment</a>;',
  ])('allows %j', (code) => {
    expect(lint(code)).toBe(0);
  });

  it('allows a shebang', () => {
    expect(lint('#!/usr/bin/env node\nconst a = 1;', 'script.js')).toBe(0);
  });
});

describe('lint coverage', () => {
  it('lints every tracked JS and TS file, so CI sees the same files as this rule', () => {
    const root = path.resolve(__dirname, '../..');
    const tracked: string[] = execFileSync('git', ['ls-files', '*.js', '*.jsx', '*.mjs', '*.cjs', '*.ts', '*.tsx'], {
      cwd: root,
      encoding: 'utf8',
    })
      .split('\n')
      .filter(Boolean);
    const script: string = jest.requireActual('../../package.json').scripts.lint;
    const targets = script.replace(/^expo lint\s*/, '').split(/\s+/).filter(Boolean);
    const unlinted = tracked.filter((file) => !targets.some((target) => file === target || file.startsWith(`${target}/`)));
    expect(unlinted).toEqual([]);
  });
});
