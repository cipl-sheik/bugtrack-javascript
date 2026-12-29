#!/usr/bin/env node
/* eslint-disable no-console */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

const IMPORT_LINE = 'import "@ciplnew/bugtracking-react/auto";';
const DEFAULT_URL = 'https://appradar.colanapps.in/api/v1/ingest';
const ENTRY_CANDIDATES = [
  'src/main.tsx',
  'src/main.jsx',
  'src/main.ts',
  'src/main.js',
  'src/index.tsx',
  'src/index.jsx',
  'src/index.ts',
  'src/index.js',
];
const FRONTEND_DIRS = ['.', 'client', 'frontend', 'web'];
const VITE_CONFIGS = ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs', 'vite.config.cjs'];

const cwd = process.cwd();
const args = process.argv.slice(2);

function argValue(name) {
  const inline = args.find(arg => arg.startsWith(`--${name}=`));
  if (inline) {
    return inline.slice(name.length + 3);
  }
  const index = args.indexOf(`--${name}`);
  return index !== -1 ? args[index + 1] : undefined;
}

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

function toPosix(file) {
  return file.split(path.sep).join('/');
}

function readViteConfig() {
  const file = VITE_CONFIGS.find(name => fs.existsSync(path.join(cwd, name)));
  return file ? fs.readFileSync(path.join(cwd, file), 'utf8') : '';
}

// Understands `'client'`, `path.resolve(__dirname, 'client')` and `path.resolve(import.meta.dirname, 'client')`.
function viteDirOption(config, option) {
  const match = config.match(
    new RegExp(
      `\\b${option}\\s*:\\s*(?:["'\`]([^"'\`]+)["'\`]|path\\.(?:resolve|join)\\(\\s*(?:__dirname|import\\.meta\\.dirname)\\s*(?:,\\s*["'\`]([^"'\`]*)["'\`])?\\s*\\))`,
    ),
  );
  if (!match) {
    return undefined;
  }
  return match[1] !== undefined
    ? { dir: path.normalize(match[1]), fromConfigDir: false }
    : { dir: path.normalize(match[2] || '.'), fromConfigDir: true };
}

function findEntryInDir(dir) {
  const indexHtml = path.join(cwd, dir, 'index.html');
  if (fs.existsSync(indexHtml)) {
    const match = fs
      .readFileSync(indexHtml, 'utf8')
      .match(/<script[^>]*type=["']module["'][^>]*src=["']\/?([^"']+)["']/i);
    if (match && fs.existsSync(path.join(cwd, dir, match[1]))) {
      return toPosix(path.join(dir, match[1]));
    }
  }
  const candidate = ENTRY_CANDIDATES.find(file => fs.existsSync(path.join(cwd, dir, file)));
  return candidate && toPosix(path.join(dir, candidate));
}

function findEntryFile(viteRoot) {
  for (const dir of new Set([viteRoot, ...FRONTEND_DIRS])) {
    const entry = findEntryInDir(dir);
    if (entry) {
      return entry;
    }
  }
  return undefined;
}

// Vite reads `.env` from `envDir`, which defaults to its `root`, not from the folder with package.json.
function findEnvDir(viteConfig, viteRoot) {
  const envDir = viteDirOption(viteConfig, 'envDir');
  if (envDir) {
    return envDir.fromConfigDir ? envDir.dir : path.join(viteRoot, envDir.dir);
  }
  return viteRoot;
}

function setEnvValue(content, name, value) {
  return content.replace(new RegExp(`^(\\s*${name}\\s*=).*$`, 'm'), (_, start) => `${start}${value}`);
}

function detectEnvPrefix(pkg) {
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (deps['react-scripts']) {
    return 'REACT_APP_';
  }
  return 'VITE_';
}

function parseEnv(content) {
  const values = {};
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (match) {
      values[match[1]] = match[2].trim();
    }
  }
  return values;
}

async function ask(question) {
  if (!process.stdin.isTTY) {
    return '';
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer.trim();
}

async function main() {
  const command = args.find(arg => !arg.startsWith('--'));
  if (command && command !== 'setup') {
    fail(`Unknown command "${command}". Usage: npx @ciplnew/bugtracking-react setup [--key <project token>]`);
  }

  const pkg = readJson(path.join(cwd, 'package.json'));
  if (!pkg) {
    fail('No package.json found. Run this command in the root folder of your React project.');
  }

  console.log('\nSetting up BugTrack (AppRadar)...\n');

  const prefix = detectEnvPrefix(pkg);
  const viteConfig = prefix === 'VITE_' ? readViteConfig() : '';
  const viteRoot = viteDirOption(viteConfig, 'root')?.dir ?? '.';

  const entry = argValue('entry') || findEntryFile(viteRoot);
  if (!entry) {
    fail(
      `Could not find your app's entry file (looked for index.html and ${ENTRY_CANDIDATES.join(', ')} ` +
        `in ${[...new Set([viteRoot, ...FRONTEND_DIRS])].map(dir => (dir === '.' ? './' : `${toPosix(dir)}/`)).join(', ')}).\n` +
        `  Run again with --entry <file>, for example: npx @ciplnew/bugtracking-react setup --entry client/src/main.tsx`,
    );
  }
  const entryPath = path.join(cwd, entry);
  const source = fs.readFileSync(entryPath, 'utf8');
  if (source.includes('@ciplnew/bugtracking-react/auto')) {
    console.log(`✔ ${entry} already loads BugTrack`);
  } else {
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    fs.writeFileSync(entryPath, `${IMPORT_LINE}${newline}${source}`);
    console.log(`✔ Added BugTrack to ${entry}`);
  }

  const envFile = toPosix(path.join(viteConfig ? findEnvDir(viteConfig, viteRoot) : '.', '.env'));
  const envPath = path.join(cwd, envFile);
  const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const existing = parseEnv(envContent);
  const read = name => existing[`${prefix}${name}`] || existing[name];

  let key = argValue('key') || read('BUGTRACK_KEY');
  if (!key) {
    key = await ask('Project token from AppRadar (btk_...), or press Enter to fill it in later: ');
  }

  const wanted = {
    BUGTRACK_ENABLED: read('BUGTRACK_ENABLED') || 'true',
    BUGTRACK_URL: argValue('url') || read('BUGTRACK_URL') || DEFAULT_URL,
    BUGTRACK_KEY: key || '',
    BUGTRACK_ENVIRONMENT: argValue('environment') || read('BUGTRACK_ENVIRONMENT') || 'development',
  };

  const explicit = {
    BUGTRACK_URL: argValue('url'),
    BUGTRACK_KEY: argValue('key'),
    BUGTRACK_ENVIRONMENT: argValue('environment'),
  };
  const changed = Object.entries(wanted).filter(([name, value]) => {
    const current = existing[`${prefix}${name}`];
    return current !== undefined && value && current !== value && (current === '' || explicit[name]);
  });
  const missing = Object.entries(wanted).filter(([name]) => existing[`${prefix}${name}`] === undefined);

  let content = envContent;
  for (const [name, value] of changed) {
    content = setEnvValue(content, `${prefix}${name}`, value);
  }
  if (missing.length) {
    const newline = content.includes('\r\n') ? '\r\n' : '\n';
    const separator = content && !content.endsWith('\n') ? newline : '';
    const block = ['# BugTrack (AppRadar)', ...missing.map(([name, value]) => `${prefix}${name}=${value}`)].join(
      newline,
    );
    content = `${content}${separator}${content ? newline : ''}${block}${newline}`;
  }

  if (content !== envContent) {
    fs.mkdirSync(path.dirname(envPath), { recursive: true });
    fs.writeFileSync(envPath, content);
  }
  if (changed.length) {
    console.log(`✔ Set ${changed.map(([name]) => prefix + name).join(', ')} in ${envFile}`);
  }
  if (missing.length) {
    console.log(`✔ Added ${missing.map(([name]) => prefix + name).join(', ')} to ${envFile}`);
  }
  if (!changed.length && !missing.length) {
    console.log(`✔ ${envFile} already has the BugTrack settings`);
  }

  console.log('\nBugTrack is set up. Restart your dev server to start reporting errors to AppRadar.');
  if (!wanted.BUGTRACK_KEY) {
    console.log(
      `\n⚠ ${prefix}BUGTRACK_KEY is empty. Add your project token from AppRadar to ${envFile}, then restart.`,
    );
  }
  console.log('');
}

await main();
