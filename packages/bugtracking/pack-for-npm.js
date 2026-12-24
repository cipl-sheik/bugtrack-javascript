'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = __dirname;
const packagePath = path.join(root, 'package.json');
const original = fs.readFileSync(packagePath, 'utf8');
const pkg = JSON.parse(original);

const versioned = {
  '@bugtrack/bundler-plugins': '../bundler-plugins/package.json',
  '@bugtrack/conventions': '../conventions/package.json',
  '@bugtrack/core': '../core/package.json',
  '@bugtrack/node': '../node/package.json',
  '@bugtrack/opentelemetry': '../opentelemetry/package.json',
  '@bugtrack/server-runtime-injection': '../server-runtime-injection/package.json',
  '@bugtrack/server-utils': '../server-utils/package.json',
  bugtrack: '../cli/package.json',
};

try {
  for (const [name, relative] of Object.entries(versioned)) {
    const depPkg = JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
    pkg.dependencies[name] = depPkg.version;
  }

  fs.writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);

  const packed = spawnSync('npm', ['pack'], {
    cwd: root,
    stdio: 'inherit',
    shell: true,
  });

  if (packed.status !== 0) {
    process.exit(packed.status || 1);
  }
} finally {
  fs.writeFileSync(packagePath, original);
}
