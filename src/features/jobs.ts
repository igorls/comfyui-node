import { ComfyApi } from "../client.js";
import {
  Job,
  JobsListOptions,
  JobsListResponse,
  JobStatus,
  JobStatusResponse,
  QueueManageResponse
} from "../types/api.js";
import { FeatureBase } from "./base.js";

function normalizeJobSortBy(sortBy: JobsListOptions["sort_by"]): string | undefined {
  if (!sortBy) return undefined;
  if (sortBy === "create_time") return "created_at";
  if (sortBy === "execution_time") return "execution_duration";
  return sortBy;
}

function extractApiErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.error === "string" && obj.error) return obj.error;
  if (obj.error && typeof obj.error === "object") {
    const nested = obj.error as Record<string, unknown>;
    if (typeof nested.message === "string" && nested.message) return nested.message;
  }
  if (typeof obj.message === "string" && obj.message) return obj.message;
  return fallback;
}

/**
 * Jobs API feature for unified job management (ComfyUI v0.6.0+).
 *
 * Provides access to the unified `/api/jobs` endpoints which offer:
 * - Consistent job representation across all states (pending, in_progress, completed, failed, cancelled)
 * - State-agnostic atomic cancellation (`/api/jobs/{id}/cancel` and `/api/jobs/cancel`)
 * - Filtering by status and workflow ID
 * - Sorting by creation time or execution duration
 * - Pagination support
 * - Summary fields for efficient list views
 *
 * @since ComfyUI v0.6.0
 */
export class JobsFeature extends FeatureBase {
  constructor(client: ComfyApi) {
    super(client);
  }

  /**
   * Check if the Jobs API is supported by the connected ComfyUI server.
   */
  override async checkSupported(): Promise<boolean> {
    try {
      const response = await this.client.fetchApi("/api/jobs?limit=1");
      this.isSupported = response.ok;
      return this.isSupported;
    } catch {
      this.isSupported = false;
      return false;
    }
  }

  /**
   * List all jobs with optional filtering, sorting, and pagination.
   */
  async getJobs(options: JobsListOptions = {}): Promise<JobsListResponse> {
    const params = new URLSearchParams();

    if (options.status) {
      const statuses = Array.isArray(options.status) ? options.status : [options.status];
      params.set("status", statuses.join(","));
    }

    if (options.workflow_id) {
      params.set("workflow_id", options.workflow_id);
    }

    if (options.output_type) {
      params.set("output_type", options.output_type);
    }

    const sortBy = normalizeJobSortBy(options.sort_by);
    if (sortBy) {
      params.set("sort_by", sortBy);
    }

    if (options.sort_order) {
      params.set("sort_order", options.sort_order);
    }

    if (options.limit !== undefined) {
      params.set("limit", String(options.limit));
    }

    if (options.offset !== undefined) {
      params.set("offset", String(options.offset));
    }

    const queryString = params.toString();
    const url = queryString ? `/api/jobs?${queryString}` : "/api/jobs";

    const response = await this.client.fetchApi(url);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(`Failed to fetch jobs: ${extractApiErrorMessage(error, response.statusText)}`);
    }

    return response.json() as Promise<JobsListResponse>;
  }

  /**
   * Alias for `getJobs` matching `listAssets` / `listUserData` naming conventions.
   */
  async listJobs(options: JobsListOptions = {}): Promise<JobsListResponse> {
    return this.getJobs(options);
  }

  /**
   * Get a lightweight status record for a job (`/api/job/{job_id}/status`).
   */
  async getJobStatus(jobId: string): Promise<JobStatusResponse | null> {
    const response = await this.client.fetchApi(`/api/job/${encodeURIComponent(jobId)}/status`);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(`Failed to fetch job status: ${extractApiErrorMessage(error, response.statusText)}`);
    }

    return response.json() as Promise<JobStatusResponse>;
  }

  /**
   * Get a single job by its ID with full details including outputs.
   */
  async getJob(jobId: string): Promise<Job | null> {
    const response = await this.client.fetchApi(`/api/jobs/${encodeURIComponent(jobId)}`);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(`Failed to fetch job: ${extractApiErrorMessage(error, response.statusText)}`);
    }

    return response.json() as Promise<Job>;
  }

  /**
   * Get jobs filtered by a specific status.
   */
  async getJobsByStatus(status: JobStatus, limit = 100): Promise<Job[]> {
    const response = await this.getJobs({ status, limit });
    return response.jobs;
  }

  /**
   * Get currently running jobs.
   */
  async getRunningJobs(): Promise<Job[]> {
    return this.getJobsByStatus(JobStatus.IN_PROGRESS);
  }

  /**
   * Get pending (queued) jobs.
   */
  async getPendingJobs(): Promise<Job[]> {
    return this.getJobsByStatus(JobStatus.PENDING);
  }

  /**
   * Get recently completed jobs.
   */
  async getCompletedJobs(limit = 20): Promise<Job[]> {
    return this.getJobsByStatus(JobStatus.COMPLETED, limit);
  }

  /**
   * Get recently failed jobs.
   */
  async getFailedJobs(limit = 20): Promise<Job[]> {
    return this.getJobsByStatus(JobStatus.FAILED, limit);
  }

  /**
   * Get recently cancelled jobs.
   */
  async getCancelledJobs(limit = 20): Promise<Job[]> {
    return this.getJobsByStatus(JobStatus.CANCELLED, limit);
  }

  /**
   * Cancel a single job by ID regardless of state (running or pending).
   *
   * Uses ComfyUI v0.40+ state-agnostic `POST /api/jobs/{job_id}/cancel` first,
   * and falls back to `POST /api/queue` (`{ delete: [jobId] }`) when talking to
   * older servers or Comfy Cloud deployments that return 404/405.
   */
  async cancelJob(jobId: string): Promise<QueueManageResponse> {
    const response = await this.client.fetchApi(`/api/jobs/${encodeURIComponent(jobId)}/cancel`, {
      method: "POST"
    });

    if (response.status === 404 || response.status === 405) {
      return this.cancelPendingQueueItems([jobId]);
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(`Failed to cancel job: ${extractApiErrorMessage(error, response.statusText)}`);
    }

    const body = (await response.json().catch(() => ({ cancelled: true }))) as Record<string, unknown>;
    const cancelled = typeof body.cancelled === "boolean" ? body.cancelled : true;
    return {
      ...body,
      cancelled,
      deleted: Array.isArray(body.deleted) ? (body.deleted as string[]) : cancelled ? [jobId] : []
    };
  }

  /**
   * Cancel a batch of jobs by ID regardless of state (running or pending).
   *
   * Uses `POST /api/jobs/cancel` (`{ job_ids }`) when supported, falling back
   * to `POST /api/queue` (`{ delete: jobIds }`) on 404/405.
   */
  async cancelJobs(jobIds: string[]): Promise<QueueManageResponse> {
    const response = await this.client.fetchApi("/api/jobs/cancel", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ job_ids: jobIds })
    });

    if (response.status === 404 || response.status === 405) {
      return this.cancelPendingQueueItems(jobIds);
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(`Failed to cancel jobs: ${extractApiErrorMessage(error, response.statusText)}`);
    }

    const body = (await response.json().catch(() => ({ cancelled: true }))) as Record<string, unknown>;
    const cancelled = typeof body.cancelled === "boolean" ? body.cancelled : true;
    return {
      ...body,
      cancelled,
      deleted: Array.isArray(body.deleted) ? (body.deleted as string[]) : cancelled ? jobIds : []
    };
  }

  private async cancelPendingQueueItems(jobIds: string[]): Promise<QueueManageResponse> {
    const response = await this.client.fetchApi("/api/queue", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ delete: jobIds })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(`Failed to cancel jobs: ${extractApiErrorMessage(error, response.statusText)}`);
    }

    return (await response.json().catch(() => ({ deleted: jobIds }))) as QueueManageResponse;
  }

  /**
   * Clear all pending jobs from the queue.
   */
  async clearPendingJobs(): Promise<QueueManageResponse> {
    const response = await this.client.fetchApi("/api/queue", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ clear: true })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(`Failed to clear pending jobs: ${extractApiErrorMessage(error, response.statusText)}`);
    }

    return (await response.json().catch(() => ({ cleared: true }))) as QueueManageResponse;
  }

  /**
   * Interrupt currently running jobs for the authenticated user/session.
   */
  async interruptRunningJobs(): Promise<void> {
    const response = await this.client.fetchApi("/api/interrupt", {
      method: "POST"
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(`Failed to interrupt running jobs: ${extractApiErrorMessage(error, response.statusText)}`);
    }
  }

  /**
   * Calculate execution duration for a completed job.
   */
  getExecutionDuration(job: Job): number | null {
    if (job.execution_start_time !== undefined && job.execution_end_time !== undefined) {
      return job.execution_end_time - job.execution_start_time;
    }
    return null;
  }
}
