import { EnqueueFailedError } from "../types/error.js";
function summarizeNodeErrors(nodeErrors) {
    if (!nodeErrors || typeof nodeErrors !== "object")
        return undefined;
    const summaries = [];
    for (const [nodeId, entry] of Object.entries(nodeErrors)) {
        if (!entry || typeof entry !== "object")
            continue;
        const classType = typeof entry.class_type === "string" ? ` (${entry.class_type})` : "";
        const errs = Array.isArray(entry.errors) ? entry.errors : [];
        for (const err of errs) {
            if (!err || typeof err !== "object")
                continue;
            const errMsg = typeof err.message === "string" ? err.message.trim() : "";
            const errDetails = typeof err.details === "string" ? err.details.trim() : "";
            const errType = typeof err.type === "string" ? err.type.trim() : "";
            const combined = errMsg && errDetails && errDetails !== errMsg
                ? `${errMsg} (${errDetails})`
                : errDetails || errMsg || errType;
            if (combined) {
                summaries.push(`node ${nodeId}${classType}: ${combined}`);
            }
            if (summaries.length >= 3)
                break;
        }
        if (summaries.length >= 3)
            break;
    }
    return summaries.length ? summaries.join("; ") : undefined;
}
/**
 * Extract a diagnostic reason string from arbitrary JSON
 * @param json - The JSON object to extract the reason from
 * @returns A string reason or undefined if none could be extracted
 */
function extractReason(json) {
    if (!json || typeof json !== "object")
        return undefined;
    const maybeRecord = json;
    const rawError = maybeRecord.error;
    if (typeof rawError === "string" && rawError.trim()) {
        const nodeSummary = summarizeNodeErrors(maybeRecord.node_errors);
        return nodeSummary ? `${rawError} (${nodeSummary})` : rawError;
    }
    if (rawError && typeof rawError === "object") {
        const parts = [];
        const msg = typeof rawError.message === "string" ? rawError.message.trim() : "";
        const details = typeof rawError.details === "string" ? rawError.details.trim() : "";
        const code = typeof rawError.type === "string" ? rawError.type : typeof rawError.code === "string" ? rawError.code : "";
        if (msg)
            parts.push(msg);
        if (details && details !== msg)
            parts.push(details);
        if (!parts.length && code)
            parts.push(code);
        const nodeSummary = summarizeNodeErrors(maybeRecord.node_errors);
        if (nodeSummary)
            parts.push(`[${nodeSummary}]`);
        if (parts.length)
            return parts.join(": ");
    }
    const direct = maybeRecord.message || maybeRecord.detail;
    if (direct && typeof direct === "string")
        return direct;
    if (Array.isArray(maybeRecord.errors) && maybeRecord.errors.length) {
        const first = maybeRecord.errors[0];
        if (typeof first === "string")
            return first;
        if (first && typeof first === "object") {
            return first.message || first.error || JSON.stringify(first).slice(0, 200);
        }
    }
    return summarizeNodeErrors(maybeRecord.node_errors);
}
/**
 * Builds a detailed EnqueueFailedError from a Response object
 * @param resp - The Response object to extract error information from
 * @returns A promise that resolves to an EnqueueFailedError with detailed information
 */
export async function buildEnqueueFailedError(resp) {
    let bodyJSON;
    let bodyTextSnippet;
    const ct = resp.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
        try {
            bodyJSON = await resp.clone().json();
        }
        catch { }
    }
    if (!bodyJSON) {
        try {
            const text = await resp.clone().text();
            bodyTextSnippet = text.slice(0, 500);
        }
        catch { }
    }
    else {
        bodyTextSnippet = JSON.stringify(bodyJSON).slice(0, 500);
    }
    const reason = extractReason(bodyJSON) || bodyTextSnippet;
    return new EnqueueFailedError("Failed to queue prompt", {
        cause: bodyJSON || resp,
        status: resp.status,
        statusText: resp.statusText,
        url: resp.url,
        method: resp.method,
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
export function normalizeUnknownError(e) {
    if (e instanceof EnqueueFailedError)
        return e;
    if (e && typeof e === "object" && 'response' in e && e.response instanceof Response) {
        // This path should be awaited by caller with buildEnqueueFailedError, so just return a placeholder
        return new EnqueueFailedError("Failed to queue prompt", { cause: e });
    }
    const reason = e?.message;
    return new EnqueueFailedError("Failed to queue prompt", { cause: e, reason });
}
//# sourceMappingURL=response-error.js.map