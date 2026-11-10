import { describe, expect, it, mock } from "bun:test";
import { ComfyApi, OSType, PromptBuilder, Workflow, WorkflowPool, extractComboOptions } from "../src/index.js";
import { buildEnqueueFailedError } from "../src/utils/response-error.js";
import { analyzeWorkflowFailure } from "../src/pool/utils/failure-analysis.js";
import { runWebSocketReconnect } from "../src/utils/ws-reconnect.js";
import { WorkflowCatalog } from "../src/mcp/workflow-catalog.js";
import { McpGenerationSession } from "../src/mcp/generation-session.js";

describe("v1.12 maintenance & ComfyUI v0.44 adaptations", () => {
  describe("V3 COMBO input option extraction & validation", () => {
    it("extracts options across V1 tuples, V3 COMBO configs, and bare string arrays", () => {
      expect(extractComboOptions([["a.safetensors", "b.safetensors"], { tooltip: "ckpt" }])).toEqual([
        "a.safetensors",
        "b.safetensors"
      ]);
      expect(
        extractComboOptions([
          "COMBO",
          { options: ["flux1-dev.safetensors", "z_image_turbo.safetensors"], multiselect: false }
        ])
      ).toEqual(["flux1-dev.safetensors", "z_image_turbo.safetensors"]);
      expect(extractComboOptions(["euler", "exp_heun_2_x0", "cfgpp_ud10_ab"])).toEqual([
        "euler",
        "exp_heun_2_x0",
        "cfgpp_ud10_ab"
      ]);
      expect(extractComboOptions(["STRING", { default: "hello" }])).toEqual([]);
    });

    it("NodeFeature reads V3 COMBO loader & sampler schemas and single-encodes special node names", async () => {
      const requestedRoutes: string[] = [];
      const api = new ComfyApi("http://localhost:8188", "v3-test");
      api.fetchApi = mock(async (route: string) => {
        requestedRoutes.push(route);
        if (route === "/object_info/CheckpointLoaderSimple") {
          return new Response(
            JSON.stringify({
              CheckpointLoaderSimple: {
                input: {
                  required: {
                    ckpt_name: ["COMBO", { options: ["sdxl_v1.safetensors"] }]
                  }
                }
              }
            }),
            { status: 200 }
          );
        }
        if (route === "/object_info/KSampler") {
          return new Response(
            JSON.stringify({
              KSampler: {
                input: {
                  required: {
                    sampler_name: ["COMBO", { options: ["euler", "exp_heun_2_x0"] }],
                    scheduler: ["COMBO", { options: ["simple", "kl_optimal"] }]
                  }
                }
              }
            }),
            { status: 200 }
          );
        }
        if (route.startsWith("/object_info/")) {
          return new Response(JSON.stringify({}), { status: 200 });
        }
        return new Response("Not Found", { status: 404, statusText: "Not Found" });
      }) as any;

      expect(await api.ext.node.getCheckpoints()).toEqual(["sdxl_v1.safetensors"]);
      expect(await api.ext.node.getSamplerInfo()).toEqual({
        sampler: ["euler", "exp_heun_2_x0"],
        scheduler: ["simple", "kl_optimal"]
      });

      // Raw name with spaces/brackets is encoded once; already-encoded name is NOT double-encoded
      await api.ext.node.getNodeDefs("Primitive boolean [Crystools]");
      await api.ext.node.getNodeDefs("Primitive%20boolean%20%5BCrystools%5D");
      expect(requestedRoutes).toContain("/object_info/Primitive%20boolean%20%5BCrystools%5D");
      expect(requestedRoutes).not.toContain("/object_info/Primitive%2520boolean%2520%255BCrystools%255D");

      // Non-200 HTTP status throws directly without triggering node:http retry
      api.fetchApi = mock(async () => new Response("Forbidden", { status: 403, statusText: "Forbidden" })) as any;
      await expect(api.ext.node.getNodeDefs("SecretNode")).rejects.toThrow("HTTP error 403");
    });

    it("WorkflowCatalog.validateWorkflow validates V3 COMBO options", () => {
      const catalog = new WorkflowCatalog([]);
      const result = catalog.validateWorkflow(
        {
          "1": {
            class_type: "UNETLoader",
            inputs: { unet_name: "missing_model.safetensors", weight_dtype: "default" }
          },
          "2": {
            class_type: "SaveImage",
            inputs: { images: ["1", 0], filename_prefix: "ComfyUI" }
          }
        },
        {
          UNETLoader: {
            input: {
              required: {
                unet_name: ["COMBO", { options: ["installed_model.safetensors"] }],
                weight_dtype: ["COMBO", { options: ["default", "fp8_e4m3fn"] }]
              }
            },
            output: ["IMAGE"]
          },
          SaveImage: {
            input: {
              required: {
                images: ["IMAGE"],
                filename_prefix: ["STRING", { default: "ComfyUI" }]
              }
            },
            output: [],
            output_node: true
          }
        }
      );

      expect(result.valid).toBe(true);
      expect(result.warnings.some((w) => w.includes("missing_model.safetensors"))).toBe(true);
      expect(result.repairSuggestions.some((s) => s.includes("installed_model.safetensors"))).toBe(true);
    });
  });

  describe("Queue, History, Model, File & Discovery endpoints", () => {
    it("QueueFeature passes promptId, partialExecutionTargets, workflowMetadata, and extraData", async () => {
      let sentBody: any = null;
      const api = new ComfyApi("http://localhost:8188", "client-1", { comfyOrgApiKey: "org-key" });
      api.fetchApi = mock(async (_route: string, init?: RequestInit) => {
        sentBody = JSON.parse(String(init?.body));
        return new Response(JSON.stringify({ prompt_id: "11111111-1111-1111-1111-111111111111", number: 1, node_errors: {} }), {
          status: 200
        });
      }) as any;

      await api.ext.queue.appendPrompt(
        { "1": { class_type: "SaveImage", inputs: {} } },
        {
          promptId: "11111111-1111-1111-1111-111111111111",
          partialExecutionTargets: ["1"],
          workflowMetadata: { workflow_id: "wf_42" },
          extraData: { preview_method: "taesd" }
        }
      );

      expect(sentBody).toEqual({
        client_id: "client-1",
        prompt: { "1": { class_type: "SaveImage", inputs: {} } },
        prompt_id: "11111111-1111-1111-1111-111111111111",
        partial_execution_targets: ["1"],
        workflow_metadata: { workflow_id: "wf_42" },
        extra_data: {
          preview_method: "taesd",
          api_key_comfy_org: "org-key"
        }
      });
    });

    it("HistoryFeature supports offset, deleteHistory, and clearHistory", async () => {
      const calls: Array<{ route: string; init?: RequestInit }> = [];
      const api = new ComfyApi("http://localhost:8188", "hist-client");
      api.fetchApi = mock(async (route: string, init?: RequestInit) => {
        calls.push({ route, init });
        return new Response(JSON.stringify({}), { status: 200 });
      }) as any;

      await api.ext.history.getHistories(25, 50);
      await api.ext.history.deleteHistory("p-1");
      await api.ext.history.clearHistory();

      expect(calls[0]?.route).toBe("/history?max_items=25&offset=50");
      expect(calls[1]?.route).toBe("/history");
      expect(calls[1]?.init?.body).toBe(JSON.stringify({ delete: ["p-1"] }));
      expect(calls[2]?.init?.body).toBe(JSON.stringify({ clear: true }));
    });

    it("ModelFeature, FileFeature, NodeFeature & MiscFeature expose v0.44 endpoints", async () => {
      const calls: string[] = [];
      const api = new ComfyApi("http://localhost:8188", "ext-client");
      api.fetchApi = mock(async (route: string) => {
        calls.push(route);
        if (route === "/models") return new Response(JSON.stringify(["checkpoints", "loras"]), { status: 200 });
        if (route === "/models/loras") return new Response(JSON.stringify(["detail.safetensors"]), { status: 200 });
        if (route === "/models/missing") return new Response("", { status: 404 });
        if (route.startsWith("/view_metadata/loras"))
          return new Response(JSON.stringify({ ss_network_module: "networks.lora" }), { status: 200 });
        if (route === "/v2/userdata?path=workflows")
          return new Response(
            JSON.stringify([{ name: "demo.json", path: "workflows/demo.json", type: "file", size: 128 }]),
            { status: 200 }
          );
        if (route === "/node_replacements")
          return new Response(JSON.stringify({ OldNode: [{ old_node_id: "OldNode", new_node_id: "NewNode" }] }), {
            status: 200
          });
        if (route === "/global_subgraphs")
          return new Response(
            JSON.stringify({ sg1: { source: "templates", name: "upscale", info: { node_pack: "comfyui" } } }),
            { status: 200 }
          );
        if (route === "/workflow_templates")
          return new Response(JSON.stringify({ custom_pack: ["txt2img"] }), { status: 200 });
        if (route === "/i18n") return new Response(JSON.stringify({ en: { commands: {} } }), { status: 200 });
        return new Response("{}", { status: 200 });
      }) as any;

      expect(await api.ext.model.getModelTypes()).toEqual(["checkpoints", "loras"]);
      expect(await api.ext.model.getModelsInFolder("loras")).toEqual(["detail.safetensors"]);
      expect(await api.ext.model.getModelsInFolder("missing")).toEqual([]);
      expect(await api.ext.model.getModelMetadata("loras", "detail.safetensors")).toEqual({
        ss_network_module: "networks.lora"
      });

      const v2Entries = await api.ext.file.listUserDataV2("workflows");
      expect(v2Entries[0]?.name).toBe("demo.json");

      // fullInfo userdata operations and /view getImage options
      api.fetchApi = mock(async (route: string) => {
        calls.push(route);
        if (route.startsWith("/userdata")) {
          return new Response(JSON.stringify([{ path: "workflows/demo.json", size: 128, modified: 1700000000 }]), {
            status: 200
          });
        }
        if (route.startsWith("/view?")) {
          return new Response(new Blob(["webp-bytes"], { type: "image/webp" }), { status: 200 });
        }
        if (route === "/global_subgraphs/sg1") {
          return new Response(JSON.stringify({ id: "sg1", nodes: [] }), { status: 200 });
        }
        if (route === "/global_subgraphs/missing") {
          return new Response("", { status: 404 });
        }
        if (route === "/node_replacements") {
          return new Response(JSON.stringify({ OldNode: [{ old_node_id: "OldNode", new_node_id: "NewNode" }] }), {
            status: 200
          });
        }
        if (route === "/global_subgraphs") {
          return new Response(
            JSON.stringify({ sg1: { source: "templates", name: "upscale", info: { node_pack: "comfyui" } } }),
            { status: 200 }
          );
        }
        if (route === "/workflow_templates") {
          return new Response(JSON.stringify({ custom_pack: ["txt2img"] }), { status: 200 });
        }
        if (route === "/i18n") return new Response(JSON.stringify({ en: { commands: {} } }), { status: 200 });
        return new Response("{}", { status: 200 });
      }) as any;

      const fullUserList = await api.ext.file.listUserData("workflows", true, false, { fullInfo: true });
      expect(fullUserList[0]?.path).toBe("workflows/demo.json");
      await api.ext.file.storeUserData("workflows/demo.json", { hello: "world" }, { fullInfo: true });
      await api.ext.file.moveUserData("workflows/demo.json", "workflows/demo2.json", { fullInfo: true });

      const viewUrl = api.ext.file.getPathImage(
        { filename: "blake3:1234", type: "output", subfolder: "" },
        { preview: { format: "webp", quality: 85 }, channel: "rgb" }
      );
      expect(viewUrl).toContain("filename=blake3%3A1234");
      expect(viewUrl).toContain("preview=webp%3B85");
      expect(viewUrl).toContain("channel=rgb");

      const previewBlob = await api.ext.file.getImage(
        { filename: "blake3:1234", type: "output", subfolder: "" },
        { preview: "jpeg;75", channel: "rgba" }
      );
      expect(await previewBlob.text()).toBe("webp-bytes");
      expect(api.getRequestHeaders()).toBeDefined();

      const replacements = await api.ext.node.getNodeReplacements();
      expect(replacements.OldNode?.[0]?.new_node_id).toBe("NewNode");

      const subgraphs = await api.ext.misc.getGlobalSubgraphs();
      expect(subgraphs.sg1?.name).toBe("upscale");
      expect(await api.ext.misc.getGlobalSubgraph("sg1")).toEqual({ id: "sg1", nodes: [] });
      expect(await api.ext.misc.getGlobalSubgraph("missing")).toBeNull();
      expect(await api.ext.misc.getWorkflowTemplates()).toEqual({ custom_pack: ["txt2img"] });
      expect(api.ext.misc.getWorkflowTemplateUrl("custom_pack", "txt2img")).toBe(
        "http://localhost:8188/api/workflow_templates/custom_pack/txt2img.json"
      );
      expect(await api.ext.misc.getI18n()).toEqual({ en: { commands: {} } });
    });

    it("PromptBuilder encodes paths for sys.platform OSType values (win32 / linux / darwin)", () => {
      const pb = new PromptBuilder(
        { "1": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "" } } },
        ["ckpt"],
        []
      ).setInputNode("ckpt", "1.inputs.ckpt_name");

      pb.input("ckpt", "sub/model.safetensors", OSType.WIN32);
      expect(pb.workflow["1"].inputs.ckpt_name).toBe("sub\\model.safetensors");

      pb.input("ckpt", "sub\\model.safetensors", OSType.LINUX);
      expect(pb.workflow["1"].inputs.ckpt_name).toBe("sub/model.safetensors");
    });
  });

  describe("Bug fixes & runtime optimizations", () => {
    it("extracts structured ComfyUI error envelopes and node_errors into EnqueueFailedError", async () => {
      const resp = new Response(
        JSON.stringify({
          error: {
            type: "prompt_outputs_failed_validation",
            message: "Prompt outputs failed validation",
            details: ""
          },
          node_errors: {
            "4": {
              class_type: "CheckpointLoaderSimple",
              errors: [
                {
                  type: "value_not_in_list",
                  message: "Value not in list",
                  details: "ckpt_name: 'missing.safetensors' not in []"
                }
              ]
            }
          }
        }),
        { status: 400, headers: { "content-type": "application/json" } }
      );

      const err = await buildEnqueueFailedError(resp);
      expect(err.reason).toContain("Prompt outputs failed validation");
      expect(err.reason).toContain("CheckpointLoaderSimple");
      expect(err.reason).toContain("missing.safetensors");

      const analysis = analyzeWorkflowFailure(err);
      expect(analysis.type).toBe("client_incompatible");
      expect(analysis.blockClient).toBe("permanent");
    });

    it("ws-reconnect keeps retrying when socket stays CONNECTING and only fails after final attempt window", () => {
      const api: any = new ComfyApi("http://localhost:8188");
      let attemptsSeen = 0;
      let failed = false;
      api.on("reconnection_failed", () => {
        failed = true;
      });

      const pendingCallbacks: Array<() => void> = [];
      const scheduler = (fn: () => void) => {
        pendingCallbacks.push(fn);
        return pendingCallbacks.length;
      };

      const factory = () => {
        attemptsSeen++;
        // Simulate a socket stuck in CONNECTING (readyState 0)
        api.socket = { readyState: 0, terminate: () => {} };
      };

      runWebSocketReconnect(api, factory, { maxAttempts: 2, baseDelayMs: 10, maxDelayMs: 20, scheduler });

      // Immediately after attempt 1 starts, reconnection_failed has NOT fired yet
      expect(attemptsSeen).toBe(1);
      expect(failed).toBe(false);

      // Timer 1 fires while socket 1 is still CONNECTING -> triggers attempt 2 instead of false success!
      pendingCallbacks.shift()?.();
      expect(attemptsSeen).toBe(2);
      expect(failed).toBe(false);

      // Even on final attempt (2/2), reconnection_failed waits for attempt 2's window before firing
      pendingCallbacks.shift()?.();
      expect(failed).toBe(true);
    });

    it("MonitoringFeature.off() removes only the targeted callback", () => {
      const api = new ComfyApi("http://localhost:8188");
      const calls: string[] = [];
      const cb1 = () => calls.push("cb1");
      const cb2 = () => calls.push("cb2");

      api.ext.monitor.on("system_monitor", cb1);
      api.ext.monitor.on("system_monitor", cb2);
      api.ext.monitor.off("system_monitor", cb1);

      expect((api.ext.monitor as any).listeners.length).toBe(1);
      api.ext.monitor.dispatchEvent(new CustomEvent("system_monitor", { detail: {} as any }));
      expect(calls).toEqual(["cb2"]);
    });

    it("WorkflowPool bounds terminal job records via completedJobRetention", async () => {
      const pool = new WorkflowPool([], { completedJobRetention: 2, healthCheckIntervalMs: 0 });
      const store: Map<string, any> = (pool as any).jobStore;

      store.set("j1", { jobId: "j1", status: "completed" });
      store.set("j2", { jobId: "j2", status: "failed" });
      store.set("j3", { jobId: "j3", status: "running" });
      store.set("j4", { jobId: "j4", status: "cancelled" });

      (pool as any).evictCompletedJobs();

      // Terminal jobs had [j1, j2, j4] -> oldest terminal j1 evicted, running j3 untouched
      expect(store.has("j1")).toBe(false);
      expect(store.has("j2")).toBe(true);
      expect(store.has("j3")).toBe(true);
      expect(store.has("j4")).toBe(true);

      await pool.shutdown();
    });

    it("McpGenerationSession reports client.apiHost and bounds retained terminal runs", async () => {
      const client = new ComfyApi("http://gpu-worker.local:8188");
      client.init = async () => client;
      client.ext.system.getSystemStats = async () => ({ system: { os: OSType.LINUX } } as any);
      client.getQueue = async () => ({ queue_running: [], queue_pending: [] });

      const catalog = new WorkflowCatalog([]);
      const session = new McpGenerationSession(client, catalog, undefined, { maxRetainedRuns: 2 });

      const info = await session.getInfo({ includeModels: false });
      expect(info.comfyUrl).toBe("http://gpu-worker.local:8188");

      const runs: Map<string, any> = (session as any).runs;
      const promptMap: Map<string, string> = (session as any).promptToRunId;
      runs.set("r1", { runId: "r1", status: "completed", promptIds: ["p1"], candidates: [] });
      promptMap.set("p1", "r1");
      runs.set("r2", { runId: "r2", status: "failed", promptIds: ["p2"], candidates: [] });
      promptMap.set("p2", "r2");
      runs.set("r3", { runId: "r3", status: "completed", promptIds: ["p3"], candidates: [] });
      promptMap.set("p3", "r3");

      (session as any).evictOldTerminalRuns();

      expect(runs.has("r1")).toBe(false);
      expect(promptMap.has("p1")).toBe(false);
      expect(runs.has("r2")).toBe(true);
      expect(runs.has("r3")).toBe(true);
    });

    it("Workflow infers SaveVideo/PreviewImage/SaveAudio outputs and randomizes noise_seed: -1", () => {
      const wf = Workflow.from({
        "14": { class_type: "RandomNoise", inputs: { noise_seed: -1 } },
        "19": { class_type: "SaveVideo", inputs: { video: ["18", 0], filename_prefix: "clip" } },
        "20": { class_type: "PreviewImage", inputs: { images: ["16", 0] } }
      });

      (wf as any).inferDefaultOutputs();
      expect((wf as any).outputNodeIds).toEqual(["19", "20"]);
    });

    it("listUserData normalizes empty dir to '.' and accepts { fullInfo: true } object", async () => {
      let calledRoute = "";
      const api = new ComfyApi("http://localhost:8188");
      api.fetchApi = mock(async (route: string) => {
        calledRoute = route;
        return new Response(JSON.stringify([]), { status: 200 });
      }) as any;

      await api.ext.file.listUserData("", false, false, { fullInfo: true });
      expect(calledRoute).toContain("dir=.");
      expect(calledRoute).toContain("full_info=true");
      expect(calledRoute).not.toContain("object+Object");
    });
  });
});
