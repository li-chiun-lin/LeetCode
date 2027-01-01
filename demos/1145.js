import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1145. Binary Tree Coloring Game";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 306;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 292, width - 32, top - 284);
                plot(svg, width, scene);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function plot(svg, width, scene) {
    const depth = Math.max(1, ...scene.map(node => node.depth));
    const dx = Math.min(92, (width - 72) / Math.max(1, scene.length - 1));
    const dy = Math.min(60, 188 / depth);
    const points = new Map(scene.map(node => [node.v, {
        x: width / 2 + (node.order - (scene.length - 1) / 2) * dx,
        y: 172 + (node.depth - depth / 2) * dy
    }]));
    for (const node of scene) {
        const p = points.get(node.parent), q = points.get(node.v);
        if (p) svg.appendChild(svgEl("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y,
            stroke: node.linked ? TONES.teal.border : TONES.neutral.border, "stroke-width": 2 }));
    }
    const size = Math.min(34, dy * 0.85, dx * 1.7);
    for (const { v, color } of scene) {
        const { x, y } = points.get(v);
        if (size >= 22) drawPill(svg, x, y, size, size, v, { ...TONES[color], fontSize: 14 });
        else svg.appendChild(svgEl("circle", { cx: x, cy: y, r: Math.max(2, size / 2), fill: TONES[color].fg }));
    }
}

export function trace({ root, n, x }) {
    const values = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(values) || !values[0] || !Number.isInteger(n) || n < 1 || n % 2 !== 1)
        throw Error("Enter a tree with an odd node count.");
    const nodes = [{ v: values[0], depth: 0 }], show = playback();
    let pos = 1;
    for (const node of nodes) {
        for (const side of ["left", "right"]) {
            const v = values[pos++];
            if (v == null) continue;
            node[side] = { v, depth: node.depth + 1, parent: node.v };
            nodes.push(node[side]);
        }
    }
    const ids = new Set(nodes.map(node => node.v));
    if (nodes.length !== n || ids.size !== n || !ids.has(x) ||
        nodes.some(({ v }) => !Number.isInteger(v) || v < 1 || v > n))
        throw Error("Use every value from 1 through n once and choose an existing red node.");
    const adj = Array.from({ length: n + 1 }, () => []);
    const counts = [], seen = new Set(), queue = [];
    let rank = 0, head = 0;
    function frame(focus, candidate) {
        const scene = nodes.map(({ v, depth, parent, order }) => ({
            v, depth, parent, order, linked: adj[v].includes(parent),
            color: v === x ? "crimson" : v === focus ? "brass" : seen.has(v) ? "teal" : "neutral"
        }));
        return { scene, rows: [
            ["Red", [x, "At " + focus], ["crimson","brass"]],
            [candidate ? "From " + candidate : "Queue", queue.slice(head, head + 6).map(pair => pair[0])],
            ["Regions", candidate ? [...counts, seen.size] : counts, ["teal","teal","teal"]]
        ] };
    }
    function layout(node) {
        if (!node) return;
        layout(node.left);
        node.order = rank++;
        layout(node.right);
    }
    function dfs(node) {
        if (!node) return;
        dfs(node.left);
        dfs(node.right);
        if (node.parent == null) return;
        adj[node.v].push(node.parent);
        adj[node.parent].push(node.v);
        show("LINK", "Connect " + node.v + " and " + node.parent + " in both directions.", () => frame(node.v));
    }
    layout(nodes[0]);
    dfs(nodes[0]);
    for (const y of adj[x]) {
        queue.length = head = 0;
        seen.clear();
        queue.push([y, x]);
        let c = 0;
        while (head < queue.length) {
            const [u, p] = queue[head++];
            c++;
            seen.add(u);
            for (const v of adj[u]) if (v !== p) queue.push([v, u]);
            show("BFS", "Starting at " + y + " reaches " + c + " so far.", () => frame(u, y));
        }
        counts.push(c);
    }
    seen.clear();
    let result = false;
    if (counts.length === 1) result = counts[0] > 1;
    else if (counts.length === 2) result = Math.abs(counts[0] - counts[1]) > 1;
    else if (counts.length === 3) {
        counts.sort((a, b) => a - b);
        result = counts[0] + counts[1] + 1 < counts[2];
    }
    return show("COMPLETE", result ? "Blue can secure a majority." : "No region gives blue a majority.", () => frame(x), result);
}

export default {
    id: 1145, title, stageOnly: true,
    subtitle: "Build undirected edges in postorder. Block the red node and count each neighboring region by BFS.",
    fields: [
        {key: "root", type: "text", label: "Level order (JSON)", placeholder: "[1,2,3,4,5,6,7,8,9,10,11]"},
        {key: "n", type: "number", label: "Node count", placeholder: "11"},
        {key: "x", type: "number", label: "Red node", placeholder: "3"}
    ],
    presets: [
        {name: "Three regions", input: {root: "[1,2,3,4,5,6,7,8,9,10,11]", n: 11, x: 3}},
        {name: "Balanced root", input: {root: "[1,2,3,4,5,6,7]", n: 7, x: 1}},
        {name: "Leaf with gaps", input: {root: "[1,2,3,null,4,5]", n: 5, x: 4}}
    ],
    randomInput() {
        const n = 3 + 2 * roll(5);
        return { root: JSON.stringify(Array.from({ length: n }, (_, i) => i + 1)), n, x: 1 + roll(n) };
    },
    code: `class Solution {
    void dfs(TreeNode* root, int parent, map<int, vector<int>>& adj)
    {
        if (! root)
            return ;

        dfs(root->left, root->val, adj);
        dfs(root->right, root->val, adj);

        adj[root->val].push_back(parent);
        adj[parent].push_back(root->val);
    }

public:
    bool btreeGameWinningMove(TreeNode* root, int n, int x) {
        map<int, vector<int>> adj;

        // travel the tree to build adjacent list
        dfs(root->left, root->val, adj);
        dfs(root->right, root->val, adj);

        vector<int> cnt;

        // for all the adjacent node from x, those are the candidates of y.
        // use BFS to count the nodes reachable from each possible y.
        for (int i : adj[x])
        {
            int c = 0;
            queue<pair<int, int>> que;
            que.push({i, x});

            while (que.size())
            {
                int u = que.front().first;
                int p = que.front().second;
                que.pop();
                ++ c;

                for (int v : adj[u])
                    if (v != p)
                        que.push({v, u});
            }

            cnt.push_back(c);
        }

        // if there are only one candidate of y,
        // x is a leaf node.
        if (cnt.size() == 1)
        {
            return cnt[0] > 1;
        }
        // if there are two candidates of y,
        // x is root.
        // if we pick the left path, then the other player can own the right path,
        // and vice versa.
        else if (cnt.size() == 2)
        {
            return abs(cnt[0] - cnt[1]) > 1;
        }
        // if there are three candidates of y,
        // whichever path we pick(left, right or paret), the other player can take the other two pathes.
        else
        {
            sort(begin(cnt), end(cnt));

            return cnt[0] + cnt[1] + 1 < cnt[2];
        }
    }
};`.split("\n"),
    trace
};
