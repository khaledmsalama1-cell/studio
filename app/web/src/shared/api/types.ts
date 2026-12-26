// Shapes of what the studio server returns, shared by every feature.
// Typed client for the local studio server.

export type Colors = Partial<Record<"primary" | "secondary" | "accent" | "background" | "ink" | "muted", string>>;
export type Font = { family: string; weight?: number; google?: boolean };
export type Fonts = { display?: Font; body?: Font };

export type BrandSummary = {
  slug: string;
  name: string;
  tagline?: string;
  website?: string;
  ctas?: string[];
  template?: string | null;
  colors: Colors;
  fonts: Fonts;
  logo: string | null;
  projects: number;
  research: number;
  updated: number;
};

export type Scene = {
  type: "hook" | "point" | "list" | "stat" | "quote" | "media" | "cta";
  text?: string;
  sub?: string;
  say?: string;
  kicker?: string;
  items?: string[];
  value?: string;
  author?: string;
  src?: string;
  trim?: number;
  /** The photo in a frame beside the words; left out, it fills the scene behind them */
  frame?: "arch" | "card";
  button?: string;
  bg?: "primary" | "secondary" | "accent" | "bg";
  align?: "center";
  duration?: number;
};

export type Content = {
  format: string;
  width: number;
  height: number;
  static: boolean;
  bug?: boolean;
  captions?: { enabled?: boolean; wordsPerChunk?: number; top?: number };
  voiceover?: { file?: string; voice?: string; tail?: number };
  music?: { file?: string; volume?: number };
  scenes: Scene[];
};

export type ProjectSummary = {
  brand: string;
  id: string;
  name: string;
  format: string;
  engine: string;
  status: string;
  createdAt: string;
  width: number;
  height: number;
  scenes: number;
  firstScene: Scene | null;
  colors: Colors;
  fonts: Fonts;
  thumbnail: string | null;
  outputs: number;
  updated: number;
  /** When it's planned to go out, in local time: "2026-12-28" or "2026-12-28T18:00" */
  publishAt: string | null;
  postedAt: string | null;
  /** For planned projects that aren't out yet: how many things are left to fix */
  fixes: number | null;
};
/** Something between a project and posting. "fix" blocks, "tip" is worth a look; the rest says where to go */
export type Check = { level: "fix" | "tip"; text: string; scene?: number; tab?: "caption"; step?: "voice" | "render" | "sync" };
/** One platform's section of caption.md */
export type PlatformPost = { platform: string | null; name: string; heading: string; title: string; text: string; length: number; max: number | null; titleMax: number | null; url: string | null };

/** One post's link and numbers, from results.json. A platform that hides a number leaves it out */
export type PostResult = { url: string; views?: number; likes?: number; comments?: number; shares?: number; saves?: number; posted_at?: string; checked_at?: string };

export type FileItem = { name: string; url: string; size: number; kind: "video" | "image" | "file"; mtime: number };

export type ProjectDetail = {
  brand: string;
  id: string;
  dir: string;
  project: {
    brand: { name: string; colors: Colors; fonts: Fonts; handle?: string; motion?: { energy?: string } };
    brandSlug: string;
    format: string;
    engine: string;
    static: boolean;
    logos: Record<string, string>;
    status: string;
    publishAt?: string;
  };
  /** Its index.html was written by hand, so the scenes don't reach it */
  handMade: boolean;
  content: Content;
  /** The version of content.json this is */
  rev: string;
  brief: string;
  caption: string;
  posts: PlatformPost[];
  checks: Check[];
  /** What was posted, by platform id */
  results: Record<string, PostResult>;
  /** The brand's usual views by platform id, once there are three posts to compare */
  typicalViews: Record<string, number>;
  captions: { source: string; script: string; words: { text: string; start: number; end: number }[] } | null;
  timing: { total: number; scenes: { type: string; start: number; duration: number }[] } | null;
  script: string;
  outputs: FileItem[];
  assets: { path: string; url: string; size: number }[];
  snapshots: { name: string; url: string }[];
  brandFile: any;
};

export type ResearchSummary = {
  brand: string;
  key: string;
  platform: string;
  handle: string;
  name: string;
  followers: number | null;
  posts: number;
  provider: string;
  scraped_at: string;
  median_views: number | null;
  posts_per_week: number | null;
  hooks: boolean;
};

export type Post = {
  platform: string;
  id: string;
  url: string;
  type: string;
  caption: string;
  hashtags: string[];
  posted_at: string | null;
  duration: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  thumbnail: string | null;
};

export type Group = { key: string; posts: number; median_score: number | null; median_views?: number | null };

export type ResearchDetail = {
  brand: string;
  key: string;
  dir: string;
  data: { scraped_at: string; provider: string; profile: { platform: string; handle: string; name: string; followers: number | null; bio: string; url: string | null }; posts: Post[] };
  summary: {
    median_views: number | null;
    median_interactions: number | null;
    median_engagement_rate: number | null;
    median_duration: number | null;
    posts_per_week: number | null;
    by_day: Group[];
    by_hour: Group[];
    by_length: Group[];
    by_type: Group[];
    hashtags: { tag: string; uses: number; median_score: number | null }[];
    top: { url: string; score: number; views: number | null; er: number | null; duration: number | null; hook: string; posted_at: string | null }[];
    outliers: string[];
    timezone: string;
  };
  hooks: { rank: number; url: string; score: number; views: number; spoken_hook: string | null; caption_hook: string; frames: string[]; visual?: string }[] | null;
  insights: string | null;
};

export type JobSummary = {
  id: string;
  kind: string;
  title: string;
  /** For agent tasks: `text` is what the person typed, `prompt` what was sent, `about` what they were looking at */
  meta: { brand?: string; project?: string; research?: string; prompt?: string; text?: string; skill?: string; about?: string; agent?: string; sessionId?: string | null };
  status: "running" | "done" | "failed" | "cancelled" | "interrupted";
  started: number;
  ended: number | null;
  exitCode: number | null;
  result: ChatResult | null;
  lastLine: string;
  /** How many answers an agent is waiting for */
  waiting: number;
};
export type ChatResult = { text: string; cost?: number; turns?: number; error?: boolean; denials?: string[] };
export type Question = { question: string; header?: string; multiSelect?: boolean; options: { label: string; description?: string }[] };
/** What happens in an agent task, in order. `parent` is the step of a role that did it, when it wasn't the agent itself */
export type ChatEvent =
  | { t: "text"; text: string; parent?: string }
  | { t: "tool"; id: string; name: string; input: string; skill?: string; role?: string; parent?: string }
  | { t: "tool_result"; id: string; error: boolean; text: string }
  | { t: "user"; text: string }
  | { t: "ask"; id: string; tool: string; input?: string; why?: string; rules?: string[]; plan?: string; questions?: Question[] }
  | { t: "answer"; id: string; decision: "allow" | "always" | "deny" | "gone"; text?: string }
  | ({ t: "result" } & ChatResult);
export type JobDetail = JobSummary & { log: string[]; events: ChatEvent[]; /** The message still being written */ draft: string };

export type Meta = { formats: { id: string; description: string; width: number; height: number; static: boolean }[]; sceneTypes: Scene["type"][]; remotionInstalled: boolean; root: string };

export type StudioDefaults = { engine: "hyperframes" | "remotion"; voiceProvider: "auto" | "elevenlabs" | "kokoro"; variants: string[]; autoSync: boolean };
export type SettingsData = {
  env: Record<string, string | null>;
  claude: { permissionMode: string; allowedTools: string[]; model: string };
  studio: StudioDefaults;
  defaultClaude: { allowedTools: string[] };
  defaultStudio: StudioDefaults;
};
