/**
 * Guide-only registry for lazy-loaded parametric exercise modules.
 * Intentionally decoupled from site/algorithms.json and site/algo_manifest.js
 * so problem-page modules do not depend on exercise metadata.
 */

export const EXERCISE_SLUGS = new Set([
    "0-1-knapsack",
    "amortized-analysis",
    "binary-search",
    "edmondskarp-algorithm",
    "euclidean-algorithm",
    "prefix-sum",
    "spraguegrundy-theorem",
    "time-and-space-complexity",
    "topological-sort",
]);

export function hasExercises(slug) {
    return EXERCISE_SLUGS.has(String(slug ?? "").trim());
}

/**
 * Dynamically import and validate an exercise module for a canonical guide slug.
 * @param {string} slug
 * @returns {Promise<{ slug: string, title: string, generators: Array<{ id: string, label: string, generate: Function }> }>}
 */
export async function loadExercises(slug) {
    const cleanSlug = String(slug ?? "").trim();
    if (!/^[a-z0-9-]+$/.test(cleanSlug) || !EXERCISE_SLUGS.has(cleanSlug)) {
        throw new Error(`No dynamic exercises available for "${cleanSlug}".`);
    }

    const versionQuery = new URL(import.meta.url).search;
    const mod = await import(`./${cleanSlug}.js${versionQuery}`);
    const spec = mod?.default;
    if (!spec || typeof spec !== "object") {
        throw new Error(`Exercise module ${cleanSlug}.js must export a default object.`);
    }
    if (spec.slug !== cleanSlug) {
        throw new Error(`Exercise module ${cleanSlug}.js slug mismatch: got "${spec.slug}".`);
    }
    if (typeof spec.title !== "string" || !spec.title.trim()) {
        throw new Error(`Exercise module ${cleanSlug}.js must define a non-empty title.`);
    }
    if (!Array.isArray(spec.generators) || spec.generators.length === 0) {
        throw new Error(`Exercise module ${cleanSlug}.js must export at least one generator.`);
    }
    const seenIds = new Set();
    for (const gen of spec.generators) {
        if (!gen || typeof gen !== "object") {
            throw new Error(`Exercise module ${cleanSlug}.js contains an invalid generator entry.`);
        }
        if (typeof gen.id !== "string" || !/^[a-z0-9-]+$/.test(gen.id)) {
            throw new Error(`Exercise module ${cleanSlug}.js has invalid generator id: "${gen.id}".`);
        }
        if (seenIds.has(gen.id)) {
            throw new Error(`Exercise module ${cleanSlug}.js has duplicate generator id: "${gen.id}".`);
        }
        seenIds.add(gen.id);
        if (typeof gen.label !== "string" || !gen.label.trim()) {
            throw new Error(`Exercise module ${cleanSlug}.js generator "${gen.id}" missing label.`);
        }
        if (typeof gen.generate !== "function") {
            throw new Error(`Exercise module ${cleanSlug}.js generator "${gen.id}" missing generate(rng).`);
        }
    }
    return spec;
}
