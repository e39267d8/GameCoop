import { NextRequest, NextResponse } from "next/server";
import { getGameById } from "@/lib/games";
import { buildVersionDownload } from "@/lib/storage";
import { recordEvent } from "@/lib/events";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const gameId = Number(id);
  if (!Number.isInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
  }

  const { game } = await getGameById(gameId);
  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  const forceZip = req.nextUrl.searchParams.get("format") === "zip";
  const pkg = buildVersionDownload(
    game.id,
    game.versionLabel,
    game.slug,
    forceZip
  );
  if (!pkg) {
    return NextResponse.json(
      { error: "Source files not found" },
      { status: 404 }
    );
  }

  const deviceId = req.cookies.get("og_device_id")?.value ?? null;
  void recordEvent({
    name: "download",
    deviceId,
    payload: { gameId: game.id, version: game.versionLabel, forceZip },
  });

  return new NextResponse(Buffer.from(pkg.buffer), {
    status: 200,
    headers: {
      "Content-Type": pkg.contentType,
      "Content-Disposition": `attachment; filename="${pkg.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
