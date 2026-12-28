import { useState, type CSSProperties } from 'react';
import type { ComponentItem, CuratedMeta } from '../types';
import { HeartIcon } from './Icons';

interface ComponentCardProps {
  item: ComponentItem;
  noteTitle: string;
  curated?: CuratedMeta;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpen: (id: string) => void;
}

function hueOf(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash % 360;
}

export function ComponentCard({
  item,
  noteTitle,
  curated,
  favorite,
  onToggleFavorite,
  onOpen,
}: ComponentCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const showThumb = Boolean(item.thumbUrl) && !imageFailed;
  const description = curated?.summary ?? item.prompt.replace(/\s+/g, ' ').trim();
  const tags = curated?.tags?.length ? curated.tags.slice(0, 2) : [item.categoryLabel];
  const fallbackStyle = { '--thumb-hue': String(hueOf(item.id)) } as CSSProperties;

  return (
    <article
      className={`card ${curated ? 'is-curated' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`查看 ${item.name}`}
      onClick={() => onOpen(item.id)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(item.id);
        }
      }}
    >
      <div className="card-media">
        {showThumb ? (
          <img
            src={item.thumbUrl ?? ''}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="thumb-fallback" style={fallbackStyle}>
            <span className="thumb-fallback-note">第 {item.note} 期</span>
            <span className="thumb-fallback-name">{item.name.slice(0, 4)}</span>
            <span className="thumb-fallback-cat">{item.categoryLabel}</span>
          </div>
        )}
        <div className="card-badges">
          {curated && <span className="badge badge-curated">精选 API</span>}
          {item.interaction && (
            <span className="badge badge-interactive">
              <i aria-hidden="true" /> 可交互
            </span>
          )}
        </div>
        <button
          type="button"
          className={`fav-btn ${favorite ? 'is-active' : ''}`}
          aria-label={favorite ? `取消收藏 ${item.name}` : `收藏 ${item.name}`}
          aria-pressed={favorite}
          onClick={(event) => {
            event.stopPropagation();
            onToggleFavorite(item.id);
          }}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <HeartIcon size={17} filled={favorite} />
        </button>
        <div className="card-media-footer">
          <span className="issue-chip">第 {item.note} 期</span>
          <span className="duration-chip">{item.durationText}</span>
        </div>
      </div>

      <div className="card-body">
        <div className="card-title-row">
          <h3>{item.name}</h3>
          <span className="card-category">{item.categoryLabel}</span>
        </div>
        <div className="card-note">{noteTitle}</div>
        <p className="card-desc">{description}</p>
        <div className="card-footer">
          <code className="card-id">{item.id}</code>
          <div className="card-tags">
            {tags.map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
