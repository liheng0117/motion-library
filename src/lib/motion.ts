import { curatedById } from '../data';
import type { CuratedMeta } from '../types';

const effectUrls = import.meta.glob('../../components/*/effect.js', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const urlById = new Map<string, string>();
for (const [modulePath, url] of Object.entries(effectUrls)) {
  const match = /components\/([^/]+)\/effect\.js$/.exec(modulePath);
  if (match) urlById.set(match[1], url);
}

export interface EffectMember {
  mount: (canvas: HTMLCanvasElement, options?: Record<string, unknown>) => MotionPlayer;
  [key: string]: unknown;
}

export interface MotionPlayer {
  value?: unknown;
  setValue?: (value: unknown) => void;
  reset?: () => void;
  destroy?: () => void;
  [key: string]: unknown;
}

export type MotionEvent = 'input' | 'change' | 'activate' | 'state' | 'preview';
export type MotionListener = (payload: unknown) => void;

export interface MotionHandle {
  readonly id: string;
  readonly meta: CuratedMeta;
  readonly canvas: HTMLCanvasElement;
  readonly effect: EffectMember;
  readonly player: MotionPlayer;
  readonly value: unknown;
  setValue(value: unknown): boolean;
  update(patch: Record<string, unknown>): void;
  on(event: MotionEvent, listener: MotionListener): () => void;
  destroy(): void;
}

export type MotionTarget = HTMLCanvasElement | HTMLElement;

const scriptPromises = new Map<string, Promise<void>>();
const mountedInstances = new WeakMap<HTMLCanvasElement, MotionHandle>();

function loadScript(url: string): Promise<void> {
  const cached = scriptPromises.get(url);
  if (cached) return cached;
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromises.delete(url);
      reject(new Error(`脚本加载失败：${url}`));
    };
    document.head.appendChild(script);
  });
  scriptPromises.set(url, promise);
  return promise;
}

export function isCurated(id: string): boolean {
  return curatedById.has(id);
}

export function getCuratedMeta(id: string): CuratedMeta | undefined {
  return curatedById.get(id);
}

export async function mountMotion(
  id: string,
  target: MotionTarget,
  options: Record<string, unknown> = {},
): Promise<MotionHandle> {
  const meta = curatedById.get(id);
  if (!meta) throw new Error(`没有找到精选组件：${id}`);
  const scriptUrl = urlById.get(id);
  if (!scriptUrl) throw new Error(`没有找到 ${id} 的 effect.js 资源`);

  const isCanvas = target instanceof HTMLCanvasElement;
  const canvas = isCanvas ? target : document.createElement('canvas');
  let createdCanvas = false;
  if (!isCanvas) {
    canvas.width = meta.api.canvas[0];
    canvas.height = meta.api.canvas[1];
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', meta.name);
    target.appendChild(canvas);
    createdCanvas = true;
  } else if (!canvas.width || !canvas.height) {
    canvas.width = meta.api.canvas[0];
    canvas.height = meta.api.canvas[1];
  }

  const previous = mountedInstances.get(canvas);
  if (previous) previous.destroy();

  try {
    await loadScript(scriptUrl);
  } catch (error) {
    if (createdCanvas) canvas.remove();
    throw error;
  }

  const scope = window as unknown as Record<string, unknown>;
  const namespace = scope[meta.api.global] as Record<string, EffectMember> | undefined;
  const effect = namespace?.[meta.api.member];
  if (!effect || typeof effect.mount !== 'function') {
    if (createdCanvas) canvas.remove();
    throw new Error(`脚本已加载，但未找到 ${meta.api.global}.${meta.api.member}`);
  }

  const listeners = new Map<MotionEvent, Set<MotionListener>>();
  const emit = (event: MotionEvent, payload: unknown) => {
    const set = listeners.get(event);
    if (!set) return;
    for (const listener of set) listener(payload);
  };

  const merged: Record<string, unknown> = { ...meta.api.defaults, ...options };
  const userOptions = options;
  merged.reducedMotion =
    userOptions.reducedMotion ??
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ??
    false;
  merged.onInput = (value: unknown) => {
    (userOptions.onInput as ((v: unknown) => void) | undefined)?.(value);
    emit('input', value);
  };
  merged.onChange = (value: unknown, extra?: unknown) => {
    (userOptions.onChange as ((v: unknown, e?: unknown) => void) | undefined)?.(value, extra);
    emit('change', value);
  };
  merged.onActivate = () => {
    (userOptions.onActivate as (() => void) | undefined)?.();
    emit('activate', undefined);
  };
  merged.onState = (state: unknown) => {
    (userOptions.onState as ((s: unknown) => void) | undefined)?.(state);
    emit('state', state);
  };
  merged.onPreview = (value: unknown, metaInfo?: unknown) => {
    (userOptions.onPreview as ((v: unknown, m?: unknown) => void) | undefined)?.(value, metaInfo);
    emit('preview', value);
  };

  let player: MotionPlayer;
  try {
    player = effect.mount(canvas, merged);
  } catch (error) {
    if (createdCanvas) canvas.remove();
    throw error;
  }

  let disposed = false;

  const handle: MotionHandle = {
    id,
    meta,
    canvas,
    effect,
    player,
    get value() {
      return player.value;
    },
    setValue(value: unknown) {
      if (disposed) return false;
      try {
        if (typeof player.setValue === 'function') {
          player.setValue(value);
          return true;
        }
        if ('value' in player || 'value' in (player as object)) {
          player.value = value;
          return true;
        }
      } catch {
        return false;
      }
      return false;
    },
    update(patch: Record<string, unknown>) {
      if (disposed) return;
      if ('value' in patch) handle.setValue(patch.value);
      if ('initial' in patch) handle.setValue(patch.initial);
    },
    on(event: MotionEvent, listener: MotionListener) {
      let set = listeners.get(event);
      if (!set) {
        set = new Set();
        listeners.set(event, set);
      }
      set.add(listener);
      return () => set?.delete(listener);
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      try {
        player.destroy?.();
      } finally {
        mountedInstances.delete(canvas);
        listeners.clear();
        if (createdCanvas) canvas.remove();
      }
    },
  };

  mountedInstances.set(canvas, handle);
  return handle;
}

export function getCuratedUsageSnippet(meta: CuratedMeta): string {
  const defaults = JSON.stringify(meta.api.defaults ?? {});
  const pad = '  ';
  return `import { mountMotion } from './src/lib/motion';

const container = document.querySelector<HTMLElement>('#app')!;
const handle = await mountMotion('${meta.id}', container, ${defaults});

handle.on('change', (value) => {
  console.log(value);
});

handle.setValue(${JSON.stringify(meta.api.defaults?.value ?? meta.api.defaults?.initial ?? 0)});
// 不需要时销毁：handle.destroy();`;
}
