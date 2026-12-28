import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const upstream = path.join(root, 'upstream');
const componentsDir = path.join(root, 'components');
const manifest = JSON.parse(readFileSync(path.join(root, 'scripts/curated.json'), 'utf8'));
const catalog = JSON.parse(readFileSync(path.join(upstream, 'catalog.json'), 'utf8'));
const catalogById = new Map(catalog.map((item) => [item.id, item]));

const WANTED_FILES = ['effect.js', 'README.md', '提示词.txt', 'LICENSE.txt'];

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

for (const entry of manifest) {
  const item = catalogById.get(entry.id);
  if (!item) throw new Error(`上游 catalog 中没有 ${entry.id}`);
  const zipPath = path.join(upstream, item.zip);
  if (!existsSync(zipPath)) throw new Error(`缺少上游 ZIP：${item.zip}`);

  const files = stripCommonRoot(unzipSync(new Uint8Array(readFileSync(zipPath))));
  const targetDir = path.join(componentsDir, entry.id);
  mkdirSync(targetDir, { recursive: true });

  const written = [];
  for (const wanted of WANTED_FILES) {
    const key = Object.keys(files).find((name) => name === wanted || name.endsWith(`/${wanted}`));
    if (!key) continue;
    writeFileSync(path.join(targetDir, wanted), files[key]);
    written.push(wanted);
  }
  if (!written.includes('effect.js')) {
    throw new Error(`${entry.id} 缺少 effect.js，无法作为统一 API 组件导入`);
  }

  const meta = {
    ...entry,
    license: 'MIT',
    upstream: {
      repo: 'https://github.com/xiaxia-motion/xiaxia-motion-library',
      commit: '6f437f831b54206a1e740b259450516c42c61869',
      zip: item.zip,
      sourceFile: item.sourceFile ?? null,
      name: item.name,
    },
    files: written.sort(),
  };
  writeFileSync(path.join(targetDir, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
  console.log(`imported ${entry.id}: ${written.join(', ')}`);
}

console.log(`共导入 ${manifest.length} 个精选组件到 components/`);
