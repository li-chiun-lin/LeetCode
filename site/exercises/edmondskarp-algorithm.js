import { randInt, formatArray, parseIntInput } from "./helpers.js?v=65012c739a";

function integerInput(expected) {
    return {
        placeholder: "Integer",
        hint: "Enter a single whole number.",
        check(raw) {
            const value = parseIntInput(raw);
            if (value === null) return { status: "invalid", message: "Enter an integer." };
            return value === expected
                ? { status: "correct", message: "Correct!" }
                : { status: "incorrect", message: "Check your calculation." };
        },
    };
}

function network(rng) {
    const n = randInt(rng, 4, 5);
    const sink = n - 1;
    const matrix = Array.from({ length: n }, () => Array(n).fill(0));
    const reachable = rng() < 0.85;
    function connect(u, v) {
        matrix[u][v] = randInt(rng, 1, 6);
    }
    connect(0, 1);
    connect(0, 2);
    if (reachable) {
        const branch = randInt(rng, 1, 2);
        connect(branch, sink);
        if (rng() < 0.6) connect(3 - branch, sink);
    }
    if (rng() < 0.5) connect(1, 2);
    if (n === 5) {
        connect(2, 3);
        if (reachable && rng() < 0.5) connect(3, sink);
    }
    for (let u = 1; u < sink; ++u) {
        for (let v = 1; v < sink; ++v) {
            if (u !== v && !matrix[u][v] && rng() < 0.25) connect(u, v);
        }
    }
    const edges = [];
    matrix.forEach((row, u) => row.forEach((c, v) => {
        if (c) edges.push(`${u} → ${v} (${c})`);
    }));
    const promptBlocks = [
        { type: "text", text: `Source 0, sink ${sink}. Scan neighbors from 0 through ${sink} in BFS. Directed edges (capacity): ${edges.join(", ")}.` },
        { type: "table", caption: "Outgoing capacities by row", headers: ["From / To", ...matrix.map((_, i) => i)],
            rows: matrix.map((row, u) => [u, ...row]) },
    ];
    return { n, sink, matrix, promptBlocks };
}

function bfs(residual) {
    const sink = residual.length - 1;
    const parent = Array(residual.length).fill(-1);
    parent[0] = 0;
    const queue = [0];
    const waves = [];
    for (let i = 0; i < queue.length; ++i) {
        const u = queue[i];
        const discovered = [];
        for (let v = 0; v <= sink; ++v) {
            if (parent[v] === -1 && residual[u][v] > 0) {
                parent[v] = u;
                queue.push(v);
                discovered.push(v);
            }
        }
        waves.push([u, discovered.join(", ") || "None"]);
    }
    const path = [];
    if (parent[sink] !== -1) {
        for (let v = sink; v !== 0; v = parent[v]) path.unshift(v);
        path.unshift(0);
    }
    const spare = path.slice(1).map((v, i) => residual[path[i]][v]);
    return { path, spare, bottleneck: spare.length ? Math.min(...spare) : 0, waves, queue };
}

function first(rng) {
    const { n, matrix, promptBlocks } = network(rng);
    promptBlocks.push({ type: "text", text: "What is the bottleneck of the first BFS augmenting path? Enter 0 if the sink is unreachable." });
    const { path: firstPath, spare, bottleneck: expected, waves } = bfs(matrix);
    return {
        promptBlocks,
        input: integerInput(expected),
        answerSummary: String(expected),
        explanationBlocks: [
            { type: "table", caption: "First discoveries in queue order", headers: ["Parent scanned", "New children"], rows: waves },
            { type: "text", text: expected
                ? `Follow first parents back from the sink. The path ${firstPath.join(" → ")} has spare capacities ${formatArray(spare)}, with minimum ${expected}.`
                : "The sink has no parent, so there is no augmenting path. Enter 0." },
        ],
        meta: { kind: "first-augmenting-bottleneck", n, matrix, firstPath, expected },
    };
}

function maximum(rng) {
    const { n, sink, matrix, promptBlocks } = network(rng);
    promptBlocks.push({ type: "text", text: `What is the maximum flow from 0 to ${sink}?` });
    const residual = matrix.map(row => row.slice());
    const augmentations = [];
    let expected = 0;
    let minCutS;
    while (true) {
        const { path, spare, bottleneck, queue } = bfs(residual);
        if (!path.length) {
            minCutS = queue.sort((a, b) => a - b);
            break;
        }
        const reverse = [];
        for (let i = 1; i < path.length; ++i) {
            const u = path[i - 1], v = path[i];
            if (residual[u][v] > matrix[u][v]) reverse.push(`${u} → ${v}`);
            residual[u][v] -= bottleneck;
            residual[v][u] += bottleneck;
        }
        expected += bottleneck;
        augmentations.push({ path, spare, bottleneck, total: expected, reverse });
    }
    const crossing = [];
    for (const u of minCutS) {
        matrix[u].forEach((c, v) => {
            if (c && !minCutS.includes(v)) crossing.push(c);
        });
    }
    const explanationBlocks = augmentations.length ? [
        { type: "text", text: "Each BFS finds a shortest residual path. Send its minimum spare capacity, subtracting forward and adding backward." },
        { type: "table", headers: ["Path", "Spare capacities", "Added", "Total", "Reverse steps"],
            rows: augmentations.map(a => [a.path.join(" → "), a.spare.join(", "), a.bottleneck, a.total, a.reverse.join(", ") || "None"]) },
    ] : [{ type: "text", text: "The first BFS cannot reach the sink. No flow can be sent." }];
    explanationBlocks.push({ type: "text", text: `Final residual BFS reaches S = {${minCutS.join(", ")}}. Original capacities leaving S sum to ${crossing.join(" + ") || "0"} = ${expected}. This cut bounds the flow and matches the delivered total, so it is a minimum cut.` });
    return {
        promptBlocks,
        input: integerInput(expected),
        answerSummary: String(expected),
        explanationBlocks,
        meta: { kind: "max-flow-value", n, matrix, expected, augmentations, minCutS },
    };
}

export default {
    slug: "edmondskarp-algorithm",
    title: "Edmonds–Karp Algorithm",
    generators: [
        { id: "max-flow-value", label: "Maximum flow", generate: maximum },
        { id: "first-augmenting-bottleneck", label: "First BFS bottleneck", generate: first },
    ],
};
