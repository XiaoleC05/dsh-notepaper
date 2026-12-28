import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = file => readFile(resolve(root, file), 'utf8');

test('manifest and bundle metadata point at the right files', async () => {
  const manifest = JSON.parse(await read('package.json'));
  assert.equal(manifest.name, 'dsh-notepaper');
  assert.equal(manifest.version, '0.2.0');
  assert.equal(manifest.type, 'module');
  assert.equal(manifest.main, './index.js');
  assert.equal(manifest.license, 'MIT');
  assert.equal(manifest.icon, 'icon.svg');
  assert.equal(manifest.repository.url, 'git+https://github.com/XiaoleC05/dsh-notepaper.git');
  assert.equal(manifest.dsh.manifestVersion, 1);
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(manifest.dsh.client.platform, 'web');
  assert.equal(manifest.dsh.client.immediately, true);
  assert.deepEqual(manifest.dsh.client.inject, [
    '@deepseek-ai/dsh-client-ui-layout',
    '@deepseek-ai/dsh-client-ui-sidebar',
  ]);
  assert.equal(manifest.engines.node, '>=22');
  assert.equal(manifest.engines.dsh, '^0.4.0-rc.1');
  assert.equal(manifest.exports['.'], './index.js');
  assert.equal(manifest.exports['./client'], './client.js');
  assert.equal(manifest.exports['./icon'], './icon.svg');
  assert.equal(manifest.dependencies, undefined);
  for (const file of ['index.js', 'client.js', 'cordis.patch.yml', 'src/host', 'locale/*.json', 'icon.svg', 'README.md', 'CHANGELOG.md', 'LICENSE']) {
    assert.ok(manifest.files.includes(file), file);
  }
});

test('client loader id matches the package and bundle patch', async () => {
  const manifest = JSON.parse(await read('package.json'));
  const client = await read('client.js');
  const loader = client.match(/window\.__ModuleLoader__\.load\(\{\s*id:\s*'([^']+)'/);
  assert.ok(loader, 'client has a module loader id');
  assert.equal(loader[1], manifest.name);
  const patch = await read('cordis.patch.yml');
  assert.match(patch, /- insert:/);
  assert.match(patch, /id:\s*notepaper/);
  assert.match(patch, /name:\s*'dsh-notepaper'/);
});

test('locale metadata, icon and documentation exist', async () => {
  for (const language of ['zh', 'en']) {
    const metadata = JSON.parse(await read(`locale/${language}.json`));
    assert.ok(metadata.meta.title.length > 0);
    assert.ok(metadata.meta.description.length > 30);
  }
  const icon = await read('icon.svg');
  assert.match(icon, /^<svg[^>]*width="36"[^>]*height="36"[^>]*viewBox="0 0 36 36"/);
  assert.doesNotMatch(icon, /<script|<style|<foreignObject|<image/i);
  for (const file of [
    'README.md',
    'CHANGELOG.md',
    'LICENSE',
    'docs/DESIGN.md',
    'scripts/check-syntax.mjs',
    'src/host/store.js',
    'src/host/http.js',
    'test/store.test.js',
    'test/http.test.js',
    'test/client.test.js',
    'test/manifest.test.js',
  ]) {
    const content = await read(file);
    assert.ok(content.length > 0, file);
  }
});

test('docs and manifest agree on the DSH 0.4.0-rc.1 baseline', async () => {
  const manifest = JSON.parse(await read('package.json'));
  const readme = await read('README.md');
  const changelog = await read('CHANGELOG.md');
  assert.equal(manifest.engines.dsh, '^0.4.0-rc.1');
  assert.ok(readme.includes('%5E0.4.0--rc.1-0a1530'), 'README DSH badge reflects ^0.4.0-rc.1');
  assert.ok(readme.includes('`^0.4.0-rc.1`'), 'README states the compatible engine range');
  assert.ok(readme.includes('0.4.0-rc.1'), 'README states the tested DSH baseline');
  assert.ok(readme.includes('未验证'), 'README discloses what was not verified');
  assert.ok(readme.includes('v0.1.1'), 'README points DSH 0.3.x users at v0.1.1');
  assert.ok(changelog.includes(`## [${manifest.version}]`), 'CHANGELOG has an entry for the current version');
  assert.ok(changelog.includes('^0.4.0-rc.1'), 'CHANGELOG records the engine range');
  for (const historical of ['## [0.1.1]', '## [0.1.0]', '0.4.0-alpha.2']) {
    assert.ok(changelog.includes(historical), `CHANGELOG keeps the ${historical} record`);
  }
});
