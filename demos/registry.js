/**
 * Load and validate an interactive demo module for a LeetCode problem ID.
 * @param {number|string} id
 * @returns {Promise<object>}
 */
export async function loadDemo(id) {
    const cleanId = String(id).trim();
    if (!/^\d+$/.test(cleanId)) {
        throw new Error(`Invalid problem ID: ${id}`);
    }

    const versionQuery = new URL(import.meta.url).search;
    const mod = await import(`./${cleanId}.js${versionQuery}`);
    const demo = mod?.default;
    if (!demo || typeof demo !== "object") {
        throw new Error(`Visualization module ${cleanId}.js must export a default object.`);
    }
    const hasSingleTrace = typeof demo.trace === "function";
    const hasApproaches =
        Array.isArray(demo.approaches) &&
        demo.approaches.length > 0 &&
        demo.approaches.every((a) => a && typeof a.trace === "function");

    if (!hasSingleTrace && !hasApproaches) {
        throw new Error(`Visualization ${cleanId} must provide trace(input) or a non-empty approaches array.`);
    }
    if (hasApproaches) {
        demo.approaches.forEach((a, idx) => {
            if (!Array.isArray(a.presets ?? demo.presets)) {
                throw new Error(`Visualization ${cleanId} approach ${idx + 1} is missing a presets array.`);
            }
            if (!Array.isArray(a.fields ?? demo.fields)) {
                throw new Error(`Visualization ${cleanId} approach ${idx + 1} is missing a fields array.`);
            }
        });
    } else {
        if (!Array.isArray(demo.presets)) {
            throw new Error(`Visualization ${cleanId} is missing a presets array.`);
        }
        if (!Array.isArray(demo.fields)) {
            throw new Error(`Visualization ${cleanId} is missing a fields array.`);
        }
    }
    return demo;
}
