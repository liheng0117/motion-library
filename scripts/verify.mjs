import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const upstream = path.join(root, 'upstream');
const problems = [];

function fail(message) {
  problems.push(message);
}

function requireFile(file, label = path.relative(root, file)) {
  if (!existsSync(file)) fail(`缺少文件：${label}`);
}

// 1. 上游归档与许可
requireFile(path.join(upstream, 'LICENSE'));
requireFile(path.join(upstream, 'catalog.json'));
requireFile(path.join(root, 'LICENSE'));
requireFile(path.join(root, 'NOTICE'));
const rootLicense = existsSync(path.join(root, 'LICENSE')) ? readFileSync(path.join(root, 'LICENSE'), 'utf8') : '';
if (!rootLicense.includes('夏夏的AI灵感')) fail('LICENSE 缺少上游作者版权声明');
if (!rootLicense.includes('MIT License')) fail('LICENSE 不是 MIT 许可文本');
const notice = existsSync(path.join(root, 'NOTICE')) ? readFileSync(path.join(root, 'NOTICE'), 'utf8') : '';
if (!notice.includes('6f437f831b54206a1e740b259450516c42c61869')) fail('NOTICE 缺少上游快照 commit');

const catalog = JSON.parse(readFileSync(path.join(upstream, 'catalog.json'), 'utf8'));
if (!Array.isArray(catalog) || catalog.length === 0) fail('catalog.json 为空或格式错误');
const ids = new Set();
for (const item of catalog) {
  if (!item.id) fail('catalog 条目缺少 id');
  if (ids.has(item.id)) fail(`catalog 存在重复 id：${item.id}`);
  ids.add(item.id);
  requireFile(path.join(upstream, item.zip), `upstream/${item.zip}`);
  requireFile(path.join(root, 'public/previews', item.id, 'index.html'), `public/previews/${item.id}/index.html`);
}

// 2. 生成的索引数据
const dataFile = path.join(root, 'src/data/generated.json');
requireFile(dataFile);
if (existsSync(dataFile)) {
  const data = JSON.parse(readFileSync(dataFile, 'utf8'));
  if (data.components?.length !== catalog.length) {
    fail(`generated.json 组件数 ${data.components?.length} 与 catalog ${catalog.length} 不一致`);
  }
  if (data.notes?.length !== 40) fail(`generated.json 期数应为 40，实际 ${data.notes?.length}`);
  for (const item of data.components ?? []) {
    if (!item.category || !item.categoryLabel) fail(`${item.id} 缺少分类信息`);
    if (!item.previewUrl) fail(`${item.id} 缺少 previewUrl`);
  }
}

// 3. 精选组件层
const manifest = JSON.parse(readFileSync(path.join(root, 'scripts/curated.json'), 'utf8'));
const curatedIds = new Set();
for (const entry of manifest) {
  if (curatedIds.has(entry.id)) fail(`curated.json 存在重复 id：${entry.id}`);
  curatedIds.add(entry.id);
  const dir = path.join(root, 'components', entry.id);
  for (const name of ['meta.json', 'effect.js', 'README.md', '提示词.txt', 'LICENSE.txt']) {
    requireFile(path.join(dir, name), `components/${entry.id}/${name}`);
  }
  const metaFile = path.join(dir, 'meta.json');
  if (!existsSync(metaFile)) continue;
  const meta = JSON.parse(readFileSync(metaFile, 'utf8'));
  if (meta.license !== 'MIT') fail(`${entry.id} meta.license 应为 MIT`);
  if (meta.api?.global !== entry.api?.global || meta.api?.member !== entry.api?.member) {
    fail(`${entry.id} meta.json 的 api 与 curated.json 不一致`);
  }
  if (!Array.isArray(meta.api?.canvas) || meta.api.canvas.length !== 2) {
    fail(`${entry.id} 缺少 canvas 尺寸`);
  }
  const effectFile = path.join(dir, 'effect.js');
  if (existsSync(effectFile)) {
    const effect = readFileSync(effectFile, 'utf8');
    if (!effect.includes(meta.api.global)) fail(`${entry.id} effect.js 中找不到全局命名空间 ${meta.api.global}`);
    if (!new RegExp(`["']key["']\\s*:\\s*["']${meta.api.member}["']`).test(effect)) {
      fail(`${entry.id} effect.js 中找不到键 ${meta.api.member}`);
    }
  }
  const licenseText = existsSync(path.join(dir, 'LICENSE.txt'))
    ? readFileSync(path.join(dir, 'LICENSE.txt'), 'utf8')
    : '';
  if (!licenseText.includes('MIT')) fail(`${entry.id} LICENSE.txt 不含 MIT 许可`);
}

// 4. 预览、缩略图与源码资源
checkDirectoryCount(path.join(root, 'public/previews'), catalog.length, 'public/previews');
checkDirectoryCount(path.join(root, 'components'), manifest.length, 'components');
const thumbCount = existsSync(path.join(root, 'public/thumbs'))
  ? readdirSync(path.join(root, 'public/thumbs')).filter((name) => name.endsWith('.jpg')).length
  : 0;
if (thumbCount === 0) fail('public/thumbs 中没有缩略图');
if (!existsSync(path.join(root, 'public/source'))) fail('public/source 尚未生成，请运行 npm run prepare:assets');

function checkDirectoryCount(dir, expected, label) {
  if (!existsSync(dir)) {
    fail(`缺少目录：${label}`);
    return;
  }
  const count = readdirSync(dir).filter((name) => {
    const info = statSync(path.join(dir, name));
    return info.isDirectory();
  }).length;
  if (count < expected) fail(`${label} 目录数 ${count} 少于预期 ${expected}`);
}

if (problems.length > 0) {
  console.error(`校验失败：共 ${problems.length} 个问题`);
  for (const item of problems) console.error(` - ${item}`);
  process.exit(1);
}

console.log(
  `校验通过：${catalog.length} 个上游组件，${manifest.length} 个精选封装，${thumbCount} 张缩略图，许可与来源信息完整。`,
);
