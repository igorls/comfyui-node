import { EnqueueFailedError } from "../types/error.js";

function summarizeNodeErrors(nodeErrors: unknown): string | undefined {
  if (!nodeErrors || typeof nodeErrors !== "object") return undefined;
  const summaries: string[] = [];
  for (const [nodeId, entry] of Object.entries(nodeErrors as Record<string, any>)) {
    if (!entry || typeof entry !== "object") continue;
    const classType = typeof entry.class_type === "string" ? ` (${entry.class_type})` : "";
    const errs = Array.isArray(entry.errors) ? entry.errors : [];
    for (const err of errs) {
      if (!err || typeof err !== "object") continue;
      const errMsg = typeof err.message === "string" ? err.message.trim() : "";
      const errDetails = typeof err.details === "string" ? err.details.trim() : "";
      const errType = typeof err.type === "string" ? err.type.trim() : "";
      const combined =
        errMsg && errDetails && errDetails !== errMsg
          ? `${errMsg} (${errDetails})`
          : errDetails || errMsg || errType;
      if (combined) {
        summaries.push(`node ${nodeId}${classType}: ${combined}`);
      }
      if (summaries.length >= 3) break;
    }
    if (summaries.length >= 3) break;
  }
  return summaries.length ? summaries.join("; ") : undefined;
}

/**
 * Extract a diagnostic reason string from arbitrary JSON
 * @param json - The JSON object to extract the reason from
 * @returns A string reason or undefined if none could be extracted
 */
function extractReason(json: unknown): string | undefined {
  if (!json || typeof json !== "object") return undefined;
  const maybeRecord = json as Record<string, unknown>;
  const rawError = (maybeRecord as any).error;

  if (typeof rawError === "string" && rawError.trim()) {
    const nodeSummary = summarizeNodeErrors((maybeRecord as any).node_errors);
    return nodeSummary ? `${rawError} (${nodeSummary})` : rawError;
  }

  if (rawError && typeof rawError === "object") {
    const parts: string[] = [];
    const msg = typeof rawError.message === "string" ? rawError.message.trim() : "";
    const details = typeof rawError.details === "string" ? rawError.details.trim() : "";
    const code = typeof rawError.type === "string" ? rawError.type : typeof rawError.code === "string" ? rawError.code : "";
    if (msg) parts.push(msg);
    if (details && details !== msg) parts.push(details);
    if (!parts.length && code) parts.push(code);
    const nodeSummary = summarizeNodeErrors((maybeRecord as any).node_errors);
    if (nodeSummary) parts.push(`[${nodeSummary}]`);
    if (parts.length) return parts.join(": ");
  }

  const direct = (maybeRecord as any).message || (maybeRecord as any).detail;
  if (direct && typeof direct === "string") return direct;

  if (Array.isArray((maybeRecord as any).errors) && (maybeRecord as any).errors.length) {
    const first = (maybeRecord as any).errors[0];
    if (typeof first === "string") return first;
    if (first && typeof first === "object") {
      return first.message || first.error || JSON.stringify(first).slice(0, 200);
    }
  }
  return summarizeNodeErrors((maybeRecord as any).node_errors);
}

/**
 * Builds a detailed EnqueueFailedError from a Response object
 * @param resp - The Response object to extract error information from
 * @returns A promise that resolves to an EnqueueFailedError with detailed information
 */
export async function buildEnqueueFailedError(resp: Response): Promise<EnqueueFailedError> {
  let bodyJSON: unknown;
  let bodyTextSnippet: string | undefined;
  const ct = resp.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    try {
      bodyJSON = await resp.clone().json();
    } catch {}
  }
  if (!bodyJSON) {
    try {
      const text = await resp.clone().text();
      bodyTextSnippet = text.slice(0, 500);
    } catch {}
  } else {
    bodyTextSnippet = JSON.stringify(bodyJSON).slice(0, 500);
  }

  const reason = extractReason(bodyJSON) || bodyTextSnippet;
  return new EnqueueFailedError("Failed to queue prompt", {
    cause: bodyJSON || resp,
    status: resp.status,
    statusText: resp.statusText,
  url: (resp as any).url,
  method: (resp as any).method,
    bodyJSON,
    bodyTextSnippet,
    reason
  });
}

/**
 * Normalizes an unknown error to an EnqueueFailedError
 * @param e - The unknown error to normalize
 * @returns An EnqueueFailedError instance
 */
export function normalizeUnknownError(e: unknown): EnqueueFailedError {
  if (e instanceof EnqueueFailedError) return e;
  if (e && typeof e === "object" && 'response' in e && (e as any).response instanceof Response) {
    // This path should be awaited by caller with buildEnqueueFailedError, so just return a placeholder
    return new EnqueueFailedError("Failed to queue prompt", { cause: e });
  }
  const reason = (e as any)?.message;
  return new EnqueueFailedError("Failed to queue prompt", { cause: e as any, reason });
}
