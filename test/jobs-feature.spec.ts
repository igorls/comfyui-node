import { describe, expect, it, mock } from "bun:test";
import { JobsFeature } from "../src/features/jobs.js";
import { JobStatus } from "../src/types/api.js";

describe("JobsFeature", () => {
  const createMockClient = (fetchResponse: any) => {
    const mockFetch = mock(async () => fetchResponse);
    return {
      fetchApi: mockFetch,
      id: "test-client",
      apiHost: "http://localhost:8188"
    } as any;
  };

  describe("getJobs", () => {
    it("calls /api/jobs with no params by default", async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({
          jobs: [],
          pagination: { offset: 0, limit: null, total: 0, has_more: false }
        })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const result = await feature.getJobs();

      expect(client.fetchApi).toHaveBeenCalledWith("/api/jobs");
      expect(result.jobs).toEqual([]);
      expect(result.pagination.total).toBe(0);
    });

    it("builds query params from options and normalizes legacy sort_by aliases", async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({
          jobs: [{ id: "test", status: "completed" }],
          pagination: { offset: 0, limit: 10, total: 1, has_more: false }
        })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      await feature.getJobs({
        status: JobStatus.COMPLETED,
        limit: 10,
        offset: 5,
        output_type: "image",
        sort_by: "execution_time",
        sort_order: "asc"
      });

      const calledUrl = client.fetchApi.mock.calls[0][0];
      expect(calledUrl).toContain("status=completed");
      expect(calledUrl).toContain("limit=10");
      expect(calledUrl).toContain("offset=5");
      expect(calledUrl).toContain("output_type=image");
      expect(calledUrl).toContain("sort_by=execution_duration");
      expect(calledUrl).toContain("sort_order=asc");
    });

    it("handles multiple status filters", async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ jobs: [], pagination: { offset: 0, limit: null, total: 0, has_more: false } })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      await feature.getJobs({
        status: [JobStatus.PENDING, JobStatus.IN_PROGRESS]
      });

      const calledUrl = client.fetchApi.mock.calls[0][0];
      expect(calledUrl).toContain("status=pending%2Cin_progress");
    });

    it("throws on error response", async () => {
      const mockResponse = {
        ok: false,
        statusText: "Bad Request",
        json: async () => ({ error: "Invalid status value" })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      await expect(feature.getJobs({ status: "invalid" as any })).rejects.toThrow("Invalid status value");
    });
  });

  describe("getJob", () => {
    it("fetches single job by ID", async () => {
      const mockJob = {
        id: "prompt-123",
        status: "completed",
        outputs_count: 1,
        previewable_outputs_count: 1,
        execution_start_time: 1000,
        execution_end_time: 2000
      };
      const mockResponse = {
        ok: true,
        status: 200,
        json: async () => mockJob
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const result = await feature.getJob("prompt-123");

      expect(client.fetchApi).toHaveBeenCalledWith("/api/jobs/prompt-123");
      expect(result).toEqual(mockJob);
    });

    it("returns null for 404", async () => {
      const mockResponse = {
        ok: false,
        status: 404,
        json: async () => ({ error: "Job not found" })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const result = await feature.getJob("nonexistent");
      expect(result).toBeNull();
    });

    it("encodes job ID in URL", async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: async () => ({ id: "special/id" })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      await feature.getJob("special/id");

      expect(client.fetchApi).toHaveBeenCalledWith("/api/jobs/special%2Fid");
    });
  });

  describe("getJobStatus", () => {
    it("fetches lightweight job status", async () => {
      const mockStatus = {
        id: "prompt-123",
        status: "in_progress",
        created_at: "2026-06-20T00:00:00Z",
        updated_at: "2026-06-20T00:00:01Z"
      };
      const mockResponse = {
        ok: true,
        status: 200,
        json: async () => mockStatus
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const result = await feature.getJobStatus("prompt-123");

      expect(client.fetchApi).toHaveBeenCalledWith("/api/job/prompt-123/status");
      expect(result).toEqual(mockStatus);
    });

    it("returns null when job status is missing", async () => {
      const mockResponse = {
        ok: false,
        status: 404,
        json: async () => ({ error: "Job not found" })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const result = await feature.getJobStatus("missing");
      expect(result).toBeNull();
    });
  });

  describe("convenience methods", () => {
    it("getRunningJobs filters by IN_PROGRESS", async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({
          jobs: [{ id: "1", status: "in_progress" }],
          pagination: { offset: 0, limit: 100, total: 1, has_more: false }
        })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const jobs = await feature.getRunningJobs();

      const calledUrl = client.fetchApi.mock.calls[0][0];
      expect(calledUrl).toContain("status=in_progress");
      expect(jobs.length).toBe(1);
    });

    it("getPendingJobs and getCancelledJobs filter by status", async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({
          jobs: [],
          pagination: { offset: 0, limit: 100, total: 0, has_more: false }
        })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      await feature.getPendingJobs();
      expect(client.fetchApi.mock.calls[0][0]).toContain("status=pending");

      await feature.getCancelledJobs(5);
      expect(client.fetchApi.mock.calls[1][0]).toContain("status=cancelled");
      expect(client.fetchApi.mock.calls[1][0]).toContain("limit=5");
    });
  });

  describe("getExecutionDuration", () => {
    it("calculates duration from start and end times", () => {
      const feature = new JobsFeature({} as any);

      const duration = feature.getExecutionDuration({
        id: "test",
        status: "completed",
        execution_start_time: 1000,
        execution_end_time: 5000
      });

      expect(duration).toBe(4000);
    });

    it("returns null when times are missing", () => {
      const feature = new JobsFeature({} as any);

      expect(feature.getExecutionDuration({ id: "test", status: "pending" })).toBeNull();
      expect(feature.getExecutionDuration({ id: "test", status: "completed", execution_start_time: 1000 })).toBeNull();
      expect(feature.getExecutionDuration({ id: "test", status: "completed", execution_end_time: 1000 })).toBeNull();
    });
  });

  describe("queue & cancellation management helpers", () => {
    it("cancelJob posts to state-agnostic /api/jobs/{id}/cancel", async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: async () => ({ cancelled: true })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const result = await feature.cancelJob("prompt-123");
      const [url, options] = client.fetchApi.mock.calls[0];

      expect(url).toBe("/api/jobs/prompt-123/cancel");
      expect(options.method).toBe("POST");
      expect(result.cancelled).toBe(true);
      expect(result.deleted).toEqual(["prompt-123"]);
    });

    it("cancelJob falls back to /api/queue delete on 404 for older servers", async () => {
      let callCount = 0;
      const client = {
        fetchApi: mock(async () => {
          callCount++;
          if (callCount === 1) {
            return { ok: false, status: 404, json: async () => ({ error: "Not Found" }) };
          }
          return { ok: true, status: 200, json: async () => ({ deleted: ["prompt-123"] }) };
        })
      } as any;
      const feature = new JobsFeature(client);

      const result = await feature.cancelJob("prompt-123");
      expect(client.fetchApi.mock.calls[0][0]).toBe("/api/jobs/prompt-123/cancel");
      expect(client.fetchApi.mock.calls[1][0]).toBe("/api/queue");
      expect(client.fetchApi.mock.calls[1][1].body).toBe(JSON.stringify({ delete: ["prompt-123"] }));
      expect(result.deleted).toEqual(["prompt-123"]);
    });

    it("cancelJobs posts batch job_ids to /api/jobs/cancel with legacy fallback", async () => {
      const client = createMockClient({
        ok: true,
        status: 200,
        json: async () => ({ cancelled: true })
      });
      const feature = new JobsFeature(client);

      const result = await feature.cancelJobs(["id-1", "id-2"]);
      const [url, options] = client.fetchApi.mock.calls[0];
      expect(url).toBe("/api/jobs/cancel");
      expect(options.method).toBe("POST");
      expect(options.body).toBe(JSON.stringify({ job_ids: ["id-1", "id-2"] }));
      expect(result.cancelled).toBe(true);
    });

    it("clearPendingJobs posts to /api/queue clear", async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ cleared: true })
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const result = await feature.clearPendingJobs();
      const [url, options] = client.fetchApi.mock.calls[0];

      expect(url).toBe("/api/queue");
      expect(options.method).toBe("POST");
      expect(options.body).toBe(JSON.stringify({ clear: true }));
      expect(result.cleared).toBe(true);
    });

    it("interruptRunningJobs posts to /api/interrupt", async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({})
      };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      await feature.interruptRunningJobs();

      expect(client.fetchApi).toHaveBeenCalledWith("/api/interrupt", { method: "POST" });
    });
  });

  describe("checkSupported", () => {
    it("returns true when API responds successfully", async () => {
      const mockResponse = { ok: true };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const supported = await feature.checkSupported();

      expect(supported).toBe(true);
      expect(feature.isSupported).toBe(true);
      expect(client.fetchApi).toHaveBeenCalledWith("/api/jobs?limit=1");
    });

    it("returns false when API returns error", async () => {
      const mockResponse = { ok: false };
      const client = createMockClient(mockResponse);
      const feature = new JobsFeature(client);

      const supported = await feature.checkSupported();

      expect(supported).toBe(false);
      expect(feature.isSupported).toBe(false);
    });

    it("returns false when fetch throws", async () => {
      const client = {
        fetchApi: mock(async () => {
          throw new Error("Network error");
        }),
        id: "test"
      } as any;
      const feature = new JobsFeature(client);

      const supported = await feature.checkSupported();

      expect(supported).toBe(false);
    });
  });
});
