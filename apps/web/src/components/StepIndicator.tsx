import clsx from "clsx";

type Step = { id: string; label: string };

export function StepIndicator({ steps, active }: { steps: Step[]; active: string }) {
  const idx = Math.max(0, steps.findIndex((s) => s.id === active));
  return (
    <div className="mb-8 flex flex-wrap gap-2">
      {steps.map((s, i) => {
        const done = i < idx;
        const current = s.id === active;
        return (
          <div
            key={s.id}
            className={clsx(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition",
              done && "border-accent/30 bg-accent/10 text-accent-glow",
              current && "border-white/20 bg-white/10 text-white",
              !done && !current && "border-white/5 text-zinc-600",
            )}
          >
            <span
              className={clsx(
                "flex h-5 w-5 items-center justify-center rounded-full text-[10px]",
                done ? "bg-accent/20 text-accent" : current ? "bg-white/15 text-white" : "bg-white/5",
              )}
            >
              {done ? "✓" : i + 1}
            </span>
            {s.label}
          </div>
        );
      })}
    </div>
  );
}
