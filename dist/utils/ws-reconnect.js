import { WebSocket } from "ws";
export function runWebSocketReconnect(api, factory, opts = {}) {
    const { maxAttempts = 10, baseDelayMs = 1000, maxDelayMs = 15000, strategy = "exponential", customDelayFn, jitterPercent = 30, triggerEvents, scheduler = setTimeout } = opts;
    if (triggerEvents) {
        api.dispatchEvent(new CustomEvent("disconnected"));
        api.dispatchEvent(new CustomEvent("reconnecting"));
    }
    let attempt = 0;
    let aborted = false;
    let pendingTimer = null;
    const computeDelay = () => {
        if (strategy === "custom" && customDelayFn) {
            return Math.max(0, customDelayFn(attempt, { baseDelayMs, maxDelayMs }));
        }
        let raw;
        if (strategy === "linear") {
            raw = Math.min(baseDelayMs * attempt, maxDelayMs);
        }
        else { // exponential
            raw = Math.min(baseDelayMs * Math.pow(2, attempt - 1), maxDelayMs);
        }
        if (jitterPercent > 0) {
            const jitter = raw * (jitterPercent / 100) * (Math.random() - 0.5);
            raw = raw + jitter;
        }
        return Math.max(0, raw);
    };
    const tryReconnect = () => {
        if (aborted)
            return;
        attempt++;
        api.dispatchEvent(new CustomEvent("log", { detail: { fnName: "ws-reconnect", message: `Attempt #${attempt}` } }));
        // Discard any existing socket without running its close handler, which would otherwise
        // start a second reconnect loop and tear down the socket this attempt is about to create.
        api.releaseSocket();
        try {
            factory();
        }
        catch (err) {
            api.dispatchEvent(new CustomEvent("log", { detail: { fnName: "ws-reconnect", message: "Factory error", data: err } }));
        }
        if (!aborted && attempt <= maxAttempts) {
            const delay = computeDelay();
            pendingTimer = scheduler(() => {
                pendingTimer = null;
                if (aborted)
                    return;
                const s = api.socket;
                if (s && s.readyState === WebSocket.OPEN) {
                    api.dispatchEvent(new CustomEvent("log", { detail: { fnName: "ws-reconnect", message: "Reconnection successful" } }));
                    return;
                }
                if (attempt < maxAttempts) {
                    tryReconnect();
                }
                else {
                    api.releaseSocket();
                    if (!aborted) {
                        api.dispatchEvent(new CustomEvent("reconnection_failed"));
                    }
                }
            }, delay);
        }
        else if (!aborted) {
            api.releaseSocket();
            api.dispatchEvent(new CustomEvent("reconnection_failed"));
        }
    };
    tryReconnect();
    return {
        abort() {
            if (aborted)
                return;
            aborted = true;
            if (pendingTimer !== null) {
                try {
                    clearTimeout(pendingTimer);
                }
                catch { }
                pendingTimer = null;
            }
            api.dispatchEvent(new CustomEvent("log", { detail: { fnName: "ws-reconnect", message: "Reconnection aborted" } }));
        },
        attempts() { return attempt; }
    };
}
//# sourceMappingURL=ws-reconnect.js.map