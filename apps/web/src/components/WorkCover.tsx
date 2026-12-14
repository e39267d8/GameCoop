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
 * Cover slot. A real upload fills it edge to edge. Without one the title is set
 * as a large, low-contrast specimen line: it reads as artwork rather than as a
 * second heading, and no two empty covers look alike.
 */
export function WorkCover({
  title,
  cover,
  className = "aspect-video",
}: WorkCoverProps) {
  if (cover) {
    return (
      <div className={`relative overflow-hidden bg-[#17181b] ${className}`}>
        <img
          src={cover}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-specimen-grid ${className}`}
      aria-hidden="true"
    >
      <div className="absolute inset-x-5 top-4 h-px bg-white/[0.08]" />
      <div className="absolute inset-x-5 bottom-4 line-clamp-2 text-[clamp(22px,6vw,32px)] font-bold leading-[1.15] tracking-tight text-white/[0.12]">
        {title}
      </div>
    </div>
  );
}
