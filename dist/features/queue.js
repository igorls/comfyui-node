import { buildEnqueueFailedError } from "../utils/response-error.js";
import { FeatureBase } from "./base.js";
/**
 * Queue & execution control endpoints (enqueue / append / interrupt).
 * Emits structured enqueue errors with detailed diagnostics.
 */
export class QueueFeature extends FeatureBase {
    constructor(client) {
        super(client);
    }
    /**
     * Enqueue a workflow for execution.
     * @param number Explicit queue position: `null` append (default), `-1` front, `0` auto, positive integer index.
     * @param workflow Serialized workflow / graph JSON.
     * @param options Optional ComfyUI prompt options (`promptId`, `partialExecutionTargets`, `workflowMetadata`, `extraData`).
     */
    async queuePrompt(number, workflow, options) {
        const extraData = {
            ...(options?.extraData ?? {})
        };
        if (this.client.comfyOrgApiKey && extraData.api_key_comfy_org === undefined) {
            extraData.api_key_comfy_org = this.client.comfyOrgApiKey;
        }
        const body = {
            client_id: this.client.id,
            prompt: workflow,
            extra_data: extraData
        };
        if (options?.promptId !== undefined) {
            body.prompt_id = options.promptId;
        }
        if (options?.partialExecutionTargets !== undefined) {
            body.partial_execution_targets = options.partialExecutionTargets;
        }
        if (options?.workflowMetadata !== undefined) {
            body.workflow_metadata = options.workflowMetadata;
        }
        if (number !== null) {
            if (number === -1) {
                body.front = true;
            }
            else if (number !== 0) {
                body.number = number;
            }
        }
        const response = await this.client.fetchApi("/prompt", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });
        if (response.status !== 200) {
            const err = await buildEnqueueFailedError(response);
            this.client.dispatchEvent(new CustomEvent("error", { detail: err }));
            throw err;
        }
        return response.json();
    }
    /** Shorthand for append enqueue (position null). */
    async appendPrompt(workflow, options) {
        try {
            return await this.queuePrompt(null, workflow, options);
        }
        catch (e) {
            this.client.dispatchEvent(new CustomEvent("queue_error", { detail: e }));
            throw e;
        }
    }
    /**
     * Interrupt an in‑flight prompt by id (or all if omitted depending on server semantics).
     */
    async interrupt(promptId) {
        await this.client.fetchApi("/interrupt", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                prompt_id: promptId
            })
        });
    }
    /**
     * Cancel a pending prompt by id. This does not interrupt a currently running prompt.
     */
    async cancelPrompt(promptId) {
        return this.cancelPrompts([promptId]);
    }
    /**
     * Cancel pending prompts by id. Maps to ComfyUI's queue management endpoint.
     */
    async cancelPrompts(promptIds) {
        const response = await this.client.fetchApi("/queue", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ delete: promptIds })
        });
        if (!response.ok) {
            const error = (await response.json().catch(() => ({ error: "Unknown error" })));
            throw new Error(`Failed to cancel prompts: ${String(error.error || error.message || response.statusText)}`);
        }
        return (await response.json().catch(() => ({ deleted: promptIds })));
    }
    /**
     * Clear all pending prompts from the queue. Does not interrupt the running prompt.
     */
    async clearPending() {
        const response = await this.client.fetchApi("/queue", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ clear: true })
        });
        if (!response.ok) {
            const error = (await response.json().catch(() => ({ error: "Unknown error" })));
            throw new Error(`Failed to clear pending prompts: ${String(error.error || error.message || response.statusText)}`);
        }
        return (await response.json().catch(() => ({ cleared: true })));
    }
}
//# sourceMappingURL=queue.js.map