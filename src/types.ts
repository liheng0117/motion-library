export interface UpstreamInfo {
  repo: string;
  commit: string;
  license: string;
  author: string;
}

export interface NoteInfo {
  note: number;
  title: string;
  count: number;
}

export interface CategoryInfo {
  id: string;
  label: string;
  count: number;
}

export interface ComponentItem {
  id: string;
  name: string;
  note: number;
  category: string;
  categoryLabel: string;
  implementation: string;
  tools: string;
  durationSeconds: number | null;
  interaction: boolean;
  hasInteractiveSubpage: boolean;
  sourceFile: string;
  sourceUrlPath: string;
  zipPath: string;
  durationText: string;
  previewUrl: string;
  interactiveUrl: string | null;
  thumbUrl: string | null;
  readmeUrl: string | null;
  promptUrl: string | null;
  prompt: string;
  sourceUrl: string | null;
}

export interface LibraryData {
  upstream: UpstreamInfo;
  notes: NoteInfo[];
  categories: CategoryInfo[];
  components: ComponentItem[];
}

export interface CuratedApi {
  global: string;
  member: string;
  canvas: [number, number];
  defaults: Record<string, unknown>;
}

export interface CuratedMeta {
  id: string;
  name: string;
  note: number;
  category: string;
  tags: string[];
  summary: string;
  api: CuratedApi;
  license: string;
  upstream: {
    repo: string;
    commit: string;
    zip: string;
    sourceFile: string | null;
    name: string;
  };
  files: string[];
}

export type ViewMode = 'all' | 'curated' | 'interactive' | 'motion' | 'favorites';
