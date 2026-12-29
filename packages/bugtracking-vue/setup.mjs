#!/usr/bin/env node
/* eslint-disable no-console */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

const PACKAGE = '@ciplnew/bugtracking-vue';
const IMPORT_LINE = `import BugTrack from '${PACKAGE}';`;
const DEFAULT_URL = 'https://appradar.colanapps.in/api/v1/ingest';
const ENTRY_CANDIDATES = ['src/main.ts', 'src/main.js'];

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

function findEntryFile() {
  const indexHtml = path.join(cwd, 'index.html');
  if (fs.existsSync(indexHtml)) {
    const match = fs
      .readFileSync(indexHtml, 'utf8')
      .match(/<script[^>]*type=["']module["'][^>]*src=["']\/?([^"']+)["']/i);
    if (match && fs.existsSync(path.join(cwd, match[1]))) {
      return match[1];
    }
  }
  return ENTRY_CANDIDATES.find(candidate => fs.existsSync(path.join(cwd, candidate)));
}

function detectEnvPrefix(pkg) {
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (deps['@vue/cli-service']) {
    return 'VUE_APP_';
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

function addImport(source, newline) {
  const lines = source.split(/\r?\n/);
  const lastImportStart = lines.findLastIndex(line => /^import[\s{'"*]/.test(line));
  if (lastImportStart === -1) {
    return `${IMPORT_LINE}${newline}${source}`;
  }
  let lastImportEnd = lastImportStart;
  while (lastImportEnd < lines.length - 1 && !/['"];?\s*$/.test(lines[lastImportEnd])) {
    lastImportEnd++;
  }
  const usesSemicolons = /;\s*$/.test(lines[lastImportEnd]);
  lines.splice(lastImportEnd + 1, 0, usesSemicolons ? IMPORT_LINE : IMPORT_LINE.replace(/;$/, ''));
  return lines.join(newline);
}

function setUpEntry(entry) {
  const entryPath = path.join(cwd, entry);
  const source = fs.readFileSync(entryPath, 'utf8');
  if (source.includes(PACKAGE)) {
    console.log(`✔ ${entry} already loads BugTrack`);
    return true;
  }
  const mountIndex = source.indexOf('.mount(');
  if (mountIndex === -1) {
    console.log(`⚠ Could not find \`.mount(...)\` in ${entry}. Add BugTrack yourself:`);
    console.log(`\n    ${IMPORT_LINE}\n    app.use(BugTrack);   // before app.mount(...)\n`);
    return false;
  }
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const withPlugin = `${source.slice(0, mountIndex)}.use(BugTrack)${source.slice(mountIndex)}`;
  fs.writeFileSync(entryPath, addImport(withPlugin, newline));
  console.log(`✔ Added BugTrack to ${entry}`);
  return true;
}

function setEnvValue(content, name, value) {
  return content.replace(new RegExp(`^(\\s*${name}\\s*=).*$`, 'm'), (_, start) => `${start}${value}`);
}

// Fills settings that are present but empty, and overwrites ones passed explicitly with --url, --key or --environment.
function writeEnv(envPath, envFile, envContent, existing, prefix, wanted) {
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
}
async function main() {
  const command = args.find(arg => !arg.startsWith('--'));
  if (command && command !== 'setup') {
    fail(`Unknown command "${command}". Usage: npx ${PACKAGE} setup [--key <project token>]`);
  }

  const pkg = readJson(path.join(cwd, 'package.json'));
  if (!pkg) {
    fail('No package.json found. Run this command in the root folder of your Vue project.');
  }

  console.log('\nSetting up BugTrack (AppRadar)...\n');

  const entry = argValue('entry') || findEntryFile();
  if (!entry) {
    fail(
      `Could not find your app's entry file (looked for ${ENTRY_CANDIDATES.join(', ')}).\n` +
        `  Run again with --entry <file>, for example: npx ${PACKAGE} setup --entry src/main.ts`,
    );
  }
  setUpEntry(entry);

  const prefix = detectEnvPrefix(pkg);
  const envPath = path.join(cwd, '.env');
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

  writeEnv(envPath, '.env', envContent, existing, prefix, wanted);

  console.log('\nBugTrack is set up. Restart your dev server to start reporting errors to AppRadar.');
  if (!wanted.BUGTRACK_KEY) {
    console.log(`\n⚠ ${prefix}BUGTRACK_KEY is empty. Add your project token from AppRadar to .env, then restart.`);
  }
  console.log('');
}

await main();
