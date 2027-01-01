import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "863. All Nodes Distance K in Binary Tree";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 100 : 158;
                let y = 72 + state.space;
                const bands = state.rows.map(([label, values, tones = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const span = width - left - 24;
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(span / size)));
                    const top = y;
                    y += 46 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, tones, top, cols, pitch: span / cols };
                });
                const svg = createAtelierCanvas(width, y + 74, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 116, 33, 196, 28, state.caption, TONES.indigo);
                drawCard(svg, 14, 58, width - 28, y - 52);
                plot(svg, width, state);
                for (const { label, cells, tones, top, cols, pitch } of bands) {
                    drawPill(svg, left / 2 + 9, top + 21, left - 28, 30, label, TONES.indigo);
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        const cy = top + Math.floor(i / cols) * 46 + 21;
                        drawPill(svg, x, cy, Math.min(240, pitch - 4), 36, v, {
                            ...TONES[tones[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, y + 39, width - 30, 40, note, {
                    ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function parseTree(root) {
    const values = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(values) || !Number.isInteger(values[0]) ||
        !values.every(v => v === null || Number.isInteger(v))) throw Error("Enter a nonempty tree with null gaps.");
    const nodes = [], levels = [];
    function add(v, parent = null, depth = 0) {
        if (v == null) return null;
        const level = levels[depth] ??= [];
        const node = { v, parent, depth };
        level.push(node);
        nodes.push(node);
        return node;
    }
    add(values[0]);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node, node.depth + 1);
        node.right = add(values[i++], node, node.depth + 1);
    }
    return { nodes, levels };
}

function plot(svg, width, { levels, active, marked }) {
    const points = new Map();
    levels.forEach((level, d) => level.forEach((node, i) => {
        const pitch = (width - 48) / level.length;
        points.set(node, { x: 24 + (i + 0.5) * pitch, y: 94 + d * 51, pitch });
    }));
    for (const [node, p] of points) {
        const q = points.get(node.parent);
        if (q) svg.appendChild(svgEl("line", { x1: q.x, y1: q.y, x2: p.x, y2: p.y,
            stroke: active.has(node) ? TONES.brass.border : TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const [node, { x, y, pitch }] of points) {
        const tone = active.has(node) ? TONES.brass : marked.has(node) ? TONES.teal : TONES.neutral;
        if (pitch < 30) svg.appendChild(svgEl("circle", { cx: x, cy: y, r: pitch * 0.42, fill: tone.border }));
        else drawPill(svg, x, y, Math.min(68, pitch - 2), 34, node.v, { ...tone, fontSize: 16 });
    }
}

function trace({ root, target, k }) {
    const { nodes, levels } = parseTree(root);
    const start = nodes.find(n => n.v === target);
    if (!start || new Set(nodes.map(n => n.v)).size !== nodes.length || !Number.isInteger(k) || k < 0)
        throw Error("Use unique values, a present target and a nonnegative distance.");
    const adj = new Map(nodes.map(n => [n, []]));
    function travel(node, parent) {
        if (!node) return;
        if (parent) {
            adj.get(parent).push(node);
            adj.get(node).push(parent);
        }
        travel(node.left, node);
        travel(node.right, node);
    }
    travel(nodes[0], null);
    const show = playback(), visited = new Set([start]);
    let queue = [start], distance = 0;
    const build = () => ({
        caption: "Target " + target + " · k = " + k, levels, space: levels.length * 51,
        active: new Set(queue), marked: visited, rows: [
            ["Distance", [distance], ["teal"]],
            ["Frontier", queue.map(n => n.v), queue.map(() => "brass")]
        ]
    });
    show("SEED", "Start at the target. Each edge works both ways.", build);
    while (queue.length && distance < k) {
        const next = [];
        for (const u of queue) {
            for (const v of adj.get(u)) {
                if (visited.has(v)) continue;
                visited.add(v);
                next.push(v);
            }
        }
        queue = next;
        distance++;
        show("EXPAND", "Gold marks new nodes. Teal marks earlier layers.", build);
    }
    return show("COMPLETE", queue.length + " nodes at distance " + k, build, queue.map(n => n.v));
}

export default {
    id: 863, title, stageOnly: true,
    subtitle: "Find each node’s neighbors in both directions, then expand one distance layer at a time.",
    fields: [
        { key: "root", type: "text", label: "Level order (JSON)", placeholder: "[3,5,1,6,2,0,8,null,null,7,4]" },
        { key: "target", type: "number", label: "Target value", placeholder: "5" },
        { key: "k", type: "number", label: "Distance", placeholder: "2" }
    ],
    presets: [
        { name: "Across branches", input: { root: "[3,5,1,6,2,0,8,null,null,7,4]", target: 5, k: 2 } },
        { name: "At target", input: { root: "[1,2,3]", target: 2, k: 0 } },
        { name: "Beyond tree", input: { root: "[1,null,2]", target: 1, k: 3 } }
    ],
    randomInput() {
        const a = roll(40);
        const nodes = [a, a+3, a+2, a+5, a+1, a+4];
        return { root: JSON.stringify(nodes), target: nodes[roll(nodes.length)], k: roll(4) };
    },
    code: `class Solution {
    void travel(TreeNode *root, TreeNode *parent, map<TreeNode*, vector<TreeNode*>> &adj)
    {
        if (! root)
            return;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (parent)
        {
            adj[parent].push_back(root);
            adj[root].push_back(parent);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        travel(root->left, root, adj);
        travel(root->right, root, adj);
    }
\x20\x20\x20\x20
public:
    vector<int> distanceK(TreeNode* root, TreeNode* target, int k) {
        map<TreeNode*, vector<TreeNode*>> adj;
        map<TreeNode*, bool> visited;
        vector<int> ret;
        queue<TreeNode *> que;
        int s = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        travel(root, NULL, adj);
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push(target);
        visited[target] = true;
\x20\x20\x20\x20\x20\x20\x20\x20
        while ((s = que.size()) && k --)
        {
            while (s --)
            {
                TreeNode *u = que.front();
                que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                for (TreeNode *v : adj[u])
                {
                    if (visited[v])
                        continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    visited[v] = true;
                    que.push(v);
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (que.size())
        {
            ret.push_back((que.front())->val);
            que.pop();
        }

        return ret;
    }
};`.split("\n"),
    trace
};
