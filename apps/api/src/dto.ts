import type {
  FollowUpAnswer,
  FollowUpQuestion,
  InternalNoteDTO,
  MaintenanceFileMeta,
  MaintenanceRequestDTO,
  RequestStatus,
  RoutingRecommendation,
  StructuredExtraction,
  TimelineEvent,
} from "@amc/shared";
import type {
  InternalNote,
  MaintenanceFile,
  MaintenanceRequest,
  TimelineEvent as PrismaTimelineEvent,
} from "@prisma/client";

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (raw == null || raw === "") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function toFileMeta(f: MaintenanceFile): MaintenanceFileMeta {
  return {
    id: f.id,
    originalName: f.originalName,
    mimeType: f.mimeType,
    sizeBytes: f.sizeBytes,
    uploadedAt: f.uploadedAt.toISOString(),
  };
}

function toTimeline(e: PrismaTimelineEvent): TimelineEvent {
  return {
    id: e.id,
    type: e.type as TimelineEvent["type"],
    at: e.at.toISOString(),
    title: e.title,
    detail: e.detail ?? undefined,
    actor: e.actor as TimelineEvent["actor"],
  };
}

export function toRequestDTO(
  r: MaintenanceRequest & {
    files: MaintenanceFile[];
    timelineEvents: PrismaTimelineEvent[];
    internalNotes: InternalNote[];
  },
): MaintenanceRequestDTO {
  return {
    id: r.id,
    status: r.status as RequestStatus,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    tenantName: r.tenantName,
    tenantEmail: r.tenantEmail,
    tenantPhone: r.tenantPhone ?? undefined,
    propertyName: r.propertyName,
    unitNumber: r.unitNumber,
    rawDescription: r.rawDescription,
    issueCategory: r.issueCategory as MaintenanceRequestDTO["issueCategory"],
    files: r.files.map(toFileMeta),
    extraction: parseJson<StructuredExtraction | null>(r.extractionJson, null),
    followUpQuestions: parseJson<FollowUpQuestion[]>(r.followUpQuestionsJson, []),
    followUpAnswers: parseJson<FollowUpAnswer[]>(r.followUpAnswersJson, []),
    routing: parseJson<RoutingRecommendation | null>(r.routingJson, null),
    howardStaffSummary: r.howardStaffSummary ?? undefined,
    handoffSummary: r.handoffSummary ?? undefined,
    timeline: r.timelineEvents.map(toTimeline),
    internalNotes: r.internalNotes.map(
      (n): InternalNoteDTO => ({
        id: n.id,
        body: n.body,
        authorLabel: n.authorLabel,
        createdAt: n.createdAt.toISOString(),
      }),
    ),
  };
}
