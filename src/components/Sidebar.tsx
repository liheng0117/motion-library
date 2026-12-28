import type { ComponentType } from 'react';
import type { CategoryInfo, LibraryData, ViewMode } from '../types';
import { BoxIcon, CloseIcon, FilmIcon, GithubIcon, HeartIcon, LayersIcon, PlayIcon, SparkIcon } from './Icons';

interface SidebarProps {
  data: LibraryData;
  view: ViewMode;
  onView: (view: ViewMode) => void;
  category: string;
  onCategory: (category: string) => void;
  counts: Record<ViewMode, number>;
  open: boolean;
  onClose: () => void;
}

const VIEW_ITEMS: Array<{
  id: ViewMode;
  label: string;
  icon: ComponentType<{ size?: number }>;
  hint: string;
}> = [
  { id: 'all', label: '全部组件', icon: LayersIcon, hint: '完整上游归档' },
  { id: 'curated', label: '精选封装', icon: SparkIcon, hint: '统一 API' },
  { id: 'interactive', label: '可交互', icon: PlayIcon, hint: '支持操作体验' },
  { id: 'motion', label: '纯动画', icon: FilmIcon, hint: '演示型动效' },
  { id: 'favorites', label: '我的收藏', icon: HeartIcon, hint: '保存在本机' },
];

function CategoryButton({
  category,
  active,
  onClick,
}: {
  category: CategoryInfo | { id: string; label: string; count: number };
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`side-link side-category ${active ? 'is-active' : ''}`} onClick={onClick}>
      <span className="side-link-label">{category.label}</span>
      <span className="side-count">{category.count}</span>
    </button>
  );
}

export function Sidebar({ data, view, onView, category, onCategory, counts, open, onClose }: SidebarProps) {
  const total = data.components.length;

  return (
    <>
      <div className={`sidebar-backdrop ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="组件库导航">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <span>M</span>
          </div>
          <div className="brand-text">
            <strong>动效组件库</strong>
            <span>夏夏动效库 · 开源衍生</span>
          </div>
          <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="关闭导航">
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="sidebar-scroll">
          <section className="side-section">
            <div className="side-heading">浏览</div>
            <nav className="side-nav">
              {VIEW_ITEMS.map((entry) => {
                const Icon = entry.icon;
                const active = view === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className={`side-link side-view ${active ? 'is-active' : ''}`}
                    onClick={() => {
                      onView(entry.id);
                      onClose();
                    }}
                    title={entry.hint}
                  >
                    <Icon size={16} />
                    <span className="side-link-label">{entry.label}</span>
                    <span className="side-count">{counts[entry.id]}</span>
                  </button>
                );
              })}
            </nav>
          </section>

          <section className="side-section">
            <div className="side-heading">
              <span>分类</span>
              <span className="side-heading-count">{data.categories.length}</span>
            </div>
            <div className="side-list">
              <CategoryButton
                category={{ id: 'all', label: '全部分类', count: total }}
                active={category === 'all'}
                onClick={() => {
                  onCategory('all');
                  onClose();
                }}
              />
              {data.categories.map((entry) => (
                <CategoryButton
                  key={entry.id}
                  category={entry}
                  active={category === entry.id}
                  onClick={() => {
                    onCategory(entry.id);
                    onClose();
                  }}
                />
              ))}
            </div>
          </section>

          <section className="side-section side-about">
            <div className="side-heading">关于</div>
            <div className="side-about-card">
              <BoxIcon size={16} />
              <div>
                <strong>MIT 开源许可</strong>
                <p>
                  上游 {total} 组动效来自夏夏的AI灵感，保留原作者署名与各组件的独立许可文件。
                </p>
              </div>
            </div>
            <a className="side-repo-link" href={data.upstream.repo} target="_blank" rel="noreferrer">
              <GithubIcon size={16} />
              <span>查看上游仓库</span>
              <span className="side-commit">{data.upstream.commit.slice(0, 7)}</span>
            </a>
          </section>
        </div>
      </aside>
    </>
  );
}
