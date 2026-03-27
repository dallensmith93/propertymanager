import { motion } from "framer-motion";
import clsx from "clsx";

type Props = {
  title?: string;
  children: React.ReactNode;
  variant?: "default" | "emphasis";
  className?: string;
};

export function HowardPanel({ title = "Howard", children, variant = "default", className }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={clsx(
        "rounded-2xl border p-5 shadow-card",
        variant === "emphasis"
          ? "border-accent/40 bg-gradient-to-br from-accent/10 to-transparent shadow-glow"
          : "border-white/10 bg-ink-850/80",
        className,
      )}
    >
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent/30 bg-ink-900 text-sm font-display font-semibold text-accent">
          H
        </div>
        <div>
          <p className="font-display text-sm font-semibold tracking-tight text-white">{title}</p>
          <p className="text-xs text-zinc-500">AI maintenance coordinator</p>
        </div>
      </div>
      <div className="text-sm leading-relaxed text-zinc-300">{children}</div>
    </motion.div>
  );
}
