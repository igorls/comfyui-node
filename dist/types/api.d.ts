export declare enum OSType {
    /**
     * Unix-like operating systems (legacy os.name)
     */
    POSIX = "posix",
    /**
     * Windows operating systems (legacy os.name)
     */
    NT = "nt",
    /**
     * Java virtual machine
     */
    JAVA = "java",
    /**
     * Linux platform (sys.platform)
     */
    LINUX = "linux",
    /**
     * Windows platform (sys.platform)
     */
    WIN32 = "win32",
    /**
     * macOS platform (sys.platform)
     */
    DARWIN = "darwin"
}
export interface BasicCredentials {
    type: "basic";
    username: string;
    password: string;
}
export interface BearerTokenCredentials {
    type: "bearer_token";
    token: string;
}
export interface CustomCredentials {
    type: "custom";
    headers: Record<string, string>;
}
export interface HistoryResponse {
    [key: string]: HistoryEntry;
}
export interface HistoryEntry {
    prompt: PromptData;
    outputs: OutputData;
    status: StatusData;
    meta?: Record<string, unknown>;
}
export interface PromptData {
    [index: number]: number | string | NodeData | MetadataData;
}
export interface NodeData {
    [key: string]: {
        inputs: {
            [key: string]: any;
        };
        class_type: string;
        _meta?: {
            title?: string;
            [key: string]: unknown;
        };
    };
}
export interface MetadataData {
    [key: string]: any;
}
export interface ImageInfo {
    name?: string;
    filename: string;
    subfolder?: string;
    type: string;
    width?: number;
    height?: number;
    format?: string;
    mime_type?: string;
    asset_id?: string;
    asset?: AssetReference;
    metadata?: Record<string, unknown>;
    [key: string]: unknown;
}
export interface ImageViewOptions {
    /**
     * Request a server-rendered preview instead of the raw image (e.g. `"webp;90"` or `{ format: "webp", quality: 90 }`).
     */
    preview?: string | {
        format?: "webp" | "jpeg";
        quality?: number;
    };
    /**
     * Channel selection supported by `/view` (`"rgba"` default, `"rgb"`, or `"a"`).
     */
    channel?: "rgba" | "rgb" | "a";
}
export interface OutputData {
    [key: string]: {
        width?: number[];
        height?: number[];
        ratio?: number[];
        images?: ImageInfo[];
        video?: ImageInfo[];
        videos?: ImageInfo[];
        gifs?: ImageInfo[];
        audio?: ImageInfo[];
        mesh?: ImageInfo[];
        "3d"?: ImageInfo[];
        text?: Array<string | Record<string, unknown>>;
        files?: ImageInfo[];
        animated?: boolean[];
        [key: string]: unknown;
    };
}
export interface StatusData {
    status_str: string;
    completed: boolean;
    messages: [string, {
        [key: string]: any;
    }][];
}
export interface QueueResponse {
    queue_running: QueueItem[];
    queue_pending: QueueItem[];
}
export interface QueueItem {
    [index: number]: number | string | NodeData | MetadataData;
}
export interface QueuePromptOptions {
    /**
     * Client-supplied prompt/job ID (must be a canonical lowercase hyphenated UUID).
     * Omit to let the server generate one.
     */
    promptId?: string;
    /**
     * Subset of output node IDs to execute (partial execution).
     */
    partialExecutionTargets?: string[];
    /**
     * Small metadata dictionary (<= 256 bytes serialized) echoed into WebSocket events and preview metadata for this prompt.
     */
    workflowMetadata?: Record<string, unknown>;
    /**
     * Additional `extra_data` entries merged into the `/prompt` payload (e.g. `extra_pnginfo`, `preview_method`, `comfy_usage_source`).
     */
    extraData?: Record<string, unknown>;
}
export interface QueuePromptResponse {
    prompt_id: string;
    number: number;
    node_errors: {
        [key: string]: any;
    };
}
export interface ComfyPackageVersion {
    name: string;
    installed: string | null;
    required: string | null;
}
export interface SystemStatsResponse {
    system: {
        os: OSType;
        ram_total: number;
        ram_free: number;
        comfyui_version: string;
        required_frontend_version: string;
        installed_templates_version: string;
        required_templates_version: string;
        comfy_package_versions?: ComfyPackageVersion[] | Record<string, string>;
        python_version: string;
        pytorch_version: string;
        embedded_python: boolean;
        deploy_environment?: string;
        argv: string[];
    };
    devices: DeviceStats[];
}
export interface DeviceStats {
    name: string;
    type: string;
    index: number | null;
    vram_total: number;
    vram_free: number;
    torch_vram_total: number;
    torch_vram_free: number;
}
export interface QueueStatus {
    exec_info: {
        queue_remaining: number;
    };
}
export interface NodeDefsResponse {
    [key: string]: NodeDef;
}
export interface NodeInputConfig {
    default?: unknown;
    min?: number;
    max?: number;
    step?: number;
    round?: number;
    tooltip?: string;
    multiline?: boolean;
    dynamicPrompts?: boolean;
    control_after_generate?: boolean | string;
    image_upload?: boolean;
    image_folder?: string;
    forceInput?: boolean;
    rawLink?: boolean;
    lazy?: boolean;
    /** V3 COMBO / MultiCombo option list */
    options?: Array<string | number>;
    /** V3 MultiCombo flag */
    multiselect?: boolean;
    /** V3 MultiCombo frontend UI config */
    multi_select?: {
        placeholder?: string;
        chip?: boolean;
        [key: string]: unknown;
    };
    advanced?: boolean;
    socketless?: boolean;
    remote?: Record<string, unknown>;
    [key: string]: unknown;
}
export type NodeInputType = string | Array<string | number>;
export type NodeInputSpec = NodeInputType | [NodeInputType, NodeInputConfig];
export interface NodeDef {
    input: {
        required: {
            [key: string]: NodeInputSpec;
        };
        optional?: {
            [key: string]: NodeInputSpec;
        };
        hidden?: {
            [key: string]: string | [string] | unknown;
        };
    };
    input_order: {
        required: string[];
        optional?: string[];
        hidden?: string[];
    };
    is_input_list?: boolean;
    output: string[];
    output_is_list: boolean[];
    output_name: string[];
    output_matchtypes?: Array<string | null> | null;
    name: string;
    display_name: string;
    description: string;
    category: string;
    python_module: string;
    output_node: boolean;
    has_intermediate_output?: boolean;
    output_tooltips: Array<string | null>;
    deprecated?: boolean;
    experimental?: boolean;
    dev_only?: boolean;
    api_node?: boolean;
    search_aliases?: string[] | null;
    essentials_category?: string | null;
    price_badge?: Record<string, unknown> | null;
    [key: string]: unknown;
}
export interface NodeProgress {
    value: number;
    max: number;
    prompt_id: string;
    node: string;
}
export interface IInputNumberConfig {
    default: number;
    min: number;
    max: number;
    step?: number;
    round?: number;
    tooltip?: string;
}
export interface IInputStringConfig {
    default?: string;
    multiline?: boolean;
    dynamicPrompts?: boolean;
    tooltip?: string;
}
export type TStringInput = ["STRING", IInputStringConfig];
export type TBoolInput = ["BOOLEAN", {
    default: boolean;
    tooltip?: string;
}];
export type TNumberInput = ["INT" | "FLOAT", IInputNumberConfig];
/**
 * Represents a model folder in the ComfyUI system
 * @experimental API that may change in future versions
 */
export interface ModelFolder {
    name: string;
    folders: string[];
    extensions?: string[];
}
/**
 * Represents a model file in the ComfyUI system
 * @experimental API that may change in future versions
 */
export interface ModelFile {
    name: string;
    pathIndex: number;
    modified?: number;
    created?: number;
    size?: number;
}
/**
 * Response format for model preview images
 * @experimental API that may change in future versions
 */
export interface ModelPreviewResponse {
    body: ArrayBuffer;
    contentType: string;
}
/**
 * Response format for a list of model files
 * @experimental API that may change in future versions
 */
export interface ModelFileListResponse {
    files: ModelFile[];
}
/**
 * Response format for a list of model folders
 * @experimental API that may change in future versions
 */
export interface ModelFoldersResponse {
    folders: ModelFolder[];
}
/**
 * Safetensors `__metadata__` dictionary returned by `GET /view_metadata/{folder}`.
 */
export type SafetensorsMetadata = Record<string, string | unknown>;
export interface UserDataFullInfoEntry {
    path: string;
    size: number;
    modified: number;
    created: number;
}
export interface UserDataV2Entry {
    name: string;
    path: string;
    type: "file" | "directory";
    size?: number;
    modified?: number;
}
export interface NodeReplacementInputMapping {
    new_id: string;
    old_id?: string;
    set_value?: unknown;
}
export interface NodeReplacementOutputMapping {
    new_idx: number;
    old_idx: number;
}
export interface NodeReplacement {
    new_node_id: string;
    old_node_id: string;
    old_widget_ids?: string[] | null;
    input_mapping?: NodeReplacementInputMapping[] | null;
    output_mapping?: NodeReplacementOutputMapping[] | null;
    [key: string]: unknown;
}
export type NodeReplacementsResponse = Record<string, NodeReplacement[]>;
export interface GlobalSubgraphInfo {
    node_pack: string;
    [key: string]: unknown;
}
export interface GlobalSubgraphSummary {
    source: "custom_node" | "templates" | string;
    name: string;
    info: GlobalSubgraphInfo;
    data?: string;
}
export type GlobalSubgraphsResponse = Record<string, GlobalSubgraphSummary>;
export type WorkflowTemplatesResponse = Record<string, string[]>;
export interface HistoryManageResponse {
    cleared?: boolean;
    deleted?: string[];
}
export interface AssetReference {
    id?: string;
    asset_id?: string;
    name?: string;
    hash?: string;
    asset_hash?: string;
    size?: number;
    mime_type?: string;
    tags?: string[];
    width?: number;
    height?: number;
    preview_url?: string;
    preview_id?: string | null;
    [key: string]: unknown;
}
export interface Asset {
    id: string;
    name: string;
    size: number | null;
    created_at: string;
    updated_at: string;
    hash?: string | null;
    asset_hash?: string;
    loader_path?: string | null;
    display_name?: string | null;
    mime_type?: string | null;
    tags?: string[];
    user_metadata?: Record<string, unknown>;
    metadata?: Record<string, unknown> | null;
    preview_url?: string | null;
    preview_id?: string | null;
    job_id?: string | null;
    /** @deprecated Prefer `job_id` on ComfyUI v0.44+ */
    prompt_id?: string | null;
    last_access_time?: string | null;
    is_immutable?: boolean;
    width?: number;
    height?: number;
    [key: string]: unknown;
}
export interface AssetCreated extends Asset {
    created_new: boolean;
}
export interface ListAssetsOptions {
    /** Assets must have ALL listed tags (preferred over `include_tags` on ComfyUI v0.44+). */
    tags_all?: string[];
    /** Assets must have ANY of the listed tags. */
    tags_any?: string[];
    /** Assets must have NONE of the listed tags (preferred over `exclude_tags` on ComfyUI v0.44+). */
    tags_none?: string[];
    /** @deprecated Legacy alias of `tags_all`. */
    include_tags?: string[];
    /** @deprecated Legacy alias of `tags_none`. */
    exclude_tags?: string[];
    name_contains?: string;
    /** @deprecated Removed in ComfyUI v0.44+ (ignored when building `/api/assets` query to avoid 400 UNSUPPORTED_PARAM). */
    metadata_filter?: Record<string, unknown> | string;
    limit?: number;
    offset?: number;
    /** Opaque keyset pagination cursor (`after` parameter in ComfyUI v0.44+). */
    after?: string;
    /** @deprecated Alias of `after`. */
    cursor?: string;
    sort?: "name" | "created_at" | "updated_at" | "size" | "last_access_time" | string;
    order?: "asc" | "desc";
    include_public?: boolean;
}
export interface ListAssetsResponse {
    assets: Asset[];
    total?: number;
    has_more: boolean;
    next_cursor?: string | null;
    cursor?: string | null;
}
export interface UploadAssetOptions {
    tags?: string[];
    id?: string;
    hash?: string;
    preview_id?: string;
    name?: string;
    mime_type?: string;
    user_metadata?: Record<string, unknown> | string;
}
export interface CreateAssetFromHashOptions {
    hash: string;
    tags?: string[];
    name?: string;
    mime_type?: string;
    user_metadata?: Record<string, unknown>;
    preview_id?: string;
}
export interface AssetUpdate {
    name?: string;
    tags?: string[];
    mime_type?: string;
    preview_id?: string;
    user_metadata?: Record<string, unknown>;
}
export interface AssetUpdated {
    id: string;
    updated_at: string;
    name?: string;
    hash?: string | null;
    asset_hash?: string;
    tags?: string[];
    mime_type?: string | null;
    user_metadata?: Record<string, unknown>;
    [key: string]: unknown;
}
export interface TagsModificationResponse {
    added?: string[];
    removed?: string[];
    already_present?: string[];
    not_present?: string[];
    protected?: string[];
    total_tags: string[];
}
export interface TagInfo {
    name: string;
    count: number;
}
export interface ListTagsOptions {
    prefix?: string;
    limit?: number;
    offset?: number;
    order?: "count_desc" | "name_asc";
    include_zero?: boolean;
}
export interface ListTagsResponse {
    tags: TagInfo[];
    total: number;
    has_more: boolean;
}
export interface RefineTagsOptions {
    tags_all?: string[];
    tags_any?: string[];
    tags_none?: string[];
    include_tags?: string[];
    exclude_tags?: string[];
    name_contains?: string;
    limit?: number;
}
export interface TagHistogramResponse {
    tag_counts: Record<string, number>;
}
export interface AssetDownloadOptions {
    disposition?: "inline" | "attachment";
}
export interface AssetContentResponse {
    blob: Blob;
    contentType: string;
    filename?: string;
}
export interface SeedAssetsOptions {
    roots?: Array<"models" | "input" | "output">;
    wait?: boolean;
}
export interface SeedAssetsProgress {
    scanned: number;
    total: number;
    created: number;
    skipped: number;
}
export interface SeedAssetsResponse {
    status: "started" | "completed" | "already_running" | string;
    progress?: SeedAssetsProgress;
    errors?: unknown[];
}
export interface SeedStatusResponse {
    state: string;
    progress: SeedAssetsProgress | null;
    errors?: unknown[];
}
export interface PruneAssetsResponse {
    status: "completed" | "cancelled" | "scan_running" | string;
    marked: number;
}
/**
 * Job status constants matching ComfyUI's JobStatus
 * @since ComfyUI v0.6.0
 */
export declare enum JobStatus {
    PENDING = "pending",
    IN_PROGRESS = "in_progress",
    COMPLETED = "completed",
    FAILED = "failed",
    CANCELLED = "cancelled"
}
/**
 * Preview output from a job, enriched with node metadata
 * @since ComfyUI v0.6.0
 */
export interface JobOutputPreview {
    filename?: string;
    subfolder?: string;
    type?: string;
    format?: string;
    /** Text preview content when `mediaType === "text"` */
    content?: string;
    /** True when `content` was truncated by the server */
    truncated?: boolean;
    /** Node ID that produced this output */
    nodeId: string;
    /** Media type: 'images', 'video', 'audio', '3d', 'text', 'files', etc. */
    mediaType: string;
    [key: string]: unknown;
}
/**
 * Error information for failed jobs
 * @since ComfyUI v0.6.0
 */
export interface JobExecutionError {
    node_id?: string;
    node_type?: string;
    exception_message?: string;
    exception_type?: string;
    traceback?: string[];
    executed?: string[];
    current_inputs?: Record<string, unknown>;
    current_outputs?: Record<string, unknown> | string[];
    timestamp?: number;
}
/**
 * Workflow data included in detailed job responses
 * @since ComfyUI v0.6.0
 */
export interface JobWorkflow {
    prompt: object;
    extra_data: object;
}
/**
 * Unified job representation from the Jobs API
 * @since ComfyUI v0.6.0
 */
export interface Job {
    /** Unique job/prompt ID */
    id: string;
    /** Current job status */
    status: JobStatus | string;
    /** Queue priority (lower = higher priority) */
    priority?: number;
    /** Job creation timestamp (milliseconds) */
    create_time?: number;
    /** Execution start timestamp (milliseconds) */
    execution_start_time?: number;
    /** Execution end timestamp (milliseconds) */
    execution_end_time?: number;
    /** Error details if status is 'failed' */
    execution_error?: JobExecutionError;
    /** Number of output items */
    outputs_count?: number;
    /** Number of previewable media/text outputs */
    previewable_outputs_count?: number;
    /** Preview output for list views */
    preview_output?: JobOutputPreview;
    /** Workflow ID if available */
    workflow_id?: string;
    /** Full outputs (only in single job response with include_outputs) */
    outputs?: OutputData;
    /** Full execution status (only in single job response) */
    execution_status?: StatusData;
    /** Per-node UI execution metadata (only in single job response) */
    execution_meta?: Record<string, unknown>;
    /** Full workflow data (only in single job response) */
    workflow?: JobWorkflow;
}
/**
 * Pagination info in jobs list response
 * @since ComfyUI v0.6.0
 */
export interface JobsPagination {
    offset: number;
    limit: number | null;
    total: number;
    has_more: boolean;
}
/**
 * Response from GET /api/jobs
 * @since ComfyUI v0.6.0
 */
export interface JobsListResponse {
    jobs: Job[];
    pagination: JobsPagination;
}
/**
 * Query options for listing jobs
 * @since ComfyUI v0.6.0
 */
export interface JobsListOptions {
    /** Filter by status (can be multiple) */
    status?: JobStatus | JobStatus[];
    /** Filter by workflow ID */
    workflow_id?: string;
    /** Filter by output media type when supported by the server */
    output_type?: "image" | "video" | "audio" | string;
    /**
     * Sort field. ComfyUI core `/api/jobs` accepts `'created_at'` (default) and `'execution_duration'`.
     * Legacy aliases `'create_time'` / `'execution_time'` are automatically normalized to `'created_at'` / `'execution_duration'`.
     */
    sort_by?: "created_at" | "execution_duration" | "create_time" | "execution_time";
    /** Sort order: 'asc' or 'desc' (default) */
    sort_order?: "asc" | "desc";
    /** Maximum number of items to return */
    limit?: number;
    /** Number of items to skip */
    offset?: number;
}
export type DetailedJobStatus = "waiting_to_dispatch" | "pending" | "in_progress" | "completed" | "error" | "failed" | "cancelled";
export interface JobStatusResponse {
    id: string;
    status: DetailedJobStatus | string;
    created_at?: string;
    updated_at?: string;
    last_state_update?: string;
    assigned_inference?: string | null;
    error_message?: string | null;
    [key: string]: unknown;
}
export interface QueueManageResponse {
    cancelled?: boolean;
    deleted?: string[];
    cleared?: boolean;
    [key: string]: unknown;
}
//# sourceMappingURL=api.d.ts.map