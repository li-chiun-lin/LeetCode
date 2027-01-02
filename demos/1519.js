import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1519. Number of Nodes in the Sub-Tree With the Same Label";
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
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = cells.reduce((w, v) => Math.max(w, String(v).length * 10 + 22), mobile ? 32 : 46);
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const limit = Math.floor((w - 10) / 6);
                    const text = String(value).length > limit ? String(value).slice(0, limit - 1) + "…" : String(value);
                    drawPill(svg, x, y, w, h, text, {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 10, mobile ? 14 : 17)
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ n, edges, labels }) {
    const show = playback();
    if (typeof edges === "string") edges = JSON.parse(edges);
    if (labels.length !== n || !/^[a-z]+$/.test(labels) || !Array.isArray(edges) || edges.length !== n - 1)
        throw Error("Supply n lowercase labels and n − 1 edges.");
    const adj = Array.from({ length: n }, () => []);
    for (const edge of edges) {
        if (!Array.isArray(edge) || edge.length !== 2 || edge.some(v => !Number.isInteger(v) || v < 0 || v >= n))
            throw Error("Each edge must join two valid node IDs.");
        const [u, v] = edge;
        adj[u].push(v);
        adj[v].push(u);
    }
    const index = u => labels.charCodeAt(u) - 97;
    const counts = adj.map((_, u) => {
        const row = Array(26).fill(0);
        ++row[index(u)];
        return row;
    });
    const matches = () => counts.map((row, u) => row[index(u)]);
    const stack = [{ u: 0, parent: -1, next: 0 }];
    const seen = new Set([0]);
    function build(u, child = -1) {
        const tones = adj.map((_, k) => k === u ? "brass" : k === child ? "teal" : "neutral");
        return [
            ["Node", adj.map((_, k) => k), tones], ["Label", [...labels], tones],
            ["Path", stack.map(frame => frame.u)],
            ["At " + u, counts[u].flatMap((v, k) => v ? [String.fromCharCode(97 + k) + "×" + v] : [])],
            ["Matches", matches(), tones]
        ];
    }
    show("ROOT", "Each node starts with one copy of its label.", () => build(0));
    // Resume each parent at its next neighbor after collecting a child.
    while (stack.length) {
        const frame = stack.at(-1);
        const { u, parent } = frame;
        if (frame.next < adj[u].length) {
            const v = adj[u][frame.next++];
            if (v === parent) continue;
            if (seen.has(v)) throw Error("Edges must form a tree.");
            seen.add(v);
            stack.push({ u: v, parent: u, next: 0 });
            show("DESCEND", "Visit child " + v + " of node " + u + ".", () => build(v));
        } else {
            stack.pop();
            if (parent < 0) break;
            for (let k = 0; k < 26; ++k) counts[parent][k] += counts[u][k];
            show("MERGE", "Add counts from " + u + " into " + parent + ".", () => build(parent, u));
        }
    }
    if (seen.size !== n) throw Error("All nodes must connect to the root.");
    return show("COMPLETE", "Read each node’s own label count.", () => build(0), matches());
}

export default {
    id: 1519, title, stageOnly: true,
    subtitle: "Merge child label counts into their parents in depth-first order.",
    fields: [
        {"key":"n","type":"number","label":"Node count","placeholder":"7"},
        {"key":"edges","type":"text","label":"Edges as JSON pairs","placeholder":"[[0,1],[0,2],[1,4],[1,5],[2,3],[2,6]]"},
        {"key":"labels","type":"text","label":"Node labels","placeholder":"abaedcd"}
    ],
    presets: [
        {"name":"Branches","input":{"n":7,"edges":"[[0,1],[0,2],[1,4],[1,5],[2,3],[2,6]]","labels":"abaedcd"}},
        {"name":"Chain","input":{"n":4,"edges":"[[1,0],[2,1],[3,2]]","labels":"aaaa"}},
        {"name":"Root","input":{"n":1,"edges":"[]","labels":"z"}}
    ],
    randomInput() {
        const n = 5 + roll(4);
        const edges = Array.from({ length: n - 1 }, (_, i) => [roll(i + 1), i + 1]);
        return { n, edges: JSON.stringify(edges), labels: Array.from({ length: n }, () => "abc"[roll(3)]).join("") };
    },
    code: `class Solution {
    void dfs(int u, int p, vector<vector<int>> &adj, vector<vector<int>> &cnt)
    {
        for (int v : adj[u])
        {
            // avoid traveling back
            if (v == p)
                continue;

            // dfs, processing subtrees.
            dfs(v, u, adj, cnt);

            // collect results from subtrees.
            for (int i = 0; i < 26; ++i)
                cnt[u][i] += cnt[v][i];
        }
    }

public:
    vector<int> countSubTrees(int n, vector<vector<int>>& edges, string labels) {
        vector<int> ans(n);
        vector<vector<int>> adj(n);
        vector<vector<int>> cnt(n, vector<int>(26));

        for (auto &e : edges)
        {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }

        for (int i = 0; i < n; ++i)
            ++ cnt[i][labels[i] - 'a'];

        dfs(0, -1, adj, cnt);

        for (int i = 0; i < n; ++i)
            ans[i] = cnt[i][labels[i] - 'a'];

        return ans;
    }
};`.split("\n"),
    trace
};
