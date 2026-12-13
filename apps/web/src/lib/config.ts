export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "GameCoop";
export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
export const PLAY_PROTOCOL =
  process.env.NEXT_PUBLIC_PLAY_PROTOCOL || "http";
export const PLAY_DOMAIN =
  process.env.NEXT_PUBLIC_PLAY_DOMAIN || "localhost:3001";

export function getGamePlayOrigin(gameId: number): string {
  return `${PLAY_PROTOCOL}://g${gameId}.${PLAY_DOMAIN}`;
}

export function getGameIframeUrl(
  gameId: number,
  versionLabel: string,
  useOverlay = false
): string {
  const origin = getGamePlayOrigin(gameId);
  const query = useOverlay ? "?overlay=1" : "";
  return `${origin}/${encodeURIComponent(versionLabel)}/${query}`;
}
