import raw from './generated.json';
import type { CuratedMeta, LibraryData } from '../types';

export const library = raw as unknown as LibraryData;

const metaModules = import.meta.glob('../../components/*/meta.json', {
  eager: true,
  import: 'default',
}) as Record<string, CuratedMeta>;

export const curatedMetas: CuratedMeta[] = Object.values(metaModules).sort((a, b) =>
  a.id.localeCompare(b.id),
);

export const curatedById = new Map<string, CuratedMeta>(
  curatedMetas.map((meta) => [meta.id, meta]),
);

export const componentsById = new Map(library.components.map((item) => [item.id, item]));
