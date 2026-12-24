window.__ModuleLoader__.load({
  id: 'dsh-notepaper',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useMemo } = React;

    const NS = 'notepaper';
    const PANEL_ID = 'notepaper';
    const API_BASE = '/notepaper/api';
    const AUTOSAVE_MS = 650;
    const TITLE_MAX = 160;
    const BODY_MAX = 20000;
    const COLOR_ORDER = ['yellow', 'peach', 'rose', 'mint', 'sky', 'lavender', 'cream'];

    // Notion-inspired paper tints: always carry dark ink so notes stay legible on
    // both the light and dark DSH canvases.
    const PAPER = {
      yellow: { fill: '#FEF7D6', edge: '#EBCB56', ink: '#37352F', muted: '#6B6656' },
      peach: { fill: '#FFE8D4', edge: '#E9AE79', ink: '#37352F', muted: '#6B5A4B' },
      rose: { fill: '#FDE0EC', edge: '#EE9ABF', ink: '#37352F', muted: '#6B5560' },
      mint: { fill: '#D9F3E1', edge: '#86C99B', ink: '#37352F', muted: '#53675A' },
      sky: { fill: '#DCECFA', edge: '#8EBEE6', ink: '#37352F', muted: '#536372' },
      lavender: { fill: '#E6E0F5', edge: '#AC9AE0', ink: '#37352F', muted: '#5D556B' },
      cream: { fill: '#F8F5E8', edge: '#D8C8A3', ink: '#37352F', muted: '#6B6454' },
    };

    const zh = {
      'panel.label': '便签',
      'page.eyebrow': '桌面便签',
      'page.title': '把想法，贴在这里。',
      'page.subtitle': '随手记下灵感、待办和片段，便签自动保存在本机 DSH 数据目录。',
      'page.new': '新建便签',
      'page.heroMeta': '自动保存 · 仅存本机',
      'toolbar.searchLabel': '搜索便签',
      'toolbar.searchPlaceholder': '搜索标题或内容…',
      'toolbar.clearSearch': '清除搜索',
      'toolbar.filterLabel': '按颜色筛选',
      'toolbar.all': '全部',
      'toolbar.count': '显示 {shown} / {total}',
      'color.yellow': '明黄',
      'color.peach': '蜜桃',
      'color.rose': '玫瑰',
      'color.mint': '薄荷',
      'color.sky': '天空',
      'color.lavender': '薰衣草',
      'color.cream': '奶油',
      'state.loading': '正在读取便签…',
      'state.loadErrorTitle': '无法读取便签',
      'state.loadErrorBody': '请确认 dsh-notepaper 已启用，然后重试。',
      'state.retry': '重试',
      'empty.title': '桌面还是空的',
      'empty.body': '写下第一张便签。它会自动保存在本机，下次打开仍在。',
      'empty.cta': '写下第一张',
      'empty.filterTitle': '没有匹配的便签',
      'empty.filterBody': '试试别的关键词，或清除颜色筛选。',
      'empty.clear': '清除筛选',
      'note.untitled': '未命名便签',
      'note.emptyBody': '写点什么…',
      'note.pinned': '置顶',
      'note.unsaved': '未保存',
      'note.open': '打开',
      'note.openLabel': '打开便签：{title}',
      'note.listLabel': '便签列表',
      'time.justNow': '刚刚',
      'time.minutesAgo': '{n} 分钟前',
      'time.hoursAgo': '{n} 小时前',
      'time.yesterday': '昨天',
      'time.daysAgo': '{n} 天前',
      'time.unknown': '未知时间',
      'editor.dialogLabel': '编辑便签',
      'editor.titlePlaceholder': '便签标题',
      'editor.bodyPlaceholder': '写点什么…',
      'editor.titleLabel': '标题',
      'editor.bodyLabel': '正文',
      'editor.pin': '置顶',
      'editor.unpin': '取消置顶',
      'editor.colorLabel': '便签颜色',
      'editor.close': '关闭',
      'editor.done': '完成',
      'editor.delete': '删除',
      'editor.deleteConfirmTitle': '删除这张便签？',
      'editor.deleteConfirmBody': '删除后无法恢复。',
      'editor.cancel': '取消',
      'editor.confirmDelete': '确认删除',
      'editor.saved': '已保存',
      'editor.new': '新便签',
      'editor.dirty': '有未保存更改',
      'editor.saving': '保存中…',
      'editor.saveError': '保存失败',
      'editor.retry': '重试',
      'editor.unsaved': '未保存',
      'toast.dismiss': '关闭通知',
      'toast.deleted': '便签已删除',
      'toast.deleteFailed': '删除失败：{message}',
      'toast.saveFailed': '便签保存失败',
      'error.forbidden': '仅工作区所有者可以使用便签。',
      'error.network': '无法连接 DSH 服务。',
      'error.note_limit': '便签数量已达上限。',
      'error.invalid_note': '便签内容无效。',
      'error.too_large': '便签内容过长。',
      'error.unsupported_file': '请求格式不正确。',
      'error.method_not_allowed': '请求方式不被支持。',
      'error.not_found': '找不到便签接口。',
      'error.internal_error': '服务器内部错误。',
      'error.invalid_request': '请求无效。',
      'error.invalid_response': 'DSH 返回了无法识别的内容。',
      'error.request_failed': '请求失败。',
      'error.fallback': '请求失败。',
    };

    const en = {
      'panel.label': 'Notepaper',
      'page.eyebrow': 'Desk notes',
      'page.title': 'Pin your thoughts here.',
      'page.subtitle': 'Capture ideas, to-dos, and fragments. Notes save automatically in the local DSH data directory.',
      'page.new': 'New note',
      'page.heroMeta': 'Autosaved · stored locally',
      'toolbar.searchLabel': 'Search notes',
      'toolbar.searchPlaceholder': 'Search titles and content…',
      'toolbar.clearSearch': 'Clear search',
      'toolbar.filterLabel': 'Filter by color',
      'toolbar.all': 'All',
      'toolbar.count': 'Showing {shown} / {total}',
      'color.yellow': 'Yellow',
      'color.peach': 'Peach',
      'color.rose': 'Rose',
      'color.mint': 'Mint',
      'color.sky': 'Sky',
      'color.lavender': 'Lavender',
      'color.cream': 'Cream',
      'state.loading': 'Loading notes…',
      'state.loadErrorTitle': 'Couldn’t load notes',
      'state.loadErrorBody': 'Make sure dsh-notepaper is enabled, then try again.',
      'state.retry': 'Try again',
      'empty.title': 'Your desk is clear',
      'empty.body': 'Write your first note. It saves automatically on this machine and will be waiting next time.',
      'empty.cta': 'Write the first note',
      'empty.filterTitle': 'No notes match',
      'empty.filterBody': 'Try another search, or clear the color filter.',
      'empty.clear': 'Clear filters',
      'note.untitled': 'Untitled note',
      'note.emptyBody': 'Add something…',
      'note.pinned': 'Pinned',
      'note.unsaved': 'Not saved',
      'note.open': 'Open',
      'note.openLabel': 'Open note: {title}',
      'note.listLabel': 'Notes',
      'time.justNow': 'just now',
      'time.minutesAgo': '{n} min ago',
      'time.hoursAgo': '{n} hr ago',
      'time.yesterday': 'yesterday',
      'time.daysAgo': '{n} days ago',
      'time.unknown': 'unknown time',
      'editor.dialogLabel': 'Edit note',
      'editor.titlePlaceholder': 'Note title',
      'editor.bodyPlaceholder': 'Write something…',
      'editor.titleLabel': 'Title',
      'editor.bodyLabel': 'Note body',
      'editor.pin': 'Pin',
      'editor.unpin': 'Unpin',
      'editor.colorLabel': 'Note color',
      'editor.close': 'Close',
      'editor.done': 'Done',
      'editor.delete': 'Delete',
      'editor.deleteConfirmTitle': 'Delete this note?',
      'editor.deleteConfirmBody': 'This can’t be undone.',
      'editor.cancel': 'Cancel',
      'editor.confirmDelete': 'Delete note',
      'editor.saved': 'Saved',
      'editor.new': 'New note',
      'editor.dirty': 'Unsaved changes',
      'editor.saving': 'Saving…',
      'editor.saveError': 'Couldn’t save',
      'editor.retry': 'Retry',
      'editor.unsaved': 'Not saved',
      'toast.dismiss': 'Dismiss notification',
      'toast.deleted': 'Note deleted',
      'toast.deleteFailed': 'Couldn’t delete: {message}',
      'toast.saveFailed': 'Couldn’t save the note',
      'error.forbidden': 'Only the workspace owner can use Notepaper.',
      'error.network': 'Couldn’t reach the DSH service.',
      'error.note_limit': 'The note limit has been reached.',
      'error.invalid_note': 'The note content is invalid.',
      'error.too_large': 'The note is too large.',
      'error.unsupported_file': 'The request type is not supported.',
      'error.method_not_allowed': 'This method is not allowed.',
      'error.not_found': 'The Notepaper API was not found.',
      'error.internal_error': 'Internal server error.',
      'error.invalid_request': 'The request was invalid.',
      'error.invalid_response': 'DSH returned an unexpected response.',
      'error.request_failed': 'Request failed.',
      'error.fallback': 'Request failed.',
    };

    function tr(template, params) {
      return String(template).replace(/\{(\w+)\}/g, (match, key) => {
        if (params === null || params === undefined || !Object.prototype.hasOwnProperty.call(params, key)) return match;
        return String(params[key]);
      });
    }

    class ApiError extends Error {
      constructor(code, message, status = 0) {
        super(message);
        this.name = 'ApiError';
        this.code = code;
        this.status = status;
      }
    }

    function errorText(error, t) {
      const code = error && typeof error.code === 'string' ? error.code : 'fallback';
      const key = `error.${code}`;
      const translated = t(key);
      if (translated && translated !== key) return translated;
      return error && typeof error.message === 'string' && error.message !== '' ? error.message : t('error.fallback');
    }

    async function request(path, init = {}) {
      const headers = Object.assign(
        init.body === undefined ? {} : { 'Content-Type': 'application/json' },
        init.headers || {},
      );
      let response;
      try {
        response = await fetch(API_BASE + path, {
          method: init.method || 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          ...init,
          headers,
        });
      } catch {
        throw new ApiError('network', 'Could not reach the DSH service', 0);
      }
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        /* a non-JSON error body is reported below */
      }
      if (!response.ok || payload === null || payload.ok !== true) {
        throw new ApiError(
          payload && payload.error && typeof payload.error.code === 'string'
            ? payload.error.code
            : response.status === 404
              ? 'not_found'
              : 'request_failed',
          payload && payload.error && typeof payload.error.message === 'string'
            ? payload.error.message
            : `HTTP ${response.status}`,
          response.status,
        );
      }
      return payload;
    }

    function createId() {
      try {
        if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
          return globalThis.crypto.randomUUID();
        }
      } catch {
        /* fall through to the timestamp id */
      }
      return `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    }

    function makeLocalNote() {
      const now = new Date().toISOString();
      return {
        id: createId(),
        title: '',
        body: '',
        color: 'yellow',
        pinned: false,
        createdAt: now,
        updatedAt: now,
        saved: false,
        isNew: true,
      };
    }

    function normalizeServerNote(value) {
      if (value === null || typeof value !== 'object' || typeof value.id !== 'string' || value.id === '') return null;
      const now = new Date().toISOString();
      return {
        id: value.id,
        title: typeof value.title === 'string' ? value.title : '',
        body: typeof value.body === 'string' ? value.body : '',
        color: Object.prototype.hasOwnProperty.call(PAPER, value.color) ? value.color : 'yellow',
        pinned: value.pinned === true,
        createdAt: typeof value.createdAt === 'string' ? value.createdAt : now,
        updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : now,
        saved: true,
        isNew: false,
      };
    }

    const DRAFT_CACHE_KEY = 'notepaper:unsaved:v1';
    let writeTail = Promise.resolve();

    function enqueueWrite(work) {
      const result = writeTail.then(work);
      writeTail = result.then(
        () => undefined,
        () => undefined,
      );
      return result;
    }

    function waitForWrites() {
      return writeTail;
    }

    function normalizeCachedNote(value) {
      const base = normalizeServerNote(value);
      if (!base) return null;
      return { ...base, saved: false, isNew: value.isNew === true };
    }

    function loadDraftCache() {
      const cache = new Map();
      try {
        const storage = globalThis.localStorage;
        const raw = storage && typeof storage.getItem === 'function' ? storage.getItem(DRAFT_CACHE_KEY) : null;
        if (!raw) return cache;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return cache;
        for (const entry of parsed.slice(0, 1000)) {
          const note = normalizeCachedNote(entry);
          if (note) cache.set(note.id, note);
        }
      } catch {
        /* localStorage can be unavailable; the in-memory cache is still used */
      }
      return cache;
    }

    const draftCache = loadDraftCache();

    function persistDraftCache() {
      try {
        const storage = globalThis.localStorage;
        if (!storage) return;
        if (draftCache.size === 0) storage.removeItem(DRAFT_CACHE_KEY);
        else storage.setItem(DRAFT_CACHE_KEY, JSON.stringify([...draftCache.values()]));
      } catch {
        /* quota or disabled storage must never break editing */
      }
    }

    function rememberDraft(note) {
      draftCache.set(note.id, {
        id: note.id,
        title: note.title,
        body: note.body,
        color: note.color,
        pinned: note.pinned,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        isNew: note.isNew === true,
      });
      persistDraftCache();
    }

    function forgetDraft(id) {
      if (draftCache.delete(id)) persistDraftCache();
    }

    function sortNotes(notes) {
      return [...notes].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        const aTime = Date.parse(a.updatedAt);
        const bTime = Date.parse(b.updatedAt);
        if (Number.isFinite(aTime) && Number.isFinite(bTime) && aTime !== bTime) return bTime - aTime;
        return String(a.title || '').localeCompare(String(b.title || ''));
      });
    }

    function filterNotes(notes, query, color) {
      const needle = String(query || '').trim().toLowerCase();
      return notes.filter(note => {
        if (color !== 'all' && note.color !== color) return false;
        if (needle === '') return true;
        return `${note.title || ''}\n${note.body || ''}`.toLowerCase().includes(needle);
      });
    }

    function visibleNotes(notes, query, color) {
      return sortNotes(filterNotes(notes, query, color));
    }

    function formatRelativeTime(iso, t, now = Date.now()) {
      const timestamp = typeof iso === 'string' ? Date.parse(iso) : Number.NaN;
      if (!Number.isFinite(timestamp)) return t('time.unknown');
      const elapsed = Math.max(0, now - timestamp);
      const minute = 60 * 1000;
      const hour = 60 * minute;
      const day = 24 * hour;
      if (elapsed < minute) return t('time.justNow');
      if (elapsed < hour) return tr(t('time.minutesAgo'), { n: Math.floor(elapsed / minute) });
      if (elapsed < day) return tr(t('time.hoursAgo'), { n: Math.floor(elapsed / hour) });
      if (elapsed < 2 * day) return t('time.yesterday');
      if (elapsed < 7 * day) return tr(t('time.daysAgo'), { n: Math.floor(elapsed / day) });
      try {
        return new Date(timestamp).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      } catch {
        return new Date(timestamp).toLocaleDateString();
      }
    }

    function saveStateMeta(draft, status, t) {
      if (status === 'saving') return { key: 'saving', label: t('editor.saving') };
      if (status === 'error') return { key: 'error', label: t('editor.saveError') };
      if (status === 'dirty') return { key: 'dirty', label: t('editor.dirty') };
      if (status === 'saved' || (draft && draft.saved === true)) return { key: 'saved', label: t('editor.saved') };
      if (draft && draft.isNew !== true) return { key: 'unsaved', label: t('editor.unsaved') };
      return { key: 'idle', label: t('editor.new') };
    }

    function paperStyle(paper) {
      return {
        '--np-paper': paper.fill,
        '--np-paper-edge': paper.edge,
        '--np-ink': paper.ink,
        '--np-muted': paper.muted,
      };
    }

    function paperOf(color) {
      return Object.prototype.hasOwnProperty.call(PAPER, color) ? PAPER[color] : PAPER.yellow;
    }

    function isBlankNewDraft(draft) {
      return (
        draft.isNew === true &&
        draft.title.trim() === '' &&
        draft.body.trim() === '' &&
        draft.pinned !== true &&
        draft.color === 'yellow'
      );
    }

    const ICON_SHAPES = {
      plus: [
        ['path', { d: 'M12 5v14' }],
        ['path', { d: 'M5 12h14' }],
      ],
      search: [
        ['circle', { cx: 10.8, cy: 10.8, r: 6.6 }],
        ['path', { d: 'm15.7 15.7 4.3 4.3' }],
      ],
      close: [
        ['path', { d: 'M6 6l12 12' }],
        ['path', { d: 'M18 6 6 18' }],
      ],
      pin: [
        ['path', { d: 'M9.2 4.5h5.6l-.9 5.4 2.6 2.7v1.4H7.5v-1.4l2.6-2.7-.9-5.4Z' }],
        ['path', { d: 'M12 14v5.5' }],
      ],
      trash: [
        ['path', { d: 'M4.5 7h15' }],
        ['path', { d: 'M9.2 7V4.8h5.6V7' }],
        ['path', { d: 'M6.6 7l.9 12.2h9l.9-12.2' }],
        ['path', { d: 'M10 11v5' }],
        ['path', { d: 'M14 11v5' }],
      ],
      arrow: [
        ['path', { d: 'M5 12h14' }],
        ['path', { d: 'm13 6 6 6-6 6' }],
      ],
      check: [['path', { d: 'm5 12.5 4.5 4.5L19 7.5' }]],
      alert: [
        ['path', { d: 'M12 4.2 3.8 18.2h16.4L12 4.2Z' }],
        ['path', { d: 'M12 9.5v4.6' }],
        ['path', { d: 'M12 16.8v.2' }],
      ],
      refresh: [
        ['path', { d: 'M20 11a8 8 0 1 0-2.2 6' }],
        ['path', { d: 'M20 4.5V11h-6.4' }],
      ],
      info: [
        ['circle', { cx: 12, cy: 12, r: 8.5 }],
        ['path', { d: 'M12 10.5v5.5' }],
        ['path', { d: 'M12 7.7v.2' }],
      ],
    };

    function Icon({ name, size = 16 }) {
      const shapes = ICON_SHAPES[name] || [];
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: false,
        },
        shapes.map((shape, index) => h(shape[0], { key: index, ...shape[1] })),
      );
    }

    function NotepaperPanelIcon(props) {
      const size = props && Number.isFinite(props.size) ? props.size : 18;
      const active = Boolean(props && props.active);
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: active ? 1.95 : 1.65,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: false,
        },
        h('path', { d: 'M5.7 4.4h9.1l3.5 3.5v11.5c0 .9-.7 1.6-1.6 1.6H5.7c-.9 0-1.6-.7-1.6-1.6V6c0-.9.7-1.6 1.6-1.6Z' }),
        h('path', { d: 'M14.8 4.4v3.7h3.7' }),
        h('path', { d: 'M8 11.2h6.7' }),
        h('path', { d: 'M8 14.7h4.3' }),
      );
    }

    function HeroArt() {
      return h(
        'svg',
        { className: 'np-heroArt', viewBox: '0 0 440 230', fill: 'none', 'aria-hidden': true, focusable: false },
        h(
          'g',
          { stroke: 'rgba(214,182,246,0.34)', strokeWidth: 1.2, strokeLinecap: 'round' },
          h('path', { d: 'M46 204C118 118 188 92 306 122' }),
          h('path', { d: 'M214 238C286 186 340 132 470 116' }),
          h('path', { d: 'M282 -10C310 48 362 80 452 82' }),
          h('path', { d: 'M52 64C126 26 194 18 268 28' }),
        ),
        h('circle', { cx: 78, cy: 42, r: 6, fill: '#D6B6F6', opacity: 0.85 }),
        h('circle', { cx: 420, cy: 188, r: 9, fill: '#2A9D99', opacity: 0.85 }),
        h('circle', { cx: 372, cy: 24, r: 5, fill: '#FF64C8', opacity: 0.85 }),
        h(
          'g',
          { transform: 'translate(240 50) rotate(-9)' },
          h('rect', { x: 4, y: 6, width: 82, height: 82, rx: 11, fill: '#050B1C', fillOpacity: 0.35 }),
          h('rect', { width: 82, height: 82, rx: 11, fill: '#F9E79F' }),
          h('path', { d: 'M18 26h38M18 40h48M18 54h30', stroke: '#37352F', strokeWidth: 2.2, strokeLinecap: 'round', opacity: 0.35 }),
        ),
        h(
          'g',
          { transform: 'translate(326 46) rotate(8)' },
          h('rect', { x: 4, y: 6, width: 68, height: 68, rx: 10, fill: '#050B1C', fillOpacity: 0.35 }),
          h('rect', { width: 68, height: 68, rx: 10, fill: '#9FCFF5' }),
          h('path', { d: 'M15 24h30M15 36h20', stroke: '#37352F', strokeWidth: 2.2, strokeLinecap: 'round', opacity: 0.32 }),
        ),
        h(
          'g',
          { transform: 'translate(280 98) rotate(-3)' },
          h('rect', { x: 5, y: 8, width: 102, height: 102, rx: 13, fill: '#050B1C', fillOpacity: 0.4 }),
          h('rect', { width: 102, height: 102, rx: 13, fill: '#FFE8D4' }),
          h('path', { d: 'M19 31h55M19 48h64M19 65h42M19 82h28', stroke: '#37352F', strokeWidth: 2.4, strokeLinecap: 'round', opacity: 0.55 }),
          h('rect', { x: 74, y: 70, width: 18, height: 18, rx: 4, fill: '#5645D4' }),
        ),
        h(
          'g',
          { transform: 'translate(384 116) rotate(12)' },
          h('rect', { x: 2, y: 3, width: 32, height: 32, rx: 8, fill: '#050B1C', fillOpacity: 0.28 }),
          h('rect', { width: 32, height: 32, rx: 8, fill: '#BFE7CB' }),
        ),
        h('path', { d: 'M206 24c.9 3.9 2.5 5.5 6.4 6.4-3.9.9-5.5 2.5-6.4 6.4-.9-3.9-2.5-5.5-6.4-6.4 3.9-.9 5.5-2.5 6.4-6.4Z', fill: '#D6B6F6' }),
      );
    }

    function EmptyArt() {
      return h(
        'svg',
        { className: 'np-emptyArt', viewBox: '0 0 200 140', fill: 'none', 'aria-hidden': true, focusable: false },
        h('ellipse', { cx: 100, cy: 120, rx: 68, ry: 11, fill: 'currentColor', opacity: 0.08 }),
        h(
          'g',
          { transform: 'translate(48 26) rotate(-8)' },
          h('rect', { x: 3, y: 5, width: 66, height: 66, rx: 10, fill: '#050B1C', fillOpacity: 0.18 }),
          h('rect', { width: 66, height: 66, rx: 10, fill: '#F9E79F' }),
        ),
        h(
          'g',
          { transform: 'translate(76 34) rotate(5)' },
          h('rect', { x: 3, y: 5, width: 74, height: 74, rx: 11, fill: '#050B1C', fillOpacity: 0.2 }),
          h('rect', { width: 74, height: 74, rx: 11, fill: '#FFE8D4' }),
          h('path', { d: 'M15 24h42M15 38h46M15 52h30', stroke: '#37352F', strokeWidth: 2, strokeLinecap: 'round', opacity: 0.55 }),
          h('rect', { x: 53, y: 52, width: 14, height: 14, rx: 4, fill: '#5645D4' }),
        ),
        h('rect', { x: 148, y: 28, width: 26, height: 26, rx: 7, fill: '#A7D7F2', transform: 'rotate(10 148 28)' }),
        h('path', { d: 'M30 24c.7 3.1 2 4.4 5.1 5.1-3.1.7-4.4 2-5.1 5.1-.7-3.1-2-4.4-5.1-5.1 3.1-.7 4.4-2 5.1-5.1Z', fill: '#5645D4', opacity: 0.7 }),
        h('circle', { cx: 168, cy: 94, r: 7, fill: '#FF64C8', opacity: 0.8 }),
      );
    }

    const CSS_TEXT = `
.np-page, .np-page *, .np-page *::before, .np-page *::after { box-sizing: border-box; }
.np-page {
  position: relative;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: "Notion Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
/* Inherit only the family in the reset: the shorthand would out-rank every
   component's own font-size/weight rules because it also matches the element. */
.np-page button, .np-page input, .np-page textarea { font-family: inherit; }
.np-srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.np-pageInner {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: calc(var(--dsh-frame-top-clearance, 0px) + 24px) clamp(18px, 3.6vw, 32px) 56px;
}
.np-hero {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  min-height: 200px;
  overflow: hidden;
  padding: clamp(24px, 3.2vw, 36px);
  border-radius: 16px;
  background: #0A1530;
  color: #FFFFFF;
  box-shadow: 0 18px 42px -30px rgba(10, 21, 48, 0.65);
}
.np-heroInner { position: relative; z-index: 1; width: 100%; max-width: 640px; }
.np-heroEyebrow {
  display: flex;
  align-items: center;
  gap: 2px;
  margin: 0 0 10px;
  color: #D6B6F6;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.04em;
}
.np-heroMark {
  display: inline-block;
  width: 9px;
  height: 9px;
  margin-right: 9px;
  border-radius: 2px;
  background: #F5D75E;
  transform: rotate(-10deg);
  box-shadow: 5px 4px 0 -2px #FF64C8;
}
.np-heroTitle {
  margin: 0;
  color: #FFFFFF;
  font-size: clamp(27px, 3.3vw, 38px);
  font-weight: 700;
  line-height: 1.18;
  letter-spacing: -0.025em;
}
.np-heroSub {
  max-width: 510px;
  margin: 10px 0 0;
  color: rgba(255, 255, 255, 0.74);
  font-size: 14px;
  line-height: 1.65;
}
.np-heroActions { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 14px; margin-top: 20px; }
.np-heroMeta { color: rgba(255, 255, 255, 0.62); font-size: 12px; line-height: 1.5; }
.np-heroArt {
  position: absolute;
  top: 50%;
  right: -10px;
  z-index: 0;
  width: clamp(300px, 43%, 440px);
  height: auto;
  transform: translateY(-50%);
  pointer-events: none;
  user-select: none;
}
.np-btnPrimary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 42px;
  padding: 0 18px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: #5645D4;
  color: #FFFFFF;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(5, 11, 28, 0.28);
  transition: background-color 140ms ease, transform 140ms ease, box-shadow 140ms ease;
}
.np-btnPrimary:hover:not(:disabled) { background: #4534B3; }
.np-btnPrimary:active:not(:disabled) { background: #3A2A99; transform: translateY(1px); }
.np-btnPrimary:disabled { opacity: 0.55; cursor: not-allowed; box-shadow: none; }
.np-btnPrimary:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #5645D4); outline-offset: 3px; }
.np-hero .np-btnPrimary:focus-visible { outline-color: #FFFFFF; }
.np-btnSecondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  padding: 0 15px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.np-btnSecondary:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); }
.np-btnSecondary:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 2px; }
.np-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: 20px; }
.np-search { position: relative; flex: 1 1 260px; min-width: 0; max-width: 440px; }
.np-searchInput {
  width: 100%;
  height: 40px;
  padding: 0 38px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 20px;
  outline: none;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}
.np-searchInput::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 0.9; }
.np-searchInput:focus {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 14%, transparent);
}
.np-searchInput::-webkit-search-cancel-button { display: none; }
.np-searchIcon {
  position: absolute;
  left: 12px;
  top: 50%;
  display: inline-flex;
  color: var(--dsw-alias-label-tertiary);
  transform: translateY(-50%);
  pointer-events: none;
}
.np-searchClear {
  position: absolute;
  right: 4px;
  top: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
  transform: translateY(-50%);
}
.np-searchClear:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); }
.np-searchClear:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 2px; }
.np-filters { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
.np-filterAll {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 13px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}
.np-filterAll:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); }
.np-filterAll[aria-pressed="true"] { border-color: transparent; background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); }
.np-filterAll:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 2px; }
.np-swatch {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #37352F;
  cursor: pointer;
  transition: transform 120ms ease, filter 120ms ease;
}
.np-swatch:hover { transform: translateY(-1px); filter: saturate(1.08); }
.np-swatch[aria-pressed="true"] { outline: 2px solid var(--dsw-alias-label-primary); outline-offset: 2px; }
.np-swatch:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 3px; }
.np-toolbarMeta {
  margin-left: auto;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 1.5;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.np-content { display: block; min-height: 240px; margin-top: 18px; }
.np-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
  gap: 16px;
  align-items: stretch;
}
.np-note {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  min-height: 204px;
  overflow: hidden;
  padding: 20px 18px 15px;
  border: 1px solid color-mix(in srgb, var(--np-paper-edge, #EBCB56) 55%, transparent);
  border-radius: 12px;
  background: var(--np-paper, #FEF7D6);
  color: var(--np-ink, #37352F);
  text-align: left;
  cursor: pointer;
  appearance: none;
  box-shadow: 0 1px 2px rgba(15, 15, 15, 0.05), 0 14px 24px -21px rgba(15, 15, 15, 0.42);
  transition: transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease;
}
.np-note::before {
  content: "";
  position: absolute;
  inset: 0 0 auto 0;
  height: 4px;
  background: var(--np-paper-edge, #EBCB56);
  opacity: 0.72;
}
.np-note:hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--np-paper-edge, #EBCB56) 85%, transparent);
  box-shadow: 0 2px 4px rgba(15, 15, 15, 0.06), 0 20px 32px -22px rgba(15, 15, 15, 0.52);
}
.np-note:active { transform: translateY(0); }
.np-note:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); outline-offset: 3px; }
.np-noteTop { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-height: 22px; }
.np-noteGlyph {
  flex: none;
  width: 16px;
  height: 16px;
  border-radius: 5px;
  background: var(--np-paper-edge, #EBCB56);
  transform: rotate(-7deg);
}
.np-noteTags { display: inline-flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 6px; }
.np-pinTag, .np-unsaved { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; line-height: 1.4; white-space: nowrap; }
.np-pinTag { padding: 3px 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.52); color: #5D5B54; }
.np-unsaved { color: #6B4A00; }
.np-noteTitle {
  display: -webkit-box;
  width: 100%;
  overflow: hidden;
  color: #26241F;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.np-noteBody {
  display: -webkit-box;
  width: 100%;
  overflow: hidden;
  color: #4D493F;
  font-size: 13.5px;
  line-height: 1.62;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
}
.np-placeholder { color: var(--np-muted, #6B6656); opacity: 0.92; }
.np-noteTitle.np-placeholder { font-weight: 600; }
.np-noteBody.np-placeholder { font-style: italic; }
.np-noteFoot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  margin-top: auto;
  padding-top: 9px;
  border-top: 1px solid rgba(55, 53, 47, 0.1);
  color: #5D5B54;
  font-size: 11.5px;
  line-height: 1.4;
}
.np-noteTime { white-space: nowrap; }
.np-noteOpen { display: inline-flex; align-items: center; gap: 4px; color: #4B463D; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.np-noteOpen svg { transition: transform 160ms ease; }
.np-note:hover .np-noteOpen svg { transform: translateX(2px); }
.np-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: clamp(36px, 7vw, 64px) 24px;
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: 16px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 70%, transparent);
  text-align: center;
}
.np-emptyArt { width: 188px; height: auto; margin-bottom: 12px; color: var(--dsw-alias-label-primary); }
.np-emptyIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 14px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
  color: var(--dsw-alias-label-secondary);
}
.np-emptyTitle { margin: 0; font-size: 20px; font-weight: 600; line-height: 1.35; letter-spacing: -0.01em; }
.np-emptyBody { max-width: 420px; margin: 8px 0 18px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.65; }
.np-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: clamp(38px, 7vw, 64px) 24px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 16px;
  background: var(--dsw-alias-bg-layer-1);
  text-align: center;
}
.np-errorIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 14px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.np-errorTitle { margin: 0; font-size: 18px; font-weight: 600; line-height: 1.4; }
.np-errorBody { max-width: 420px; margin: 8px 0 18px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.65; }
.np-skeletonGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
  gap: 16px;
}
.np-skeletonCard {
  min-height: 204px;
  overflow: hidden;
  padding: 22px 18px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.np-skeletonLine {
  display: block;
  height: 12px;
  margin-bottom: 13px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  animation: npShimmer 1.4s ease-in-out infinite;
}
.np-skeletonLine--short { width: 38%; }
.np-skeletonLine--medium { width: 68%; }
.np-skeletonLine--long { width: 88%; }
.np-modalRoot {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(20px, var(--dsh-frame-overlay-top, 20px)) 20px;
}
.np-modalMask {
  position: absolute;
  inset: 0;
  background: var(--dsw-alias-bg-mask-1, color-mix(in srgb, var(--dsw-alias-label-primary) 26%, transparent));
}
.np-editor {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: min(720px, 100%);
  min-height: 420px;
  max-height: min(860px, 90vh);
  overflow-y: auto;
  padding: 18px 26px 20px;
  border-radius: 16px;
  background: var(--np-paper, #FEF7D6);
  color: var(--np-ink, #37352F);
  box-shadow: 0 28px 70px -16px rgba(0, 0, 0, 0.48), 0 8px 20px -8px rgba(0, 0, 0, 0.24);
  outline: none;
  transition: background-color 160ms ease;
}
.np-editorTop { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.np-pinButton {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 11px;
  border: 1px solid color-mix(in srgb, var(--np-ink, #37352F) 20%, transparent);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.36);
  color: var(--np-ink, #37352F);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.np-pinButton:hover { background: rgba(255, 255, 255, 0.58); }
.np-pinButton[aria-pressed="true"] { background: rgba(255, 255, 255, 0.72); border-color: color-mix(in srgb, var(--np-ink, #37352F) 36%, transparent); }
.np-iconButton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--np-ink, #37352F);
  cursor: pointer;
  transition: background-color 120ms ease;
}
.np-iconButton:hover { background: rgba(55, 53, 47, 0.1); }
.np-editorTitle {
  width: 100%;
  margin: 14px 0 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--np-ink, #37352F);
  font-size: clamp(22px, 2.6vw, 28px);
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.015em;
  outline: none;
}
.np-editorTitle::placeholder, .np-editorBody::placeholder { color: var(--np-muted, #6B6656); opacity: 0.82; }
.np-editorBody {
  flex: 1 1 auto;
  width: 100%;
  min-height: 220px;
  max-height: 52vh;
  margin: 10px 0 12px;
  padding: 0;
  overflow-y: auto;
  border: 0;
  background: transparent;
  color: var(--np-ink, #37352F);
  font-size: 15.5px;
  line-height: 1.7;
  resize: none;
  outline: none;
}
.np-editorTitle:focus-visible, .np-editorBody:focus-visible {
  border-radius: 6px;
  outline: 2px solid rgba(58, 42, 153, 0.72);
  outline-offset: 4px;
}
.np-confirm {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  margin-top: 8px;
  margin-bottom: 12px;
  padding: 11px 13px;
  border: 1px solid color-mix(in srgb, #B42318 26%, transparent);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.5);
}
.np-confirmText { min-width: 0; }
.np-confirmTitle { margin: 0; color: #3B2A26; font-size: 13px; font-weight: 600; line-height: 1.45; }
.np-confirmBody { margin: 2px 0 0; color: #5D5B54; font-size: 12px; line-height: 1.5; }
.np-confirmActions { display: flex; flex-wrap: wrap; gap: 8px; margin-left: auto; }
.np-btnGhostDark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0 13px;
  border: 1px solid rgba(55, 53, 47, 0.24);
  border-radius: 8px;
  background: transparent;
  color: #37352F;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.np-btnGhostDark:hover { background: rgba(55, 53, 47, 0.07); }
.np-btnDanger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0 13px;
  border: 1px solid #B42318;
  border-radius: 8px;
  background: #B42318;
  color: #FFFFFF;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.np-btnDanger:hover { background: #912018; border-color: #912018; }
.np-editorFoot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 18px;
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid color-mix(in srgb, var(--np-ink, #37352F) 12%, transparent);
}
.np-colors { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.np-editor .np-swatch[aria-pressed="true"] { outline-color: #26241F; }
.np-editor .np-swatch:focus-visible { outline-color: #3A2A99; }
.np-editorActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px 12px; margin-left: auto; }
.np-saveWrap { display: inline-flex; align-items: center; gap: 6px; }
.np-saveState {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #5D5B54;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
}
.np-statusDot { flex: none; width: 7px; height: 7px; border-radius: 999px; background: #8B8579; }
.np-saveState[data-status="saved"] .np-statusDot { background: #1F9D4B; }
.np-saveState[data-status="saving"] .np-statusDot { background: #5645D4; animation: npPulse 1s ease-in-out infinite; }
.np-saveState[data-status="dirty"] .np-statusDot { background: #C88300; }
.np-saveState[data-status="unsaved"] .np-statusDot { background: #C88300; }
.np-saveState[data-status="error"] .np-statusDot { background: #B42318; }
.np-saveState[data-status="error"] { color: #8A2618; }
.np-statusRetry {
  padding: 2px 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #7A2E22;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  text-decoration: underline;
  cursor: pointer;
}
.np-editorDelete {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #6F3A30;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}
.np-editorDelete:hover { background: rgba(180, 35, 24, 0.1); color: #7A2418; }
.np-btnDark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  padding: 0 17px;
  border: 1px solid #1A1A1A;
  border-radius: 8px;
  background: #1A1A1A;
  color: #FFFFFF;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.np-btnDark:hover { background: #000000; }
.np-pinButton:focus-visible,
.np-iconButton:focus-visible,
.np-editorDelete:focus-visible,
.np-btnGhostDark:focus-visible,
.np-btnDark:focus-visible,
.np-btnDanger:focus-visible,
.np-statusRetry:focus-visible {
  outline: 2px solid #3A2A99;
  outline-offset: 2px;
}
.np-toast {
  position: fixed;
  left: 50%;
  bottom: 26px;
  z-index: 1300;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(560px, calc(100vw - 32px));
  padding: 10px 12px 10px 14px;
  border-radius: 10px;
  background: var(--dsw-alias-toast-bg, #1F1F1F);
  color: var(--dsw-alias-toast-label, #FFFFFF);
  box-shadow: var(--dsw-elevation-prominent, 0 12px 30px rgba(0, 0, 0, 0.25));
  font-size: 13px;
  line-height: 1.45;
  transform: translateX(-50%);
  animation: npToastIn 160ms ease-out;
}
.np-toastIcon { display: inline-flex; flex: none; }
.np-toastText { min-width: 0; overflow-wrap: anywhere; }
.np-toastClose {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 26px;
  height: 26px;
  margin-left: 2px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0.8;
}
.np-toastClose:hover { background: rgba(255, 255, 255, 0.14); opacity: 1; }
.np-toastClose:focus-visible { outline: 2px solid #FFFFFF; outline-offset: 1px; }
.np-toast[role="alert"] .np-toastIcon { color: #FF9B8F; }
@keyframes npShimmer { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
@keyframes npPulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
@keyframes npToastIn { from { opacity: 0; transform: translate(-50%, 6px); } to { opacity: 1; transform: translate(-50%, 0); } }
@media (max-width: 880px) {
  .np-heroArt { display: none; }
  .np-heroInner { max-width: none; }
}
@media (max-width: 720px) {
  .np-pageInner { padding-top: calc(var(--dsh-frame-top-clearance, 0px) + 18px); padding-left: 16px; padding-right: 16px; padding-bottom: 44px; }
  .np-hero { padding: 24px 22px; border-radius: 14px; }
  .np-heroTitle { font-size: 26px; }
  .np-toolbarMeta { width: 100%; margin-left: 0; }
  .np-empty { padding: 34px 18px; }
  .np-emptyArt { width: 160px; }
}
@media (max-width: 560px) {
  .np-search { flex-basis: 100%; max-width: none; }
  .np-toolbar { align-items: flex-start; }
  .np-modalRoot { padding: 12px; }
  .np-editor { min-height: 0; padding: 16px 16px 18px; border-radius: 14px; }
  .np-editorTitle { font-size: 23px; }
  .np-editorBody { min-height: 190px; max-height: 42vh; }
  .np-editorActions { width: 100%; justify-content: space-between; }
  .np-confirmActions { width: 100%; justify-content: flex-end; }
}
@media (prefers-reduced-motion: reduce) {
  .np-page *, .np-page *::before, .np-page *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
`;

    function Hero({ t, canCreate, onCreate }) {
      return h(
        'section',
        { className: 'np-hero', 'aria-labelledby': 'np-page-title' },
        h(HeroArt),
        h(
          'div',
          { className: 'np-heroInner' },
          h('p', { className: 'np-heroEyebrow' }, h('span', { className: 'np-heroMark', 'aria-hidden': true }), t('page.eyebrow')),
          h('h1', { className: 'np-heroTitle', id: 'np-page-title' }, t('page.title')),
          h('p', { className: 'np-heroSub' }, t('page.subtitle')),
          h(
            'div',
            { className: 'np-heroActions' },
            h(
              'button',
              { type: 'button', className: 'np-btnPrimary', onClick: onCreate, disabled: !canCreate },
              h(Icon, { name: 'plus', size: 17 }),
              t('page.new'),
            ),
            h('span', { className: 'np-heroMeta' }, t('page.heroMeta')),
          ),
        ),
      );
    }

    function Toolbar({ t, query, onQueryChange, colorFilter, onColorFilter, shown, total, searchRef }) {
      const clear = () => {
        onQueryChange('');
        if (searchRef.current) searchRef.current.focus();
      };
      return h(
        'div',
        { className: 'np-toolbar' },
        h(
          'div',
          { className: 'np-search', role: 'search' },
          h('span', { className: 'np-searchIcon', 'aria-hidden': true }, h(Icon, { name: 'search', size: 16 })),
          h('input', {
            ref: searchRef,
            className: 'np-searchInput',
            type: 'search',
            value: query,
            placeholder: t('toolbar.searchPlaceholder'),
            'aria-label': t('toolbar.searchLabel'),
            autoComplete: 'off',
            onChange: event => onQueryChange(event.target.value),
          }),
          query !== ''
            ? h(
                'button',
                { type: 'button', className: 'np-searchClear', 'aria-label': t('toolbar.clearSearch'), title: t('toolbar.clearSearch'), onClick: clear },
                h(Icon, { name: 'close', size: 14 }),
              )
            : null,
        ),
        h(
          'div',
          { className: 'np-filters', role: 'group', 'aria-label': t('toolbar.filterLabel') },
          h(
            'button',
            { type: 'button', className: 'np-filterAll', 'aria-pressed': colorFilter === 'all' ? 'true' : 'false', onClick: () => onColorFilter('all') },
            t('toolbar.all'),
          ),
          COLOR_ORDER.map(color => {
            const paper = PAPER[color];
            const selected = colorFilter === color;
            return h(
              'button',
              {
                key: color,
                type: 'button',
                className: 'np-swatch',
                'aria-label': t(`color.${color}`),
                'aria-pressed': selected ? 'true' : 'false',
                title: t(`color.${color}`),
                style: { background: paper.fill, borderColor: paper.edge },
                onClick: () => onColorFilter(selected ? 'all' : color),
              },
              selected ? h(Icon, { name: 'check', size: 14 }) : null,
            );
          }),
        ),
        h('span', { className: 'np-toolbarMeta', 'aria-live': 'polite' }, tr(t('toolbar.count'), { shown, total })),
      );
    }

    function NoteCard({ note, t, onOpen }) {
      const paper = paperOf(note.color);
      const noteTitle = note.title.trim();
      const title = noteTitle || t('note.untitled');
      const noteBody = note.body.trim();
      return h(
        'button',
        {
          type: 'button',
          className: 'np-note',
          style: paperStyle(paper),
          'aria-label': tr(t('note.openLabel'), { title }),
          onClick: () => onOpen(note),
        },
        h(
          'span',
          { className: 'np-noteTop' },
          h('span', { className: 'np-noteGlyph', 'aria-hidden': true }),
          h(
            'span',
            { className: 'np-noteTags' },
            note.pinned
              ? h('span', { className: 'np-pinTag' }, h(Icon, { name: 'pin', size: 11 }), t('note.pinned'))
              : null,
            note.saved === false ? h('span', { className: 'np-unsaved' }, t('note.unsaved')) : null,
          ),
        ),
        h('span', { className: `np-noteTitle${noteTitle === '' ? ' np-placeholder' : ''}` }, title),
        h('span', { className: `np-noteBody${noteBody === '' ? ' np-placeholder' : ''}` }, noteBody === '' ? t('note.emptyBody') : noteBody),
        h(
          'span',
          { className: 'np-noteFoot' },
          h('span', { className: 'np-noteTime' }, formatRelativeTime(note.updatedAt, t)),
          h('span', { className: 'np-noteOpen' }, t('note.open'), h(Icon, { name: 'arrow', size: 13 })),
        ),
      );
    }

    function EmptyState({ t, mode, onCreate, onClear }) {
      if (mode === 'filter') {
        return h(
          'div',
          { className: 'np-empty' },
          h('span', { className: 'np-emptyIcon', 'aria-hidden': true }, h(Icon, { name: 'search', size: 23 })),
          h('h2', { className: 'np-emptyTitle' }, t('empty.filterTitle')),
          h('p', { className: 'np-emptyBody' }, t('empty.filterBody')),
          h('button', { type: 'button', className: 'np-btnSecondary', onClick: onClear }, t('empty.clear')),
        );
      }
      return h(
        'div',
        { className: 'np-empty' },
        h(EmptyArt),
        h('h2', { className: 'np-emptyTitle' }, t('empty.title')),
        h('p', { className: 'np-emptyBody' }, t('empty.body')),
        h(
          'button',
          { type: 'button', className: 'np-btnPrimary', onClick: onCreate, disabled: typeof onCreate !== 'function' },
          h(Icon, { name: 'plus', size: 16 }),
          t('empty.cta'),
        ),
      );
    }

    function SaveState({ draft, status, t, onRetry }) {
      const info = saveStateMeta(draft, status, t);
      return h(
        'span',
        { className: 'np-saveWrap' },
        h(
          'span',
          { className: 'np-saveState', 'data-status': info.key, role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'np-statusDot', 'aria-hidden': true }),
          info.label,
        ),
        info.key === 'error' && typeof onRetry === 'function'
          ? h('button', { type: 'button', className: 'np-statusRetry', onClick: onRetry }, t('editor.retry'))
          : null,
      );
    }

    function EditorModal(props) {
      const { draft, paper, t, status, returnFocus, onClose, onChange, onRetry, onDelete } = props;
      const dialogRef = useRef(null);
      const titleRef = useRef(null);
      const bodyRef = useRef(null);
      const cancelRef = useRef(null);
      const deleteButtonRef = useRef(null);
      const wasConfirmingRef = useRef(false);
      const closeRef = useRef(onClose);
      const confirmingRef = useRef(false);
      const [confirming, setConfirming] = useState(false);
      closeRef.current = onClose;
      confirmingRef.current = confirming;

      useEffect(() => {
        const previous =
          returnFocus && typeof returnFocus.focus === 'function'
            ? returnFocus
            : typeof document !== 'undefined'
              ? document.activeElement
              : null;
        const previousOverflow = typeof document !== 'undefined' ? document.body.style.overflow : '';
        if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';
        const root = dialogRef.current;
        const initial =
          draft.title.trim() === ''
            ? titleRef.current
            : bodyRef.current || titleRef.current || root;
        if (initial && typeof initial.focus === 'function') {
          try {
            initial.focus({ preventScroll: true });
          } catch {
            try {
              initial.focus();
            } catch {
              /* focus is best effort */
            }
          }
          if (typeof initial.setSelectionRange === 'function' && typeof initial.value === 'string') {
            try {
              initial.setSelectionRange(initial.value.length, initial.value.length);
            } catch {
              /* textarea/input only */
            }
          }
        }
        const focusable = () => {
          if (!root) return [];
          return Array.from(
            root.querySelectorAll(
              'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
            ),
          ).filter(element => element.offsetParent !== null || element === document.activeElement);
        };
        const onKeyDown = event => {
          if (event.isComposing) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            if (confirmingRef.current) {
              setConfirming(false);
            } else {
              closeRef.current && closeRef.current();
            }
            return;
          }
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            closeRef.current && closeRef.current();
            return;
          }
          if (event.key !== 'Tab') return;
          const list = focusable();
          if (list.length === 0) {
            event.preventDefault();
            if (root) root.focus();
            return;
          }
          const index = list.indexOf(document.activeElement);
          const inside = Boolean(root && root.contains(document.activeElement));
          if (!inside || index === -1) {
            event.preventDefault();
            (event.shiftKey ? list[list.length - 1] : list[0]).focus();
            return;
          }
          if (event.shiftKey && index === 0) {
            event.preventDefault();
            list[list.length - 1].focus();
          } else if (!event.shiftKey && index === list.length - 1) {
            event.preventDefault();
            list[0].focus();
          }
        };
        if (typeof document !== 'undefined') document.addEventListener('keydown', onKeyDown, true);
        return () => {
          if (typeof document !== 'undefined') {
            document.removeEventListener('keydown', onKeyDown, true);
            document.body.style.overflow = previousOverflow;
          }
          if (previous && previous.isConnected && typeof previous.focus === 'function') {
            try {
              previous.focus({ preventScroll: true });
            } catch {
              try {
                previous.focus();
              } catch {
                /* focus restoration is best effort */
              }
            }
          }
        };
      }, []);

      useEffect(() => {
        if (confirming) {
          wasConfirmingRef.current = true;
          if (cancelRef.current) cancelRef.current.focus();
          return;
        }
        if (wasConfirmingRef.current) {
          wasConfirmingRef.current = false;
          if (deleteButtonRef.current) deleteButtonRef.current.focus();
        }
      }, [confirming]);

      const cancelDelete = () => setConfirming(false);

      return h(
        'div',
        { className: 'np-modalRoot', 'data-notepaper-modal': 'true' },
        h('div', { className: 'np-modalMask', onClick: onClose, 'aria-hidden': true }),
        h(
          'div',
          {
            ref: dialogRef,
            className: 'np-editor',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t('editor.dialogLabel'),
            tabIndex: -1,
            style: paperStyle(paper),
          },
          h(
            'div',
            { className: 'np-editorTop' },
            h(
              'button',
              {
                type: 'button',
                className: 'np-pinButton',
                'aria-pressed': draft.pinned ? 'true' : 'false',
                title: draft.pinned ? t('editor.unpin') : t('editor.pin'),
                onClick: () => onChange({ pinned: !draft.pinned }),
              },
              h(Icon, { name: 'pin', size: 15 }),
              t('editor.pin'),
            ),
            h(
              'button',
              { type: 'button', className: 'np-iconButton', 'aria-label': t('editor.close'), title: t('editor.close'), onClick: onClose },
              h(Icon, { name: 'close', size: 18 }),
            ),
          ),
          h('input', {
            ref: titleRef,
            className: 'np-editorTitle',
            type: 'text',
            value: draft.title,
            placeholder: t('editor.titlePlaceholder'),
            'aria-label': t('editor.titleLabel'),
            maxLength: TITLE_MAX,
            autoComplete: 'off',
            spellCheck: true,
            onChange: event => onChange({ title: event.target.value }),
          }),
          h('textarea', {
            ref: bodyRef,
            className: 'np-editorBody',
            value: draft.body,
            placeholder: t('editor.bodyPlaceholder'),
            'aria-label': t('editor.bodyLabel'),
            maxLength: BODY_MAX,
            spellCheck: true,
            onChange: event => onChange({ body: event.target.value }),
          }),
          confirming
            ? h(
                'div',
                { className: 'np-confirm', role: 'group', 'aria-labelledby': 'np-delete-confirm-title', 'aria-describedby': 'np-delete-confirm-body' },
                h(
                  'div',
                  { className: 'np-confirmText' },
                  h('p', { className: 'np-confirmTitle', id: 'np-delete-confirm-title' }, t('editor.deleteConfirmTitle')),
                  h('p', { className: 'np-confirmBody', id: 'np-delete-confirm-body' }, t('editor.deleteConfirmBody')),
                ),
                h(
                  'div',
                  { className: 'np-confirmActions' },
                  h('button', { ref: cancelRef, type: 'button', className: 'np-btnGhostDark', onClick: cancelDelete }, t('editor.cancel')),
                  h('button', { type: 'button', className: 'np-btnDanger', onClick: onDelete }, t('editor.confirmDelete')),
                ),
              )
            : null,
          h(
            'div',
            { className: 'np-editorFoot' },
            h(
              'div',
              { className: 'np-colors', role: 'group', 'aria-label': t('editor.colorLabel') },
              COLOR_ORDER.map(color => {
                const swatch = PAPER[color];
                const selected = draft.color === color;
                return h(
                  'button',
                  {
                    key: color,
                    type: 'button',
                    className: 'np-swatch',
                    'aria-label': t(`color.${color}`),
                    'aria-pressed': selected ? 'true' : 'false',
                    title: t(`color.${color}`),
                    style: { background: swatch.fill, borderColor: swatch.edge },
                    onClick: () => onChange({ color }),
                  },
                  selected ? h(Icon, { name: 'check', size: 14 }) : null,
                );
              }),
            ),
            h(
              'div',
              { className: 'np-editorActions' },
              h(SaveState, { draft, status, t, onRetry }),
              h(
                'button',
                { ref: deleteButtonRef, type: 'button', className: 'np-editorDelete', title: t('editor.delete'), onClick: () => setConfirming(true) },
                h(Icon, { name: 'trash', size: 15 }),
                t('editor.delete'),
              ),
              h('button', { type: 'button', className: 'np-btnDark', onClick: onClose }, t('editor.done')),
            ),
          ),
        ),
      );
    }

    function Toast({ toast, t, onDismiss }) {
      if (!toast) return null;
      const text =
        toast.key === 'toast.deleteFailed'
          ? tr(t(toast.key), { message: errorText(toast.error, t) })
          : t(toast.key);
      const isError = toast.tone === 'error';
      return h(
        'div',
        {
          className: 'np-toast',
          role: isError ? 'alert' : 'status',
          'aria-live': isError ? 'assertive' : 'polite',
          'aria-atomic': true,
        },
        h('span', { className: 'np-toastIcon', 'aria-hidden': true }, h(Icon, { name: isError ? 'alert' : 'check', size: 16 })),
        h('span', { className: 'np-toastText' }, text),
        h(
          'button',
          { type: 'button', className: 'np-toastClose', 'aria-label': t('toast.dismiss'), title: t('toast.dismiss'), onClick: onDismiss },
          h(Icon, { name: 'close', size: 13 }),
        ),
      );
    }

    function NotepaperPage(props) {
      const t = typeof props?.t === 'function' ? props.t : key => zh[key] ?? key;
      const [notes, setNotes] = useState(null);
      const [loadError, setLoadError] = useState(null);
      const [reloadKey, setReloadKey] = useState(0);
      const [query, setQuery] = useState('');
      const [colorFilter, setColorFilter] = useState('all');
      const [editor, setEditor] = useState(null);
      const [saveStatus, setSaveStatus] = useState('idle');
      const [toast, setToast] = useState(null);

      const draftRef = useRef(null);
      const editVersionRef = useRef(0);
      const noteVersionRef = useRef(new Map());
      const saveTimerRef = useRef(null);
      const tombstonesRef = useRef(new Set());
      const toastIdRef = useRef(0);
      const searchRef = useRef(null);
      const flushRef = useRef(null);
      const returnFocusRef = useRef(null);

      const showToast = (key, options = {}) => {
        toastIdRef.current += 1;
        setToast({
          id: toastIdRef.current,
          key,
          tone: options.tone === 'error' ? 'error' : 'success',
          error: options.error || null,
        });
      };

      function enqueueSave(snapshot, version) {
        const id = snapshot.id;
        return enqueueWrite(async () => {
          if (tombstonesRef.current.has(id)) return;
          const openHere = () => draftRef.current !== null && draftRef.current.id === id;
          const isLatest = () => noteVersionRef.current.get(id) === version;
          if (openHere() && isLatest()) {
            setSaveStatus('saving');
          }
          try {
            const payload = await request('/notes/save', {
              method: 'POST',
              body: JSON.stringify({
                note: {
                  id: snapshot.id,
                  title: snapshot.title,
                  body: snapshot.body,
                  color: snapshot.color,
                  pinned: snapshot.pinned,
                },
              }),
            });
            const saved = normalizeServerNote(payload.note);
            if (!saved || saved.id !== id) throw new ApiError('invalid_response', 'The saved note was not returned');
            if (tombstonesRef.current.has(id)) return;
            const latest = isLatest();
            if (latest) forgetDraft(id);
            setNotes(list =>
              list
                ? list.map(note => (note.id === id ? { ...note, saved: latest, isNew: false } : note))
                : list,
            );
            if (openHere()) {
              const current = draftRef.current;
              const nextDraft = { ...current, saved: latest, isNew: false };
              if (current.saved !== nextDraft.saved || current.isNew !== nextDraft.isNew) {
                draftRef.current = nextDraft;
                setEditor(nextDraft);
              }
              if (latest) {
                setSaveStatus('saved');
              }
            }
          } catch (error) {
            if (tombstonesRef.current.has(id)) return;
            if (openHere() && isLatest()) {
              setSaveStatus('error');
            }
            showToast('toast.saveFailed', { tone: 'error', error });
          }
        });
      }

      const enqueueRef = useRef({ enqueueSave });
      enqueueRef.current.enqueueSave = enqueueSave;

      function ensureNoteVersion(id) {
        const existing = noteVersionRef.current.get(id);
        if (Number.isFinite(existing)) return existing;
        const version = editVersionRef.current + 1;
        editVersionRef.current = version;
        noteVersionRef.current.set(id, version);
        return version;
      }

      useEffect(() => {
        let cancelled = false;
        setLoadError(null);
        setNotes(null);
        waitForWrites()
          .then(() => request('/state'))
          .then(payload => {
            if (cancelled) return;
            if (!Array.isArray(payload.notes)) throw new ApiError('invalid_response', 'The state response has no notes list');
            const list = payload.notes.map(normalizeServerNote).filter(Boolean);
            const byId = new Map(list.map(note => [note.id, note]));
            for (const cached of draftCache.values()) {
              const local = normalizeCachedNote(cached);
              if (!local) continue;
              const existing = byId.get(local.id);
              const merged = { ...(existing || {}), ...local, id: local.id, saved: false };
              if (existing) {
                const index = list.findIndex(note => note.id === local.id);
                if (index !== -1) list[index] = merged;
              } else {
                list.push(merged);
              }
              byId.set(local.id, merged);
            }
            for (const note of list) {
              if (note.saved === false) ensureNoteVersion(note.id);
            }
            setNotes(list);
          })
          .catch(error => {
            if (cancelled) return;
            setLoadError(error && typeof error === 'object' ? error : new ApiError('request_failed', 'Request failed'));
          });
        return () => {
          cancelled = true;
        };
      }, [reloadKey]);

      useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(
          () => setToast(current => (current && current.id === toast.id ? null : current)),
          toast.tone === 'error' ? 6000 : 4200,
        );
        return () => clearTimeout(timer);
      }, [toast]);

      useEffect(() => {
        return () => {
          if (typeof flushRef.current === 'function') flushRef.current();
        };
      }, []);

      function updateDraft(patch) {
        const previous = draftRef.current;
        if (!previous) return;
        const version = editVersionRef.current + 1;
        editVersionRef.current = version;
        noteVersionRef.current.set(previous.id, version);
        const next = { ...previous, ...patch, updatedAt: new Date().toISOString(), saved: false };
        draftRef.current = next;
        setEditor(next);
        setNotes(list =>
          list
            ? list.map(note =>
                note.id === next.id
                  ? {
                      ...note,
                      title: next.title,
                      body: next.body,
                      color: next.color,
                      pinned: next.pinned,
                      updatedAt: next.updatedAt,
                      saved: false,
                    }
                  : note,
              )
            : list,
        );
        rememberDraft(next);
        setSaveStatus('dirty');
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        const snapshot = { ...next };
        saveTimerRef.current = setTimeout(() => {
          saveTimerRef.current = null;
          if (draftRef.current && draftRef.current.id === snapshot.id) {
            enqueueRef.current.enqueueSave(snapshot, version);
          }
        }, AUTOSAVE_MS);
      }

      function openNew() {
        if (notes === null || draftRef.current) return;
        const note = makeLocalNote();
        ensureNoteVersion(note.id);
        returnFocusRef.current = typeof document !== 'undefined' ? document.activeElement : null;
        draftRef.current = note;
        setQuery('');
        setColorFilter('all');
        setNotes(list => (list ? [...list, note] : [note]));
        setEditor(note);
        setSaveStatus('idle');
      }

      function openNote(note) {
        if (draftRef.current) return;
        const draft = { ...note };
        ensureNoteVersion(draft.id);
        returnFocusRef.current = typeof document !== 'undefined' ? document.activeElement : null;
        draftRef.current = draft;
        setEditor(draft);
        setSaveStatus('idle');
      }

      function closeEditor() {
        const draft = draftRef.current;
        if (!draft) return;
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        const version = ensureNoteVersion(draft.id);
        draftRef.current = null;
        setEditor(null);
        setSaveStatus('idle');
        if (isBlankNewDraft(draft)) {
          forgetDraft(draft.id);
          noteVersionRef.current.delete(draft.id);
          setNotes(list => (list ? list.filter(note => note.id !== draft.id) : list));
          tombstonesRef.current.add(draft.id);
          enqueueWrite(async () => {
            try {
              await request('/notes/delete', { method: 'POST', body: JSON.stringify({ id: draft.id }) });
            } catch {
              /* this is an idempotent cleanup of an empty draft */
            } finally {
              tombstonesRef.current.delete(draft.id);
            }
          });
          return;
        }
        if (draft.saved !== true) {
          rememberDraft(draft);
          enqueueRef.current.enqueueSave({ ...draft }, version);
        }
      }

      function retrySave() {
        const draft = draftRef.current;
        if (!draft) return;
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        const version = ensureNoteVersion(draft.id);
        if (draft.saved !== true) rememberDraft(draft);
        setSaveStatus('dirty');
        enqueueRef.current.enqueueSave({ ...draft }, version);
      }

      function deleteCurrentNote() {
        const draft = draftRef.current;
        if (!draft) return;
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        const removed = { ...draft };
        const id = draft.id;
        tombstonesRef.current.add(id);
        draftRef.current = null;
        setEditor(null);
        setSaveStatus('idle');
        setNotes(list => (list ? list.filter(note => note.id !== id) : list));
        enqueueWrite(async () => {
          try {
            await request('/notes/delete', { method: 'POST', body: JSON.stringify({ id }) });
            forgetDraft(id);
            noteVersionRef.current.delete(id);
            tombstonesRef.current.delete(id);
            showToast('toast.deleted');
          } catch (error) {
            tombstonesRef.current.delete(id);
            setNotes(list => {
              const current = list || [];
              return current.some(note => note.id === id) ? current : [...current, removed];
            });
            showToast('toast.deleteFailed', { tone: 'error', error });
          }
        });
      }

      flushRef.current = () => {
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        const draft = draftRef.current;
        if (!draft) return;
        if (isBlankNewDraft(draft)) {
          forgetDraft(draft.id);
          noteVersionRef.current.delete(draft.id);
          tombstonesRef.current.add(draft.id);
          enqueueWrite(async () => {
            try {
              await request('/notes/delete', { method: 'POST', body: JSON.stringify({ id: draft.id }) });
            } catch {
              /* this is an idempotent cleanup of an empty draft */
            } finally {
              tombstonesRef.current.delete(draft.id);
            }
          });
          return;
        }
        if (draft.saved !== true) {
          const version = ensureNoteVersion(draft.id);
          rememberDraft(draft);
          enqueueRef.current.enqueueSave({ ...draft }, version);
        }
      };

      const visible = useMemo(() => visibleNotes(notes || [], query, colorFilter), [notes, query, colorFilter]);
      const total = notes ? notes.length : 0;
      const clearFilters = () => {
        setQuery('');
        setColorFilter('all');
      };

      let content;
      if (loadError) {
        content = h(
          'div',
          { className: 'np-error', role: 'alert' },
          h('span', { className: 'np-errorIcon', 'aria-hidden': true }, h(Icon, { name: 'alert', size: 22 })),
          h('h2', { className: 'np-errorTitle' }, t('state.loadErrorTitle')),
          h('p', { className: 'np-errorBody' }, t('state.loadErrorBody')),
          h('button', { type: 'button', className: 'np-btnSecondary', onClick: () => setReloadKey(key => key + 1) }, h(Icon, { name: 'refresh', size: 15 }), t('state.retry')),
        );
      } else if (notes === null) {
        content = h(
          'div',
          null,
          h('span', { className: 'np-srOnly', role: 'status', 'aria-live': 'polite' }, t('state.loading')),
          h(
            'div',
            { className: 'np-skeletonGrid', 'aria-hidden': true },
            Array.from({ length: 6 }, (_, index) =>
              h(
                'div',
                { key: index, className: 'np-skeletonCard' },
                h('span', { className: 'np-skeletonLine np-skeletonLine--short' }),
                h('span', { className: 'np-skeletonLine np-skeletonLine--medium' }),
                h('span', { className: 'np-skeletonLine np-skeletonLine--long' }),
                h('span', { className: 'np-skeletonLine np-skeletonLine--long' }),
                h('span', { className: 'np-skeletonLine np-skeletonLine--medium' }),
              ),
            ),
          ),
        );
      } else if (notes.length === 0) {
        content = h(EmptyState, { t, mode: 'empty', onCreate: openNew });
      } else if (visible.length === 0) {
        content = h(EmptyState, { t, mode: 'filter', onClear: clearFilters });
      } else {
        content = h(
          'div',
          { className: 'np-grid' },
          visible.map(note => h(NoteCard, { key: note.id, note, t, onOpen: openNote })),
        );
      }

      const editorPaper = editor ? paperOf(editor.color) : null;

      return h(
        'div',
        { className: 'np-page', 'data-notepaper': 'true' },
        h('style', { 'data-notepaper-style': 'true' }, CSS_TEXT),
        h(
          'div',
          { className: 'np-pageInner', 'aria-hidden': editor ? 'true' : undefined, inert: editor ? true : undefined },
          h(Hero, { t, canCreate: notes !== null, onCreate: openNew }),
          notes !== null
            ? h(Toolbar, {
                t,
                query,
                onQueryChange: setQuery,
                colorFilter,
                onColorFilter: setColorFilter,
                shown: visible.length,
                total,
                searchRef,
              })
            : null,
          h('section', { className: 'np-content', 'aria-label': t('note.listLabel') }, content),
        ),
        editor
          ? h(EditorModal, {
              key: editor.id,
              draft: editor,
              paper: editorPaper,
              t,
              status: saveStatus,
              returnFocus: returnFocusRef.current,
              onClose: closeEditor,
              onChange: updateDraft,
              onRetry: retrySave,
              onDelete: deleteCurrentNote,
            })
          : null,
        h(Toast, { toast, t, onDismiss: () => setToast(null) }),
      );
    }

    function apply(ctx) {
      if (!ctx || !ctx.slots) return;
      let t = key => zh[key] ?? key;
      try {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'notepaper: dictionaries');
        t = ctx.locale.bind(NS);
      } catch (error) {
        try {
          console.warn('[notepaper] locale unavailable', error);
        } catch {
          /* logging must never break registration */
        }
      }
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID,
            locale: NS,
          },
          NotepaperPage,
        ),
      );
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 2,
            locale: NS,
            label: () => t('panel.label'),
          },
          NotepaperPanelIcon,
        ),
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply,
      __test: {
        NS,
        PANEL_ID,
        API_BASE,
        AUTOSAVE_MS,
        COLOR_ORDER,
        PAPER,
        paperOf,
        isBlankNewDraft,
        zh,
        en,
        tr,
        errorText,
        normalizeServerNote,
        sortNotes,
        filterNotes,
        visibleNotes,
        formatRelativeTime,
        saveStateMeta,
        NotepaperPanelIcon,
      },
    };
  },
});
