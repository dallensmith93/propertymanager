import { prisma } from "../prisma.js";
import type { TimelineEventType } from "@amc/shared";

type Actor = "SYSTEM" | "HOWARD" | "TENANT" | "STAFF";

export async function appendTimeline(
  requestId: string,
  type: TimelineEventType,
  title: string,
  detail?: string,
  actor: Actor = "SYSTEM",
) {
  await prisma.timelineEvent.create({
    data: { requestId, type, title, detail, actor },
  });
}
