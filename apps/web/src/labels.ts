import type { IssueCategory, RequestStatus, RoutingPath, UrgencyLevel } from "@amc/shared";

export const issueCategoryLabel: Record<IssueCategory, string> = {
  PLUMBING: "Plumbing",
  HVAC: "HVAC / climate",
  ELECTRICAL: "Electrical",
  APPLIANCE: "Appliance",
  STRUCTURAL: "Structural / surfaces",
  PEST: "Pest",
  LOCKS_SECURITY: "Locks & security",
  COMMON_AREA: "Common area",
  OTHER: "Other",
};

export const statusLabel: Record<RequestStatus, string> = {
  NEW: "New draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  AWAITING_TENANT_INFO: "Awaiting tenant info",
  ASSIGNED: "Assigned",
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  ESCALATED: "Escalated",
  CLOSED: "Closed",
};

export const urgencyLabel: Record<UrgencyLevel, string> = {
  ROUTINE: "Routine",
  SOON: "Soon",
  URGENT: "Urgent",
  EMERGENCY_ESCALATION: "Escalation",
};

export const routingPathLabel: Record<RoutingPath, string> = {
  IN_HOUSE_MAINTENANCE: "In-house maintenance",
  PREFERRED_VENDOR: "Preferred vendor",
  GENERAL_VENDOR_POOL: "Vendor pool",
  MANAGER_REVIEW: "Manager review",
  SPECIALIST_CONSULT: "Specialist consult",
};
