import type { Express, RequestHandler } from "express";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { z } from "zod";
import {
  CreateRequestBodySchema,
  RequestStatusSchema,
  StructuredExtractionSchema,
  FollowUpAnswerSchema,
} from "@amc/shared";
import { prisma } from "../prisma.js";
import { toRequestDTO } from "../dto.js";
import { appendTimeline } from "../services/timeline.js";
import { howardAnalyzeIntake, howardHandoffNotes, howardStaffSummary } from "../services/howard.js";
import { computeRoutingRecommendation } from "../services/routingEngine.js";

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^\w.\-]+/g, "_");
    cb(null, `${Date.now()}-${safe}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 12 * 1024 * 1024 } });

const PatchBodySchema = CreateRequestBodySchema.partial();

const ExtractionConfirmSchema = StructuredExtractionSchema.partial().extend({
  summary: z.string().optional(),
  likelyCategory: z.any().optional(),
});

function paramId(v: string | string[] | undefined): string {
  if (v == null) return "";
  return Array.isArray(v) ? (v[0] ?? "") : v;
}

const uploadFilesMw = upload.array("files", 8) as unknown as RequestHandler;

export function registerRequestRoutes(app: Express) {
  const router = express.Router();

  router.post("/", async (req, res) => {
    const parsed = CreateRequestBodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const r = await prisma.maintenanceRequest.create({
      data: {
        ...parsed.data,
        status: "NEW",
      },
    });
    await appendTimeline(r.id, "CREATED", "Request draft created", undefined, "TENANT");
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id: r.id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(toRequestDTO(full));
  });

  router.patch("/:id", async (req, res) => {
    const parsed = PatchBodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const id = paramId(req.params.id);
    const existing = await prisma.maintenanceRequest.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: "Not found" });
    const r = await prisma.maintenanceRequest.update({
      where: { id },
      data: parsed.data,
    });
    await appendTimeline(id, "INTAKE_UPDATED", "Intake details updated", undefined, "TENANT");
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id: r.id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(toRequestDTO(full));
  });

  router.post("/:id/files", uploadFilesMw, async (req, res) => {
    const id = paramId(req.params.id);
    const existing = await prisma.maintenanceRequest.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: "Not found" });
    const files = req.files as Express.Multer.File[];
    if (!files?.length) return res.status(400).json({ error: "No files" });
    for (const f of files) {
      await prisma.maintenanceFile.create({
        data: {
          requestId: id,
          originalName: f.originalname,
          mimeType: f.mimetype,
          sizeBytes: f.size,
          storedPath: f.path,
        },
      });
    }
    await appendTimeline(id, "FILES_ADDED", `${files.length} file(s) attached`, undefined, "TENANT");
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(toRequestDTO(full));
  });

  router.get("/:id/files/:fileId", async (req, res) => {
    const id = paramId(req.params.id);
    const fileId = paramId(req.params.fileId);
    const file = await prisma.maintenanceFile.findFirst({
      where: { id: fileId, requestId: id },
    });
    if (!file) return res.status(404).end();
    res.sendFile(path.resolve(file.storedPath));
  });

  router.post("/:id/analyze", async (req, res) => {
    const id = paramId(req.params.id);
    const row = await prisma.maintenanceRequest.findUnique({
      where: { id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    if (!row) return res.status(404).json({ error: "Not found" });
    const { extraction, followUpQuestions, mode } = await howardAnalyzeIntake(row.rawDescription, row.issueCategory);
    await prisma.maintenanceRequest.update({
      where: { id },
      data: {
        extractionJson: JSON.stringify(extraction),
        followUpQuestionsJson: JSON.stringify(followUpQuestions),
      },
    });
    await appendTimeline(
      id,
      "HOWARD_ANALYZED",
      `Howard analyzed intake (${mode})`,
      "Structured fields and follow-up questions generated.",
      "HOWARD",
    );
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json({ ...toRequestDTO(full), _meta: { howardMode: mode } });
  });

  router.patch("/:id/extraction", async (req, res) => {
    const id = paramId(req.params.id);
    const row = await prisma.maintenanceRequest.findUnique({ where: { id } });
    if (!row) return res.status(404).json({ error: "Not found" });
    if (!row.extractionJson) return res.status(400).json({ error: "Run Howard analyze before confirming extraction" });
    const current = StructuredExtractionSchema.parse(JSON.parse(row.extractionJson));
    const parsed = ExtractionConfirmSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const merged = {
      ...current,
      ...parsed.data,
      provenance: { ...(current.provenance ?? {}), summary: "TENANT_CONFIRMED" as const },
    };
    const extraction = StructuredExtractionSchema.parse(merged);
    await prisma.maintenanceRequest.update({
      where: { id },
      data: { extractionJson: JSON.stringify(extraction) },
    });
    await appendTimeline(id, "TENANT_CONFIRMED", "Tenant confirmed structured details", undefined, "TENANT");
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(toRequestDTO(full));
  });

  router.post("/:id/follow-up-answers", async (req, res) => {
    const id = paramId(req.params.id);
    const row = await prisma.maintenanceRequest.findUnique({ where: { id } });
    if (!row) return res.status(404).json({ error: "Not found" });
    const Schema = z.object({ answers: z.array(FollowUpAnswerSchema) });
    const parsed = Schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    await prisma.maintenanceRequest.update({
      where: { id },
      data: { followUpAnswersJson: JSON.stringify(parsed.data.answers) },
    });
    await appendTimeline(id, "FOLLOW_UP_ANSWERED", "Tenant answered follow-up questions", undefined, "TENANT");
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(toRequestDTO(full));
  });

  router.post("/:id/finalize", async (req, res) => {
    const id = paramId(req.params.id);
    const row = await prisma.maintenanceRequest.findUnique({
      where: { id },
      include: { files: true },
    });
    if (!row) return res.status(404).json({ error: "Not found" });
    const extraction = row.extractionJson ? StructuredExtractionSchema.parse(JSON.parse(row.extractionJson)) : null;
    const routing = computeRoutingRecommendation(row.rawDescription, row.issueCategory, extraction);
    const staffSummary = await howardStaffSummary(row.rawDescription, extraction);
    const handoff = await howardHandoffNotes(extraction, `${routing.howardExplanation}\n${routing.nextStep}`);
    await prisma.maintenanceRequest.update({
      where: { id },
      data: {
        status: "SUBMITTED",
        routingJson: JSON.stringify(routing),
        howardStaffSummary: staffSummary,
        handoffSummary: handoff,
      },
    });
    await appendTimeline(id, "SUBMITTED", "Request submitted to property team", routing.severityLabel, "SYSTEM");
    await appendTimeline(
      id,
      "HANDOFF_GENERATED",
      "Howard generated handoff notes",
      undefined,
      "HOWARD",
    );
    await appendTimeline(
      id,
      "NOTIFICATION_QUEUED",
      "Tenant acknowledgment (mock)",
      "Email/SMS placeholder — queued in demo mode.",
      "SYSTEM",
    );
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(toRequestDTO(full));
  });

  router.get("/", async (req, res) => {
    const status = req.query.status as string | undefined;
    const q = (req.query.q as string | undefined)?.toLowerCase()?.trim();
    const rows = await prisma.maintenanceRequest.findMany({
      where: {
        ...(status && RequestStatusSchema.safeParse(status).success ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { rawDescription: { contains: q } },
                { tenantName: { contains: q } },
                { unitNumber: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(rows.map(toRequestDTO));
  });

  router.get("/:id", async (req, res) => {
    const row = await prisma.maintenanceRequest.findUnique({
      where: { id: paramId(req.params.id) },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(toRequestDTO(row));
  });

  router.patch("/:id/status", async (req, res) => {
    const id = paramId(req.params.id);
    const parsed = z.object({ status: RequestStatusSchema }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const row = await prisma.maintenanceRequest.findUnique({ where: { id } });
    if (!row) return res.status(404).json({ error: "Not found" });
    await prisma.maintenanceRequest.update({
      where: { id },
      data: { status: parsed.data.status },
    });
    await appendTimeline(
      id,
      "STATUS_CHANGED",
      `Status → ${parsed.data.status.replaceAll("_", " ")}`,
      undefined,
      "STAFF",
    );
    await appendTimeline(
      id,
      "NOTIFICATION_QUEUED",
      "Status update (mock notification)",
      `Tenant would be notified: ${parsed.data.status}`,
      "SYSTEM",
    );
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(toRequestDTO(full));
  });

  router.post("/:id/notes", async (req, res) => {
    const id = paramId(req.params.id);
    const parsed = z.object({ body: z.string().min(1), authorLabel: z.string().optional() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const row = await prisma.maintenanceRequest.findUnique({ where: { id } });
    if (!row) return res.status(404).json({ error: "Not found" });
    await prisma.internalNote.create({
      data: {
        requestId: id,
        body: parsed.data.body,
        authorLabel: parsed.data.authorLabel ?? "Staff",
      },
    });
    await appendTimeline(id, "NOTE_ADDED", "Internal note added", parsed.data.body.slice(0, 120), "STAFF");
    const full = await prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id },
      include: { files: true, timelineEvents: { orderBy: { at: "asc" } }, internalNotes: true },
    });
    res.json(toRequestDTO(full));
  });

  app.use("/api/requests", router);
}
