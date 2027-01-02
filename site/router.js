/**
 * Hash route parsing and navigation listener for the SPA.
 */

const PROBLEM_HASH_RE = /^#\/(\d+)(?:\?(.*))?$/;
const ALGO_INDEX_RE = /^#\/algo\/?$/;
const ALGO_DETAIL_RE = /^#\/algo\/([a-z0-9-]+)\/?$/;

export function isProblemHash(hash) {
    return PROBLEM_HASH_RE.test(hash || "");
}

export function isAlgoHash(hash) {
    const h = hash || "";
    return ALGO_INDEX_RE.test(h) || ALGO_DETAIL_RE.test(h);
}

export function parseRoute(hash) {
    const normalized = hash || "#/";
    const match = normalized.match(PROBLEM_HASH_RE);
    if (match) {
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

    if (ALGO_INDEX_RE.test(normalized)) {
        return { type: "algo-index" };
    }

    const algoMatch = normalized.match(ALGO_DETAIL_RE);
    if (algoMatch) {
        return { type: "algo", slug: algoMatch[1] };
    }

    return { type: "overview" };
}

export function initRouter({ onBeforeRoute, onProblem, onOverview, onAlgoIndex, onAlgo }) {
    const handleRoute = () => {
        const route = parseRoute(window.location.hash);
        onBeforeRoute?.(route);
        if (route.type === "problem") {
            onProblem(route.id, route.initialPlayerState);
        } else if (route.type === "algo-index") {
            onAlgoIndex?.();
        } else if (route.type === "algo") {
            onAlgo?.(route.slug);
        } else {
            onOverview();
        }
    };

    window.addEventListener("hashchange", handleRoute);
    handleRoute();
    return handleRoute;
}
