import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { HowardPanel } from "../components/HowardPanel";

const fade = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export function LandingPage() {
  return (
    <div className="min-h-screen bg-grid-fade bg-ink-950 text-zinc-100">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 sm:px-6">
        <div className="flex items-center gap-3">
          <img src="/howard-mark.svg" alt="" className="h-10 w-10" />
          <div>
            <p className="font-display text-base font-semibold">Howard</p>
            <p className="text-xs text-zinc-500">Autonomous Maintenance Coordinator</p>
          </div>
        </div>
        <div className="flex gap-2 text-sm">
          <Link
            to="/staff"
            className="rounded-lg px-3 py-2 text-zinc-400 transition hover:bg-white/5 hover:text-zinc-200"
          >
            Staff sign-in
          </Link>
          <Link
            to="/tenant"
            className="rounded-lg bg-accent px-4 py-2 font-medium text-ink-950 shadow-glow transition hover:bg-accent-dim"
          >
            Start a request
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 sm:pt-12">
        <motion.div {...fade} transition={{ duration: 0.5 }} className="max-w-3xl">
          <p className="mb-4 inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-400">
            Vertical AI for property operations
          </p>
          <h1 className="font-display text-balance text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Maintenance intake that feels{" "}
            <span className="bg-gradient-to-r from-accent to-teal-200 bg-clip-text text-transparent">autonomous</span>,
            not administrative.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400">
            Howard guides tenants through smarter requests, extracts structured details, surfaces urgency signals, and
            prepares routing recommendations — so your team spends less time chasing context and more time resolving
            issues.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/tenant"
              className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-ink-950 shadow-card transition hover:bg-zinc-200"
            >
              Try tenant intake
            </Link>
            <Link
              to="/staff"
              className="rounded-xl border border-white/15 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/5"
            >
              Open staff workspace
            </Link>
          </div>
        </motion.div>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {[
            {
              t: "Better requests",
              d: "Natural language + uploads, refined with Howard’s follow-ups — fewer back-and-forth threads.",
            },
            {
              t: "Faster routing prep",
              d: "Structured fields, urgency hints, and routing suggestions your coordinators can trust and edit.",
            },
            {
              t: "Operational clarity",
              d: "Timeline, handoff notes, and staff summaries that make vendor coordination repeatable.",
            },
          ].map((card, i) => (
            <motion.div
              key={card.t}
              {...fade}
              transition={{ delay: 0.08 * i, duration: 0.45 }}
              className="rounded-2xl border border-white/10 bg-ink-850/60 p-6 shadow-card"
            >
              <h3 className="font-display text-lg font-semibold text-white">{card.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{card.d}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-14 max-w-2xl">
          <HowardPanel title="Meet Howard" variant="emphasis">
            <p>
              I&apos;m not a replacement for your emergency line or licensed technicians. I help tenants describe issues
              clearly, highlight what might need priority attention, and package everything so your team can decide and
              dispatch with confidence.
            </p>
          </HowardPanel>
        </div>
      </section>
    </div>
  );
}
