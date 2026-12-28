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
    useLayoutEffect() {},
    useSyncExternalStore(_subscribe, getSnapshot) { return getSnapshot(); },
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
    if (specifier === 'react-dom') return { createPortal: (child, target) => react.createElement('portal', { target }, child) };
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives') {
      return new Proxy({
        Button: props => react.createElement('button', props, props.icon, props.children),
        Tooltip: props => props.children,
        Toast: props => react.createElement('toast', props),
      }, { get: (target, name) => target[name] ?? (() => react.createElement('svg', { name })) });
    }
    throw new Error(`unexpected client require: ${specifier}`);
  });
  return { definition, plugin, react };
}

const themeColors = {
  '--dsw-static-amber-100': [254, 245, 231],
  '--dsw-static-amber-500': [245, 158, 11],
  '--dsw-static-amber-600': [221, 134, 41],
  '--dsw-static-red-400': [242, 90, 90],
  '--dsw-static-green-500': [34, 197, 94],
  '--dsw-static-blue-500': [59, 130, 246],
  '--dsw-static-violet-400': [167, 139, 250],
  '--dsw-static-neutral-400': [162, 164, 166],
};

function mix(first, second, percent) {
  return first.map((value, index) => (value * (100 - percent) + second[index] * percent) / 100);
}

function paperAccent(css) {
  const tokens = [...css.matchAll(/var\((--dsw-static-[\w-]+)\)/g)].map(([, name]) => themeColors[name]);
  assert.ok(tokens.length && tokens.every(Boolean), css);
  return tokens.length === 1 ? tokens[0] : mix(tokens[0], tokens[1], +css.match(/(\d+)%\)$/)[1]);
}

function relativeLuminance(channels) {
  const linear = channels.map(value => value / 255).map(channel =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground, background) {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function elements(node) {
  if (node == null || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(elements);
  if (typeof node.type === 'function') return elements(node.type(node.props));
  return [node, ...elements(node.props?.children)];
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
        assert.ok(['main', 'sidebar.panellist', 'shell.overlay'].includes(owner));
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
  for (const language of ['zh', 'en']) {
    const config = JSON.parse(await readFile(resolve(root, 'locale', language + '.json'), 'utf8'));
    assert.equal(config.meta.title, dictionaries[language]['panel.label']);
  }
  for (const key of zhKeys) {
    assert.equal(typeof dictionaries.zh[key], 'string', key);
    assert.ok(dictionaries.zh[key].length > 0, key);
    assert.ok(dictionaries.en[key].length > 0, key);
    const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
    assert.deepEqual(placeholders(dictionaries.zh[key]), placeholders(dictionaries.en[key]), key);
  }

  assert.deepEqual(
    registrations.map(entry => entry.options.name).sort(),
    ['main', 'shell.overlay', 'sidebar.panellist'],
  );
  assert.equal(registrations.some(entry => entry.options.name === 'sidebar.footer.action'), false);
  const main = registrations.find(entry => entry.options.name === 'main');
  const overlay = registrations.find(entry => entry.options.name === 'shell.overlay');
  assert.equal(overlay.options.id, 'notepaper.toast');
  assert.equal(overlay.component({ t: key => dictionaries.zh[key] }), null);
  plugin.__test.toastSource.report('toast.deleted', 'success');
  const toast = elements(overlay.component({ t: key => dictionaries.zh[key] }))[0];
  assert.equal(toast.props.text, '便签已删除');
  toast.props.onDone();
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

test('all seven paper colors meet text and swatch contrast in both DSH palettes', async () => {
  const { plugin } = await loadPlugin();
  const { COLOR_ORDER, PAPER, zh, en } = plugin.__test;
  const client = await readFile(resolve(root, 'client.js'), 'utf8');
  const fill = +client.match(/--np-paper-fill: color-mix\(in srgb, var\(--dsw-alias-settings-card-fill\), var\(--np-accent\) (\d+)%\)/)[1];
  const edge = +client.match(/--np-paper-edge: color-mix\(in srgb, var\(--np-paper-ink\), var\(--np-accent\) (\d+)%\)/)[1];
  const pressStrength = +client.match(/np-note:active[^\n]+var\(--dsw-alias-interactive-bg-active\) (\d+)%/)[1] / 100;
  assert.deepEqual(COLOR_ORDER, ['yellow', 'peach', 'rose', 'mint', 'sky', 'lavender', 'cream']);
  for (const [surface, primary, secondary, active] of [
    [[255, 255, 255], [15, 17, 21], [97, 102, 107], [38, 49, 72]],
    [[44, 44, 46], [249, 250, 251], [207, 211, 214], [255, 255, 255]],
  ]) {
    for (const name of COLOR_ORDER) {
      const base = mix(surface, paperAccent(PAPER[name]), fill);
      const marker = mix(primary, paperAccent(PAPER[name]), edge);
      const pressed = mix(base, active, (surface[0] === 255 ? 10 : 14) * pressStrength);
      assert.ok(contrastRatio(primary, base) >= 4.5, name + ' primary');
      assert.ok(contrastRatio(secondary, base) >= 4.5, name + ' secondary');
      assert.ok(contrastRatio(marker, base) >= 3, name + ' marker');
      assert.ok(contrastRatio(secondary, pressed) >= 4.5, name + ' pressed secondary');
      assert.ok(zh['color.' + name] && en['color.' + name]);
    }
  }
});

test('search and color filters expose selected state and retain labeled keyboard controls', async () => {
  const { plugin } = await loadPlugin();
  const { Toolbar, en } = plugin.__test;
  const label = key => en[key];
  let picked = null;
  let search = null;
  let focused = false;
  const tree = elements(Toolbar({
    t: label, query: 'abc', colorFilter: 'mint', total: 4, shown: 1,
    searchRef: { current: { focus() { focused = true; } } },
    onQueryChange(value) { search = value; }, onColorFilter(value) { picked = value; },
  }));
  const filters = tree.filter(node => node.type === 'button' && node.props['aria-label']);
  const mint = filters.find(button => button.props['aria-label'] === 'Mint');
  assert.equal(mint.props['aria-pressed'], true);
  assert.ok(elements(mint.props.children).some(node => node.props.name === 'IconCheckOutlineRegular'));
  assert.equal(filters.find(button => button.props['aria-label'] === 'Rose').props['aria-pressed'], false);
  mint.props.onClick();
  assert.equal(picked, 'all');
  filters.find(button => button.props['aria-label'] === 'Clear search').props.onClick();
  assert.equal(search, '');
  assert.ok(focused);
});

test('a note with long content remains a single named button and opens the same note', async () => {
  const { plugin } = await loadPlugin();
  const { NoteCard, en } = plugin.__test;
  let opened;
  const note = {
    title: 'a-very-long-word-'.repeat(10), body: 'long-content-'.repeat(1538),
    color: 'sky', updatedAt: '2026-12-24T01:00:00.000Z', pinned: true, saved: false,
  };
  const card = NoteCard({ note, t: key => en[key], onOpen: value => { opened = value; } });
  assert.equal(card.type, 'button');
  assert.equal(card.props['aria-label'], 'Open note: ' + note.title);
  assert.equal(elements(card).filter(node => node.type === 'button').length, 1);
  card.props.onClick();
  assert.equal(opened, note);
});

test('background isolation preserves prior shell state and excludes the modal portal', async () => {
  const { plugin } = await loadPlugin();
  const makeElement = (tagName, inert, ariaHidden) => ({
    tagName, inert, ariaHidden,
    getAttribute() { return this.ariaHidden; },
    setAttribute(_name, value) { this.ariaHidden = value; },
    removeAttribute() { this.ariaHidden = null; },
  });
  const app = makeElement('DIV', false, null);
  const hidden = makeElement('DIV', true, 'false');
  const style = makeElement('STYLE', false, null);
  const layer = makeElement('DIV', false, null);
  layer.ownerDocument = { body: { children: [app, hidden, style, layer] } };
  const restore = plugin.__test.isolateBackground(layer);
  assert.equal(app.inert, true);
  assert.equal(app.ariaHidden, 'true');
  assert.equal(hidden.ariaHidden, 'true');
  assert.equal(style.inert, false);
  assert.equal(layer.inert, false);
  restore();
  assert.equal(app.inert, false);
  assert.equal(app.ariaHidden, null);
  assert.equal(hidden.inert, true);
  assert.equal(hidden.ariaHidden, 'false');
});

test('toast source handles settled notices independently and older timers cannot clear newer notices', async () => {
  const { plugin } = await loadPlugin();
  const source = plugin.__test.createToastSource();
  const events = [];
  const dispose = source.subscribe(() => events.push(source.getSnapshot()?.key));
  source.report('toast.saveFailed', 'error');
  const first = source.getSnapshot();
  source.report('toast.deleted', 'success');
  const second = source.getSnapshot();
  source.dismiss(first);
  assert.equal(source.getSnapshot(), second);
  source.dismiss(second);
  assert.equal(source.getSnapshot(), null);
  dispose();
  source.report('toast.deleted', 'success');
  assert.deepEqual(events, ['toast.saveFailed', 'toast.deleted', undefined]);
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

  assert.equal(errorText({ code: 'network', message: 'offline' }, zh), '无法连接 DSH 服务');
  assert.equal(errorText({ code: 'unknown-code', message: 'specific detail' }, zh), 'specific detail');
  assert.equal(errorText({ code: 'unknown-code' }, zh), '请求失败');
  assert.equal(errorText(null, zh), '请求失败');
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
    'bg-base', 'bg-layer-1', 'bg-layer-2', 'bg-mask-1', 'bg-skeleton',
    'border-l3', 'border-l4', 'button-ghost-active-fill', 'button-primary-fill',
    'interactive-bg-active', 'interactive-bg-hover', 'interactive-bg-hover-danger',
    'label-primary', 'label-primary-foreground', 'label-secondary',
    'scrollbar-bg-l2', 'scrollbar-hover-l2', 'settings-card-fill', 'settings-card-stroke',
    'state-business-primary', 'state-error-primary', 'state-idle-primary', 'state-success-primary', 'state-warn-primary',
  ].map(name => '--dsw-alias-' + name));
  const usedAliases = new Set([...client.matchAll(/var\((--dsw-alias-[a-z0-9-]+)/g)].map(match => match[1]));
  assert.deepEqual([...usedAliases].sort(), [...officialAliases].sort());
  for (const retired of ['--dsw-alias-bg-layer1', '--dsw-alias-bg-layer2', '--dsw-alias-success', '--dsw-alias-warning', '--dsw-alias-danger']) {
    assert.equal(client.includes(retired), false, `client.js still references retired token ${retired}`);
  }
  // Non-alias host variables still defined by DSH 0.4.0-rc.1 (ui-theme elevation, ui-layout frame).
  for (const token of ['--dsw-elevation-prominent', '--dsh-frame-top-clearance', '--dsh-frame-overlay-top', '--dsw-focus-ring-width']) {
    assert.ok(client.includes(`var(${token}`), `client.js should read ${token}`);
  }
  const css = client.split('const CSS_TEXT = `')[1].split('`;')[0];
  assert.doesNotMatch(css, /#[\da-f]{3,8}\b|rgba?\(/i);
  for (const [, radius] of css.matchAll(/border-radius:\s*([^;]+);/g)) {
    assert.match(radius, /^var\(--dsw-radius-(xs|sm|md|lg|xl|panel)\)$|^50%$/);
  }
  assert.match(css, /50%; corner-shape: round/);
  assert.doesNotMatch(css, /font-weight:\s*[6-9]00|Notion Sans|::-webkit-scrollbar/);
  assert.match(client, /createPortal\(h\('div', \{[^\n]+np-modalRoot[\s\S]+?\), document.body\);/);
  assert.match(css, /\.np-editorScroll\s*\{[^}]+overflow: auto;[^}]+--dsh-scrollbar-track-margin:/);
});
