export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "STORAGE_ERROR"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly status: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    status: number,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }

  static validation(message: string, details?: Record<string, unknown>) {
    return new AppError("VALIDATION_ERROR", 400, message, details);
  }

  static unauthorized(message = "请先登录") {
    return new AppError("UNAUTHORIZED", 401, message);
  }

  static forbidden(message = "无权限执行该操作", details?: Record<string, unknown>) {
    return new AppError("FORBIDDEN", 403, message, details);
  }

  static notFound(message = "资源不存在") {
    return new AppError("NOT_FOUND", 404, message);
  }

  static unavailable(message = "服务暂时不可用") {
    return new AppError("SERVICE_UNAVAILABLE", 503, message);
  }
}
