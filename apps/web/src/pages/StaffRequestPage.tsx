import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { RequestStatus } from "@amc/shared";
import { addNote, fileUrl, getRequest, patchStatus } from "../api";
import { HowardPanel } from "../components/HowardPanel";
import { EmergencyBanner } from "../components/EmergencyBanner";
import { issueCategoryLabel, routingPathLabel, statusLabel, urgencyLabel } from "../labels";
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

export function StaffRequestPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const [note, setNote] = useState("");

  const q = useQuery({ queryKey: ["request", id], queryFn: () => getRequest(id), enabled: !!id });

  const statusMut = useMutation({
    mutationFn: (status: RequestStatus) => patchStatus(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["request", id] });
      void qc.invalidateQueries({ queryKey: ["requests"] });
    },
  });

  const noteMut = useMutation({
    mutationFn: () => addNote(id, note),
    onSuccess: () => {
      setNote("");
      void qc.invalidateQueries({ queryKey: ["request", id] });
      void qc.invalidateQueries({ queryKey: ["requests"] });
    },
  });

  if (q.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-white/10" />
        <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
      </div>
    );
  }

  if (q.isError || !q.data) {
    return (
      <p className="text-sm text-coral">
        Request not found. <Link to="/staff" className="text-accent underline">Back</Link>
      </p>
    );
  }

  const r = q.data;
  const routing = r.routing;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/staff" className="text-xs font-medium text-zinc-500 hover:text-zinc-300">
            ← All requests
          </Link>
          <h1 className="mt-2 font-display text-2xl font-semibold text-white">
            {r.propertyName} · Unit {r.unitNumber}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{issueCategoryLabel[r.issueCategory]}</p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <label className="text-xs uppercase tracking-wide text-zinc-500">Status</label>
          <select
            className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-sm text-white outline-none focus:border-accent/50"
            value={r.status}
            onChange={(e) => statusMut.mutate(e.target.value as RequestStatus)}
            disabled={statusMut.isPending}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {statusLabel[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <EmergencyBanner />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-white/10 bg-ink-850/50 p-6 shadow-card">
            <h2 className="font-display text-lg font-semibold text-white">Tenant description</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">{r.rawDescription}</p>
          </section>

          {r.extraction && (
            <section className="rounded-2xl border border-white/10 bg-ink-850/50 p-6 shadow-card">
              <h2 className="font-display text-lg font-semibold text-white">Structured extraction</h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">Summary</dt>
                  <dd className="mt-1 text-zinc-200">{r.extraction.summary}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">Likely category</dt>
                  <dd className="mt-1 text-zinc-200">{issueCategoryLabel[r.extraction.likelyCategory]}</dd>
                </div>
                {r.extraction.affectedArea && (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-zinc-500">Area</dt>
                    <dd className="mt-1 text-zinc-200">{r.extraction.affectedArea}</dd>
                  </div>
                )}
                {r.extraction.safetyConcerns.length > 0 && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs uppercase tracking-wide text-coral">Safety notes (unverified)</dt>
                    <dd className="mt-1 text-rose-100/90">{r.extraction.safetyConcerns.join(" · ")}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          <section className="rounded-2xl border border-white/10 bg-ink-850/50 p-6 shadow-card">
            <h2 className="font-display text-lg font-semibold text-white">Evidence</h2>
            {r.files.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-500">No files attached.</p>
            ) : (
              <ul className="mt-4 flex flex-wrap gap-3">
                {r.files.map((f) => (
                  <li key={f.id} className="overflow-hidden rounded-xl border border-white/10 bg-ink-900">
                    {f.mimeType.startsWith("image/") ? (
                      <a href={fileUrl(r.id, f.id)} target="_blank" rel="noreferrer" className="block">
                        <img src={fileUrl(r.id, f.id)} alt={f.originalName} className="h-32 w-44 object-cover" />
                      </a>
                    ) : (
                      <a
                        href={fileUrl(r.id, f.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="block px-4 py-6 text-xs text-accent hover:text-accent-dim"
                      >
                        {f.originalName}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-ink-850/50 p-6 shadow-card">
            <h2 className="font-display text-lg font-semibold text-white">Follow-up Q&amp;A</h2>
            {r.followUpQuestions.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-500">No follow-ups.</p>
            ) : (
              <ul className="mt-4 space-y-3 text-sm">
                {r.followUpQuestions.map((fq) => {
                  const ans = r.followUpAnswers.find((a) => a.questionId === fq.id);
                  return (
                    <li key={fq.id} className="rounded-xl border border-white/5 bg-ink-900/80 p-4">
                      <p className="font-medium text-zinc-200">{fq.question}</p>
                      <p className="mt-2 text-zinc-400">{ans?.answer || "—"}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-ink-850/50 p-6 shadow-card">
            <h2 className="font-display text-lg font-semibold text-white">Timeline</h2>
            <ul className="mt-4 space-y-3">
              {r.timeline.map((ev) => (
                <li key={ev.id} className="flex gap-3 text-sm">
                  <span
                    className={clsx(
                      "mt-0.5 inline-flex h-6 min-w-[4.5rem] items-center justify-center rounded-md text-[10px] font-semibold uppercase tracking-wide",
                      ev.actor === "HOWARD" && "bg-accent/15 text-accent",
                      ev.actor === "TENANT" && "bg-white/10 text-zinc-300",
                      ev.actor === "STAFF" && "bg-butter/10 text-butter",
                      ev.actor === "SYSTEM" && "bg-white/5 text-zinc-500",
                    )}
                  >
                    {ev.actor}
                  </span>
                  <div>
                    <p className="font-medium text-zinc-200">{ev.title}</p>
                    {ev.detail && <p className="text-xs text-zinc-500">{ev.detail}</p>}
                    <p className="text-[10px] text-zinc-600">{new Date(ev.at).toLocaleString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          {r.howardStaffSummary && (
            <HowardPanel title="Howard · Operational summary">
              <p className="whitespace-pre-wrap">{r.howardStaffSummary}</p>
            </HowardPanel>
          )}

          {routing && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-accent/25 bg-gradient-to-b from-accent/10 to-transparent p-5 shadow-glow"
            >
              <h3 className="font-display text-sm font-semibold text-white">Routing recommendation</h3>
              <dl className="mt-3 space-y-2 text-sm text-zinc-300">
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Urgency</dt>
                  <dd className="font-medium text-accent-glow">{urgencyLabel[routing.urgencyLevel]}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Severity</dt>
                  <dd className="mt-1">{routing.severityLabel}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Path</dt>
                  <dd className="mt-1">{routingPathLabel[routing.routingPath]}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Assignee suggestion</dt>
                  <dd className="mt-1">{routing.assigneeSuggestion}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Next step</dt>
                  <dd className="mt-1 text-zinc-200">{routing.nextStep}</dd>
                </div>
              </dl>
              <div className="mt-4 rounded-xl border border-white/10 bg-ink-950/50 p-3 text-xs leading-relaxed text-zinc-400">
                <span className="font-semibold text-zinc-300">Howard: </span>
                {routing.howardExplanation}
              </div>
              {routing.riskFlags.length > 0 && (
                <p className="mt-3 text-xs text-coral">Risk flags: {routing.riskFlags.join(", ")}</p>
              )}
              {routing.confidenceNote && <p className="mt-2 text-[11px] text-zinc-600">{routing.confidenceNote}</p>}
            </motion.div>
          )}

          {r.handoffSummary && (
            <section className="rounded-2xl border border-white/10 bg-ink-850/50 p-5 shadow-card">
              <h3 className="font-display text-sm font-semibold text-white">Handoff notes</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-400">{r.handoffSummary}</p>
            </section>
          )}

          <section className="rounded-2xl border border-white/10 bg-ink-850/50 p-5 shadow-card">
            <h3 className="font-display text-sm font-semibold text-white">Internal notes</h3>
            <div className="mt-3 space-y-3">
              {r.internalNotes.length === 0 && <p className="text-xs text-zinc-600">No notes yet.</p>}
              {r.internalNotes.map((n) => (
                <div key={n.id} className="rounded-lg border border-white/5 bg-ink-900/80 p-3 text-sm text-zinc-300">
                  <p className="text-[10px] text-zinc-500">
                    {n.authorLabel} · {new Date(n.createdAt).toLocaleString()}
                  </p>
                  <p className="mt-1">{n.body}</p>
                </div>
              ))}
            </div>
            <textarea
              className="mt-4 min-h-[80px] w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-sm text-white outline-none focus:border-accent/50"
              placeholder="Add coordination note…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button
              type="button"
              disabled={!note.trim() || noteMut.isPending}
              onClick={() => noteMut.mutate()}
              className="mt-2 w-full rounded-xl bg-white py-2 text-sm font-semibold text-ink-950 disabled:opacity-40"
            >
              Save note
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
