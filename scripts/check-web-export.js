#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const { parseEnv } = require('../src/env.ts');

const SECRET_KEY = /sb_secret_[A-Za-z0-9_-]+/;
const ANTHROPIC = /sk-ant-[A-Za-z0-9_-]+|api\.anthropic\.com/;
const SCANNED = new Set(['.html', '.js', '.json', '.map', '.css']);
const GLASS_STYLE = /backdrop-filter\s*:|backdropFilter\s*:\s*['"`]|\bblur\(\s*\d/;
const PRIVATE_KEY = /-----BEGIN [A-Z ]*PRIVATE KEY-----|VAPID_PRIVATE_KEY|APNS_PRIVATE_KEY/;
const SERVICE_WORKER = 'sw.js';
const SERVICE_WORKER_EVENTS = ['push', 'notificationclick'];
const VAPID_PUBLIC_KEY_BYTES = 65;
const UNCOMPRESSED_POINT = 0x04;

function vapidKeyProblem(key) {
  if (!/^[A-Za-z0-9_-]+$/.test(key)) return 'EXPO_PUBLIC_VAPID_PUBLIC_KEY is not base64url';
  const bytes = Buffer.from(key, 'base64url');
  if (bytes.length !== VAPID_PUBLIC_KEY_BYTES || bytes[0] !== UNCOMPRESSED_POINT) {
    return 'EXPO_PUBLIC_VAPID_PUBLIC_KEY is not a VAPID public key (65-byte P-256 point); never bundle the private key';
  }
  return null;
}

function checkServiceWorker(dir) {
  const file = path.join(dir, SERVICE_WORKER);
  if (!fs.existsSync(file)) return [`${SERVICE_WORKER} is missing (public/${SERVICE_WORKER} was not copied)`];
  const text = fs.readFileSync(file, 'utf8');
  return SERVICE_WORKER_EVENTS.filter((event) => !text.includes(`'${event}'`) && !text.includes(`"${event}"`)).map(
    (event) => `${SERVICE_WORKER} does not handle the ${event} event`,
  );
}

function* files(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full);
    else yield full;
  }
}

function checkBuildEnv(env) {
  const problems = [];
  try {
    parseEnv(env);
  } catch (error) {
    problems.push(error.message);
  }
  const key = env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (key && !key.startsWith('sb_publishable_')) {
    problems.push('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not a publishable key (sb_publishable_...)');
  }
  const vapid = env.EXPO_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const vapidProblem = vapid ? vapidKeyProblem(vapid) : null;
  if (vapidProblem) problems.push(vapidProblem);
  return problems;
}

function checkWebExport(dir) {
  const problems = [];
  if (!fs.existsSync(path.join(dir, 'index.html'))) problems.push('index.html is missing');
  if (fs.existsSync(path.join(dir, '404.html'))) problems.push('404.html turns off the Cloudflare Pages SPA fallback');
  if (fs.existsSync(path.join(dir, '_redirects'))) {
    const rules = fs.readFileSync(path.join(dir, '_redirects'), 'utf8');
    if (/index\.html\s+200/.test(rules)) problems.push('_redirects rewrites to index.html; rely on the SPA fallback instead');
  }
  if (!fs.existsSync(path.join(dir, '_headers'))) problems.push('_headers is missing (public/_headers was not copied)');
  if (fs.existsSync(dir)) problems.push(...checkServiceWorker(dir));
  if (fs.existsSync(dir)) {
    for (const file of files(dir)) {
      if (!SCANNED.has(path.extname(file))) continue;
      const text = fs.readFileSync(file, 'utf8');
      if (SECRET_KEY.test(text)) problems.push(`${path.relative(dir, file)} contains a Supabase secret key`);
      if (ANTHROPIC.test(text)) problems.push(`${path.relative(dir, file)} contains an Anthropic API key or host`);
      if (PRIVATE_KEY.test(text)) problems.push(`${path.relative(dir, file)} contains a private key or its variable name`);
      if (GLASS_STYLE.test(text)) problems.push(`${path.relative(dir, file)} contains a blur or backdrop-filter style; web surfaces are flat`);
    }
  }
  return problems;
}

module.exports = { checkBuildEnv, checkWebExport };

if (require.main === module) {
  const dir = path.resolve(process.argv[2] ?? 'dist');
  require('@expo/env').loadProjectEnv(process.cwd(), { mode: 'production', silent: true });
  const problems = [...checkBuildEnv(process.env), ...checkWebExport(dir)];
  for (const p of problems) console.error(`✗ ${p}`);
  if (problems.length) process.exit(1);
  console.log(`✓ ${path.relative(process.cwd(), dir) || dir} is ready for Cloudflare Pages`);
}
