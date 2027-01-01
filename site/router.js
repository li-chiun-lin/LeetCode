/**
 * Hash route parsing and navigation listener for the SPA.
 */

const PROBLEM_HASH_RE = /^#\/(\d+)(?:\?(.*))?$/;

export function isProblemHash(hash) {
    return PROBLEM_HASH_RE.test(hash || "");
}

export function parseRoute(hash) {
    const normalized = hash || "#/";
    const match = normalized.match(PROBLEM_HASH_RE);
    if (!match) {
        return { type: "overview" };
    }

    let initialPlayerState = null;
    if (match[2]) {
        const params = new URLSearchParams(match[2]);
        const parseNonNegInt = (key) => {
            const raw = params.get(key);
            if (raw === null || !/^\d+$/.test(raw)) return null;
            return Number(raw);
        };
        initialPlayerState = {
            approach: parseNonNegInt("approach"),
            preset: parseNonNegInt("preset"),
            step: parseNonNegInt("step"),
            inputsJson: params.get("in"),
        };
    }

    return {
        type: "problem",
        id: Number(match[1]),
        initialPlayerState,
    };
}

export function initRouter({ onBeforeRoute, onProblem, onOverview }) {
    const handleRoute = () => {
        onBeforeRoute?.();
        const route = parseRoute(window.location.hash);
        if (route.type === "problem") {
            onProblem(route.id, route.initialPlayerState);
        } else {
            onOverview();
        }
    };

    window.addEventListener("hashchange", handleRoute);
    handleRoute();
    return handleRoute;
}
