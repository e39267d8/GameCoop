import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@opengame/shared";

export function handleApiError(err: unknown, context: string): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json(
      {
        error: err.message,
        code: err.code,
        ...(err.details ? { details: err.details } : {}),
      },
      { status: err.status }
    );
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "请求参数格式错误",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  console.error(`[API Error] ${context}:`, err);
  return NextResponse.json(
    {
      error: "服务器内部错误，请稍后重试",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}
