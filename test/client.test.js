import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

function makeReact() {
  return {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      return {
        type,
        props: {
          ...(props || {}),
          children: children.length === 0 ? undefined : children.length === 1 ? children[0] : children,
        },
      };
    },
    useState(initial) {
      return [typeof initial === 'function' ? initial() : initial, () => {}];
    },
    useEffect() {},
    useRef(initial) {
      return { current: initial };
    },
    useMemo(factory) {
      return factory();
    },
  };
}

async function loadPlugin() {
  let definition;
  globalThis.window = {
    __ModuleLoader__: {
      load(value) {
        definition = value;
      },
    },
  };
  try {
    await import(pathToFileURL(resolve(root, 'client.js')).href + `?client-test=${Date.now()}-${Math.random()}`);
  } finally {
    delete globalThis.window;
  }
  assert.ok(definition, 'the bundle calls window.__ModuleLoader__.load');
  const react = makeReact();
  const plugin = definition.factory(specifier => {
    if (specifier === 'react') return react;
    throw new Error(`unexpected client require: ${specifier}`);
  });
  return { definition, plugin, react };
}

function relativeLuminance(hex) {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map(index => Number.parseInt(value.slice(index, index + 2), 16) / 255);
  const linear = channels.map(channel =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground, background) {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

test('registers the main panel and a visible sidebar entry with localized copy', async () => {
  const { definition, plugin } = await loadPlugin();
  assert.equal(definition.id, 'dsh-notepaper');
  assert.deepEqual(plugin.inject, ['slots', 'locale']);
  assert.equal(typeof plugin.apply, 'function');
  assert.equal(plugin.__test.PANEL_ID, 'notepaper');

  let dictionaries;
  let currentLocale = 'zh';
  const registrations = [];
  const effects = [];
  const ctx = {
    effect(fn, label) {
      const dispose = fn();
      effects.push({ label, dispose });
      return dispose;
    },
    locale: {
      register(namespace, dicts) {
        assert.equal(namespace, plugin.__test.NS);
        dictionaries = dicts;
        return () => {};
      },
      bind(namespace) {
        assert.equal(namespace, plugin.__test.NS);
        return key => (currentLocale === 'zh' ? dictionaries.zh[key] : dictionaries.en[key]) ?? key;
      },
    },
    slots: {
      inject(owner, callback) {
        assert.ok(owner === 'main' || owner === 'sidebar.panellist');
        return callback();
      },
      register(options, component) {
        registrations.push({ options, component });
        return () => {};
      },
    },
  };
  plugin.apply(ctx);

  assert.ok(dictionaries && dictionaries.zh && dictionaries.en, 'registers zh and en dictionaries');
  assert.equal(effects.some(effect => effect.label === 'notepaper: dictionaries'), true);
  const zhKeys = Object.keys(dictionaries.zh).sort();
  const enKeys = Object.keys(dictionaries.en).sort();
  assert.deepEqual(zhKeys, enKeys);
  for (const key of zhKeys) {
    assert.equal(typeof dictionaries.zh[key], 'string', key);
    assert.ok(dictionaries.zh[key].length > 0, key);
    assert.ok(dictionaries.en[key].length > 0, key);
    const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
    assert.deepEqual(placeholders(dictionaries.zh[key]), placeholders(dictionaries.en[key]), key);
  }

  assert.deepEqual(
    registrations.map(entry => entry.options.name).sort(),
    ['main', 'sidebar.panellist'],
  );
  assert.equal(registrations.some(entry => entry.options.name === 'sidebar.footer.action'), false);
  const main = registrations.find(entry => entry.options.name === 'main');
  const sidebar = registrations.find(entry => entry.options.name === 'sidebar.panellist');
  assert.equal(main.options.key, 'notepaper');
  assert.equal(main.options.locale, plugin.__test.NS);
  assert.equal(typeof main.component, 'function');
  assert.equal(sidebar.options.id, 'notepaper');
  assert.equal(sidebar.options.order, 2);
  assert.equal(sidebar.options.locale, plugin.__test.NS);
  assert.equal(sidebar.component, plugin.__test.NotepaperPanelIcon);
  assert.equal(typeof sidebar.options.label, 'function');
  assert.equal(sidebar.options.label(), '便签');
  currentLocale = 'en';
  assert.equal(sidebar.options.label(), 'Notepaper');

  const icon = plugin.__test.NotepaperPanelIcon({ size: 20, active: true });
  assert.equal(icon.type, 'svg');
  assert.equal(icon.props.width, 20);
  assert.equal(icon.props.height, 20);
  assert.equal(icon.props['aria-hidden'], true);
  assert.equal(icon.props.strokeWidth, 1.95);
  assert.equal(icon.props.children.length, 4);
});

test('paper palette stays readable and all colors are labeled', async () => {
  const { plugin } = await loadPlugin();
  const testApi = plugin.__test;
  assert.deepEqual(testApi.COLOR_ORDER, ['yellow', 'peach', 'rose', 'mint', 'sky', 'lavender', 'cream']);
  for (const color of testApi.COLOR_ORDER) {
    const paper = testApi.PAPER[color];
    assert.ok(paper, color);
    assert.match(paper.fill, /^#[0-9A-F]{6}$/i);
    assert.match(paper.edge, /^#[0-9A-F]{6}$/i);
    assert.ok(contrastRatio(paper.ink, paper.fill) >= 7, `${color} ink contrast`);
    assert.ok(contrastRatio(paper.muted, paper.fill) >= 4.5, `${color} muted contrast`);
    assert.ok(testApi.zh[`color.${color}`]);
    assert.ok(testApi.en[`color.${color}`]);
  }
});

test('sorts pinned and recently updated notes without mutating input', async () => {
  const { plugin } = await loadPlugin();
  const { sortNotes } = plugin.__test;
  const notes = [
    { id: 'older', title: 'Older', pinned: false, updatedAt: '2026-12-24T01:00:00.000Z' },
    { id: 'pinned', title: 'Pinned', pinned: true, updatedAt: '2026-12-23T01:00:00.000Z' },
    { id: 'newer', title: 'Newer', pinned: false, updatedAt: '2026-12-24T02:00:00.000Z' },
    { id: 'pinned-newer', title: 'Pinned newer', pinned: true, updatedAt: '2026-12-23T05:00:00.000Z' },
  ];
  const sorted = sortNotes(notes);
  assert.deepEqual(sorted.map(note => note.id), ['pinned-newer', 'pinned', 'newer', 'older']);
  assert.deepEqual(notes.map(note => note.id), ['older', 'pinned', 'newer', 'pinned-newer']);
});

test('filters by title, body and color, with case-insensitive search', async () => {
  const { plugin } = await loadPlugin();
  const { filterNotes, visibleNotes } = plugin.__test;
  const notes = [
    { id: 'a', title: 'Plan the week', body: 'Ship the Notion-style notes', color: 'yellow', pinned: false, updatedAt: '2026-12-24T01:00:00.000Z' },
    { id: 'b', title: '买菜', body: '牛奶、鸡蛋', color: 'mint', pinned: true, updatedAt: '2026-12-23T01:00:00.000Z' },
    { id: 'c', title: 'Read later', body: 'Design systems', color: 'sky', pinned: false, updatedAt: '2026-12-24T02:00:00.000Z' },
  ];
  assert.deepEqual(filterNotes(notes, 'SHIP', 'all').map(note => note.id), ['a']);
  assert.deepEqual(filterNotes(notes, '牛奶', 'all').map(note => note.id), ['b']);
  assert.deepEqual(filterNotes(notes, '', 'sky').map(note => note.id), ['c']);
  assert.deepEqual(filterNotes(notes, 'notion', 'mint').map(note => note.id), []);
  assert.deepEqual(filterNotes(notes, '   ', 'all').map(note => note.id), ['a', 'b', 'c']);
  assert.deepEqual(visibleNotes(notes, '', 'all').map(note => note.id), ['b', 'c', 'a']);
});

test('formats relative times and save states in both languages', async () => {
  const { plugin } = await loadPlugin();
  const { formatRelativeTime, saveStateMeta } = plugin.__test;
  const zh = key => plugin.__test.zh[key] ?? key;
  const en = key => plugin.__test.en[key] ?? key;
  const now = Date.UTC(2026, 11, 24, 12, 0, 0);

  assert.equal(formatRelativeTime(new Date(now - 30 * 1000).toISOString(), zh, now), '刚刚');
  assert.equal(formatRelativeTime(new Date(now - 5 * 60 * 1000).toISOString(), zh, now), '5 分钟前');
  assert.equal(formatRelativeTime(new Date(now - 3 * 60 * 60 * 1000).toISOString(), zh, now), '3 小时前');
  assert.equal(formatRelativeTime(new Date(now - 30 * 60 * 60 * 1000).toISOString(), zh, now), '昨天');
  assert.equal(formatRelativeTime(new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(), zh, now), '3 天前');
  assert.equal(formatRelativeTime('not a date', zh, now), '未知时间');
  assert.equal(formatRelativeTime(new Date(now - 5 * 60 * 1000).toISOString(), en, now), '5 min ago');
  assert.equal(formatRelativeTime(new Date(now - 30 * 60 * 60 * 1000).toISOString(), en, now), 'yesterday');

  assert.deepEqual(saveStateMeta({ saved: false, isNew: true }, 'idle', zh), { key: 'idle', label: '新便签' });
  assert.deepEqual(saveStateMeta({ saved: false, isNew: false }, 'idle', zh), { key: 'unsaved', label: '未保存' });
  assert.deepEqual(saveStateMeta({ saved: true, isNew: false }, 'idle', zh), { key: 'saved', label: '已保存' });
  assert.deepEqual(saveStateMeta({ saved: true }, 'saved', zh), { key: 'saved', label: '已保存' });
  assert.deepEqual(saveStateMeta({ saved: true }, 'dirty', zh), { key: 'dirty', label: '有未保存更改' });
  assert.deepEqual(saveStateMeta({ saved: true }, 'saving', zh), { key: 'saving', label: '保存中…' });
  assert.deepEqual(saveStateMeta({ saved: true }, 'error', zh), { key: 'error', label: '保存失败' });
});

test('normalizes server notes and localizes API errors', async () => {
  const { plugin } = await loadPlugin();
  const { normalizeServerNote, errorText, tr } = plugin.__test;
  const zh = key => plugin.__test.zh[key] ?? key;

  assert.equal(normalizeServerNote(null), null);
  assert.equal(normalizeServerNote({}), null);
  const note = normalizeServerNote({ id: 'n1', title: 42, body: 'body', color: 'neon', pinned: 1 });
  assert.equal(note.id, 'n1');
  assert.equal(note.title, '');
  assert.equal(note.body, 'body');
  assert.equal(note.color, 'yellow');
  assert.equal(note.pinned, false);
  assert.equal(note.saved, true);
  assert.equal(note.isNew, false);
  assert.equal(typeof note.createdAt, 'string');
  assert.equal(normalizeServerNote({ id: 'n2', color: '__proto__' }).color, 'yellow');

  assert.equal(errorText({ code: 'network', message: 'offline' }, zh), '无法连接 DSH 服务。');
  assert.equal(errorText({ code: 'unknown-code', message: 'specific detail' }, zh), 'specific detail');
  assert.equal(errorText({ code: 'unknown-code' }, zh), '请求失败。');
  assert.equal(errorText(null, zh), '请求失败。');
  assert.equal(tr('显示 {shown} / {total}', { shown: 2, total: 5 }), '显示 2 / 5');
  assert.equal(tr('{missing} {present}', { present: 'ok' }), '{missing} ok');
});

test('only discards blank, default-colored, unpinned new drafts', async () => {
  const { plugin } = await loadPlugin();
  const { isBlankNewDraft } = plugin.__test;
  const base = {
    isNew: true,
    title: '',
    body: '',
    color: 'yellow',
    pinned: false,
  };
  assert.equal(isBlankNewDraft(base), true);
  assert.equal(isBlankNewDraft({ ...base, title: '   ' }), true);
  assert.equal(isBlankNewDraft({ ...base, isNew: false }), false);
  assert.equal(isBlankNewDraft({ ...base, title: 'Hi' }), false);
  assert.equal(isBlankNewDraft({ ...base, body: 'Body' }), false);
  assert.equal(isBlankNewDraft({ ...base, color: 'rose' }), false);
  assert.equal(isBlankNewDraft({ ...base, pinned: true }), false);
});

test('uses only theme tokens defined by DSH 0.4.0-rc.1 and drops retired aliases', async () => {
  const client = await readFile(resolve(root, 'client.js'), 'utf8');
  // --dsw-alias-* tokens defined in DSH 0.4.0-rc.1 ui-theme/src/styles/design-platform.css.
  const officialAliases = new Set([
    '--dsw-alias-bg-base',
    '--dsw-alias-bg-layer-1',
    '--dsw-alias-bg-layer-2',
    '--dsw-alias-bg-mask-1',
    '--dsw-alias-border-l1',
    '--dsw-alias-border-l2',
    '--dsw-alias-brand-primary',
    '--dsw-alias-interactive-bg-hover',
    '--dsw-alias-label-primary',
    '--dsw-alias-label-secondary',
    '--dsw-alias-label-tertiary',
    '--dsw-alias-state-business-primary',
    '--dsw-alias-state-error-primary',
    '--dsw-alias-toast-bg',
    '--dsw-alias-toast-label',
  ]);
  const usedAliases = new Set([...client.matchAll(/var\((--dsw-alias-[a-z0-9-]+)/g)].map(match => match[1]));
  assert.deepEqual([...usedAliases].sort(), [...officialAliases].sort());
  for (const retired of ['--dsw-alias-bg-layer1', '--dsw-alias-bg-layer2', '--dsw-alias-success', '--dsw-alias-warning', '--dsw-alias-danger']) {
    assert.equal(client.includes(retired), false, `client.js still references retired token ${retired}`);
  }
  // Non-alias host variables still defined by DSH 0.4.0-rc.1 (ui-theme elevation, ui-layout frame).
  for (const token of ['--dsw-elevation-prominent', '--dsh-frame-top-clearance', '--dsh-frame-overlay-top']) {
    assert.ok(client.includes(`var(${token}`), `client.js should read ${token}`);
  }
});
