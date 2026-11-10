import { EQueueMode } from "../pool.js";
import { ComfyApi } from "../client.js";
import { TMonitorEvent } from "../features/monitoring.js";
/**
 * Type representing the status event data structure
 */
export type TEventStatus = {
    /**
     * Execution status information
     */
    status: {
        /**
         * Execution info including queue remaining count
         */
        exec_info: {
            /**
             * Number of items remaining in the queue
             */
            queue_remaining: number;
        };
    };
    /**
     * Session ID
     */
    sid?: string;
};
/**
 * Type representing execution event data structure
 */
export type TExecution = {
    /**
     * The prompt ID
     */
    prompt_id: string;
    /**
     * Server epoch timestamp in milliseconds when present
     */
    timestamp?: number;
    /**
     * Optional workflow ID echoed when workflow_metadata is attached
     */
    workflow_id?: string;
};
/**
 * Type representing executing event data structure
 */
export type TExecuting = TExecution & {
    /**
     * The node being executed (null if none)
     */
    node: string | null;
    /**
     * Display node id when the server reports grouped/subgraph context
     */
    display_node?: string;
};
/**
 * Type representing progress event data structure
 */
export type TProgress = TExecuting & {
    /**
     * Current progress value
     */
    value: number;
    /**
     * Maximum progress value
     */
    max: number;
};
/**
 * Type representing executed event data structure
 */
export type TExecuted<T = unknown> = TExecution & {
    /**
     * The node that was executed
     */
    node: string;
    /**
     * Display node id when the server reports grouped/subgraph context
     */
    display_node?: string;
    /**
     * The output from the execution
     */
    output: T;
};
/**
 * Type representing a user-facing notification websocket event
 */
export type TNotification = Partial<TExecution> & {
    /**
     * Human-readable notification text
     */
    value: string;
    [key: string]: unknown;
};
export interface TProgressStateNode {
    value?: number;
    max?: number;
    state?: "pending" | "running" | "finished" | "error" | string;
    node_id?: string;
    display_node_id?: string;
    parent_node_id?: string | null;
    real_node_id?: string;
    prompt_id?: string;
    class_type?: string;
    [key: string]: unknown;
}
/**
 * Type representing extended websocket progress state
 */
export type TProgressState = Partial<TExecution> & {
    /**
     * Map of node IDs to richer progress metadata
     */
    nodes?: Record<string, TProgressStateNode>;
    [key: string]: unknown;
};
/**
 * Type representing execution cached event data structure
 */
export type TExecutionCached = TExecution & {
    /**
     * Array of cached node IDs
     */
    nodes: string[];
};
/**
 * Type representing execution error event data structure
 */
export type TExecutionError = TExecution & {
    /**
     * The node ID where the error occurred
     */
    node_id: string;
    /**
     * The node type where the error occurred
     */
    node_type: string;
    /**
     * The exception message
     */
    exception_message: string;
    /**
     * The exception type
     */
    exception_type: string;
    /**
     * The traceback information
     */
    traceback: string[];
    /**
     * Nodes that completed before the error, when available
     */
    executed?: string[];
    /**
     * Inputs captured at the failing node, when available
     */
    current_inputs?: Record<string, unknown>;
    /**
     * Outputs captured at the failing node, when available
     */
    current_outputs?: Record<string, unknown> | string[];
};
/**
 * Type representing execution interrupted event data structure
 */
export type TExecutionInterrupted = TExecution & {
    /**
     * The node ID where the execution was interrupted
     */
    node_id: string;
    /**
     * The node type where the execution was interrupted
     */
    node_type: string;
    /**
     * Array of executed node IDs
     */
    executed: string[];
};
/**
 * Union type of all ComfyUI API event keys
 */
export type ComfyApiEventKey = "all" | "auth_error" | "connection_error" | "auth_success" | "status" | "feature_flags" | "asset_export" | "progress" | "progress_state" | "notification" | "executing" | "executed" | "disconnected" | "execution_success" | "execution_start" | "execution_error" | "execution_interrupted" | "execution_cached" | "queue_error" | "reconnected" | "reconnection_failed" | "connected" | "log" | "terminal" | "reconnecting" | "b_preview" | "b_preview_meta" | "b_text" | "b_text_meta" | "b_preview_raw" | "node_text_update" | "websocket_unavailable" | "shutdown_started" | "shutdown_complete";
/**
 * Type mapping ComfyUI API event keys to their respective CustomEvent types
 */
export type TComfyAPIEventMap = {
    /**
     * Catch-all event for any WebSocket message
     */
    all: CustomEvent<{
        type: string;
        data: any;
    }>;
    /**
     * Authentication error event
     */
    auth_error: CustomEvent<Response>;
    /**
     * Authentication success event
     */
    auth_success: CustomEvent<null>;
    /**
     * Connection error event
     */
    connection_error: CustomEvent<Error>;
    /**
     * Execution success event
     */
    execution_success: CustomEvent<TExecution>;
    /**
     * User-friendly status notification event
     */
    notification: CustomEvent<TNotification>;
    /**
     * Extended progress state event
     */
    progress_state: CustomEvent<TProgressState>;
    /**
     * Status update event
     */
    status: CustomEvent<TEventStatus>;
    /**
     * Server feature flags negotiated over WebSocket
     */
    feature_flags: CustomEvent<Record<string, unknown>>;
    /**
     * Asset export task progress/completion event
     */
    asset_export: CustomEvent<Record<string, unknown>>;
    /**
     * Disconnected event
     */
    disconnected: CustomEvent<null>;
    /**
     * Reconnecting event
     */
    reconnecting: CustomEvent<null>;
    /**
     * Connected event
     */
    connected: CustomEvent<null>;
    /**
     * Reconnected event
     */
    reconnected: CustomEvent<null>;
    /**
     * Reconnection failed event (after all retry attempts exhausted)
     */
    reconnection_failed: CustomEvent<null>;
    /**
     * WebSocket unavailable event (when WebSocket creation fails and polling fallback is used)
     */
    websocket_unavailable: CustomEvent<Error>;
    /**
     * Shutdown started event
     */
    shutdown_started: CustomEvent<null>;
    /**
     * Shutdown complete event
     */
    shutdown_complete: CustomEvent<null>;
    /**
     * Binary preview image event
     */
    b_preview: CustomEvent<Blob>;
    /**
     * Binary preview image event with metadata (emitted when server supports metadata previews)
     */
    b_preview_meta: CustomEvent<{
        blob: Blob;
        metadata: any;
    }>;
    /**
     * Binary text frame event (protocol 3)
     */
    b_text: CustomEvent<string>;
    /**
     * Binary text frame event with metadata (protocol 3)
     */
    b_text_meta: CustomEvent<{
        channel: number;
        text: string;
        nodeId?: string;
        nodeIdLength?: number;
    }>;
    /**
     * Raw image bytes (protocol 2). Consumers can interpret according to their needs.
     */
    b_preview_raw: CustomEvent<Uint8Array>;
    /**
     * Normalized text update parsed from TEXT frames with optional node correlation
     */
    node_text_update: CustomEvent<{
        channel: number;
        text: string;
        kind: "progress" | "result" | "message";
        progressSeconds?: number;
        resultUrl?: string;
        nodeHint?: string;
        nodeId?: string;
        executingNode?: string | null;
        promptIdHint?: string | null;
        cleanText?: string;
    }>;
    /**
     * Log message event
     */
    log: CustomEvent<{
        fnName: string;
        message: string;
        data?: unknown;
    }>;
    /**
     * Terminal log entry event
     */
    terminal: CustomEvent<{
        m: string;
        t: string;
    }>;
    /**
     * Execution start event
     */
    execution_start: CustomEvent<TExecution>;
    /**
     * Node executing event
     */
    executing: CustomEvent<TExecuting>;
    /**
     * Progress update event
     */
    progress: CustomEvent<TProgress>;
    /**
     * Node executed event
     */
    executed: CustomEvent<TExecuted>;
    /**
     * Queue error event
     */
    queue_error: CustomEvent<Error>;
    /**
     * Execution error event
     */
    execution_error: CustomEvent<TExecutionError>;
    /**
     * Execution interrupted event
     */
    execution_interrupted: CustomEvent<TExecutionInterrupted>;
    /**
     * Execution cached event
     */
    execution_cached: CustomEvent<TExecutionCached>;
};
/**
 * Union type of all ComfyUI Pool event keys
 */
export type ComfyPoolEventKey = "init" | "init_client" | "auth_error" | "connection_error" | "auth_success" | "added" | "removed" | "add_job" | "have_job" | "idle" | "terminal" | "ready" | "change_mode" | "connected" | "disconnected" | "reconnected" | "executing" | "executed" | "execution_interrupted" | "execution_error" | "system_monitor";
/**
 * Type mapping ComfyUI Pool event keys to their respective CustomEvent types
 */
export type TComfyPoolEventMap = {
    /**
     * Pool initialization event
     */
    init: CustomEvent<null>;
    /**
     * Authentication error event
     */
    auth_error: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
        res: Response;
    }>;
    /**
     * Connection error event
     */
    connection_error: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
        error: Error;
    }>;
    /**
     * Terminal log entry event
     */
    terminal: CustomEvent<{
        clientIdx: number;
        m: string;
        t: string;
    }>;
    /**
     * Client ready event
     */
    ready: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Authentication success event
     */
    auth_success: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Loading client event
     */
    loading_client: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Change mode event
     */
    change_mode: CustomEvent<{
        mode: EQueueMode;
    }>;
    /**
     * Client added event
     */
    added: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Client removed event
     */
    removed: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Client connected event
     */
    connected: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Client disconnected event
     */
    disconnected: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Client reconnected event
     */
    reconnected: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Job added event
     */
    add_job: CustomEvent<{
        jobIdx: number;
        weight: number;
    }>;
    /**
     * Have job event
     */
    have_job: CustomEvent<{
        client: ComfyApi;
        remain: number;
    }>;
    /**
     * Client idle event
     */
    idle: CustomEvent<{
        client: ComfyApi;
    }>;
    /**
     * Execution interrupted event
     */
    execution_interrupted: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Executing event
     */
    executing: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Executed event
     */
    executed: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
    }>;
    /**
     * Execution error event
     */
    execution_error: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
        error: Error;
        willRetry?: boolean;
        attempt?: number;
        maxRetries?: number;
    }>;
    /**
     * System monitor event
     */
    system_monitor: CustomEvent<{
        client: ComfyApi;
        clientIdx: number;
        data: TMonitorEvent;
    }>;
};
//# sourceMappingURL=event.d.ts.map