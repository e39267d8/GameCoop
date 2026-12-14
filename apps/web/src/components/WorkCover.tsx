import type { DistributionMode } from "@opengame/shared";

const GRADIENTS = [
  "from-indigo-600 via-violet-600 to-slate-900",
  "from-emerald-600 via-teal-700 to-slate-900",
  "from-sky-600 via-blue-700 to-slate-900",
  "from-rose-600 via-pink-700 to-slate-900",
  "from-amber-600 via-orange-700 to-slate-900",
  "from-cyan-600 via-indigo-700 to-slate-900",
];

interface WorkCoverProps {
  id: number;
  title: string;
  cover: string | null;
  distributionMode: DistributionMode;
  licenseCode: string;
  className?: string;
}

export function WorkCover({
  id,
  title,
  cover,
  distributionMode,
  licenseCode,
  className = "aspect-video",
}: WorkCoverProps) {
  const gradient = GRADIENTS[id % GRADIENTS.length];

  if (cover) {
    return (
      <div
        className={`relative overflow-hidden bg-slate-900 ${className}`}
      >
        <img
          src={cover}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-950/70 to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br ${gradient} p-4 text-white ${className}`}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-black/20 blur-xl" />

      <div className="relative flex items-center justify-between text-[11px] text-white/80">
        <span className="rounded-full bg-black/25 px-2 py-0.5 backdrop-blur-xs">
          {distributionMode === "downloadable" ? "📦 本地工程" : "🌐 网页即玩"}
        </span>
        <span className="font-mono opacity-80">{licenseCode}</span>
      </div>

      <div className="relative">
        <div className="line-clamp-2 text-lg font-extrabold tracking-tight drop-shadow-xs">
          {title}
        </div>
      </div>
    </div>
  );
}
