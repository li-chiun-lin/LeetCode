/**
 * Algorithm guide manifest loader (4-state lifecycle with in-flight deduplication),
 * alias/label resolution, solved-only related problem lookup, and deterministic DAG tree building.
 */

import { state, updateTopbarPill } from "./state.js?v=02cfe96363";

export const ALGO_MANIFEST_URL = "site/algorithms.json?v=c015cc1f99";

const DIFF_SORT_RANK = { Easy: 0, Medium: 1, Hard: 2, Unknown: 3 };
let inflightPromise = null;

function hydrateAlgoManifest(payload) {
    if (!payload || typeof payload !== "object" || payload.v !== 1 || !Array.isArray(payload.nodes)) {
        throw new Error(`Unsupported algorithm manifest schema: ${payload?.v}`);
    }
    const nodesBySlug = new Map();
    const childrenBySlug = new Map();
    for (const node of payload.nodes) {
        nodesBySlug.set(node.slug, node);
        childrenBySlug.set(node.slug, Array.isArray(node.children) ? [...node.children] : []);
    }
    const tagLabelToSlug = new Map(Object.entries(payload.tagLabelToSlug || {}));
    const slugToCanonical = new Map(Object.entries(payload.slugToCanonical || {}));

    state.algo.manifest = payload;
    state.algo.nodesBySlug = nodesBySlug;
    state.algo.tagLabelToSlug = tagLabelToSlug;
    state.algo.slugToCanonical = slugToCanonical;
    state.algo.childrenBySlug = childrenBySlug;
    state.algo.status = "ready";
    state.algo.error = null;
}

export async function loadAlgoManifest({ url = ALGO_MANIFEST_URL, retry = false } = {}) {
    if (state.algo.status === "ready" && !retry) {
        return state.algo.manifest;
    }
    if (inflightPromise) {
        return inflightPromise;
    }
    state.algo.status = "loading";
    state.algo.error = null;
    updateTopbarPill();

    inflightPromise = (async () => {
        try {
            const fetchUrl = retry ? `${url}${url.includes("?") ? "&" : "?"}retry=${Date.now()}` : url;
            const resp = await fetch(fetchUrl);
            if (!resp.ok) {
                throw new Error(`HTTP ${resp.status} loading ${url}`);
            }
            const payload = await resp.json();
            hydrateAlgoManifest(payload);
            return payload;
        } catch (err) {
            state.algo.status = "failed";
            state.algo.error = err instanceof Error ? err.message : String(err);
            throw err;
        } finally {
            inflightPromise = null;
            updateTopbarPill();
        }
    })();

    return inflightPromise;
}

export function resolveCanonicalSlug(tagLabelOrSlug) {
    if (!tagLabelOrSlug || state.algo.status !== "ready") return null;
    if (state.algo.tagLabelToSlug.has(tagLabelOrSlug)) {
        return state.algo.tagLabelToSlug.get(tagLabelOrSlug);
    }
    if (state.algo.slugToCanonical.has(tagLabelOrSlug)) {
        return state.algo.slugToCanonical.get(tagLabelOrSlug);
    }
    return null;
}

export function getRelatedProblemsForNode(node, problems) {
    if (!node || !Array.isArray(node.tags) || !Array.isArray(problems)) return [];
    const tagSet = new Set(node.tags);
    const seen = new Set();
    const matched = [];
    for (const p of problems) {
        if (!p.solved || seen.has(p.id)) continue;
        if (Array.isArray(p.tags) && p.tags.some((t) => tagSet.has(t))) {
            seen.add(p.id);
            matched.push(p);
        }
    }
    matched.sort((a, b) => {
        const dr = (DIFF_SORT_RANK[a.diff] ?? 3) - (DIFF_SORT_RANK[b.diff] ?? 3);
        if (dr !== 0) return dr;
        const vr = (a.demo ? 0 : 1) - (b.demo ? 0 : 1);
        if (vr !== 0) return vr;
        return a.id - b.id;
    });
    return matched;
}

export function countSolvedProblemsForNode(node, problems) {
    return getRelatedProblemsForNode(node, problems).length;
}

/**
 * Check whether a node matches the current algorithm hub/sidebar filters.
 */
export function nodeMatchesAlgoFilters(node, filters, nodesBySlug) {
    if (filters.writtenOnly && !node.authored) return false;
    if (filters.level && filters.level !== "all" && node.level !== filters.level) return false;
    const q = (filters.query || "").trim().toLowerCase();
    if (q) {
        const aliasText = (node.aliases || []).join(" ");
        const relNames = [...(node.parents || []), ...(node.appliesTo || []), ...(node.learnFirst || [])]
            .map((s) => nodesBySlug.get(s)?.title || "")
            .join(" ");
        const hay = `${node.title} ${node.slug} ${aliasText} ${node.summary} ${relNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
    }
    return true;
}

/**
 * Build a deterministic single-display-parent forest for one family shelf.
 * Multi-parent nodes attach to their first same-family parent (sorted canonically),
 * with any extra same-family or cross-family parents returned in `extraParents`
 * and `crossParents` for cross-badge rendering.
 */
export function buildFamilyTree(familyId, algoState, { applyFilters = true } = {}) {
    const allNodes = algoState.manifest?.nodes || [];
    const nodesBySlug = algoState.nodesBySlug;
    const filters = algoState.filters || { query: "", level: "all", writtenOnly: false };

    const famNodes = allNodes.filter((n) => n.family === familyId);
    const famSlugSet = new Set(famNodes.map((n) => n.slug));

    const matchSet = new Set();
    for (const node of famNodes) {
        if (!applyFilters || nodeMatchesAlgoFilters(node, filters, nodesBySlug)) {
            matchSet.add(node.slug);
        }
    }

    // Choose one deterministic display parent inside this family.
    const displayParent = new Map();
    const childMap = new Map(famNodes.map((n) => [n.slug, []]));
    const extraParentsMap = new Map();
    const crossParentsMap = new Map();

    for (const node of famNodes) {
        const sameFamParents = (node.parents || []).filter((p) => famSlugSet.has(p)).sort();
        const crossParents = (node.parents || []).filter((p) => !famSlugSet.has(p)).sort();
        crossParentsMap.set(node.slug, crossParents);
        if (sameFamParents.length > 0) {
            displayParent.set(node.slug, sameFamParents[0]);
            childMap.get(sameFamParents[0])?.push(node.slug);
            extraParentsMap.set(node.slug, sameFamParents.slice(1));
        } else {
            displayParent.set(node.slug, null);
            extraParentsMap.set(node.slug, []);
        }
    }

    const levelRank = { beginner: 0, intermediate: 1, advanced: 2 };
    const sortSlugs = (slugs) =>
        [...slugs].sort((a, b) => {
            const na = nodesBySlug.get(a);
            const nb = nodesBySlug.get(b);
            if (!na || !nb) return a.localeCompare(b);
            if (na.authored !== nb.authored) return na.authored ? -1 : 1;
            const lr = (levelRank[na.level] ?? 9) - (levelRank[nb.level] ?? 9);
            if (lr !== 0) return lr;
            return na.title.localeCompare(nb.title);
        });

    // When filtering, keep a node if it matches OR has a matching descendant (marking contextOnly).
    const includeMemo = new Map();
    const shouldInclude = (slug) => {
        if (includeMemo.has(slug)) return includeMemo.get(slug);
        includeMemo.set(slug, false); // cycle-safe guard
        let keep = matchSet.has(slug);
        for (const ch of childMap.get(slug) || []) {
            if (shouldInclude(ch)) keep = true;
        }
        includeMemo.set(slug, keep);
        return keep;
    };

    const buildEntry = (slug) => {
        const node = nodesBySlug.get(slug);
        const children = sortSlugs((childMap.get(slug) || []).filter(shouldInclude)).map(buildEntry);
        return {
            node,
            matched: matchSet.has(slug),
            contextOnly: !matchSet.has(slug) && children.length > 0,
            extraParents: (extraParentsMap.get(slug) || []).map((s) => nodesBySlug.get(s)).filter(Boolean),
            crossParents: (crossParentsMap.get(slug) || []).map((s) => nodesBySlug.get(s)).filter(Boolean),
            children,
        };
    };

    const roots = sortSlugs(
        famNodes.filter((n) => displayParent.get(n.slug) === null && shouldInclude(n.slug)).map((n) => n.slug)
    ).map(buildEntry);

    return {
        roots,
        matchCount: matchSet.size,
        totalInFamily: famNodes.length,
    };
}
