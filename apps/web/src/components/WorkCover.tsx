import { Download, Play } from "lucide-react";
import type { DistributionMode } from "@opengame/shared";

interface WorkCoverProps {
  id: number;
  title: string;
  cover: string | null;
  distributionMode: DistributionMode;
  licenseCode: string;
  className?: string;
}

/**
 * Displays uploaded 16:9 cover art, or a deliberate architectural specimen card
 * when no cover image has been provided yet (never a generic rainbow gradient).
 */
export function WorkCover({
  id,
  title,
  cover,
  distributionMode,
  licenseCode,
  className = "aspect-video",
}: WorkCoverProps) {
  if (cover) {
    return (
      <div className={`relative overflow-hidden bg-[#171816] ${className}`}>
        <img
          src={cover}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-specimen-grid p-4 text-[#f5f4ef] ${className}`}
    >
      <div className="flex items-center justify-between text-[11px] text-white/60">
        <span className="inline-flex items-center gap-1.5 font-medium text-white/80">
          {distributionMode === "downloadable" ? (
            <>
              <Download className="h-3 w-3 text-[#4ade80]" />
              下载运行
            </>
          ) : (
            <>
              <Play className="h-3 w-3 text-[#4ade80]" />
              网页即玩
            </>
          )}
        </span>
        <span className="font-mono-num text-[10px] tracking-wider uppercase text-white/50">
          {licenseCode}
        </span>
      </div>

      <div className="my-auto py-2">
        <div className="line-clamp-2 text-lg font-bold tracking-tight text-white">
          {title}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-2 font-mono-num text-[10px] text-white/40">
        <span>NO.{String(id).padStart(4, "0")}</span>
        <span>OPEN SOURCE</span>
      </div>
    </div>
  );
}
