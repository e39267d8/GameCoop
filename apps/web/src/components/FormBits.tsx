export function Section({
  index,
  title,
  hint,
  children,
}: {
  index: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-[var(--line)] pt-7">
      <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-mono-num text-[11px] text-[var(--line-strong)]">
          {index}
        </span>
        <h2 className="text-[15px] font-semibold tracking-tight text-[var(--fg)]">
          {title}
        </h2>
        {hint && <span className="text-[12px] text-[var(--muted)]">{hint}</span>}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 block text-[13px] font-medium text-[var(--fg)]">
      {children}
    </label>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--muted)]">
      {children}
    </p>
  );
}
