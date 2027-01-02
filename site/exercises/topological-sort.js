import { randInt, shuffle, formatArray, normalizeToken, parseIntListInput } from "./helpers.js?v=65012c739a";

function graph(rng, readyOnly) {
    const n = randInt(rng, 4, 6);
    const vertices = Array.from({ length: n }, (_, i) => i);
    const order = shuffle(rng, vertices);
    const edges = [];
    if (rng() < 0.25) {
        // A chain followed by a back edge leaves a cycle after the prefix.
        const prefix = readyOnly ? 0 : randInt(rng, 1, n - 2);
        for (let i = 1; i < n; ++i) edges.push([order[i - 1], order[i]]);
        edges.push([order[n - 1], order[prefix]]);
    } else {
        const candidates = order.flatMap((u, i) => order.slice(i + 1).map(v => [u, v]));
        edges.push(...shuffle(rng, candidates).slice(0, randInt(rng, n, n + 2)));
    }
    const degree = vertices.map(() => 0);
    const adj = vertices.map(() => []);
    for (const [u, v] of edges) {
        ++degree[v];
        adj[u].push(v);
    }
    const ready = vertices.filter(v => degree[v] === 0);
    const prompt = { type: "text", text: `Vertices are 0 through ${n - 1}. Each edge (u, v) requires u before v. Edges: ${edges.map(([u, v]) => `(${u}, ${v})`).join(", ")}.` };
    return { n, vertices, edges, degree, adj, ready, prompt };
}

function listInput(keyword, keywordRequired, accepts) {
    return {
        placeholder: `Vertices or ${keyword}`,
        hint: "Separate vertex numbers with spaces or commas.",
        check(raw) {
            const special = normalizeToken(raw).toLowerCase() === keyword;
            const values = special ? null : parseIntListInput(raw);
            if (!special && !values?.length) {
                return { status: "invalid", message: `Enter vertex numbers or ${keyword}.` };
            }
            return (special ? keywordRequired : !keywordRequired && accepts(values))
                ? { status: "correct", message: "Correct!" }
                : { status: "incorrect", message: "Check the incoming edges and required vertices." };
        },
    };
}

function orderOrCycle(rng) {
    const { n, vertices, edges, degree, adj, ready, prompt } = graph(rng, false);
    const sampleOrder = [];
    const rows = [["Start", formatArray(degree), formatArray(ready)]];
    while (ready.length) {
        const u = ready.shift();
        sampleOrder.push(u);
        for (const v of adj[u]) {
            if (--degree[v] === 0) ready.push(v);
        }
        rows.push([u, formatArray(degree), formatArray(ready)]);
    }
    const hasCycle = sampleOrder.length < n;
    const stuck = vertices.filter(v => degree[v] > 0);
    return {
        promptBlocks: [prompt, { type: "text", text: "Give any topological order of all vertices, or enter cycle if no order exists." }],
        input: listInput("cycle", hasCycle, values => {
            if (values.length !== n || new Set(values).size !== n || values.some(v => v < 0 || v >= n)) return false;
            return edges.every(([u, v]) => values.indexOf(u) < values.indexOf(v));
        }),
        answerSummary: hasCycle ? "cycle" : sampleOrder.join(" "),
        explanationBlocks: [
            { type: "text", text: "Kahn's algorithm removes the front vertex and enqueues neighbors as their indegrees reach zero." },
            { type: "table", headers: ["Removed", "Remaining indegrees", "Queue"], rows },
            { type: "text", text: hasCycle
                ? `Only ${sampleOrder.length} of ${n} vertices were removed. The queue is empty with ${formatArray(stuck)} stuck, proving a cycle.`
                : `All ${n} vertices were removed. One valid order is ${sampleOrder.join(" ")}.` },
        ],
        meta: { kind: "valid-order-or-cycle", n, edges, hasCycle, sampleOrder },
    };
}

function initialReady(rng) {
    const { n, edges, degree, ready: expected, prompt } = graph(rng, true);
    const answerSummary = expected.join(" ") || "none";
    return {
        promptBlocks: [prompt, { type: "text", text: "List all vertices of initial indegree zero in ascending order, or enter none if there are no such vertices." }],
        input: listInput("none", !expected.length, values =>
            values.length === expected.length && values.every((v, i) => v === expected[i])),
        answerSummary,
        explanationBlocks: [{ type: "text", text: `Count each incoming arrow at its destination. In vertex order the indegrees are ${formatArray(degree)}. Initially ready: ${answerSummary}.` }],
        meta: { kind: "initial-ready-vertices", n, edges, expected },
    };
}

export default {
    slug: "topological-sort",
    title: "Topological Sort",
    generators: [
        { id: "valid-order-or-cycle", label: "Order or cycle", generate: orderOrCycle },
        { id: "initial-ready-vertices", label: "Initial ready queue", generate: initialReady },
    ],
};
