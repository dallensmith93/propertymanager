import type {
  CreateRequestBody,
  FollowUpAnswer,
  MaintenanceRequestDTO,
  RequestStatus,
  StructuredExtraction,
} from "@amc/shared";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: unknown };
    const msg =
      typeof err.error === "string"
        ? err.error
        : err.error && typeof err.error === "object"
          ? JSON.stringify(err.error)
          : res.statusText;
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export async function createRequest(body: CreateRequestBody): Promise<MaintenanceRequestDTO> {
  const res = await fetch("/api/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return json(res);
}

export async function patchRequest(id: string, body: Partial<CreateRequestBody>): Promise<MaintenanceRequestDTO> {
  const res = await fetch(`/api/requests/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return json(res);
}

export async function uploadFiles(id: string, files: FileList | File[]): Promise<MaintenanceRequestDTO> {
  const fd = new FormData();
  for (const f of Array.from(files)) fd.append("files", f);
  const res = await fetch(`/api/requests/${id}/files`, { method: "POST", body: fd });
  return json(res);
}

export async function analyzeRequest(id: string): Promise<MaintenanceRequestDTO & { _meta?: { howardMode: string } }> {
  const res = await fetch(`/api/requests/${id}/analyze`, { method: "POST" });
  return json(res);
}

export async function confirmExtraction(id: string, patch: Partial<StructuredExtraction>): Promise<MaintenanceRequestDTO> {
  const res = await fetch(`/api/requests/${id}/extraction`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  return json(res);
}

export async function saveFollowUpAnswers(id: string, answers: FollowUpAnswer[]): Promise<MaintenanceRequestDTO> {
  const res = await fetch(`/api/requests/${id}/follow-up-answers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });
  return json(res);
}

export async function finalizeRequest(id: string): Promise<MaintenanceRequestDTO> {
  const res = await fetch(`/api/requests/${id}/finalize`, { method: "POST" });
  return json(res);
}

export async function listRequests(params?: { status?: RequestStatus; q?: string }): Promise<MaintenanceRequestDTO[]> {
  const u = new URL("/api/requests", window.location.origin);
  if (params?.status) u.searchParams.set("status", params.status);
  if (params?.q) u.searchParams.set("q", params.q);
  const res = await fetch(u.pathname + u.search);
  return json(res);
}

export async function getRequest(id: string): Promise<MaintenanceRequestDTO> {
  const res = await fetch(`/api/requests/${id}`);
  return json(res);
}

export async function patchStatus(id: string, status: RequestStatus): Promise<MaintenanceRequestDTO> {
  const res = await fetch(`/api/requests/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  return json(res);
}

export async function addNote(id: string, body: string, authorLabel?: string): Promise<MaintenanceRequestDTO> {
  const res = await fetch(`/api/requests/${id}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body, authorLabel }),
  });
  return json(res);
}

export function fileUrl(requestId: string, fileId: string) {
  return `/api/requests/${requestId}/files/${fileId}`;
}
