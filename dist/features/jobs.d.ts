import { ComfyApi } from "../client.js";
import { Job, JobsListOptions, JobsListResponse, JobStatus, JobStatusResponse, QueueManageResponse } from "../types/api.js";
import { FeatureBase } from "./base.js";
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
export declare class JobsFeature extends FeatureBase {
    constructor(client: ComfyApi);
    /**
     * Check if the Jobs API is supported by the connected ComfyUI server.
     */
    checkSupported(): Promise<boolean>;
    /**
     * List all jobs with optional filtering, sorting, and pagination.
     */
    getJobs(options?: JobsListOptions): Promise<JobsListResponse>;
    /**
     * Alias for `getJobs` matching `listAssets` / `listUserData` naming conventions.
     */
    listJobs(options?: JobsListOptions): Promise<JobsListResponse>;
    /**
     * Get a lightweight status record for a job (`/api/job/{job_id}/status`).
     */
    getJobStatus(jobId: string): Promise<JobStatusResponse | null>;
    /**
     * Get a single job by its ID with full details including outputs.
     */
    getJob(jobId: string): Promise<Job | null>;
    /**
     * Get jobs filtered by a specific status.
     */
    getJobsByStatus(status: JobStatus, limit?: number): Promise<Job[]>;
    /**
     * Get currently running jobs.
     */
    getRunningJobs(): Promise<Job[]>;
    /**
     * Get pending (queued) jobs.
     */
    getPendingJobs(): Promise<Job[]>;
    /**
     * Get recently completed jobs.
     */
    getCompletedJobs(limit?: number): Promise<Job[]>;
    /**
     * Get recently failed jobs.
     */
    getFailedJobs(limit?: number): Promise<Job[]>;
    /**
     * Get recently cancelled jobs.
     */
    getCancelledJobs(limit?: number): Promise<Job[]>;
    /**
     * Cancel a single job by ID regardless of state (running or pending).
     *
     * Uses ComfyUI v0.40+ state-agnostic `POST /api/jobs/{job_id}/cancel` first,
     * and falls back to `POST /api/queue` (`{ delete: [jobId] }`) when talking to
     * older servers or Comfy Cloud deployments that return 404/405.
     */
    cancelJob(jobId: string): Promise<QueueManageResponse>;
    /**
     * Cancel a batch of jobs by ID regardless of state (running or pending).
     *
     * Uses `POST /api/jobs/cancel` (`{ job_ids }`) when supported, falling back
     * to `POST /api/queue` (`{ delete: jobIds }`) on 404/405.
     */
    cancelJobs(jobIds: string[]): Promise<QueueManageResponse>;
    private cancelPendingQueueItems;
    /**
     * Clear all pending jobs from the queue.
     */
    clearPendingJobs(): Promise<QueueManageResponse>;
    /**
     * Interrupt currently running jobs for the authenticated user/session.
     */
    interruptRunningJobs(): Promise<void>;
    /**
     * Calculate execution duration for a completed job.
     */
    getExecutionDuration(job: Job): number | null;
}
//# sourceMappingURL=jobs.d.ts.map