#!/usr/bin/env node
/* eslint-disable no-console */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

const PACKAGE = '@ciplnew/bugtracking-nextjs';
const DEFAULT_URL = 'https://appradar.colanapps.in/api/v1/ingest';
const NEXT_CONFIG_FILES = ['next.config.ts', 'next.config.mjs', 'next.config.js', 'next.config.cjs'];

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

function exists(...segments) {
  return fs.existsSync(path.join(cwd, ...segments));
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

function findExisting(dir, baseName, extensions) {
  return extensions.map(ext => path.join(dir, `${baseName}.${ext}`)).find(file => exists(file));
}

function createFile(relativePath, contents, { baseName, dir, extensions, snippet }) {
  const existing = findExisting(dir, baseName, extensions);
  if (existing) {
    if (fs.readFileSync(path.join(cwd, existing), 'utf8').includes(PACKAGE)) {
      console.log(`✔ ${existing} already loads BugTrack`);
    } else {
      console.log(`⚠ ${existing} already exists. Add BugTrack to it yourself:\n\n${snippet.replace(/^/gm, '    ')}\n`);
    }
    return;
  }
  fs.writeFileSync(path.join(cwd, relativePath), contents);
  console.log(`✔ Created ${relativePath}`);
}

function insertAfterImports(source, line) {
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = source.split(/\r?\n/);
  const lastImportStart = lines.findLastIndex(entry => /^import[\s{'"*]/.test(entry));
  let lastImportEnd = lastImportStart;
  if (lastImportStart !== -1) {
    while (lastImportEnd < lines.length - 1 && !/['"];?\s*$/.test(lines[lastImportEnd])) {
      lastImportEnd++;
    }
  }
  const usesSemicolons = lastImportStart === -1 || /;\s*$/.test(lines[lastImportEnd]);
  lines.splice(lastImportEnd + 1, 0, usesSemicolons ? line : line.replace(/;$/, ''));
  return lines.join(newline);
}

function wrapNextConfig() {
  const configFile = NEXT_CONFIG_FILES.find(file => exists(file));
  if (!configFile) {
    fs.writeFileSync(
      path.join(cwd, 'next.config.mjs'),
      `import { withBugTrackConfig } from '${PACKAGE}/config';\n\nconst nextConfig = {};\n\nexport default withBugTrackConfig(nextConfig);\n`,
    );
    console.log('✔ Created next.config.mjs');
    return;
  }

  const configPath = path.join(cwd, configFile);
  const source = fs.readFileSync(configPath, 'utf8');
  if (source.includes(`${PACKAGE}/config`)) {
    console.log(`✔ ${configFile} already uses withBugTrackConfig`);
    return;
  }

  // Only a single-line export of a variable or call is rewritten; anything else is left to the user.
  const esmExport = source.match(/^export default\s+([A-Za-z_$][\w$.]*(?:\([^\n]*\))?);?[^\S\r\n]*$/m);
  const cjsExport = source.match(/^module\.exports\s*=\s*([A-Za-z_$][\w$.]*(?:\([^\n]*\))?);?[^\S\r\n]*$/m);
  let updated;
  if (esmExport) {
    const semicolon = esmExport[0].includes(';') ? ';' : '';
    updated = insertAfterImports(
      source.replace(esmExport[0], `export default withBugTrackConfig(${esmExport[1]})${semicolon}`),
      `import { withBugTrackConfig } from '${PACKAGE}/config';`,
    );
  } else if (cjsExport) {
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    const semicolon = cjsExport[0].includes(';') ? ';' : '';
    updated = `const { withBugTrackConfig } = require('${PACKAGE}/config')${semicolon}${newline}${source.replace(
      cjsExport[0],
      `module.exports = withBugTrackConfig(${cjsExport[1]})${semicolon}`,
    )}`;
  }

  if (!updated) {
    console.log(`⚠ Could not update ${configFile}. Wrap the config you export with withBugTrackConfig yourself:`);
    console.log(
      `\n    import { withBugTrackConfig } from '${PACKAGE}/config';\n    export default withBugTrackConfig(nextConfig);\n`,
    );
    return;
  }
  fs.writeFileSync(configPath, updated);
  console.log(`✔ Wrapped the config in ${configFile} with withBugTrackConfig`);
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
    fail('No package.json found. Run this command in the root folder of your Next.js project.');
  }
  if (!{ ...pkg.dependencies, ...pkg.devDependencies }.next) {
    fail('`next` is not in package.json. Run this command in the root folder of your Next.js project.');
  }

  console.log('\nSetting up BugTrack (AppRadar)...\n');

  const typescript = exists('tsconfig.json');
  const ext = typescript ? 'ts' : 'js';
  const srcDir = exists('src', 'app') || exists('src', 'pages') ? 'src' : '';
  const appDir = exists(srcDir, 'app') ? path.join(srcDir, 'app') : undefined;

  const clientContents = `import { captureRouterTransitionStart, init } from '${PACKAGE}';\n\ninit();\n\nexport const onRouterTransitionStart = captureRouterTransitionStart;\n`;
  createFile(path.join(srcDir, `instrumentation-client.${ext}`), clientContents, {
    baseName: 'instrumentation-client',
    dir: srcDir,
    extensions: ['ts', 'js'],
    snippet: clientContents,
  });

  const serverContents = `import { captureRequestError, init } from '${PACKAGE}';\n\nexport function register() {\n  init();\n}\n\nexport const onRequestError = captureRequestError;\n`;
  createFile(path.join(srcDir, `instrumentation.${ext}`), serverContents, {
    baseName: 'instrumentation',
    dir: srcDir,
    extensions: ['ts', 'js'],
    snippet: serverContents,
  });

  if (appDir) {
    const props = typescript ? '{ error }: { error: Error & { digest?: string } }' : '{ error }';
    const globalErrorContents = `'use client';

import { captureException } from '${PACKAGE}';
import NextError from 'next/error';
import { useEffect } from 'react';

export default function GlobalError(${props}) {
  useEffect(() => {
    captureException(error);
  }, [error]);

  return (
    <html>
      <body>
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
`;
    createFile(path.join(appDir, `global-error.${typescript ? 'tsx' : 'jsx'}`), globalErrorContents, {
      baseName: 'global-error',
      dir: appDir,
      extensions: ['tsx', 'jsx', 'ts', 'js'],
      snippet: `import { captureException } from '${PACKAGE}';\n\n// in GlobalError:\nuseEffect(() => {\n  captureException(error);\n}, [error]);`,
    });
  }

  wrapNextConfig();

  const envPath = path.join(cwd, '.env.local');
  const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const existing = parseEnv(envContent);
  const prefix = 'NEXT_PUBLIC_';

  let key = argValue('key') || existing.NEXT_PUBLIC_BUGTRACK_KEY;
  if (!key) {
    key = await ask('Project token from AppRadar (btk_...), or press Enter to fill it in later: ');
  }

  const wanted = {
    BUGTRACK_ENABLED: 'true',
    BUGTRACK_URL: argValue('url') || DEFAULT_URL,
    BUGTRACK_KEY: key || '',
    ...(argValue('environment') && { BUGTRACK_ENVIRONMENT: argValue('environment') }),
  };

  writeEnv(envPath, '.env.local', envContent, existing, prefix, wanted);

  console.log('\nBugTrack is set up. Restart `next dev` to start reporting errors to AppRadar.');
  if (!key && !existing.NEXT_PUBLIC_BUGTRACK_KEY) {
    console.log(
      '\n⚠ NEXT_PUBLIC_BUGTRACK_KEY is empty. Add your project token from AppRadar to .env.local, then restart.',
    );
  }
  console.log('');
}

await main();
