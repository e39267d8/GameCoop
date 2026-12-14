import { z } from "zod";
import {
  ASSET_LICENSES,
  CLIENT_EVENT_NAMES,
  CODE_LICENSES,
  DISTRIBUTION_MODES,
  GAME_STATUSES,
  MAX_RATING_TAGS,
  MOBILE_STATES,
} from "./constants";

export const requestCodeSchema = z.object({
  email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
});

export const verifyCodeSchema = z.object({
  email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "请输入 6 位数字验证码"),
  nickname: z.string().trim().max(32).optional().default(""),
});

export const heartbeatSchema = z.object({
  deviceId: z.string().uuid("无效的设备 ID"),
  sessionId: z.string().uuid("无效的会话 ID"),
  versionId: z.number().int().positive(),
  deltaSeconds: z.number().int().min(0).max(15).default(0),
  restartsDelta: z.number().int().min(0).max(10).default(0),
  deviceClass: z.enum(["mobile", "desktop"]).default("desktop"),
  fromParam: z.string().max(32).nullable().optional(),
});

export const rateGameSchema = z.object({
  deviceId: z.string().uuid("无效的设备 ID"),
  versionId: z.number().int().positive(),
  recommend: z.boolean(),
  tagIds: z
    .array(z.number().int().positive())
    .max(MAX_RATING_TAGS)
    .default([]),
});

export const clientEventSchema = z.object({
  name: z.enum(CLIENT_EVENT_NAMES),
  deviceId: z.string().uuid().nullable().optional(),
  payload: z.record(z.unknown()).optional().default({}),
});

export const uploadMetaSchema = z.object({
  title: z.string().trim().min(1, "请填写作品标题").max(60, "标题最多 60 字"),
  description: z.string().trim().max(400).default(""),
  distributionMode: z.enum(DISTRIBUTION_MODES).default("web_hosted"),
  platforms: z.array(z.string().trim().max(32)).max(8).default([]),
  runInstructions: z.string().trim().max(2000).default(""),
  repoUrl: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(v),
      "开源仓库链接必须以 http:// 或 https:// 开头"
    )
    .default(""),
  licenseCode: z.enum(CODE_LICENSES).default("MIT"),
  licenseAssets: z.enum(ASSET_LICENSES).default("CC BY 4.0"),
  mobileState: z.enum(MOBILE_STATES).default("pc_only"),
  aiTools: z.string().trim().max(200).default(""),
  parentId: z
    .string()
    .trim()
    .regex(/^\d*$/, "原作编号必须为数字")
    .default(""),
  changeSummary: z.string().trim().max(200, "改动说明最多 200 字").default(""),
  declaration: z.literal(true, {
    errorMap: () => ({ message: "请先勾选开源授权声明" }),
  }),
});

export const updateGameSchema = z.object({
  title: z.string().trim().min(1, "请填写作品标题").max(60, "标题最多 60 字"),
  description: z.string().trim().max(400).default(""),
  runInstructions: z.string().trim().max(2000).default(""),
  repoUrl: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(v),
      "开源仓库链接必须以 http:// 或 https:// 开头"
    )
    .default(""),
  aiTools: z.string().trim().max(200).default(""),
  platforms: z.array(z.string().trim().max(32)).max(8).default([]),
  mobileState: z.enum(MOBILE_STATES).default("pc_only"),
  changeSummary: z.string().trim().max(200, "改动说明最多 200 字").default(""),
});

export const adminPatchGameSchema = z
  .object({
    status: z.enum(GAME_STATUSES).optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine(
    (data) => data.status !== undefined || data.isFeatured !== undefined,
    { message: "至少需要提供一个要修改的字段" }
  );
