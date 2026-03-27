import { z } from "zod";

/** Maintenance request lifecycle */
export const RequestStatusSchema = z.enum([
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
]);
export type RequestStatus = z.infer<typeof RequestStatusSchema>;

export const IssueCategorySchema = z.enum([
  "PLUMBING",
  "HVAC",
  "ELECTRICAL",
  "APPLIANCE",
  "STRUCTURAL",
  "PEST",
  "LOCKS_SECURITY",
  "COMMON_AREA",
  "OTHER",
]);
export type IssueCategory = z.infer<typeof IssueCategorySchema>;

export const UrgencyLevelSchema = z.enum(["ROUTINE", "SOON", "URGENT", "EMERGENCY_ESCALATION"]);
export type UrgencyLevel = z.infer<typeof UrgencyLevelSchema>;

export const RoutingPathSchema = z.enum([
  "IN_HOUSE_MAINTENANCE",
  "PREFERRED_VENDOR",
  "GENERAL_VENDOR_POOL",
  "MANAGER_REVIEW",
  "SPECIALIST_CONSULT",
]);
export type RoutingPath = z.infer<typeof RoutingPathSchema>;

export const FieldProvenanceSchema = z.enum(["TENANT_STATED", "HOWARD_INFERRED", "TENANT_CONFIRMED"]);
export type FieldProvenance = z.infer<typeof FieldProvenanceSchema>;

export const StructuredExtractionSchema = z.object({
  summary: z.string(),
  likelyCategory: IssueCategorySchema,
  affectedArea: z.string().optional(),
  urgencyHints: z.array(z.string()).default([]),
  safetyConcerns: z.array(z.string()).default([]),
  timelineDescription: z.string().optional(),
  accessNotes: z.string().optional(),
  missingDataPoints: z.array(z.string()).default([]),
  provenance: z.record(z.string(), FieldProvenanceSchema).optional(),
});
export type StructuredExtraction = z.infer<typeof StructuredExtractionSchema>;

export const FollowUpQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  rationale: z.string().optional(),
});
export type FollowUpQuestion = z.infer<typeof FollowUpQuestionSchema>;

export const FollowUpAnswerSchema = z.object({
  questionId: z.string(),
  answer: z.string(),
});
export type FollowUpAnswer = z.infer<typeof FollowUpAnswerSchema>;

export const RiskFlagSchema = z.enum([
  "POSSIBLE_EMERGENCY",
  "SAFETY_SENSITIVE",
  "DUPLICATE_SUSPECTED",
  "INCOMPLETE_INTAKE",
  "LEGAL_SENSITIVE",
]);
export type RiskFlag = z.infer<typeof RiskFlagSchema>;

export const RoutingRecommendationSchema = z.object({
  urgencyLevel: UrgencyLevelSchema,
  severityLabel: z.string(),
  routingPath: RoutingPathSchema,
  assigneeSuggestion: z.string(),
  nextStep: z.string(),
  riskFlags: z.array(RiskFlagSchema).default([]),
  howardExplanation: z.string(),
  confidenceNote: z.string().optional(),
});
export type RoutingRecommendation = z.infer<typeof RoutingRecommendationSchema>;

export const TimelineEventTypeSchema = z.enum([
  "CREATED",
  "INTAKE_UPDATED",
  "FILES_ADDED",
  "HOWARD_ANALYZED",
  "TENANT_CONFIRMED",
  "FOLLOW_UP_ANSWERED",
  "SUBMITTED",
  "STATUS_CHANGED",
  "NOTE_ADDED",
  "NOTIFICATION_QUEUED",
  "HANDOFF_GENERATED",
]);
export type TimelineEventType = z.infer<typeof TimelineEventTypeSchema>;

export const TimelineEventSchema = z.object({
  id: z.string(),
  type: TimelineEventTypeSchema,
  at: z.string(),
  title: z.string(),
  detail: z.string().optional(),
  actor: z.enum(["SYSTEM", "HOWARD", "TENANT", "STAFF"]).default("SYSTEM"),
});
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

export const MaintenanceFileMetaSchema = z.object({
  id: z.string(),
  originalName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  uploadedAt: z.string(),
});
export type MaintenanceFileMeta = z.infer<typeof MaintenanceFileMetaSchema>;

export const InternalNoteDTOSchema = z.object({
  id: z.string(),
  body: z.string(),
  authorLabel: z.string(),
  createdAt: z.string(),
});
export type InternalNoteDTO = z.infer<typeof InternalNoteDTOSchema>;

export const MaintenanceRequestDTOSchema = z.object({
  id: z.string(),
  status: RequestStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  tenantName: z.string(),
  tenantEmail: z.string(),
  tenantPhone: z.string().optional(),
  propertyName: z.string(),
  unitNumber: z.string(),
  rawDescription: z.string(),
  issueCategory: IssueCategorySchema,
  files: z.array(MaintenanceFileMetaSchema).default([]),
  extraction: StructuredExtractionSchema.nullable().optional(),
  followUpQuestions: z.array(FollowUpQuestionSchema).default([]),
  followUpAnswers: z.array(FollowUpAnswerSchema).default([]),
  routing: RoutingRecommendationSchema.nullable().optional(),
  howardStaffSummary: z.string().optional(),
  handoffSummary: z.string().optional(),
  timeline: z.array(TimelineEventSchema).default([]),
  internalNotes: z.array(InternalNoteDTOSchema).default([]),
});
export type MaintenanceRequestDTO = z.infer<typeof MaintenanceRequestDTOSchema>;

export const CreateRequestBodySchema = z.object({
  tenantName: z.string().min(1),
  tenantEmail: z.string().email(),
  tenantPhone: z.string().optional(),
  propertyName: z.string().min(1),
  unitNumber: z.string().min(1),
  rawDescription: z.string().min(10),
  issueCategory: IssueCategorySchema,
});
export type CreateRequestBody = z.infer<typeof CreateRequestBodySchema>;
