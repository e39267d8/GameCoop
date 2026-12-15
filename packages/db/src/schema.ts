import {
  pgTable,
  pgEnum,
  serial,
  integer,
  text,
  boolean,
  real,
  timestamp,
  uuid,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const userStatusEnum = pgEnum("user_status", ["active", "suspended"]);
export const userRoleEnum = pgEnum("user_role", ["user", "reviewer", "admin"]);

export const mobileStateEnum = pgEnum("mobile_state", [
  "native",
  "overlay",
  "pc_only",
]);

export const distributionModeEnum = pgEnum("distribution_mode", [
  "web_hosted",
  "downloadable",
]);

export const gameStatusEnum = pgEnum("game_status", [
  "review",
  "live",
  "hidden",
  "folded",
]);

export const deviceClassEnum = pgEnum("device_class", ["mobile", "desktop"]);

export const tagPolarityEnum = pgEnum("tag_polarity", ["pos", "neg", "issue"]);

// 1. users
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    nickname: text("nickname").notNull(),
    role: userRoleEnum("role").notNull().default("user"),
    status: userStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)]
);

// 2. games (id is also the numeric shortlink ID: opengame.xxx/123)
export const games = pgTable(
  "games",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    authorId: integer("author_id")
      .notNull()
      .references(() => users.id),
    description: text("description").notNull().default(""),

    // Open-source licensing (code default MIT, assets default CC BY 4.0)
    licenseCode: text("license_code").notNull().default("MIT"),
    licenseAssets: text("license_assets").notNull().default("CC BY 4.0"),

    // Derivative tree relations
    parentId: integer("parent_id").references((): AnyPgColumn => games.id),
    rootId: integer("root_id").references((): AnyPgColumn => games.id),
    depth: integer("depth").notNull().default(0),
    diffRatio: real("diff_ratio"),
    changeSummary: text("change_summary").notNull().default(""),

    // Playability & distribution metadata
    distributionMode: distributionModeEnum("distribution_mode")
      .notNull()
      .default("web_hosted"),
    platforms: text("platforms").array().notNull().default([]),
    runInstructions: text("run_instructions").notNull().default(""),
    repoUrl: text("repo_url"),
    mobileState: mobileStateEnum("mobile_state").notNull().default("pc_only"),
    inputs: text("inputs").array().notNull().default([]),
    aiTools: text("ai_tools").array().notNull().default([]),

    cover: text("cover"),
    previewMp4: text("preview_mp4"),
    status: gameStatusEnum("status").notNull().default("review"),
    isFeatured: boolean("is_featured").notNull().default(false),
    currentVersionId: integer("current_version_id"),
    downloadCount: integer("download_count").notNull().default(0),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("games_slug_idx").on(table.slug),
    index("games_parent_idx").on(table.parentId),
    index("games_root_idx").on(table.rootId),
    index("games_status_idx").on(table.status),
  ]
);

// 3. game_versions
export const gameVersions = pgTable(
  "game_versions",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    versionLabel: text("version_label").notNull(), // e.g. "v1"
    major: integer("major").notNull().default(1),
    filePath: text("file_path").notNull(), // relative to GAMES_STORAGE_DIR, e.g. "1/v1"
    sizeBytes: integer("size_bytes").notNull().default(0),
    fileCount: integer("file_count").notNull().default(1),
    externalHosts: text("external_hosts").array().notNull().default([]),
    reviewedBy: integer("reviewed_by").references(() => users.id),
    liveAt: timestamp("live_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("game_versions_game_label_idx").on(
      table.gameId,
      table.versionLabel
    ),
  ]
);

// 4. devices (anonymous players)
export const devices = pgTable("devices", {
  id: uuid("id").primaryKey(),
  firstSeen: timestamp("first_seen", { withTimezone: true })
    .notNull()
    .defaultNow(),
  deviceClass: deviceClassEnum("device_class").notNull().default("desktop"),
  ipHash: text("ip_hash").notNull().default(""),
  uaHash: text("ua_hash").notNull().default(""),
});

// 5. play_sessions
export const playSessions = pgTable(
  "play_sessions",
  {
    id: uuid("id").primaryKey(),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => devices.id),
    versionId: integer("version_id")
      .notNull()
      .references(() => gameVersions.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastHeartbeatAt: timestamp("last_heartbeat_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    activeSeconds: integer("active_seconds").notNull().default(0),
    restarts: integer("restarts").notNull().default(0),
    fromParam: text("from_param"),
  },
  (table) => [
    index("play_sessions_device_version_idx").on(
      table.deviceId,
      table.versionId
    ),
    index("play_sessions_version_idx").on(table.versionId),
  ]
);

// 6. ratings
export const ratings = pgTable(
  "ratings",
  {
    id: serial("id").primaryKey(),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => devices.id),
    versionId: integer("version_id")
      .notNull()
      .references(() => gameVersions.id, { onDelete: "cascade" }),
    recommend: boolean("recommend").notNull(),
    flags: text("flags").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("ratings_device_version_idx").on(
      table.deviceId,
      table.versionId
    ),
  ]
);

// 7. tags
export const tags = pgTable(
  "tags",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    polarity: tagPolarityEnum("polarity").notNull(),
    sort: integer("sort").notNull().default(0),
    active: boolean("active").notNull().default(true),
  },
  (table) => [uniqueIndex("tags_name_idx").on(table.name)]
);

// 8. rating_tags
export const ratingTags = pgTable(
  "rating_tags",
  {
    ratingId: integer("rating_id")
      .notNull()
      .references(() => ratings.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.ratingId, table.tagId] })]
);

// 9. events
export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    deviceId: uuid("device_id").references(() => devices.id),
    userId: integer("user_id").references(() => users.id),
    name: text("name").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("events_name_created_idx").on(table.name, table.createdAt),
  ]
);

// Auth codes for email OTP login
export const authCodes = pgTable(
  "auth_codes",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("auth_codes_email_idx").on(table.email)]
);

// 10. favorites (user bookmarks / stars on works)
export const favorites = pgTable(
  "favorites",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.gameId] }),
    index("favorites_game_idx").on(table.gameId),
  ]
);
