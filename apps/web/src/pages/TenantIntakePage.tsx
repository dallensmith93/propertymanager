import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useMemo, useState } from "react";
import type { CreateRequestBody, FollowUpAnswer, FollowUpQuestion, IssueCategory } from "@amc/shared";
import {
  analyzeRequest,
  confirmExtraction,
  createRequest,
  finalizeRequest,
  saveFollowUpAnswers,
  uploadFiles,
} from "../api";
import { EmergencyBanner } from "../components/EmergencyBanner";
import { HowardPanel } from "../components/HowardPanel";
import { StepIndicator } from "../components/StepIndicator";
import { issueCategoryLabel } from "../labels";

type Step = "contact" | "issue" | "files" | "analyze" | "followup" | "review" | "done";

const steps = [
  { id: "contact", label: "Contact & unit" },
  { id: "issue", label: "Issue" },
  { id: "files", label: "Evidence" },
  { id: "analyze", label: "Howard" },
  { id: "followup", label: "Follow-ups" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
] as const;

const categories = Object.keys(issueCategoryLabel) as IssueCategory[];

export function TenantIntakePage() {
  const [step, setStep] = useState<Step>("contact");
  const [requestId, setRequestId] = useState<string | null>(null);
  const [howardMode, setHowardMode] = useState<string | null>(null);
  const [form, setForm] = useState<CreateRequestBody>({
    tenantName: "",
    tenantEmail: "",
    tenantPhone: "",
    propertyName: "Riverside Commons (demo)",
    unitNumber: "",
    rawDescription: "",
    issueCategory: "OTHER",
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [followUps, setFollowUps] = useState<FollowUpQuestion[]>([]);
  const [fileList, setFileList] = useState<FileList | null>(null);
  const [reviewDraft, setReviewDraft] = useState({ summary: "", affectedArea: "", accessNotes: "" });

  const createMut = useMutation({
    mutationFn: () => createRequest(form),
    onSuccess: (r) => {
      setRequestId(r.id);
      setStep("files");
    },
  });

  const uploadMut = useMutation({
    mutationFn: async () => {
      if (!requestId) throw new Error("Missing request");
      if (fileList?.length) await uploadFiles(requestId, fileList);
      return requestId;
    },
    onSuccess: () => setStep("analyze"),
  });

  const analyzeMut = useMutation({
    mutationFn: async () => {
      if (!requestId) throw new Error("Missing request");
      const r = await analyzeRequest(requestId);
      setHowardMode((r as { _meta?: { howardMode?: string } })._meta?.howardMode ?? null);
      setFollowUps(r.followUpQuestions ?? []);
      if (r.extraction) {
        setReviewDraft({
          summary: r.extraction.summary,
          affectedArea: r.extraction.affectedArea ?? "",
          accessNotes: r.extraction.accessNotes ?? "",
        });
        for (const q of r.followUpQuestions) {
          setAnswers((a) => ({ ...a, [q.id]: a[q.id] ?? "" }));
        }
      }
      return r;
    },
    onSuccess: () => setStep("followup"),
  });

  const saveAnswersMut = useMutation({
    mutationFn: async () => {
      if (!requestId) throw new Error("Missing request");
      const list: FollowUpAnswer[] = followUps.map((q) => ({
        questionId: q.id,
        answer: answers[q.id] ?? "",
      }));
      return saveFollowUpAnswers(requestId, list);
    },
    onSuccess: () => setStep("review"),
  });

  const confirmMut = useMutation({
    mutationFn: async () => {
      if (!requestId) throw new Error("Missing request");
      return confirmExtraction(requestId, {
        summary: reviewDraft.summary,
        affectedArea: reviewDraft.affectedArea || undefined,
        accessNotes: reviewDraft.accessNotes || undefined,
      });
    },
    onSuccess: () => setStep("done"),
  });

  const finalizeMut = useMutation({
    mutationFn: async () => {
      if (!requestId) throw new Error("Missing request");
      return finalizeRequest(requestId);
    },
  });

  const activeStepId = step === "done" ? "done" : step;

  const howardHint = useMemo(() => {
    if (step === "contact")
      return "Start with how we can reach you and which unit this concerns — it keeps routing accurate later.";
    if (step === "issue")
      return "Describe what you’re seeing in everyday language. Mention timing, sounds, leaks, or anything that changed recently.";
    if (step === "files") return "Photos or PDFs help vendors arrive prepared. You can skip if nothing applies.";
    if (step === "analyze")
      return "I’ll structure your request and propose a few follow-ups only where details are thin.";
    if (step === "followup") return "Short answers here prevent days of email tag — edit anything in the next step.";
    if (step === "review") return "Everything below is editable. Confirmed fields are labeled for your team’s audit trail.";
    return "You’re set. Your property team receives a packaged request with urgency and routing context.";
  }, [step]);

  return (
    <div>
      <div className="mb-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">Maintenance intake</h1>
          <p className="mt-1 text-sm text-zinc-500">Guided by Howard · Autonomous Maintenance Coordinator</p>
        </div>
      </div>

      <EmergencyBanner />
      <StepIndicator steps={[...steps]} active={activeStepId} />

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="rounded-2xl border border-white/10 bg-ink-850/40 p-6 shadow-card sm:p-8">
          <AnimatePresence mode="wait">
            {step === "contact" && (
              <motion.div
                key="contact"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-white">Who &amp; where</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" value={form.tenantName} onChange={(v) => setForm({ ...form, tenantName: v })} />
                  <Field
                    label="Email"
                    type="email"
                    value={form.tenantEmail}
                    onChange={(v) => setForm({ ...form, tenantEmail: v })}
                  />
                  <Field
                    label="Phone (optional)"
                    value={form.tenantPhone ?? ""}
                    onChange={(v) => setForm({ ...form, tenantPhone: v })}
                  />
                  <Field
                    label="Property"
                    value={form.propertyName}
                    onChange={(v) => setForm({ ...form, propertyName: v })}
                  />
                  <Field
                    label="Unit / suite"
                    value={form.unitNumber}
                    onChange={(v) => setForm({ ...form, unitNumber: v })}
                  />
                </div>
                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 disabled:opacity-40"
                    disabled={!form.tenantName || !form.tenantEmail || !form.unitNumber}
                    onClick={() => setStep("issue")}
                  >
                    Continue
                  </button>
                </div>
              </motion.div>
            )}

            {step === "issue" && (
              <motion.div
                key="issue"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-white">What&apos;s going on?</h2>
                <label className="block text-sm text-zinc-400">
                  Category
                  <select
                    className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-white outline-none focus:border-accent/50"
                    value={form.issueCategory}
                    onChange={(e) => setForm({ ...form, issueCategory: e.target.value as IssueCategory })}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {issueCategoryLabel[c]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm text-zinc-400">
                  Describe the issue
                  <textarea
                    className="mt-1 min-h-[140px] w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-white outline-none focus:border-accent/50"
                    value={form.rawDescription}
                    onChange={(e) => setForm({ ...form, rawDescription: e.target.value })}
                    placeholder="Example: Kitchen faucet has been dripping for two days; it’s worse at night..."
                  />
                </label>
                <div className="flex justify-between gap-3 pt-4">
                  <button type="button" className="text-sm text-zinc-400 hover:text-white" onClick={() => setStep("contact")}>
                    Back
                  </button>
                  <button
                    type="button"
                    className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-ink-950 disabled:opacity-40"
                    disabled={form.rawDescription.trim().length < 10 || createMut.isPending}
                    onClick={() => createMut.mutate()}
                  >
                    {createMut.isPending ? "Creating…" : "Create draft & continue"}
                  </button>
                </div>
                {createMut.isError && (
                  <p className="text-sm text-coral">{(createMut.error as Error).message}</p>
                )}
              </motion.div>
            )}

            {step === "files" && requestId && (
              <motion.div
                key="files"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-white">Photos or documents</h2>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf"
                  className="block w-full text-sm text-zinc-400 file:mr-4 file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"
                  onChange={(e) => setFileList(e.target.files)}
                />
                <div className="flex justify-between gap-3 pt-4">
                  <button type="button" className="text-sm text-zinc-400 hover:text-white" onClick={() => setStep("issue")}>
                    Back
                  </button>
                  <button
                    type="button"
                    className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 disabled:opacity-40"
                    disabled={uploadMut.isPending}
                    onClick={() => uploadMut.mutate()}
                  >
                    {uploadMut.isPending ? "Uploading…" : "Continue"}
                  </button>
                </div>
              </motion.div>
            )}

            {step === "analyze" && requestId && (
              <motion.div
                key="analyze"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-white">Howard analysis</h2>
                <p className="text-sm text-zinc-400">
                  I&apos;ll extract structured fields and draft follow-up questions. This usually takes a few seconds.
                </p>
                <button
                  type="button"
                  className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-ink-950 disabled:opacity-40"
                  disabled={analyzeMut.isPending}
                  onClick={() => analyzeMut.mutate()}
                >
                  {analyzeMut.isPending ? "Analyzing…" : "Run Howard analysis"}
                </button>
                {howardMode && (
                  <p className="text-xs text-zinc-500">Mode: {howardMode === "openai" ? "AI-assisted" : "On-device heuristics (add OPENAI_API_KEY for richer extraction)"}</p>
                )}
              </motion.div>
            )}

            {step === "followup" && requestId && (
              <motion.div
                key="followup"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="space-y-6"
              >
                <h2 className="font-display text-xl font-semibold text-white">Quick follow-ups</h2>
                <FollowUpForm questions={followUps} answers={answers} setAnswers={setAnswers} />
                <div className="flex justify-between gap-3 pt-2">
                  <button type="button" className="text-sm text-zinc-400 hover:text-white" onClick={() => setStep("analyze")}>
                    Back
                  </button>
                  <button
                    type="button"
                    className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 disabled:opacity-40"
                    disabled={saveAnswersMut.isPending}
                    onClick={() => saveAnswersMut.mutate()}
                  >
                    {saveAnswersMut.isPending ? "Saving…" : "Continue to review"}
                  </button>
                </div>
              </motion.div>
            )}

            {step === "review" && requestId && (
              <motion.div
                key="review"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-white">Review structured details</h2>
                <p className="text-sm text-zinc-500">
                  Howard-inferred fields are editable. Confirming updates the audit trail for your property team.
                </p>
                <label className="block text-sm text-zinc-400">
                  Summary
                  <textarea
                    className="mt-1 min-h-[100px] w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-white outline-none focus:border-accent/50"
                    value={reviewDraft.summary}
                    onChange={(e) => setReviewDraft({ ...reviewDraft, summary: e.target.value })}
                  />
                </label>
                <label className="block text-sm text-zinc-400">
                  Affected area
                  <input
                    className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-white outline-none focus:border-accent/50"
                    value={reviewDraft.affectedArea}
                    onChange={(e) => setReviewDraft({ ...reviewDraft, affectedArea: e.target.value })}
                  />
                </label>
                <label className="block text-sm text-zinc-400">
                  Access notes
                  <input
                    className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-white outline-none focus:border-accent/50"
                    value={reviewDraft.accessNotes}
                    onChange={(e) => setReviewDraft({ ...reviewDraft, accessNotes: e.target.value })}
                  />
                </label>
                <div className="flex flex-wrap justify-between gap-3 pt-4">
                  <button type="button" className="text-sm text-zinc-400 hover:text-white" onClick={() => setStep("followup")}>
                    Back
                  </button>
                  <button
                    type="button"
                    className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-ink-950 disabled:opacity-40"
                    disabled={confirmMut.isPending}
                    onClick={() => confirmMut.mutate()}
                  >
                    {confirmMut.isPending ? "Saving…" : "Confirm & finish intake"}
                  </button>
                </div>
              </motion.div>
            )}

            {step === "done" && requestId && (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-white">Submit to your property team</h2>
                <p className="text-sm text-zinc-400">
                  Final step: Howard will score urgency, prepare routing context, and generate staff + handoff summaries.
                </p>
                <button
                  type="button"
                  className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 disabled:opacity-40"
                  disabled={finalizeMut.isPending}
                  onClick={() => finalizeMut.mutate()}
                >
                  {finalizeMut.isPending ? "Submitting…" : "Submit maintenance request"}
                </button>
                {finalizeMut.isError && (
                  <p className="text-sm text-coral">{(finalizeMut.error as Error).message}</p>
                )}
                {finalizeMut.isSuccess && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="rounded-xl border border-accent/30 bg-accent/10 p-4 text-sm text-accent-glow"
                  >
                    Submitted. Reference <span className="font-mono text-white">{requestId.slice(0, 8)}</span> — your
                    coordinator can open it in the staff workspace.
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <HowardPanel variant="emphasis">
          <p>{howardHint}</p>
        </HowardPanel>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block text-sm text-zinc-400">
      {label}
      <input
        type={type}
        className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-white outline-none focus:border-accent/50"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function FollowUpForm({
  questions,
  answers,
  setAnswers,
}: {
  questions: FollowUpQuestion[];
  answers: Record<string, string>;
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}) {
  if (questions.length === 0) return <p className="text-sm text-zinc-500">No follow-up questions.</p>;
  return (
    <div className="space-y-4">
      {questions.map((fq) => (
        <label key={fq.id} className="block text-sm text-zinc-400">
          {fq.question}
          {fq.rationale && <span className="mt-1 block text-xs text-zinc-600">{fq.rationale}</span>}
          <textarea
            className="mt-2 min-h-[72px] w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-white outline-none focus:border-accent/50"
            value={answers[fq.id] ?? ""}
            onChange={(e) => setAnswers((a) => ({ ...a, [fq.id]: e.target.value }))}
          />
        </label>
      ))}
    </div>
  );
}
