import type {
  IssueCategory,
  RoutingRecommendation,
  StructuredExtraction,
} from "@amc/shared";

const EMERGENCY_KEYWORDS = [
  "gas smell",
  "gas leak",
  "fire",
  "smoke",
  "sparking",
  "electrocut",
  "flood",
  "flooding",
  "sewage",
  "no heat",
  "carbon monoxide",
  "co detector",
  "break-in",
  "intruder",
];

function textBlob(desc: string, extraction?: StructuredExtraction | null) {
  const parts = [desc.toLowerCase()];
  if (extraction?.summary) parts.push(extraction.summary.toLowerCase());
  if (extraction?.safetyConcerns?.length)
    parts.push(...extraction.safetyConcerns.map((s) => s.toLowerCase()));
  if (extraction?.urgencyHints?.length)
    parts.push(...extraction.urgencyHints.map((s) => s.toLowerCase()));
  return parts.join(" ");
}

export function computeRoutingRecommendation(
  rawDescription: string,
  issueCategory: IssueCategory,
  extraction: StructuredExtraction | null | undefined,
): RoutingRecommendation {
  const blob = textBlob(rawDescription, extraction);
  const emergencyHit = EMERGENCY_KEYWORDS.some((k) => blob.includes(k));

  const riskFlags: RoutingRecommendation["riskFlags"] = [];
  if (emergencyHit) riskFlags.push("POSSIBLE_EMERGENCY");
  if (extraction?.safetyConcerns?.length) riskFlags.push("SAFETY_SENSITIVE");
  if ((extraction?.missingDataPoints?.length ?? 0) > 2) riskFlags.push("INCOMPLETE_INTAKE");

  let urgencyLevel: RoutingRecommendation["urgencyLevel"] = "ROUTINE";
  if (emergencyHit) urgencyLevel = "EMERGENCY_ESCALATION";
  else if (blob.includes("leak") || blob.includes("water") || blob.includes("no power"))
    urgencyLevel = "URGENT";
  else if (blob.includes("broken") || blob.includes("not working") || blob.includes("unsafe"))
    urgencyLevel = "SOON";

  const routingPath: RoutingRecommendation["routingPath"] =
    issueCategory === "ELECTRICAL" || issueCategory === "STRUCTURAL"
      ? "MANAGER_REVIEW"
      : issueCategory === "PEST" || issueCategory === "LOCKS_SECURITY"
        ? "PREFERRED_VENDOR"
        : urgencyLevel === "ROUTINE"
          ? "IN_HOUSE_MAINTENANCE"
          : "GENERAL_VENDOR_POOL";

  const assigneeSuggestion =
    routingPath === "IN_HOUSE_MAINTENANCE"
      ? "On-site maintenance lead (rotating)"
      : routingPath === "MANAGER_REVIEW"
        ? "Property manager on-call"
        : routingPath === "PREFERRED_VENDOR"
          ? "Approved vendor: building services partner"
          : "Next-available licensed vendor (category-matched)";

  const severityLabel =
    urgencyLevel === "EMERGENCY_ESCALATION"
      ? "Escalation — human review immediately"
      : urgencyLevel === "URGENT"
        ? "High impact / habitability risk possible"
        : urgencyLevel === "SOON"
          ? "Operational impact — schedule within days"
          : "Standard maintenance";

  const nextStep =
    urgencyLevel === "EMERGENCY_ESCALATION"
      ? "Staff should verify emergency protocols with the tenant and dispatch appropriate response outside this app if needed."
      : routingPath === "MANAGER_REVIEW"
        ? "Manager reviews scope, then assigns vendor or in-house technician."
        : "Dispatch to suggested assignee, confirm access window with tenant, and schedule visit.";

  const howardExplanation = [
    `I weighed the category (${issueCategory.replaceAll("_", " ")}) and language in the request.`,
    emergencyHit
      ? "I flagged possible emergency language — this is not a definitive safety call; staff should confirm."
      : "I did not detect strong emergency keywords, but staff should still validate anything safety-related.",
    riskFlags.includes("INCOMPLETE_INTAKE")
      ? "Some details are still thin; consider a quick tenant callback before scheduling."
      : "The intake looks reasonably complete for routing prep.",
  ].join(" ");

  return {
    urgencyLevel,
    severityLabel,
    routingPath,
    assigneeSuggestion,
    nextStep,
    riskFlags,
    howardExplanation,
    confidenceNote:
      "Recommendations support coordination only — not a substitute for licensed onsite judgment.",
  };
}
