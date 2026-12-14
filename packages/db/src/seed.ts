import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, tags, users, games, gameVersions } from "./index";

const INITIAL_TAGS: Array<{
  name: string;
  polarity: "pos" | "neg" | "issue";
  sort: number;
}> = [
  // 正面
  { name: "真能玩停不下来", polarity: "pos", sort: 10 },
  { name: "离谱但解压", polarity: "pos", sort: 20 },
  { name: "有点东西", polarity: "pos", sort: 30 },
  { name: "适合接着做", polarity: "pos", sort: 40 },
  // 负面
  { name: "只能看不能玩", polarity: "neg", sort: 110 },
  { name: "玩两下就腻", polarity: "neg", sort: 120 },
  { name: "操作反人类", polarity: "neg", sort: 130 },
  { name: "物理引擎发癫", polarity: "neg", sort: 140 },
  // 问题反馈（进后台告警，不计入口碑）
  { name: "白屏或报错", polarity: "issue", sort: 210 },
  { name: "手机玩不了", polarity: "issue", sort: 220 },
  { name: "内容不适", polarity: "issue", sort: 230 },
  { name: "盗用他人作品", polarity: "issue", sort: 240 },
];

async function seed() {
  console.log("Seeding initial tags...");
  for (const tag of INITIAL_TAGS) {
    await db
      .insert(tags)
      .values(tag)
      .onConflictDoNothing({ target: tags.name });
  }

  console.log("Seeding demo author & sample game...");
  let [author] = await db
    .select()
    .from(users)
    .where(eq(users.email, "founder@opengame.local"));

  if (!author) {
    [author] = await db
      .insert(users)
      .values({
        email: "founder@opengame.local",
        nickname: "OpenGame 社区",
        role: "admin",
        status: "active",
      })
      .returning();
  }

  let [sampleGame] = await db
    .select()
    .from(games)
    .where(eq(games.slug, "bounce-ball"));

  if (!sampleGame) {
    [sampleGame] = await db
      .insert(games)
      .values({
        slug: "bounce-ball",
        title: "弹弹球",
        authorId: author.id,
        description:
          "一款单文件开源弹球打砖块小游戏。支持键盘、鼠标和触屏操作，代码清晰，非常适合点“接着做”换皮肤或加关卡。",
        licenseCode: "MIT",
        licenseAssets: "CC BY 4.0",
        mobileState: "native",
        inputs: ["keyboard", "mouse", "touch"],
        aiTools: ["手写 + AI 辅助"],
        cover: "/api/media/covers/1/cover.png",
        status: "live",
        isFeatured: true,
      })
      .returning();

    const [version] = await db
      .insert(gameVersions)
      .values({
        gameId: sampleGame.id,
        versionLabel: "v1",
        major: 1,
        filePath: `${sampleGame.id}/v1`,
        sizeBytes: 9800,
        fileCount: 1,
        externalHosts: [],
        reviewedBy: author.id,
        liveAt: new Date(),
      })
      .returning();

    await db
      .update(games)
      .set({
        currentVersionId: version.id,
        rootId: sampleGame.id,
      })
      .where(eq(games.id, sampleGame.id));

    console.log(`Created sample game #${sampleGame.id} (${sampleGame.title})`);
  } else {
    if (!sampleGame.cover) {
      await db
        .update(games)
        .set({ cover: "/api/media/covers/1/cover.png" })
        .where(eq(games.id, sampleGame.id));
    }
    console.log(`Sample game #${sampleGame.id} already exists.`);
  }

  console.log("Seed completed.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
