#!/usr/bin/env node
// Syntax-check every JavaScript file and parse every JSON file in the repo.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['.git', 'node_modules', 'coverage', '.local', '.tmp']);
const JS_EXTENSIONS = new Set(['.js', '.mjs', '.cjs']);

function walk(directory, files = []) {
  for (const name of readdirSync(directory)) {
    if (SKIP.has(name)) continue;
    const full = join(directory, name);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      walk(full, files);
    } else {
      files.push(full);
    }
  }
  return files;
}

const files = walk(root);
const jsFiles = files.filter(file => JS_EXTENSIONS.has(file.slice(file.lastIndexOf('.'))));
const jsonFiles = files.filter(file => file.endsWith('.json'));
let failures = 0;

for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    failures += 1;
    process.stderr.write(`syntax error: ${relative(root, file)}\n${error.stderr || error.message}\n`);
  }
}

for (const file of jsonFiles) {
  try {
    JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    failures += 1;
    process.stderr.write(`invalid JSON: ${relative(root, file)}\n${error.message}\n`);
  }
}

if (failures > 0) {
  process.stderr.write(`${failures} file(s) failed validation\n`);
  process.exit(1);
}
process.stdout.write(`checked ${jsFiles.length} JavaScript file(s) and ${jsonFiles.length} JSON file(s)\n`);
