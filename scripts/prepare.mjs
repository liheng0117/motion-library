import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const upstream = path.join(root, 'upstream');
const publicDir = path.join(root, 'public');
const previewsDir = path.join(publicDir, 'previews');
const sourceDir = path.join(publicDir, 'source');
const thumbsDir = path.join(publicDir, 'thumbs');
const dataFile = path.join(root, 'src/data/generated.json');

const force = process.argv.includes('--force');
const upstreamCommit = '6f437f831b54206a1e740b259450516c42c61869';

const CATEGORY_ORDER = [
  ['classic', '早期主题'],
  ['style', '设计风格'],
  ['geo', '几何风 UI'],
  ['ice', '冰蓝拟物'],
  ['mono', '黑白极简'],
  ['neumorph', '新拟物'],
  ['brut', '新粗野主义'],
  ['diffuse', '弥散光'],
  ['keyboard', '键盘'],
  ['card', '卡片'],
  ['pixel', '像素动画'],
  ['tool', '动效工具'],
  ['switch', '开关'],
  ['progress', '进度条'],
  ['volume', '音量'],
  ['button', '按钮'],
  ['loading', '加载'],
  ['clock', '时钟'],
  ['glow', '浮光'],
  ['slider', '滑块'],
  ['knob', '旋钮'],
  ['like', '点赞'],
  ['pull', '下拉刷新'],
  ['nav', '底部导航'],
  ['count', '计数'],
  ['color', '选色器'],
  ['nordic', '北欧极简'],
];

const NOTE_CATEGORY = {
  11: 'style',
  16: 'geo',
  17: 'ice',
  18: 'mono',
  19: 'neumorph',
  20: 'brut',
  21: 'diffuse',
  22: 'keyboard',
  23: 'card',
  24: 'pixel',
  25: 'tool',
  26: 'switch',
  27: 'progress',
  28: 'volume',
  29: 'button',
  30: 'loading',
  31: 'clock',
  32: 'glow',
  33: 'slider',
  34: 'knob',
  35: 'like',
  36: 'pull',
  37: 'nav',
  38: 'count',
  39: 'color',
  40: 'nordic',
};

const categoryLabel = new Map(CATEGORY_ORDER);

function stripCommonRoot(files) {
  const names = Object.keys(files);
  const first = names[0]?.split('/')[0];
  if (!first) return files;
  const prefix = `${first}/`;
  const allInside = names.every((name) => name.startsWith(prefix) || name === first);
  if (!allInside) return files;
  const out = {};
  for (const [name, value] of Object.entries(files)) {
    if (name === first) continue;
    out[name.slice(prefix.length)] = value;
  }
  return out;
}

function safePath(base, name) {
  const clean = name.replaceAll('\\', '/');
  if (clean.startsWith('/') || clean.split('/').includes('..')) return null;
  const target = path.resolve(base, clean);
  if (target !== base && !target.startsWith(base + path.sep)) return null;
  return target;
}

function extractZip(zipPath, targetDir) {
  const files = unzipSync(new Uint8Array(readFileSync(zipPath)));
  const clean = stripCommonRoot(files);
  for (const [name, bytes] of Object.entries(clean)) {
    if (name.endsWith('/')) continue;
    const target = safePath(targetDir, name);
    if (!target) continue;
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, bytes);
  }
}

function extractPreviews(catalog) {
  mkdirSync(previewsDir, { recursive: true });
  let extracted = 0;
  let skipped = 0;
  const missing = [];
  for (const item of catalog) {
    const targetDir = path.join(previewsDir, item.id);
    if (!force && existsSync(path.join(targetDir, 'index.html'))) {
      skipped += 1;
      continue;
    }
    const zipPath = path.join(upstream, item.zip);
    if (!existsSync(zipPath)) {
      missing.push(item.id);
      continue;
    }
    if (existsSync(targetDir)) rmSync(targetDir, { recursive: true, force: true });
    mkdirSync(targetDir, { recursive: true });
    extractZip(zipPath, targetDir);
    extracted += 1;
  }
  if (missing.length > 0) {
    throw new Error(`缺少 ${missing.length} 个上游 ZIP：${missing.slice(0, 5).join(', ')}`);
  }
  console.log(`previews: 新解压 ${extracted} 个，复用 ${skipped} 个`);
}

function copyGeneratedDirs() {
  if (force && existsSync(sourceDir)) rmSync(sourceDir, { recursive: true, force: true });
  if (!existsSync(sourceDir)) {
    mkdirSync(sourceDir, { recursive: true });
    cpSync(path.join(upstream, 'source'), sourceDir, { recursive: true });
    console.log('source: 已同步到 public/source');
  }

  mkdirSync(thumbsDir, { recursive: true });
  const upstreamThumbs = path.join(upstream, 'xiaxia-studio/thumbs');
  if (existsSync(upstreamThumbs)) {
    // 只复制缺失的缩略图，已有文件保留。
    cpSync(upstreamThumbs, thumbsDir, { recursive: true, force: false, errorOnExist: false });
  }
}

function readNoteTitle(note) {
  const file = path.join(upstream, `notes/note-${String(note).padStart(2, '0')}.md`);
  if (!existsSync(file)) return `第 ${note} 期`;
  const text = readFileSync(file, 'utf8');
  const heading = /^#\s+(.+)$/m.exec(text)?.[1]?.trim();
  return heading ?? `第 ${note} 期`;
}

function buildData(catalog) {
  const noteCounts = new Map();
  for (const item of catalog) {
    noteCounts.set(item.note, (noteCounts.get(item.note) ?? 0) + 1);
  }

  const notes = [...noteCounts.keys()]
    .sort((a, b) => a - b)
    .map((note) => ({
      note,
      title: readNoteTitle(note),
      count: noteCounts.get(note) ?? 0,
    }));

  const categories = CATEGORY_ORDER.map(([id, label]) => ({ id, label, count: 0 }));

  const components = catalog.map((item) => {
    const category = NOTE_CATEGORY[item.note] ?? 'classic';
    const categoryMeta = categories.find((entry) => entry.id === category);
    if (categoryMeta) categoryMeta.count += 1;

    const previewDir = path.join(previewsDir, item.id);
    const readmePath = path.join(previewDir, 'README.md');
    const promptPath = path.join(previewDir, '提示词.txt');
    const prompt = existsSync(promptPath) ? readFileSync(promptPath, 'utf8').trim() : '';
    const onlineSource = item.onlineSource ? path.join(upstream, item.onlineSource) : null;
    const thumbPath = path.join(thumbsDir, `${item.id}.jpg`);
    const sourceFile = item.sourceFile ?? '';

    return {
      id: item.id,
      name: item.name,
      note: item.note,
      category,
      categoryLabel: categoryLabel.get(category) ?? '其他',
      implementation: item.implementation ?? '',
      tools: item.tools ?? '',
      durationSeconds: item.durationSeconds ?? null,
      interaction: Boolean(item.interaction),
      hasInteractiveSubpage: Boolean(item.hasInteractiveSubpage),
      sourceFile,
      sourceUrlPath: item.onlineSource ?? '',
      zipPath: item.zip,
      durationText:
        typeof item.durationSeconds === 'number'
          ? `${item.durationSeconds.toFixed(1)} 秒`
          : '独立 HTML',
      previewUrl: `/previews/${item.id}/index.html`,
      interactiveUrl: item.hasInteractiveSubpage ? `/previews/${item.id}/interactive/index.html` : null,
      thumbUrl: existsSync(thumbPath) ? `/thumbs/${item.id}.jpg` : null,
      readmeUrl: existsSync(readmePath) ? `/previews/${item.id}/README.md` : null,
      promptUrl: existsSync(promptPath) ? `/previews/${item.id}/%E6%8F%90%E7%A4%BA%E8%AF%8D.txt` : null,
      prompt,
      sourceUrl:
        onlineSource && existsSync(onlineSource) && item.onlineSource?.startsWith('source/')
          ? `/${item.onlineSource}`
          : null,
    };
  });

  const data = {
    upstream: {
      repo: 'https://github.com/xiaxia-motion/xiaxia-motion-library',
      commit: upstreamCommit,
      license: 'MIT',
      author: '夏夏的AI灵感',
    },
    notes,
    categories: categories.filter((entry) => entry.count > 0),
    components,
  };

  mkdirSync(path.dirname(dataFile), { recursive: true });
  writeFileSync(dataFile, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`data: ${components.length} 个组件 / ${notes.length} 期 / ${data.categories.length} 个分类`);
}

const catalog = JSON.parse(readFileSync(path.join(upstream, 'catalog.json'), 'utf8'));
extractPreviews(catalog);
copyGeneratedDirs();
buildData(catalog);
