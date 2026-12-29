#!/usr/bin/env node
/* eslint-disable no-console */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

const PACKAGE = '@ciplnew/bugtracking-angular';
const DEFAULT_URL = 'https://appradar.colanapps.in/api/v1/ingest';
const PROVIDER_FILES = ['src/app/app.config.ts', 'src/app/app.module.ts', 'src/main.ts'];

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

async function ask(question) {
  if (!process.stdin.isTTY) {
    return '';
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer.trim();
}

function newlineOf(source) {
  return source.includes('\r\n') ? '\r\n' : '\n';
}

// Inserts `lines` after the last import statement.
function insertAfterImports(source, lines) {
  const newline = newlineOf(source);
  const sourceLines = source.split(/\r?\n/);
  const lastImportStart = sourceLines.findLastIndex(line => /^import[\s{'"*]/.test(line));
  let lastImportEnd = lastImportStart;
  if (lastImportStart !== -1) {
    while (lastImportEnd < sourceLines.length - 1 && !/['"];?\s*$/.test(sourceLines[lastImportEnd])) {
      lastImportEnd++;
    }
  }
  sourceLines.splice(lastImportEnd + 1, 0, ...lines);
  return sourceLines.join(newline);
}

function addInit(mainFile, options) {
  const mainPath = path.join(cwd, mainFile);
  const source = fs.readFileSync(mainPath, 'utf8');
  if (source.includes(PACKAGE)) {
    console.log(`✔ ${mainFile} already loads BugTrack`);
    return;
  }
  const quote = value => `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const lines = [
    `import { init } from '${PACKAGE}';`,
    '',
    'init({',
    '  enabled: true,',
    `  url: ${quote(options.url)},`,
    `  key: ${quote(options.key)},`,
    ...(options.environment ? [`  environment: ${quote(options.environment)},`] : []),
    '});',
  ];
  fs.writeFileSync(mainPath, insertAfterImports(source, lines));
  console.log(`✔ Added BugTrack init() to ${mainFile}`);
}

function addProviders() {
  for (const file of PROVIDER_FILES) {
    const filePath = path.join(cwd, file);
    if (!fs.existsSync(filePath)) {
      continue;
    }
    let source = fs.readFileSync(filePath, 'utf8');
    if (source.includes('provideBugTrack(')) {
      console.log(`✔ ${file} already has provideBugTrack()`);
      return true;
    }
    if (/providers\s*:\s*\[/.test(source)) {
      source = source.replace(/providers\s*:\s*\[(\r?\n)?([ \t]*)/, (match, lineBreak, indent) =>
        lineBreak ? `${match}provideBugTrack(),${lineBreak}${indent}` : `${match}provideBugTrack(), `,
      );
    } else if (file.endsWith('app.module.ts') && /@NgModule\(\s*\{/.test(source)) {
      source = source.replace(
        /@NgModule\(\s*\{/,
        match => `${match}${newlineOf(source)}  providers: [provideBugTrack()],`,
      );
    } else {
      continue;
    }
    const importLine = `import { provideBugTrack } from '${PACKAGE}';`;
    source =
      file === 'src/main.ts' && source.includes(`from '${PACKAGE}'`)
        ? source.replace(`import { init } from '${PACKAGE}';`, `import { init, provideBugTrack } from '${PACKAGE}';`)
        : insertAfterImports(source, [importLine]);
    fs.writeFileSync(filePath, source);
    console.log(`✔ Added provideBugTrack() to ${file}`);
    return true;
  }
  return false;
}

async function main() {
  const command = args.find(arg => !arg.startsWith('--'));
  if (command && command !== 'setup') {
    fail(`Unknown command "${command}". Usage: npx ${PACKAGE} setup [--key <project token>]`);
  }

  if (!fs.existsSync(path.join(cwd, 'angular.json'))) {
    fail('No angular.json found. Run this command in the root folder of your Angular project.');
  }

  const mainFile = argValue('main') || 'src/main.ts';
  if (!fs.existsSync(path.join(cwd, mainFile))) {
    fail(`Could not find ${mainFile}. Run again with --main <file>.`);
  }

  console.log('\nSetting up BugTrack (AppRadar)...\n');

  let key = argValue('key');
  if (!key) {
    key = await ask('Project token from AppRadar (btk_...), or press Enter to fill it in later: ');
  }

  addInit(mainFile, { url: argValue('url') || DEFAULT_URL, key: key || '', environment: argValue('environment') });

  if (!addProviders()) {
    console.log('⚠ Could not find your app providers. Add BugTrack to them yourself:');
    console.log(`\n    import { provideBugTrack } from '${PACKAGE}';\n    providers: [provideBugTrack(), ...]\n`);
  }

  console.log('\nBugTrack is set up. Restart `ng serve` to start reporting errors to AppRadar.');
  if (!key) {
    console.log(`\n⚠ The project token is empty. Add it as \`key\` in the init() call in ${mainFile}, then restart.`);
  }
  console.log('');
}

await main();
