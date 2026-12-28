import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { copyText } from '../lib/clipboard';
import { renderMarkdown } from '../lib/markdown';
import { getCuratedUsageSnippet, mountMotion, type MotionHandle } from '../lib/motion';
import type { ComponentItem, CuratedMeta } from '../types';
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  ExternalIcon,
  GithubIcon,
  HeartIcon,
  RefreshIcon,
  SparkIcon,
} from './Icons';

interface DetailModalProps {
  item: ComponentItem;
  noteTitle: string;
  curated?: CuratedMeta;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}

type PreviewTab = 'page' | 'interactive' | 'api';
type InfoTab = 'overview' | 'prompt' | 'code' | 'source' | 'readme';

interface LoadState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  text: string;
}

function formatValue(value: unknown): string {
  if (value == null) return '—';
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return String(value);
    return value.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  }
  if (Array.isArray(value)) {
    return value.map((entry) => formatValue(entry)).join(' / ');
  }
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function readPlayerValue(handle: MotionHandle): unknown {
  const player = handle.player as Record<string, unknown>;
  if (player.value !== undefined) return player.value;
  if (player.index !== undefined) return player.index;
  if (player.color !== undefined) return player.color;
  if (player.state !== undefined) return player.state;
  return undefined;
}

function unwrapState(payload: unknown): unknown {
  if (payload && typeof payload === 'object' && 'value' in payload) {
    return (payload as { value?: unknown }).value;
  }
  return payload;
}

function CodeBlock({
  code,
  copyKey,
  copied,
  onCopy,
  language = 'html',
}: {
  code: string;
  copyKey: string;
  copied: string | null;
  onCopy: (key: string, text: string) => void;
  language?: string;
}) {
  return (
    <div className="code-block">
      <div className="code-head">
        <span>{language}</span>
        <button type="button" className="mini-btn" onClick={() => onCopy(copyKey, code)}>
          {copied === copyKey ? (
            <CheckIcon size={14} />
          ) : copied === `fail:${copyKey}` ? (
            <CloseIcon size={14} />
          ) : (
            <CopyIcon size={14} />
          )}
          <span>
            {copied === copyKey ? '已复制' : copied === `fail:${copyKey}` ? '复制失败' : '复制'}
          </span>
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function DetailModal({
  item,
  noteTitle,
  curated,
  favorite,
  onToggleFavorite,
  onClose,
}: DetailModalProps) {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('page');
  const [infoTab, setInfoTab] = useState<InfoTab>('overview');
  const [reloadKey, setReloadKey] = useState(0);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [readme, setReadme] = useState<LoadState>({ status: 'idle', text: '' });
  const [source, setSource] = useState<LoadState>({ status: 'idle', text: '' });
  const [apiStatus, setApiStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [apiError, setApiError] = useState('');
  const [apiValue, setApiValue] = useState<unknown>(undefined);
  const [apiNonce, setApiNonce] = useState(0);
  const apiHostRef = useRef<HTMLDivElement | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, [onClose]);

  useEffect(() => {
    setFrameLoaded(false);
  }, [previewTab, reloadKey]);

  useEffect(() => {
    if (infoTab !== 'readme' || readme.status !== 'idle' || !item.readmeUrl) return;
    let alive = true;
    setReadme({ status: 'loading', text: '' });
    fetch(item.readmeUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((text) => {
        if (alive) setReadme({ status: 'ready', text });
      })
      .catch(() => {
        if (alive) setReadme({ status: 'error', text: '' });
      });
    return () => {
      alive = false;
    };
  }, [infoTab, item.readmeUrl]);

  useEffect(() => {
    if (infoTab !== 'source' || source.status !== 'idle' || !item.sourceUrl) return;
    let alive = true;
    setSource({ status: 'loading', text: '' });
    fetch(item.sourceUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((text) => {
        if (alive) setSource({ status: 'ready', text });
      })
      .catch(() => {
        if (alive) setSource({ status: 'error', text: '' });
      });
    return () => {
      alive = false;
    };
  }, [infoTab, item.sourceUrl]);

  useEffect(() => {
    if (previewTab !== 'api' || !curated) return;
    let alive = true;
    const host = apiHostRef.current;
    if (!host) return;
    setApiStatus('loading');
    setApiError('');
    setApiValue(undefined);
    let handle: MotionHandle | null = null;
    const subscriptions: Array<() => void> = [];

    mountMotion(item.id, host, {})
      .then((mounted) => {
        if (!alive) {
          mounted.destroy();
          return;
        }
        handle = mounted;
        setApiValue(readPlayerValue(mounted));
        setApiStatus('ready');
        const update = (payload: unknown) => {
          if (alive) setApiValue(unwrapState(payload));
        };
        subscriptions.push(mounted.on('input', update));
        subscriptions.push(mounted.on('change', update));
        subscriptions.push(mounted.on('preview', update));
        subscriptions.push(mounted.on('state', update));
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setApiStatus('error');
        setApiError(error instanceof Error ? error.message : String(error));
      });

    return () => {
      alive = false;
      for (const off of subscriptions) off();
      handle?.destroy();
    };
  }, [previewTab, curated, item.id, apiNonce]);

  const onCopy = useCallback(async (key: string, text: string) => {
    const ok = await copyText(text);
    setCopied(ok ? key : `fail:${key}`);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 1800);
  }, []);

  const iframeSnippet = useMemo(() => {
    const origin = window.location.origin;
    return `<iframe
  src="${origin}${item.previewUrl}"
  title="${item.name}"
  style="width:100%;aspect-ratio:16/10;border:0;border-radius:12px"
  loading="lazy"
></iframe>`;
  }, [item.name, item.previewUrl]);

  const curatedSnippet = curated ? getCuratedUsageSnippet(curated) : '';
  const directScriptSnippet = curated
    ? `<canvas id="demo-${item.id}" width="${curated.api.canvas[0]}" height="${curated.api.canvas[1]}"></canvas>
<script src="./components/${item.id}/effect.js"></script>
<script>
  window.${curated.api.global}.${curated.api.member}
    .mount(document.getElementById('demo-${item.id}'), ${JSON.stringify(curated.api.defaults, null, 2)});
</script>`
    : '';

  const upstreamSourceLink = `https://github.com/xiaxia-motion/xiaxia-motion-library/blob/main/${item.sourceUrlPath}`;
  const upstreamZipLink = `https://github.com/xiaxia-motion/xiaxia-motion-library/raw/main/${item.zipPath}`;

  const previewSrc =
    previewTab === 'interactive' && item.interactiveUrl ? item.interactiveUrl : item.previewUrl;

  const infoTabs: Array<{ id: InfoTab; label: string }> = [
    { id: 'overview', label: '概览' },
    { id: 'prompt', label: '提示词' },
    { id: 'code', label: '接入代码' },
    { id: 'source', label: '源码' },
    { id: 'readme', label: '说明文档' },
  ];

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={item.name}>
        <header className="modal-head">
          <div className="modal-title">
            <div className="modal-heading-row">
              <h2>{item.name}</h2>
              {curated && <span className="badge badge-curated">精选 API</span>}
              {item.interaction && (
                <span className="badge badge-interactive">
                  <i aria-hidden="true" /> 可交互
                </span>
              )}
            </div>
            <div className="modal-sub">
              <code>{item.id}</code>
              <span>第 {item.note} 期 · {noteTitle}</span>
              <span>{item.categoryLabel}</span>
              <span>{item.durationText}</span>
            </div>
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className={`modal-fav ${favorite ? 'is-active' : ''}`}
              onClick={() => onToggleFavorite(item.id)}
              aria-pressed={favorite}
            >
              <HeartIcon size={17} filled={favorite} />
              <span>{favorite ? '已收藏' : '收藏'}</span>
            </button>
            <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="关闭详情">
              <CloseIcon size={20} />
            </button>
          </div>
        </header>

        <div className="modal-body">
          <section className="preview-pane">
            <div className="preview-toolbar">
              <div className="segmented" role="tablist" aria-label="预览模式">
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewTab === 'page'}
                  className={previewTab === 'page' ? 'is-active' : ''}
                  onClick={() => setPreviewTab('page')}
                >
                  原片页面
                </button>
                {item.interactiveUrl && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={previewTab === 'interactive'}
                    className={previewTab === 'interactive' ? 'is-active' : ''}
                    onClick={() => setPreviewTab('interactive')}
                  >
                    独立交互页
                  </button>
                )}
                {curated && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={previewTab === 'api'}
                    className={previewTab === 'api' ? 'is-active' : ''}
                    onClick={() => setPreviewTab('api')}
                  >
                    标准 API 预览
                  </button>
                )}
              </div>
              {previewTab !== 'api' && (
                <div className="preview-tools">
                  <button
                    type="button"
                    className="tool-btn"
                    onClick={() => setReloadKey((key) => key + 1)}
                    title="重新加载预览"
                  >
                    <RefreshIcon size={16} />
                    <span>刷新</span>
                  </button>
                  <a className="tool-btn" href={previewSrc} target="_blank" rel="noreferrer">
                    <ExternalIcon size={16} />
                    <span>新窗口打开</span>
                  </a>
                </div>
              )}
            </div>

            <div className={`preview-stage ${previewTab === 'api' ? 'is-api' : ''}`}>
              {previewTab === 'api' && curated ? (
                <div className="api-stage">
                  <div ref={apiHostRef} className="api-host" />
                  {apiStatus === 'loading' && <div className="preview-loading">正在加载封装的组件…</div>}
                  {apiStatus === 'error' && (
                    <div className="preview-error">
                      <p>标准 API 预览加载失败：{apiError}</p>
                      <button type="button" className="btn btn-ghost" onClick={() => setApiNonce((n) => n + 1)}>
                        重试
                      </button>
                    </div>
                  )}
                  {apiStatus === 'ready' && (
                    <div className="api-readout">
                      <span>
                        当前值：<code>{formatValue(apiValue)}</code>
                      </span>
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => setApiNonce((n) => n + 1)}
                      >
                        <RefreshIcon size={14} />
                        <span>重新挂载</span>
                      </button>
                    </div>
                  )}
                  <div className="api-hint">
                    通过 <code>mountMotion('{item.id}', el, options)</code> 挂载，可直接拖拽或点按画布体验交互。
                  </div>
                </div>
              ) : (
                <>
                  <iframe
                    key={`${previewTab}-${reloadKey}`}
                    className="preview-frame"
                    src={previewSrc}
                    title={`${item.name} 预览`}
                    sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
                    allow="autoplay; fullscreen"
                    onLoad={() => setFrameLoaded(true)}
                  />
                  {!frameLoaded && <div className="preview-loading">正在加载预览…</div>}
                </>
              )}
            </div>

            <div className="preview-foot">
              <span>
                {previewTab === 'api'
                  ? '统一 API 由本项目封装，原组件文件位于 components/'
                  : item.interactiveUrl && previewTab === 'interactive'
                    ? '独立交互子页来自上游 ZIP 包'
                    : '原片演示页来自上游 ZIP 包，可在页面内切换到“自己操作”'}
              </span>
              <a href={item.previewUrl} target="_blank" rel="noreferrer">
                单独打开页面 <ExternalIcon size={13} />
              </a>
            </div>
          </section>

          <aside className="info-pane">
            <div className="info-tabs" role="tablist" aria-label="组件信息">
              {infoTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={infoTab === tab.id}
                  className={infoTab === tab.id ? 'is-active' : ''}
                  onClick={() => setInfoTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="info-scroll">
              {infoTab === 'overview' && (
                <div className="info-panel">
                  {curated && (
                    <div className="overview-summary">
                      <SparkIcon size={16} />
                      <p>{curated.summary}</p>
                    </div>
                  )}
                  <div className="meta-grid">
                    <div className="meta-row">
                      <span>期数</span>
                      <div>
                        <strong>第 {item.note} 期</strong>
                        <em>{noteTitle}</em>
                      </div>
                    </div>
                    <div className="meta-row">
                      <span>分类</span>
                      <div>{item.categoryLabel}</div>
                    </div>
                    {item.implementation && (
                      <div className="meta-row">
                        <span>实现</span>
                        <div>{item.implementation}</div>
                      </div>
                    )}
                    {item.tools && (
                      <div className="meta-row">
                        <span>工具</span>
                        <div>{item.tools}</div>
                      </div>
                    )}
                    <div className="meta-row">
                      <span>时长</span>
                      <div>{item.durationText}</div>
                    </div>
                    <div className="meta-row">
                      <span>许可</span>
                      <div>MIT · 原作者 夏夏的AI灵感</div>
                    </div>
                    {curated && (
                      <>
                        <div className="meta-row">
                          <span>命名空间</span>
                          <div>
                            <code>
                              window.{curated.api.global}.{curated.api.member}
                            </code>
                          </div>
                        </div>
                        <div className="meta-row">
                          <span>画布尺寸</span>
                          <div>
                            {curated.api.canvas[0]} × {curated.api.canvas[1]}
                          </div>
                        </div>
                        <div className="meta-row">
                          <span>默认参数</span>
                          <div>
                            <code>{JSON.stringify(curated.api.defaults)}</code>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {curated?.tags?.length ? (
                    <div className="tag-row">
                      {curated.tags.map((tag) => (
                        <span key={tag} className="tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {item.prompt && !curated && (
                    <div className="overview-prompt">
                      <h4>提示词摘要</h4>
                      <p>{item.prompt.replace(/\s+/g, ' ').slice(0, 220)}</p>
                    </div>
                  )}

                  <div className="link-list">
                    <a href={upstreamSourceLink} target="_blank" rel="noreferrer">
                      <GithubIcon size={15} />
                      <span>查看上游源码文件</span>
                      <ExternalIcon size={13} />
                    </a>
                    <a href={upstreamZipLink} target="_blank" rel="noreferrer">
                      <ExternalIcon size={15} />
                      <span>下载上游 ZIP 包（{item.zipPath}）</span>
                    </a>
                    {item.readmeUrl && (
                      <a href={item.readmeUrl} target="_blank" rel="noreferrer">
                        <ExternalIcon size={15} />
                        <span>打开原始 README.md</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {infoTab === 'prompt' && (
                <div className="info-panel">
                  <div className="info-heading-row">
                    <h4>原片提示词</h4>
                    {item.prompt && (
                      <button type="button" className="mini-btn" onClick={() => onCopy('prompt', item.prompt)}>
                        {copied === 'prompt' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                        <span>{copied === 'prompt' ? '已复制' : '复制提示词'}</span>
                      </button>
                    )}
                  </div>
                  {item.prompt ? (
                    <div className="prompt-box">{item.prompt}</div>
                  ) : (
                    <div className="empty-note">该组件没有单独的提示词文件。</div>
                  )}
                  <p className="info-tip">
                    提示词可用于交给 AI 重新生成类似动效，或作为设计说明引用。原文来自上游组件包内的
                    <code>提示词.txt</code>。
                  </p>
                </div>
              )}

              {infoTab === 'code' && (
                <div className="info-panel">
                  {curated ? (
                    <>
                      <h4>标准挂载 API（推荐）</h4>
                      <p className="info-tip">
                        用项目里的 <code>mountMotion</code> 统一挂载，自动处理脚本加载、画布尺寸、事件回调与销毁。
                      </p>
                      <CodeBlock
                        code={curatedSnippet}
                        language="ts"
                        copyKey="curated-api"
                        copied={copied}
                        onCopy={onCopy}
                      />
                      <h4>直接使用上游脚本</h4>
                      <p className="info-tip">
                        将 <code>components/{item.id}/effect.js</code> 复制到你的静态资源目录，保持同样的 canvas
                        尺寸即可。
                      </p>
                      <CodeBlock
                        code={directScriptSnippet}
                        language="html"
                        copyKey="direct-script"
                        copied={copied}
                        onCopy={onCopy}
                      />
                    </>
                  ) : (
                    <>
                      <h4>嵌入预览页面</h4>
                      <p className="info-tip">
                        所有 {444} 组组件都带有可独立打开的演示页面。也可以复制提示词，在自己的项目里重写一个更贴合的版本。
                      </p>
                    </>
                  )}
                  <h4>嵌入 iframe</h4>
                  <CodeBlock
                    code={iframeSnippet}
                    language="html"
                    copyKey="iframe"
                    copied={copied}
                    onCopy={onCopy}
                  />
                </div>
              )}

              {infoTab === 'source' && (
                <div className="info-panel">
                  <div className="info-heading-row">
                    <h4>上游源码</h4>
                    {source.status === 'ready' && (
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => onCopy('source', source.text)}
                      >
                        {copied === 'source' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                        <span>{copied === 'source' ? '已复制' : '复制源码'}</span>
                      </button>
                    )}
                  </div>
                  {source.status === 'loading' && <div className="empty-note">正在读取源码…</div>}
                  {source.status === 'error' && (
                    <div className="empty-note">
                      读取源码失败，可以
                      <a href={upstreamSourceLink} target="_blank" rel="noreferrer">
                        在 GitHub 上查看
                      </a>
                      。
                    </div>
                  )}
                  {source.status === 'ready' && (
                    <div className="source-box">
                      <pre>
                        <code>{source.text}</code>
                      </pre>
                    </div>
                  )}
                  {source.status === 'idle' && <div className="empty-note">正在准备源码…</div>}
                  <p className="info-tip">
                    源码路径：<code>{item.sourceUrlPath}</code>
                  </p>
                </div>
              )}

              {infoTab === 'readme' && (
                <div className="info-panel">
                  <div className="info-heading-row">
                    <h4>组件说明文档</h4>
                    {readme.status === 'ready' && (
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => onCopy('readme', readme.text)}
                      >
                        {copied === 'readme' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                        <span>{copied === 'readme' ? '已复制' : '复制原文'}</span>
                      </button>
                    )}
                  </div>
                  {readme.status === 'loading' && <div className="empty-note">正在读取 README…</div>}
                  {readme.status === 'error' && (
                    <div className="empty-note">
                      读取说明文档失败，可以
                      <a href={item.readmeUrl ?? '#'} target="_blank" rel="noreferrer">
                        直接打开 README
                      </a>
                      。
                    </div>
                  )}
                  {readme.status === 'ready' && (
                    <div
                      className="markdown-body"
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(readme.text) }}
                    />
                  )}
                  {readme.status === 'idle' && <div className="empty-note">正在准备说明文档…</div>}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
