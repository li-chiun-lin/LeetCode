import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1462. Course Schedule IV";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ numCourses: n, prerequisites, queries }) {
    if (!Number.isInteger(n) || n < 1 || n > 100) throw Error("Choose 1–100 courses.");
    function pairs(raw) {
        const list = typeof raw === "string" ? JSON.parse(raw) : raw;
        if (!Array.isArray(list) || list.some(p => !Array.isArray(p) || p.length !== 2 ||
            p.some(x => !Number.isInteger(x) || x < 0 || x >= n))) throw Error("Use pairs of valid course numbers.");
        return list;
    }
    const show = playback("Course reachability"), result = [];
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of pairs(prerequisites)) adj[a].push(b);
    const reach = adj.map(() => Array(n).fill(false));
    let source = 0, dest = 0, queue = [], head = 0;
    function build() {
        const first = Math.max(0, dest - 6), top = Math.max(0, source - 5);
        const cols = adj.slice(first, first + 7).map((_, i) => first + i);
        return [
            ["To", cols, cols.map(c => c === dest ? "brass" : "indigo")],
            ...reach.slice(top, top + 6).map((row, i) => ["From " + (top + i),
                cols.map(c => row[c] ? "✓" : "·"),
                cols.map(c => top + i === source && c === dest ? "brass" : row[c] ? "teal" : "neutral")]),
            ["Outgoing", adj[dest].slice(0, 8), "indigo"],
            ["Queue", queue.slice(head, head + 8), ["brass"]],
            ["Answers", result.slice(-8), result.slice(-8).map(v => v ? "emerald" : "crimson")]
        ];
    }
    for (source = 0; source < n; source++) {
        queue = [source];
        head = 0;
        while (head < queue.length) {
            dest = queue[head++];
            if (reach[source][dest]) {
                show("SKIP", "Already visited course " + dest, build);
                continue;
            }
            reach[source][dest] = true;
            queue.push(...adj[dest]);
            show("VISIT", source + " reaches " + dest + ". Enqueue its neighbors.", build);
        }
    }
    source = dest = 0;
    for ([source, dest] of pairs(queries)) {
        result.push(reach[source][dest]);
        show("QUERY", source + " → " + dest + " returns " + result.at(-1), build);
    }
    return show("COMPLETE", result.length + " queries answered in order.", build, result);
}

export default {
    id: 1462, title, stageOnly: true,
    subtitle: "Search from every course with a queue, then look up each ordered query.",
    fields: [
        {"key":"numCourses","type":"number","label":"Number of courses","placeholder":"4"},
        {"key":"prerequisites","type":"text","label":"Directed edges (JSON)","placeholder":"[[0,1],[0,2],[1,3],[2,3]]"},
        {"key":"queries","type":"text","label":"Queries (JSON)","placeholder":"[[0,3],[3,0],[1,2]]"}
    ],
    presets: [
        {"name":"Diamond","input":{"numCourses":4,"prerequisites":"[[0,1],[0,2],[1,3],[2,3]]","queries":"[[0,3],[3,0],[1,2]]"}},
        {"name":"No edges","input":{"numCourses":2,"prerequisites":"[]","queries":"[[1,0],[0,1]]"}},
        {"name":"Chain","input":{"numCourses":3,"prerequisites":"[[2,1],[1,0]]","queries":"[[2,0],[0,2]]"}}
    ],
    randomInput() {
        const edges = [];
        for (let i = 0; i < 4; i++)
            for (let j = i + 1; j < 5; j++) if (roll(2)) edges.push([i, j]);
        return { numCourses: 5, prerequisites: JSON.stringify(edges), queries: "[[0,4],[1,3],[4,2],[2,3]]" };
    },
    code: `class Solution
{
public:
    vector<bool> checkIfPrerequisite(int numCourses, vector<vector<int>>& prerequisites, vector<vector<int>>& queries)
    {
        // Adjacency list to store the graph
        vector<vector<int>> adj(numCourses);

        // Build the adjacency list from prerequisites
        for (const auto& p : prerequisites)
        {
            adj[p[0]].push_back(p[1]);
        }

        // 2D matrix to track if a course is reachable from another
        vector<vector<int>> isReachable(numCourses, vector<int>(numCourses, 0));

        // Perform BFS for each course to mark reachable nodes
        for (int i = 0; i < numCourses; ++i)
        {
            queue<int> que;
            que.push(i);

            while (!que.empty())
            {
                int u = que.front();
                que.pop();

                // Skip if the course is already marked as reachable
                if (isReachable[i][u])
                    continue;

                // Mark the course as reachable
                isReachable[i][u] = true;

                // Add all neighbors to the queue
                for (int v : adj[u])
                {
                    que.push(v);
                }
            }
        }

        // Prepare the result for queries
        vector<bool> result;
        for (const auto& q : queries)
        {
            result.push_back(isReachable[q[0]][q[1]]);
        }

        return result;
    }
};`.split("\n"),
    trace
};
