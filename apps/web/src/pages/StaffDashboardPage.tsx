import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useState } from "react";
import type { RequestStatus } from "@amc/shared";
import { listRequests } from "../api";
import { HowardPanel } from "../components/HowardPanel";
import { issueCategoryLabel, statusLabel } from "../labels";
import clsx from "clsx";

const statuses: RequestStatus[] = [
  "NEW",
  "SUBMITTED",
  "UNDER_REVIEW",
  "AWAITING_TENANT_INFO",
  "ASSIGNED",
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "ESCALATED",
  "CLOSED",
];

export function StaffDashboardPage() {
  const [filter, setFilter] = useState<RequestStatus | "ALL">("ALL");
  const [q, setQ] = useState("");

  const query = useQuery({
    queryKey: ["requests", filter, q],
    queryFn: () => listRequests({ status: filter === "ALL" ? undefined : filter, q: q || undefined }),
  });

  const rows = query.data ?? [];

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">Maintenance workspace</h1>
          <p className="mt-1 text-sm text-zinc-500">Howard-prepared intakes · routing context · timeline</p>
        </div>
        <HowardPanel className="max-w-md" title="Howard · Staff brief">
          <p>
            I surface structured intake, urgency signals, and suggested routing. Your team approves assignments and
            handles emergencies through established protocols.
          </p>
        </HowardPanel>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          placeholder="Search description, tenant, unit…"
          className="w-full max-w-md rounded-xl border border-white/10 bg-ink-900 px-4 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-accent/50 sm:max-w-sm"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {(["ALL", ...statuses] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={clsx(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                filter === s ? "border-accent/40 bg-accent/15 text-accent-glow" : "border-white/10 text-zinc-500 hover:border-white/20",
              )}
            >
              {s === "ALL" ? "All" : statusLabel[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-850/40 shadow-card">
        {query.isLoading && (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-white/5" />
            ))}
          </div>
        )}
        {query.isError && <p className="p-6 text-sm text-coral">Could not load requests.</p>}
        {!query.isLoading && rows.length === 0 && (
          <p className="p-10 text-center text-sm text-zinc-500">No requests match. Tenant intakes will appear here.</p>
        )}
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Tenant</th>
              <th className="px-4 py-3 font-medium">Unit</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <motion.tr
                key={r.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="border-b border-white/5 transition hover:bg-white/[0.03]"
              >
                <td className="px-4 py-3">
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-zinc-300">
                    {statusLabel[r.status]}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-200">{r.tenantName}</td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-400">{r.unitNumber}</td>
                <td className="px-4 py-3 text-zinc-400">{issueCategoryLabel[r.issueCategory]}</td>
                <td className="px-4 py-3 text-xs text-zinc-500">{new Date(r.updatedAt).toLocaleString()}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/staff/requests/${r.id}`}
                    className="text-xs font-semibold text-accent hover:text-accent-dim"
                  >
                    Open
                  </Link>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
