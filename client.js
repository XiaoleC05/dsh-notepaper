window.__ModuleLoader__.load({
  id: 'dsh-notepaper',
  factory(require) {
    const React = require('react');
    const { createPortal } = require('react-dom');
    const {
      Button, Tooltip, Toast, IconCheckOutlineRegular, IconChevronRightOutlineRegular,
      IconCloseOutlineRegular, IconPinFillRegular, IconPinOutlineRegular, IconPlusOutlineRegular,
      IconSearchOutlineRegular, IconTrashOutlineRegular, IconWarningOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives');
    const h = React.createElement;
    const { useState, useEffect, useLayoutEffect, useRef, useMemo, useSyncExternalStore } = React;

    const NS = 'notepaper';
    const PANEL_ID = 'notepaper';
    const API_BASE = '/notepaper/api';
    const AUTOSAVE_MS = 650;
    const TITLE_MAX = 160;
    const BODY_MAX = 20000;
    const COLOR_ORDER = ['yellow', 'peach', 'rose', 'mint', 'sky', 'lavender', 'cream'];

    // The persisted color IDs are stable. Only their presentation follows the host palette.
    const PAPER = {
      yellow: 'var(--dsw-static-amber-500)',
      peach: 'color-mix(in srgb, var(--dsw-static-amber-600), var(--dsw-static-red-400) 35%)',
      rose: 'var(--dsw-static-red-400)',
      mint: 'var(--dsw-static-green-500)',
      sky: 'var(--dsw-static-blue-500)',
      lavender: 'var(--dsw-static-violet-400)',
      cream: 'color-mix(in srgb, var(--dsw-static-neutral-400), var(--dsw-static-amber-100) 42%)',
    };

    const zh = {
      'panel.label': '便签',
      'page.new': '新建便签',
      'page.storage': '自动保存到本机',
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
      'state.loadErrorBody': '请确认便签插件已启用，然后重试',
      'state.retry': '重试',
      'empty.title': '暂无便签',
      'empty.body': '新建便签，随手记录想法或待办',
      'empty.filterTitle': '没有匹配的便签',
      'empty.filterBody': '试试其他关键词，或清除筛选',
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
      'editor.colorLabel': '便签颜色',
      'editor.close': '关闭',
      'editor.done': '完成',
      'editor.delete': '删除',
      'editor.deleteConfirmTitle': '删除这张便签？',
      'editor.deleteConfirmBody': '删除后无法恢复',
      'editor.deleting': '正在删除…',
      'editor.deleteFailed': '删除失败，请重试',
      'editor.cancel': '取消',
      'editor.confirmDelete': '确认删除',
      'editor.saved': '已保存',
      'editor.new': '新便签',
      'editor.dirty': '有未保存更改',
      'editor.saving': '保存中…',
      'editor.saveError': '保存失败',
      'editor.retry': '重试',
      'editor.unsaved': '未保存',
      'toast.dismiss': '关闭',
      'toast.deleted': '便签已删除',
      'toast.saveFailed': '保存失败，草稿仍在便签列表中',
      'error.forbidden': '仅工作区所有者可以使用便签',
      'error.network': '无法连接 DSH 服务',
      'error.note_limit': '便签数量已达上限',
      'error.invalid_note': '便签内容无效',
      'error.too_large': '便签内容过长',
      'error.unsupported_file': '请求格式不正确',
      'error.method_not_allowed': '请求方式不被支持',
      'error.not_found': '找不到便签接口',
      'error.internal_error': '服务器内部错误',
      'error.invalid_request': '请求无效',
      'error.invalid_response': 'DSH 返回了无法识别的内容',
      'error.request_failed': '请求失败',
      'error.fallback': '请求失败',
    };

    const en = {
      'panel.label': 'Notepaper',
      'page.new': 'New note',
      'page.storage': 'Saved automatically on this device',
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
      'state.loadErrorBody': 'Make sure the Notepaper plugin is enabled, then try again.',
      'state.retry': 'Try again',
      'empty.title': 'No notes yet',
      'empty.body': 'Create a note to capture a thought or a to-do.',
      'empty.filterTitle': 'No notes match',
      'empty.filterBody': 'Try another search or clear the filters.',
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
      'editor.colorLabel': 'Note color',
      'editor.close': 'Close',
      'editor.done': 'Done',
      'editor.delete': 'Delete',
      'editor.deleteConfirmTitle': 'Delete this note?',
      'editor.deleteConfirmBody': 'This can’t be undone.',
      'editor.deleting': 'Deleting…',
      'editor.deleteFailed': 'Couldn’t delete the note. Try again.',
      'editor.cancel': 'Cancel',
      'editor.confirmDelete': 'Delete note',
      'editor.saved': 'Saved',
      'editor.new': 'New note',
      'editor.dirty': 'Unsaved changes',
      'editor.saving': 'Saving…',
      'editor.saveError': 'Couldn’t save',
      'editor.retry': 'Retry',
      'editor.unsaved': 'Not saved',
      'toast.dismiss': 'Dismiss',
      'toast.deleted': 'Note deleted',
      'toast.saveFailed': 'Couldn’t save. Your draft is still in the notes list.',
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
      return { '--np-accent': paper };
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

    const ICONS = {
      plus: IconPlusOutlineRegular,
      search: IconSearchOutlineRegular,
      close: IconCloseOutlineRegular,
      pin: IconPinOutlineRegular,
      pinned: IconPinFillRegular,
      trash: IconTrashOutlineRegular,
      arrow: IconChevronRightOutlineRegular,
      check: IconCheckOutlineRegular,
      alert: IconWarningOutlineRegular,
    };

    function Icon({ name, size = 16 }) {
      return h(ICONS[name], { size, 'aria-hidden': true });
    }

    function IconButton({ label, name, size = 16, ...props }) {
      return h(Tooltip, { label, side: 'bottom', portal: true, disabled: props.disabled },
        h(Button, { size: 'sm', className: 'np-button np-iconButton', 'aria-label': label, ...props },
          h(Icon, { name, size }),
        ),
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

    const CSS_TEXT = `
.np-page, .np-page *, .np-modalRoot, .np-modalRoot * { box-sizing: border-box; }
.np-page, .np-modalRoot {
  color: var(--dsw-alias-label-primary);
  font: 400 13px/20px var(--dsw-font-family);
  --np-paper-ink: var(--dsw-alias-label-primary);
  --np-paper-muted: var(--dsw-alias-label-secondary);
  --np-error-ink: color-mix(in srgb, var(--dsw-alias-state-error-primary), var(--np-paper-ink));
}
.np-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--dsw-alias-bg-base);
  container: notepaper / inline-size;
}
.np-pageInner {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  --dsh-scrollbar-track-margin: 4px;
}
.np-header {
  flex: none;
  padding-block: calc(var(--dsh-frame-top-clearance, 0px) + 8px) 8px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.np-column { width: min(100%, 960px); margin-inline: auto; padding-inline: 20px; }
.np-headerRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 48px;
}
.np-heading { min-width: 0; overflow-wrap: anywhere; }
.np-pageTitle, .np-dialogTitle { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
.np-meta { margin: 0; color: var(--dsw-alias-label-secondary); }
.np-page .np-button, .np-modalRoot .np-button {
  flex: none;
  font-family: inherit;
  font-weight: 500;
}
.np-page .np-button, .np-modalRoot .np-button { font-size: 13px; line-height: 20px; }
.np-button:active:enabled { background: var(--dsw-alias-interactive-bg-active); }
.np-buttonPrimary:active:enabled {
  background: color-mix(in srgb, var(--dsw-alias-button-primary-fill) 82%, var(--dsw-alias-label-primary-foreground));
}
.np-page button:focus-visible, .np-modalRoot button:focus-visible,
.np-modalRoot input:focus-visible, .np-modalRoot textarea:focus-visible, .np-search:focus-within {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.np-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-block: 16px;
}
.np-search {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  flex: 1 1 180px;
  min-width: 0;
  padding-inline: 8px 3px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
}
.np-search svg { flex: none; }
.np-searchInput {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
}
.np-searchInput::placeholder { color: var(--dsw-alias-label-secondary); opacity: 1; }
.np-searchInput::-webkit-search-cancel-button { display: none; }
.np-search > .np-iconButton { width: 28px; }
.np-filters, .np-colors { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.np-toolbarMeta { margin-inline-start: auto; white-space: nowrap; }

.np-paper {
  --np-paper-fill: color-mix(in srgb, var(--dsw-alias-settings-card-fill), var(--np-accent) 8%);
  --np-paper-edge: color-mix(in srgb, var(--np-paper-ink), var(--np-accent) 62%);
}
.np-page .np-swatch, .np-modalRoot .np-swatch, .np-iconButton {
  width: 28px;
  padding: 0;
}
.np-page .np-swatch, .np-modalRoot .np-swatch {
  border: 1px solid var(--np-paper-edge);
  background: var(--np-paper-fill);
  color: var(--np-paper-ink);
}
.np-filterAll[aria-pressed="true"], .np-pinButton[aria-pressed="true"] {
  background: var(--dsw-alias-button-ghost-active-fill);
}
.np-filterAll svg { visibility: hidden; }
.np-filterAll[aria-pressed="true"] svg { visibility: visible; }
.np-content { display: flex; flex: 1 0 auto; flex-direction: column; padding-block-end: 24px; }
.np-grid, .np-skeletonGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 244px), 1fr));
  align-items: stretch;
  gap: 12px;
}
.np-note, .np-skeletonCard {
  min-width: 0;
  min-height: 156px;
  padding: 12px 14px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill);
}
.np-note {
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: var(--np-paper-fill);
  color: var(--np-paper-ink);
  cursor: pointer;
  font: inherit;
  text-align: start;
}
.np-note:active { box-shadow: inset 0 0 0 100vmax color-mix(in srgb, var(--dsw-alias-interactive-bg-active) 60%, transparent); }
.np-noteTop, .np-noteFoot, .np-noteTags, .np-noteOpen, .np-pinTag, .np-saveState {
  display: flex;
  align-items: center;
  gap: 4px;
}
.np-noteTop { min-height: 20px; justify-content: space-between; }
.np-noteTags { flex-wrap: wrap; justify-content: flex-end; column-gap: 8px; }
.np-noteGlyph { flex: none; width: 12px; height: 4px; border-radius: var(--dsw-radius-xs); background: var(--np-paper-edge); }
.np-noteTitle, .np-noteBody {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.np-noteTitle { -webkit-line-clamp: 2; font-weight: 500; }
.np-noteBody { -webkit-line-clamp: 5; white-space: pre-wrap; }
.np-noteTags, .np-noteFoot, .np-placeholder { color: var(--np-paper-muted); }
.np-noteFoot { justify-content: space-between; margin-block-start: auto; padding-block-start: 4px; }
.np-noteOpen { flex: none; }
.np-noteTime { min-width: 0; overflow-wrap: anywhere; }

.np-empty, .np-error {
  display: grid;
  justify-items: center;
  gap: 4px;
  margin: auto;
  padding: 24px 12px;
  max-width: 42ch;
  text-align: center;
  overflow-wrap: anywhere;
}
.np-emptyTitle, .np-errorTitle { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
.np-emptyBody, .np-errorBody { margin: 0 0 8px; color: var(--dsw-alias-label-secondary); }
.np-notice {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-block-end: 12px;
}
.np-skeletonCard { display: grid; align-content: start; gap: 12px; }
.np-skeletonLine {
  display: block;
  height: 12px;
  border-radius: var(--dsw-radius-xs);
  background: var(--dsw-alias-bg-skeleton);
}
.np-skeletonLine--short { width: 38%; }
.np-skeletonLine--medium { width: 64%; }
.np-skeletonLine--long { width: 92%; }
.np-srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.np-modalRoot {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(16px, var(--dsh-frame-overlay-top, 24px)) 16px;
  padding-block-start: max(16px, var(--dsh-frame-overlay-top, 24px), calc(var(--dsh-frame-top-clearance, 0px) + 8px));
}
.np-modalMask {
  position: absolute;
  inset: var(--dsh-frame-chrome-top, 0px) 0 0;
  background: var(--dsw-alias-bg-mask-1);
}
.np-editor {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: 100%;
  min-height: 0;
  padding: 8px 8px 12px;
  border: 0;
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  box-shadow: var(--dsw-elevation-prominent);
}
.np-editorScroll {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 4px 8px;
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  --dsh-scrollbar-track-margin: 6px;
}
.np-editorTop, .np-editorFoot, .np-editorActions, .np-confirmActions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.np-editorTop { flex: none; justify-content: space-between; padding: 4px 8px 8px; }
.np-editorTop .np-editorControls { display: flex; gap: 4px; }
.np-fields {
  display: grid;
  gap: 8px;
  padding: 12px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-lg);
  background: var(--np-paper-fill);
  color: var(--np-paper-ink);
}
.np-editorTitle, .np-editorBody {
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: inherit;
  font: inherit;
}
.np-editorTitle { font-size: 16px; line-height: 24px; font-weight: 500; }
.np-editorBody {
  display: block;
  height: clamp(128px, 35dvh, 340px);
  resize: none;
  overflow: auto;
  overflow-wrap: anywhere;
  --dsh-scrollbar-track-margin: 4px;
}
@media (max-height: 480px) {
  .np-editorBody { height: 112px; }
}
.np-editorTitle::placeholder, .np-editorBody::placeholder { color: var(--np-paper-muted); opacity: 1; }
.np-confirm {
  display: grid;
  gap: 8px;
  margin-block-start: 12px;
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 42%, transparent);
  border-radius: var(--dsw-radius-lg);
}
.np-confirmTitle { margin: 0; font-weight: 500; }
.np-confirmBody, .np-deleteError { margin: 0; overflow-wrap: anywhere; }
.np-confirmBody, .np-saveState { color: var(--dsw-alias-label-secondary); }
.np-confirmActions { justify-content: flex-end; }
.np-deleteStatus { flex: 1 1 120px; min-width: 0; overflow-wrap: anywhere; }
.np-editor .np-buttonDanger, .np-deleteError, .np-saveState[data-status="error"] { color: var(--np-error-ink); }
.np-editorFoot { flex: none; justify-content: space-between; gap: 8px 12px; padding: 8px 8px 0; }
.np-editorActions { justify-content: flex-end; margin-inline-start: auto; }
.np-saveWrap { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; min-height: 28px; overflow-wrap: anywhere; }
.np-statusDot { flex: none; width: 6px; height: 6px; border-radius: 50%; corner-shape: round; background: var(--dsw-alias-state-idle-primary); }
.np-saveState[data-status="saved"] .np-statusDot { background: var(--dsw-alias-state-success-primary); }
.np-saveState[data-status="saving"] .np-statusDot { background: var(--dsw-alias-state-business-primary); }
.np-saveState[data-status="dirty"] .np-statusDot, .np-saveState[data-status="unsaved"] .np-statusDot { background: var(--dsw-alias-state-warn-primary); }
.np-saveState[data-status="error"] .np-statusDot { background: var(--dsw-alias-state-error-primary); }

@media (hover: hover) {
  .np-note:hover { box-shadow: inset 0 0 0 100vmax var(--dsw-alias-interactive-bg-hover); }
  .np-page .np-swatch:hover:enabled, .np-modalRoot .np-swatch:hover:enabled {
    background: color-mix(in srgb, var(--np-paper-fill), var(--np-paper-edge) 10%);
  }
  .np-editor .np-buttonDanger:hover:enabled { background: var(--dsw-alias-interactive-bg-hover-danger); }
}
.np-page .np-swatch:active:enabled, .np-modalRoot .np-swatch:active:enabled {
  background: color-mix(in srgb, var(--np-paper-fill), var(--np-paper-edge) 16%);
}
@container notepaper (max-width: 560px) {
  .np-column { padding-inline: 16px; }
  .np-search { flex-basis: 100%; }
}
@media (max-width: 560px) {
  .np-modalRoot { padding-inline: 12px; }
  .np-editorActions { width: 100%; }
  .np-saveWrap { margin-inline-end: auto; }
}
@media (pointer: coarse) {
  .np-searchInput, .np-editorBody { font-size: 16px; }
}
`;

    function PageHeader({ t, canCreate, onCreate, createRef }) {
      return h('header', { className: 'np-header' },
        h('div', { className: 'np-column np-headerRow' },
          h('div', { className: 'np-heading' },
            h('h1', { className: 'np-pageTitle' }, t('panel.label')),
            h('p', { className: 'np-meta' }, t('page.storage')),
          ),
          h(Button, {
            ref: createRef, variant: 'primary', className: 'np-button np-buttonPrimary',
            onClick: onCreate, disabled: !canCreate, icon: h(Icon, { name: 'plus' }),
          }, t('page.new')),
        ),
      );
    }

    function Swatch({ t, color, selected, onClick, disabled }) {
      const label = t('color.' + color);
      return h(Tooltip, { label, side: 'bottom', portal: true, disabled },
        h(Button, {
          size: 'sm', className: 'np-button np-swatch np-paper',
          'aria-label': label, 'aria-pressed': selected, disabled,
          style: paperStyle(PAPER[color]), onClick,
        }, selected ? h(Icon, { name: 'check', size: 14 }) : null),
      );
    }

    function Toolbar({ t, query, onQueryChange, colorFilter, onColorFilter, shown, total, searchRef }) {
      const clear = () => {
        onQueryChange('');
        searchRef.current?.focus();
      };
      return h('div', { className: 'np-toolbar' },
        h('div', { className: 'np-search', role: 'search' },
          h(Icon, { name: 'search' }),
          h('input', {
            ref: searchRef, className: 'np-searchInput', type: 'search', value: query,
            placeholder: t('toolbar.searchPlaceholder'), 'aria-label': t('toolbar.searchLabel'),
            autoComplete: 'off', onChange: event => onQueryChange(event.target.value),
          }),
          query !== '' ? h(IconButton, { label: t('toolbar.clearSearch'), name: 'close', size: 14, onClick: clear }) : null,
        ),
        h('div', { className: 'np-filters', role: 'group', 'aria-label': t('toolbar.filterLabel') },
          h(Button, {
            size: 'sm', variant: 'outline', className: 'np-button np-filterAll',
            'aria-pressed': colorFilter === 'all', icon: h(Icon, { name: 'check', size: 14 }),
            onClick: () => onColorFilter('all'),
          }, t('toolbar.all')),
          COLOR_ORDER.map(color => h(Swatch, {
            key: color, t, color, selected: colorFilter === color,
            onClick: () => onColorFilter(colorFilter === color ? 'all' : color),
          })),
        ),
        h('span', { className: 'np-meta np-toolbarMeta', 'aria-live': 'polite' }, tr(t('toolbar.count'), { shown, total })),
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
          className: 'np-note np-paper',
          style: paperStyle(paper),
          'aria-label': tr(t('note.openLabel'), { title }),
          onClick: event => onOpen(note, event?.currentTarget),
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
      const filtered = mode === 'filter';
      return h('div', { className: 'np-empty' },
        h('h2', { className: 'np-emptyTitle' }, t(filtered ? 'empty.filterTitle' : 'empty.title')),
        h('p', { className: 'np-emptyBody' }, t(filtered ? 'empty.filterBody' : 'empty.body')),
        h(Button, {
          variant: filtered ? 'outline' : 'primary',
          className: filtered ? 'np-button' : 'np-button np-buttonPrimary',
          onClick: filtered ? onClear : onCreate,
        }, t(filtered ? 'empty.clear' : 'page.new')),
      );
    }

    function SaveState({ draft, status, t, onRetry, disabled }) {
      const statusRef = useRef(null);
      const info = saveStateMeta(draft, status, t);
      return h(
        'span',
        { className: 'np-saveWrap' },
        h(
          'span',
          { ref: statusRef, className: 'np-saveState', 'data-status': info.key, role: 'status', tabIndex: -1 },
          h('span', { className: 'np-statusDot', 'aria-hidden': true }),
          info.label,
        ),
        info.key === 'error' && typeof onRetry === 'function'
          ? h(Button, { size: 'sm', className: 'np-button', disabled, onClick: () => {
            statusRef.current?.focus();
            onRetry();
          } }, t('editor.retry'))
          : null,
      );
    }

    // A body portal needs to isolate the whole host frame, including its navigation.
    function isolateBackground(layer) {
      const backgrounds = [...layer.ownerDocument.body.children].filter(element =>
        element !== layer && typeof element.inert === 'boolean' &&
        !['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE'].includes(element.tagName),
      );
      const previous = backgrounds.map(element => [element, element.inert, element.getAttribute('aria-hidden')]);
      for (const [element] of previous) {
        element.inert = true;
        element.setAttribute('aria-hidden', 'true');
      }
      return () => {
        for (const [element, wasInert, ariaHidden] of previous) {
          element.inert = wasInert;
          if (ariaHidden === null) element.removeAttribute('aria-hidden');
          else element.setAttribute('aria-hidden', ariaHidden);
        }
      };
    }

    function EditorModal({
      draft, paper, t, status, deleting, deleteError, returnFocus, fallbackFocus,
      onClose, onChange, onRetry, onDelete, onClearDeleteError,
    }) {
      const layerRef = useRef(null);
      const dialogRef = useRef(null);
      const titleRef = useRef(null);
      const bodyRef = useRef(null);
      const cancelRef = useRef(null);
      const confirmRef = useRef(null);
      const deleteRef = useRef(null);
      const [confirming, setConfirming] = useState(false);
      const stateRef = useRef(null);
      stateRef.current = { confirming, deleting, onClose, onClearDeleteError };

      function cancelDelete() {
        setConfirming(false);
        stateRef.current.onClearDeleteError();
      }

      useLayoutEffect(() => {
        const layer = layerRef.current;
        const dialog = dialogRef.current;
        const doc = layer.ownerDocument;
        const previous = returnFocus || doc.activeElement;
        const scrollLock = doc.body.style.overflow;
        const initial = draft.title.trim() === '' ? titleRef.current : bodyRef.current;
        initial.focus({ preventScroll: true });
        initial.setSelectionRange(initial.value.length, initial.value.length);
        const restoreBackground = isolateBackground(layer);
        doc.body.style.overflow = 'hidden';

        const handleFocus = event => {
          if (!dialog.contains(event.target)) dialog.focus({ preventScroll: true });
        };
        const handleKey = event => {
          if (event.isComposing || event.keyCode === 229) return;
          const state = stateRef.current;
          if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (state.deleting || event.repeat) return;
            if (event.key === 'Escape' && state.confirming) cancelDelete();
            else state.onClose();
            return;
          }
          if (event.key !== 'Tab') return;
          const items = [...dialog.querySelectorAll('button:enabled, input:enabled, textarea:enabled')];
          const first = items[0];
          const last = items.at(-1);
          const active = doc.activeElement;
          if (!first || !items.includes(active) || active === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last || dialog : first || dialog).focus();
          }
        };
        doc.addEventListener('focusin', handleFocus);
        doc.defaultView.addEventListener('keydown', handleKey, true);
        return () => {
          doc.removeEventListener('focusin', handleFocus);
          doc.defaultView.removeEventListener('keydown', handleKey, true);
          restoreBackground();
          doc.body.style.overflow = scrollLock;
          queueMicrotask(() => {
            if (layer.isConnected || (doc.activeElement !== doc.body && !layer.contains(doc.activeElement))) return;
            const target = previous?.isConnected && !previous.closest('[inert], [hidden]')
              ? previous : fallbackFocus.current;
            if (target?.isConnected) target.focus({ preventScroll: true });
          });
        };
      }, []);

      const confirmingBefore = useRef(false);
      useLayoutEffect(() => {
        if (deleting) dialogRef.current.focus({ preventScroll: true });
        else if (confirming) (deleteError ? confirmRef.current : cancelRef.current)?.focus();
        else if (confirmingBefore.current) deleteRef.current?.focus();
        confirmingBefore.current = confirming;
      }, [confirming, deleting, deleteError]);

      return createPortal(h('div', { ref: layerRef, className: 'np-modalRoot', 'data-notepaper-modal': 'true' },
        h('div', { className: 'np-modalMask', onClick: onClose, 'aria-hidden': true }),
        h('div', {
          ref: dialogRef, className: 'np-editor', role: 'dialog', 'aria-modal': 'true',
          'aria-label': t('editor.dialogLabel'), tabIndex: -1,
        },
          h('div', { className: 'np-editorTop' },
            h('h2', { className: 'np-dialogTitle' }, t('editor.dialogLabel')),
            h('div', { className: 'np-editorControls' },
              h(Button, {
                size: 'sm', className: 'np-button np-pinButton',
                'aria-pressed': draft.pinned, disabled: deleting,
                icon: h(Icon, { name: draft.pinned ? 'pinned' : 'pin' }),
                onClick: () => onChange({ pinned: !draft.pinned }),
              }, t('editor.pin')),
              h(IconButton, { label: t('editor.close'), name: 'close', disabled: deleting, onClick: onClose }),
            ),
          ),
          h('div', { className: 'np-editorScroll' },
            h('div', { className: 'np-fields np-paper', style: paperStyle(paper) },
              h('input', {
                ref: titleRef, className: 'np-editorTitle', type: 'text', value: draft.title,
                placeholder: t('editor.titlePlaceholder'), 'aria-label': t('editor.titleLabel'),
                maxLength: TITLE_MAX, autoComplete: 'off', spellCheck: true, disabled: deleting,
                onChange: event => onChange({ title: event.target.value }),
              }),
              h('textarea', {
                ref: bodyRef, className: 'np-editorBody', value: draft.body,
                placeholder: t('editor.bodyPlaceholder'), 'aria-label': t('editor.bodyLabel'),
                maxLength: BODY_MAX, spellCheck: true, disabled: deleting,
                onChange: event => onChange({ body: event.target.value }),
              }),
            ),
            confirming ? h('div', {
              className: 'np-confirm', role: 'group',
              'aria-labelledby': 'np-delete-confirm-title', 'aria-describedby': 'np-delete-confirm-body',
            },
              h('div', null,
                h('p', { className: 'np-confirmTitle', id: 'np-delete-confirm-title' }, t('editor.deleteConfirmTitle')),
                h('p', { className: 'np-confirmBody', id: 'np-delete-confirm-body' }, t('editor.deleteConfirmBody')),
              ),
              h('div', { className: 'np-confirmActions' },
                h('span', { className: deleting ? 'np-deleteStatus' : 'np-deleteStatus np-deleteError', role: 'status' },
                  deleting ? t('editor.deleting') : deleteError ? t('editor.deleteFailed') : '',
                ),
                h(Button, {
                  ref: cancelRef, size: 'sm', className: 'np-button', disabled: deleting, onClick: cancelDelete,
                }, t('editor.cancel')),
                h(Button, {
                  ref: confirmRef, size: 'sm', variant: 'outline', className: 'np-button np-buttonDanger',
                  disabled: deleting, onClick: onDelete,
                }, t('editor.confirmDelete')),
              ),
            ) : null,
          ),
          h('div', { className: 'np-editorFoot' },
            h('div', { className: 'np-colors', role: 'group', 'aria-label': t('editor.colorLabel') },
              COLOR_ORDER.map(color => h(Swatch, {
                key: color, t, color, selected: draft.color === color, disabled: deleting,
                onClick: () => onChange({ color }),
              })),
            ),
            h('div', { className: 'np-editorActions' },
              h(SaveState, { draft, status, t, onRetry, disabled: deleting }),
              h(Button, {
                ref: deleteRef, size: 'sm', className: 'np-button np-buttonDanger',
                disabled: deleting || confirming, icon: h(Icon, { name: 'trash' }),
                onClick: () => setConfirming(true),
              }, t('editor.delete')),
              h(Button, {
                size: 'sm', variant: 'primary', className: 'np-button np-buttonPrimary',
                disabled: deleting, onClick: onClose,
              }, t('editor.done')),
            ),
          ),
        ),
      ), document.body);
    }

    function createToastSource() {
      let state = null;
      let sequence = 0;
      const listeners = new Set();
      const publish = next => {
        state = next;
        for (const listener of listeners) listener();
      };
      return {
        getSnapshot: () => state,
        subscribe(listener) {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        report(key, tone) {
          publish({ key, tone, id: ++sequence });
        },
        dismiss(notice) {
          if (state === notice) publish(null);
        },
      };
    }

    const toastSource = createToastSource();

    function NotepaperToast({ t }) {
      const notice = useSyncExternalStore(toastSource.subscribe, toastSource.getSnapshot);
      if (!notice) return null;
      const dismiss = () => toastSource.dismiss(notice);
      return h(Toast, {
        key: notice.id, text: t(notice.key), tone: notice.tone,
        icon: notice.tone === 'success' ? undefined : h(Icon, { name: 'alert' }),
        holdMs: notice.tone === 'success' ? 3200 : 5000, onDone: dismiss,
        actions: [{ prefix: ' ', label: t('toast.dismiss'), onClick: dismiss }],
      });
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
      const [deleting, setDeleting] = useState(false);
      const [deleteError, setDeleteError] = useState(false);

      const draftRef = useRef(null);
      const editVersionRef = useRef(0);
      const noteVersionRef = useRef(new Map());
      const saveTimerRef = useRef(null);
      const tombstonesRef = useRef(new Set());
      const deletingRef = useRef(false);
      const mountedRef = useRef(false);
      const searchRef = useRef(null);
      const createRef = useRef(null);
      const flushRef = useRef(null);
      const returnFocusRef = useRef(null);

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
          } catch {
            if (tombstonesRef.current.has(id) || !isLatest()) return;
            if (mountedRef.current && openHere()) setSaveStatus('error');
            else toastSource.report('toast.saveFailed', 'error');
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
        mountedRef.current = true;
        return () => {
          mountedRef.current = false;
          if (typeof flushRef.current === 'function') flushRef.current();
        };
      }, []);

      function updateDraft(patch) {
        const previous = draftRef.current;
        if (!previous || deletingRef.current) return;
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

      function openNew(event) {
        if (notes === null || draftRef.current) return;
        const note = makeLocalNote();
        ensureNoteVersion(note.id);
        returnFocusRef.current = event?.currentTarget ?? createRef.current;
        draftRef.current = note;
        setQuery('');
        setColorFilter('all');
        setNotes(list => (list ? [...list, note] : [note]));
        setEditor(note);
        setDeleteError(false);
        setSaveStatus('idle');
      }

      function openNote(note, trigger) {
        if (draftRef.current) return;
        const draft = { ...note };
        ensureNoteVersion(draft.id);
        returnFocusRef.current = trigger ?? createRef.current;
        draftRef.current = draft;
        setEditor(draft);
        setDeleteError(false);
        setSaveStatus('idle');
      }

      function closeEditor() {
        const draft = draftRef.current;
        if (!draft || deletingRef.current) return;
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
        if (!draft || deletingRef.current) return;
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
        if (!draft || deletingRef.current) return;
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        const id = draft.id;
        deletingRef.current = true;
        setDeleting(true);
        setDeleteError(false);
        enqueueWrite(async () => {
          try {
            await request('/notes/delete', { method: 'POST', body: JSON.stringify({ id }) });
            forgetDraft(id);
            noteVersionRef.current.delete(id);
            draftRef.current = null;
            setNotes(list => (list ? list.filter(note => note.id !== id) : list));
            setEditor(null);
            setSaveStatus('idle');
            toastSource.report('toast.deleted', 'success');
          } catch {
            setDeleteError(true);
            if (!mountedRef.current) toastSource.report('editor.deleteFailed', 'error');
          } finally {
            deletingRef.current = false;
            setDeleting(false);
          }
        });
      }

      flushRef.current = () => {
        if (deletingRef.current) return;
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

      const retryLoad = () => setReloadKey(key => key + 1);
      const loadErrorBody = ['forbidden', 'network'].includes(loadError?.code)
        ? errorText(loadError, t) : t('state.loadErrorBody');
      const retryButton = h(Button, { variant: 'outline', className: 'np-button', onClick: retryLoad }, t('state.retry'));
      let content;
      if (loadError && !notes?.length) {
        content = h('div', { className: 'np-error' },
          h('h2', { className: 'np-errorTitle', role: 'alert' }, t('state.loadErrorTitle')),
          h('p', { className: 'np-errorBody' }, loadErrorBody),
          retryButton,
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
        h(
          'div',
          { className: 'np-pageInner' },
          h(PageHeader, { t, canCreate: notes !== null, onCreate: openNew, createRef }),
          notes !== null
            ? h('div', { className: 'np-column' }, h(Toolbar, {
                t,
                query,
                onQueryChange: setQuery,
                colorFilter,
                onColorFilter: setColorFilter,
                shown: visible.length,
                total,
                searchRef,
              }))
            : null,
          h('section', { className: 'np-column np-content', 'aria-label': t('note.listLabel') },
            loadError && notes?.length ? h('div', { className: 'np-notice' },
              h('span', { role: 'alert' }, t('state.loadErrorTitle')), retryButton,
            ) : null,
            content,
          ),
        ),
        editor
          ? h(EditorModal, {
              key: editor.id,
              draft: editor,
              paper: editorPaper,
              t,
              status: saveStatus, deleting, deleteError,
              onClearDeleteError: () => setDeleteError(false),
              returnFocus: returnFocusRef.current,
              fallbackFocus: createRef,
              onClose: closeEditor,
              onChange: updateDraft,
              onRetry: retrySave,
              onDelete: deleteCurrentNote,
            })
          : null,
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
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {};
        const style = document.createElement('style');
        style.dataset.notepaperStyle = 'true';
        style.textContent = CSS_TEXT;
        document.head.append(style);
        return () => style.remove();
      }, 'notepaper: styles');
      ctx.slots.inject('shell.overlay', () =>
        ctx.slots.register({ name: 'shell.overlay', id: 'notepaper.toast', locale: NS }, NotepaperToast),
      );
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
        NoteCard,
        Toolbar,
        EditorModal,
        isolateBackground,
        createToastSource,
        toastSource,
      },
    };
  },
});
