export var OSType;
(function (OSType) {
    /**
     * Unix-like operating systems (legacy os.name)
     */
    OSType["POSIX"] = "posix";
    /**
     * Windows operating systems (legacy os.name)
     */
    OSType["NT"] = "nt";
    /**
     * Java virtual machine
     */
    OSType["JAVA"] = "java";
    /**
     * Linux platform (sys.platform)
     */
    OSType["LINUX"] = "linux";
    /**
     * Windows platform (sys.platform)
     */
    OSType["WIN32"] = "win32";
    /**
     * macOS platform (sys.platform)
     */
    OSType["DARWIN"] = "darwin";
})(OSType || (OSType = {}));
// ============================================================================
// Jobs API Types (ComfyUI v0.6.0+)
// ============================================================================
/**
 * Job status constants matching ComfyUI's JobStatus
 * @since ComfyUI v0.6.0
 */
export var JobStatus;
(function (JobStatus) {
    JobStatus["PENDING"] = "pending";
    JobStatus["IN_PROGRESS"] = "in_progress";
    JobStatus["COMPLETED"] = "completed";
    JobStatus["FAILED"] = "failed";
    JobStatus["CANCELLED"] = "cancelled";
})(JobStatus || (JobStatus = {}));
//# sourceMappingURL=api.js.map