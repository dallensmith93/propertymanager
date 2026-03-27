import OpenAI from "openai";
import { v4 as uuid } from "uuid";
import type {
  FollowUpQuestion,
  IssueCategory,
  StructuredExtraction,
} from "@amc/shared";
import { StructuredExtractionSchema } from "@amc/shared";

const openaiKey = process.env.OPENAI_API_KEY;
const openai = openaiKey ? new OpenAI({ apiKey: openaiKey }) : null;

function heuristicCategory(text: string): IssueCategory {
  const t = text.toLowerCase();
  if (/hvac|heat|ac |a\/c|air condition|furnace|thermostat/.test(t)) return "HVAC";
  if (/leak|toilet|drain|faucet|pipe|water/.test(t)) return "PLUMBING";
  if (/outlet|breaker|light|electric|spark/.test(t)) return "ELECTRICAL";
  if (/fridge|oven|dishwasher|washer|dryer|appliance/.test(t)) return "APPLIANCE";
  if (/roof|ceiling|wall crack|floor/.test(t)) return "STRUCTURAL";
  if (/mouse|roach|pest|bug/.test(t)) return "PEST";
  if (/lock|key|door stuck|security/.test(t)) return "LOCKS_SECURITY";
  if (/hall|lobby|elevator|garage|common/.test(t)) return "COMMON_AREA";
  return "OTHER";
}

function heuristicExtraction(
  rawDescription: string,
  statedCategory: IssueCategory,
): StructuredExtraction {
  const likely = statedCategory !== "OTHER" ? statedCategory : heuristicCategory(rawDescription);
  const missing: string[] = [];
  if (!/\b(unit|apt|apartment|suite)\b/i.test(rawDescription) && rawDescription.length < 80)
    missing.push("Specific location within unit (e.g., kitchen vs bath)");
  if (!/\b(when|today|yesterday|week|day|hour)\b/i.test(rawDescription.toLowerCase()))
    missing.push("When the issue started or was first noticed");
  if (!/access|home|away|permission/i.test(rawDescription)) missing.push("Access preferences or availability");

  const safety: string[] = [];
  const t = rawDescription.toLowerCase();
  if (t.includes("spark") || t.includes("smell gas")) safety.push("Possible safety-sensitive symptom mentioned — staff to validate.");

  return StructuredExtractionSchema.parse({
    summary: rawDescription.slice(0, 400) + (rawDescription.length > 400 ? "…" : ""),
    likelyCategory: likely,
    affectedArea: undefined,
    urgencyHints: heuristicCategory(rawDescription) === "PLUMBING" && t.includes("leak") ? ["Active water leak suspected"] : [],
    safetyConcerns: safety,
    timelineDescription: undefined,
    accessNotes: undefined,
    missingDataPoints: missing,
    provenance: {
      summary: "TENANT_STATED",
      likelyCategory: "HOWARD_INFERRED",
    },
  });
}

function heuristicFollowUps(extraction: StructuredExtraction): FollowUpQuestion[] {
  const qs: FollowUpQuestion[] = [];
  for (const gap of extraction.missingDataPoints.slice(0, 4)) {
    qs.push({
      id: uuid(),
      question: `Can you share more detail: ${gap}?`,
      rationale: "Improves routing accuracy and scheduling.",
    });
  }
  if (qs.length === 0) {
    qs.push({
      id: uuid(),
      question: "Is anything actively getting worse right now (spreading water, smell increasing, etc.)?",
      rationale: "Helps staff prioritize urgency without replacing their judgment.",
    });
  }
  return qs;
}

export async function howardAnalyzeIntake(
  rawDescription: string,
  statedCategory: IssueCategory,
): Promise<{ extraction: StructuredExtraction; followUpQuestions: FollowUpQuestion[]; mode: "openai" | "heuristic" }> {
  if (!openai) {
    const extraction = heuristicExtraction(rawDescription, statedCategory);
    return { extraction, followUpQuestions: heuristicFollowUps(extraction), mode: "heuristic" };
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are Howard, an AI maintenance coordinator for property managers. Extract structured maintenance intake from tenant text.
Return JSON with keys: summary (string), likelyCategory (one of: PLUMBING, HVAC, ELECTRICAL, APPLIANCE, STRUCTURAL, PEST, LOCKS_SECURITY, COMMON_AREA, OTHER), affectedArea (string or null), urgencyHints (string[]), safetyConcerns (string[]), timelineDescription (string or null), accessNotes (string or null), missingDataPoints (string[] of gaps).
Use realistic property maintenance language. Never claim definitive emergency diagnosis. If safety might be involved, note it as a concern for staff review.`,
        },
        {
          role: "user",
          content: `Tenant stated category: ${statedCategory}. Description:\n${rawDescription}`,
        },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const extraction = StructuredExtractionSchema.parse({
      ...parsed,
      provenance: {
        summary: "HOWARD_INFERRED",
        likelyCategory: "HOWARD_INFERRED",
        affectedArea: "HOWARD_INFERRED",
      },
    });

    const fuCompletion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are Howard. Given extraction JSON, produce follow-up questions as JSON: { "questions": [{ "question": string, "rationale": string }] }
Max 4 questions. Short, friendly, plain English.`,
        },
        { role: "user", content: JSON.stringify(extraction) },
      ],
    });
    const fuRaw = fuCompletion.choices[0]?.message?.content ?? '{"questions":[]}';
    const fuParsed = JSON.parse(fuRaw) as { questions?: { question: string; rationale?: string }[] };
    const followUpQuestions: FollowUpQuestion[] = (fuParsed.questions ?? []).slice(0, 4).map((q) => ({
      id: uuid(),
      question: q.question,
      rationale: q.rationale,
    }));
    if (followUpQuestions.length === 0) {
      followUpQuestions.push(...heuristicFollowUps(extraction));
    }
    return { extraction, followUpQuestions, mode: "openai" };
  } catch {
    const extraction = heuristicExtraction(rawDescription, statedCategory);
    return { extraction, followUpQuestions: heuristicFollowUps(extraction), mode: "heuristic" };
  }
}

export async function howardStaffSummary(
  rawDescription: string,
  extraction: StructuredExtraction | null,
): Promise<string> {
  if (!openai || !extraction) {
    return extraction
      ? `Howard: ${extraction.summary} Category signal: ${extraction.likelyCategory}.`
      : `Howard: ${rawDescription.slice(0, 280)}${rawDescription.length > 280 ? "…" : ""}`;
  }
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are Howard. Write a tight 3-4 sentence operational summary for property staff. No medical/legal certainty. Plain language.",
        },
        {
          role: "user",
          content: `Description:\n${rawDescription}\n\nStructured:\n${JSON.stringify(extraction)}`,
        },
      ],
    });
    return completion.choices[0]?.message?.content?.trim() ?? "";
  } catch {
    return `Howard: ${extraction.summary}`;
  }
}

export async function howardHandoffNotes(
  extraction: StructuredExtraction | null,
  routingSummary: string,
): Promise<string> {
  if (!openai) {
    return [extraction?.summary, routingSummary].filter(Boolean).join("\n\n");
  }
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are Howard. Produce brief vendor/technician handoff bullets (max 5). Include access hints if known. No safety guarantees.",
        },
        {
          role: "user",
          content: `${JSON.stringify(extraction)}\n\nRouting context:\n${routingSummary}`,
        },
      ],
    });
    return completion.choices[0]?.message?.content?.trim() ?? "";
  } catch {
    return [extraction?.summary, routingSummary].filter(Boolean).join("\n\n");
  }
}
