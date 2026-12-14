import { db, events } from "@opengame/db";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function recordEvent(params: {
  name: string;
  deviceId?: string | null;
  userId?: number | null;
  payload?: Record<string, unknown>;
}): Promise<void> {
  try {
    const validDeviceId =
      params.deviceId && UUID_REGEX.test(params.deviceId)
        ? params.deviceId
        : null;

    await db.insert(events).values({
      name: params.name,
      deviceId: validDeviceId,
      userId: params.userId ?? null,
      payload: params.payload ?? {},
    });
  } catch (err) {
    // Telemetry is best-effort, but always log unexpected errors
    console.warn(`[EventService] Failed to record event "${params.name}":`, err);
  }
}
