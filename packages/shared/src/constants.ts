export const CODE_LICENSES = ["MIT", "Apache-2.0", "GPL-3.0"] as const;
export type CodeLicense = (typeof CODE_LICENSES)[number];

export const ASSET_LICENSES = [
  "CC BY 4.0",
  "CC BY-SA 4.0",
  "CC0-1.0",
] as const;
export type AssetLicense = (typeof ASSET_LICENSES)[number];

export const MOBILE_STATES = ["native", "overlay", "pc_only"] as const;
export type MobileState = (typeof MOBILE_STATES)[number];

export const GAME_STATUSES = ["review", "live", "hidden", "folded"] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

// Dual distribution modes: browser instant-play vs Steam-like local download
export const DISTRIBUTION_MODES = ["web_hosted", "downloadable"] as const;
export type DistributionMode = (typeof DISTRIBUTION_MODES)[number];

export const TARGET_PLATFORMS = [
  "Windows",
  "macOS",
  "Linux",
  "Blender",
  "Python",
  "Godot",
  "Unity",
  "Three.js / Web",
] as const;
export type TargetPlatform = (typeof TARGET_PLATFORMS)[number];

export const CLIENT_EVENT_NAMES = [
  "view_source",
  "download",
  "continue_click",
  "prompt_copy",
  "upload_start",
  "upload_done",
] as const;
export type ClientEventName = (typeof CLIENT_EVENT_NAMES)[number];

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_COVER_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_COVER_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
]);
export const INLINE_PROMPT_LIMIT_BYTES = 100 * 1024; // 100 KB
export const MAX_VIEWABLE_FILE_BYTES = 512 * 1024; // 512 KB
export const RATING_MIN_ACTIVE_SECONDS = 30;
export const MAX_RATING_TAGS = 3;

export const ALLOWED_STATIC_EXTENSIONS = new Set([
  ".html",
  ".htm",
  ".js",
  ".mjs",
  ".cjs",
  ".css",
  ".json",
  ".svg",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".mp3",
  ".wav",
  ".ogg",
  ".m4a",
  ".wasm",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".txt",
  ".md",
  ".glsl",
  ".vert",
  ".frag",
  ".glb",
  ".gltf",
  ".bin",
  ".atlas",
  ".fnt",
  ".xml",
]);

export const ALLOWED_DOWNLOADABLE_EXTENSIONS = new Set([
  ...ALLOWED_STATIC_EXTENSIONS,
  // Source code & scripts
  ".py",
  ".ts",
  ".tsx",
  ".jsx",
  ".vue",
  ".svelte",
  ".gd",
  ".tscn",
  ".tres",
  ".godot",
  ".cs",
  ".cpp",
  ".c",
  ".h",
  ".hpp",
  ".rs",
  ".go",
  ".lua",
  ".java",
  ".kt",
  ".swift",
  ".sh",
  // Configs & docs
  ".yml",
  ".yaml",
  ".toml",
  ".ini",
  ".cfg",
  ".env.example",
  ".pdf",
  ".csv",
  // 3D & media assets
  ".blend",
  ".obj",
  ".fbx",
  ".mtl",
  ".stl",
  ".dae",
  ".ply",
  ".hdr",
  ".exr",
  ".mp4",
  ".webm",
]);

export const TEXT_FILE_EXTENSIONS = new Set([
  ".html",
  ".htm",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".jsx",
  ".tsx",
  ".css",
  ".json",
  ".md",
  ".txt",
  ".svg",
  ".xml",
  ".glsl",
  ".vert",
  ".frag",
  ".py",
  ".gd",
  ".tscn",
  ".tres",
  ".cs",
  ".cpp",
  ".c",
  ".h",
  ".hpp",
  ".rs",
  ".go",
  ".lua",
  ".sh",
  ".yml",
  ".yaml",
  ".toml",
  ".ini",
  ".cfg",
]);

export const SAFE_COMMON_CDNS = new Set([
  "cdn.jsdelivr.net",
  "unpkg.com",
  "esm.sh",
  "cdnjs.cloudflare.com",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
]);
