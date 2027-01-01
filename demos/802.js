import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "802. Find Eventual Safe States";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ graph }) {
    const edges = JSON.parse(graph);
    if (!Array.isArray(edges) || !edges.every(row => Array.isArray(row) &&
        row.every(v => Number.isInteger(v) && v >= 0 && v < edges.length)))
        throw Error("Use an adjacency list with valid node indices.");
    const show = playback(), reverse = edges.map(() => []), degree = [], queue = [], safe = [];
    let head = 0, current = -1;
    edges.forEach((row, u) => {
        for (const v of row) reverse[v].push(u);
        degree.push(row.length);
        if (!row.length) queue.push(u);
    });
    function rows() {
        const start = Math.max(0, Math.min(current - 3, edges.length - 7));
        const nodes = degree.slice(start, start + 7).map((_, i) => start + i);
        const colors = nodes.map(v => v === current ? "brass" : degree[v] === 0 ? "teal" : "neutral");
        return [
            ["Node", nodes, colors],
            ["Out-degree", nodes.map(v => degree[v]), colors],
            ["Parents", [(reverse[current] ?? []).join("  ") || "∅"], ["brass"]],
            ["Queue", [queue.slice(head, head + 12).join("  ") || "∅"], ["teal"]],
            ["Safe", [safe.join("  ") || "∅"], ["emerald"]]
        ];
    }
    show("TERMINALS", "Queue every node with zero outgoing edges.", rows);
    while (head < queue.length) {
        current = queue[head++];
        safe.push(current);
        for (const parent of reverse[current]) {
            if (--degree[parent] === 0) queue.push(parent);
        }
        show("REMOVE " + current, "Reduce each parent’s degree and queue new zeros.", rows);
    }
    current = -1;
    safe.sort((a, b) => a - b);
    return show("SORTED", "Safe nodes in ascending order · " + safe.length, rows, safe);
}

export default {
    id: 802, title, stageOnly: true,
    subtitle: "Remove terminal nodes and reduce the remaining out-degree of each predecessor.",
    fields: [
        { key: "graph", type: "text", label: "Adjacency list (JSON)", placeholder: "[[1,2],[2,3],[5],[0],[5],[],[]]" }
    ],
    presets: [
        { name: "Cycle and exits", input: {"graph":"[[1,2],[2,3],[5],[0],[5],[],[]]"} },
        { name: "Chain", input: {"graph":"[[1],[2],[]]"} },
        { name: "No exit", input: {"graph":"[[1],[0],[2]]"} }
    ],
    randomInput() {
        const nodes = [0, 1, 2, 3, 4, 5];
        return { graph: JSON.stringify(nodes.map(i => i === 5 ? [] : nodes.filter(() => !roll(4)))) };
    },
    code: `class Solution\x20
{
public:
    vector<int> eventualSafeNodes(vector<vector<int>>& graph)\x20
    {
        int n = graph.size(); // Number of nodes in the graph
        vector<vector<int>> reversedGraph(n); // Reversed graph representation
        vector<int> outDegree(n); // Out-degree of each node
        queue<int> safeNodesQueue; // Queue for nodes with zero out-degree
        vector<int> safeNodes; // Resultant list of safe nodes

        // Build the reversed graph and calculate out-degrees
        for (int u = 0; u < n; ++u)\x20
        {
            for (int v : graph[u])\x20
            {
                reversedGraph[v].push_back(u); // Reverse the edge
            }
            outDegree[u] = graph[u].size(); // Count outgoing edges

            // If a node has no outgoing edges, it is initially safe
            if (outDegree[u] == 0)\x20
            {
                safeNodesQueue.push(u);
            }
        }

        // Topological sorting to find all safe nodes
        while (!safeNodesQueue.empty())\x20
        {
            int current = safeNodesQueue.front();
            safeNodesQueue.pop();
            safeNodes.push_back(current);

            // Reduce the out-degree of connected nodes in the reversed graph
            for (int neighbor : reversedGraph[current])\x20
            {
                if (--outDegree[neighbor] == 0)\x20
                {
                    safeNodesQueue.push(neighbor);
                }
            }
        }

        // Sort the safe nodes in ascending order
        sort(safeNodes.begin(), safeNodes.end());

        return safeNodes;
    }
};`.split("\n"),
    trace
};
