import { useCallback, useEffect, useMemo, useState } from 'react';
import { ComponentCard } from './components/ComponentCard';
import { DetailModal } from './components/DetailModal';
import { CloseIcon, GithubIcon, MenuIcon, SearchIcon, SparkIcon } from './components/Icons';
import { Sidebar } from './components/Sidebar';
import { componentsById, curatedById, library } from './data';
import type { CuratedMeta, ViewMode } from './types';

const FAVORITES_KEY = 'motion-library:favorites';
const TOTAL = library.components.length;

type SortMode = 'new' | 'old' | 'curated';

function loadFavorites(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === 'string' && componentsById.has(id)));
  } catch {
    return new Set();
  }
}

export default function App() {
  const [view, setView] = useState<ViewMode>('all');
  const [category, setCategory] = useState<string>('all');
  const [note, setNote] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortMode>('new');
  const [favorites, setFavorites] = useState<Set<string>>(loadFavorites);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const noteTitleMap = useMemo(
    () => new Map(library.notes.map((entry) => [entry.note, entry.title])),
    [],
  );

  useEffect(() => {
    const syncFromHash = () => {
      const match = /^#component\/(.+)$/.exec(window.location.hash);
      if (!match) {
        setSelectedId(null);
        return;
      }
      const id = decodeURIComponent(match[1]);
      setSelectedId(componentsById.has(id) ? id : null);
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
    } catch {
      // 本地存储不可用时忽略
    }
  }, [favorites]);

  const openComponent = useCallback((id: string) => {
    const nextHash = `#component/${encodeURIComponent(id)}`;
    if (window.location.hash === nextHash) {
      setSelectedId(id);
    } else {
      window.location.hash = `component/${encodeURIComponent(id)}`;
    }
  }, []);

  const closeModal = useCallback(() => {
    if (window.location.hash.startsWith('#component/')) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
    setSelectedId(null);
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const counts = useMemo<Record<ViewMode, number>>(
    () => ({
      all: TOTAL,
      curated: curatedById.size,
      interactive: library.components.filter((item) => item.interaction).length,
      motion: library.components.filter((item) => !item.interaction).length,
      favorites: favorites.size,
    }),
    [favorites],
  );

  const filtered = useMemo(() => {
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    const list = library.components.filter((item) => {
      const curated = curatedById.get(item.id);
      if (view === 'curated' && !curated) return false;
      if (view === 'interactive' && !item.interaction) return false;
      if (view === 'motion' && item.interaction) return false;
      if (view === 'favorites' && !favorites.has(item.id)) return false;
      if (category !== 'all' && item.category !== category) return false;
      if (note !== 'all' && item.note !== note) return false;
      if (tokens.length > 0) {
        const haystack = [
          item.id,
          item.name,
          item.categoryLabel,
          noteTitleMap.get(item.note) ?? '',
          `第 ${item.note} 期`,
          item.implementation,
          item.tools,
          item.prompt,
          curated?.summary ?? '',
          ...(curated?.tags ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!tokens.every((token) => haystack.includes(token))) return false;
      }
      return true;
    });

    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id, 'zh-CN');
    list.sort((a, b) => {
      if (sort === 'curated') {
        const diff = Number(Boolean(curatedById.get(b.id))) - Number(Boolean(curatedById.get(a.id)));
        if (diff !== 0) return diff;
      }
      if (sort === 'old') return a.note - b.note || byId(a, b);
      return b.note - a.note || byId(a, b);
    });
    return list;
  }, [view, category, note, query, sort, favorites, noteTitleMap]);

  const hasFilters = view !== 'all' || category !== 'all' || note !== 'all' || query.trim() !== '';

  const clearFilters = () => {
    setView('all');
    setCategory('all');
    setNote('all');
    setQuery('');
  };

  const categoryLabel = useMemo(
    () => (category === 'all' ? '全部组件' : (library.categories.find((c) => c.id === category)?.label ?? '全部组件')),
    [category],
  );

  const pageTitle = useMemo(() => {
    if (view === 'curated') return '精选封装';
    if (view === 'interactive') return '可交互组件';
    if (view === 'motion') return '纯动画组件';
    if (view === 'favorites') return '我的收藏';
    return categoryLabel;
  }, [view, categoryLabel]);

  const activeNoteInfo = note === 'all' ? null : library.notes.find((entry) => entry.note === note);
  const selectedItem = selectedId ? (componentsById.get(selectedId) ?? null) : null;
  const selectedCurated = selectedId ? curatedById.get(selectedId) : undefined;

  return (
    <div className="app-shell">
      <Sidebar
        data={library}
        view={view}
        onView={(nextView) => {
          setView(nextView);
          setCategory('all');
          setNote('all');
        }}
        category={category}
        onCategory={(nextCategory) => {
          setCategory(nextCategory);
          if (nextCategory !== 'all' && view !== 'all') setView('all');
        }}
        counts={counts}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main">
        <header className="topbar">
          <div className="topbar-row">
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="打开导航"
            >
              <MenuIcon size={20} />
            </button>
            <div className="page-heading">
              <h1>{pageTitle}</h1>
              <p>
                {activeNoteInfo
                  ? `第 ${activeNoteInfo.note} 期 · ${activeNoteInfo.title} · ${activeNoteInfo.count} 组`
                  : `共 ${filtered.length} 组结果 / 全部 ${TOTAL} 组 · ${curatedById.size} 个精选封装`}
              </p>
            </div>
            <div className="topbar-actions">
              <a className="ghost-link" href={library.upstream.repo} target="_blank" rel="noreferrer">
                <GithubIcon size={16} />
                <span>上游仓库</span>
              </a>
            </div>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <SearchIcon size={17} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索组件名、编号、期数或提示词…"
                aria-label="搜索组件"
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setQuery('')}
                  aria-label="清空搜索"
                >
                  <CloseIcon size={14} />
                </button>
              )}
            </div>

            <label className="select-box">
              <span>期数</span>
              <select
                value={note === 'all' ? 'all' : String(note)}
                onChange={(event) => {
                  const value = event.target.value;
                  setNote(value === 'all' ? 'all' : Number(value));
                }}
              >
                <option value="all">全部 40 期</option>
                {library.notes.map((entry) => (
                  <option key={entry.note} value={entry.note}>
                    第 {entry.note} 期 · {entry.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="select-box">
              <span>排序</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                <option value="new">最新期数优先</option>
                <option value="old">最早期数优先</option>
                <option value="curated">精选封装优先</option>
              </select>
            </label>
          </div>

          {hasFilters && (
            <div className="filter-row">
              {view !== 'all' && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => setView('all')}
                  title="移除视图筛选"
                >
                  {pageTitle}
                  <CloseIcon size={12} />
                </button>
              )}
              {category !== 'all' && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => setCategory('all')}
                  title="移除分类筛选"
                >
                  {categoryLabel}
                  <CloseIcon size={12} />
                </button>
              )}
              {note !== 'all' && (
                <button type="button" className="filter-chip" onClick={() => setNote('all')} title="移除期数筛选">
                  第 {note} 期
                  <CloseIcon size={12} />
                </button>
              )}
              {query.trim() && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => setQuery('')}
                  title="清除搜索关键词"
                >
                  “{query.trim()}”
                  <CloseIcon size={12} />
                </button>
              )}
              <button type="button" className="clear-filters" onClick={clearFilters}>
                清除筛选
              </button>
            </div>
          )}
        </header>

        <main className="gallery-wrap">
          {filtered.length > 0 ? (
            <div className="gallery">
              {filtered.map((item) => (
                <ComponentCard
                  key={item.id}
                  item={item}
                  noteTitle={noteTitleMap.get(item.note) ?? `第 ${item.note} 期`}
                  curated={curatedById.get(item.id) as CuratedMeta | undefined}
                  favorite={favorites.has(item.id)}
                  onToggleFavorite={toggleFavorite}
                  onOpen={openComponent}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">
                <SparkIcon size={28} />
              </div>
              <h2>没有找到匹配的组件</h2>
              <p>换一个关键词，或者放宽分类与期数筛选后再试试。</p>
              <button type="button" className="btn btn-primary" onClick={clearFilters}>
                清除全部筛选
              </button>
            </div>
          )}

          <footer className="page-footer">
            <span>
              上游内容：{library.upstream.author} · {library.upstream.license} 许可 · 快照{' '}
              {library.upstream.commit.slice(0, 7)}
            </span>
            <span>本站演示文档与统一 API 封装同样以 MIT 许可发布</span>
          </footer>
        </main>
      </div>

      {selectedItem && (
        <DetailModal
          key={selectedItem.id}
          item={selectedItem}
          noteTitle={noteTitleMap.get(selectedItem.note) ?? `第 ${selectedItem.note} 期`}
          curated={selectedCurated}
          favorite={favorites.has(selectedItem.id)}
          onToggleFavorite={toggleFavorite}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
