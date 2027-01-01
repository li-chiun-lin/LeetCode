import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "865. Smallest Subtree with all the Deepest Nodes";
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

function trace({ root }) {
    const { nodes, levels } = parseTree(root);
    const show = playback(), parent = new Map();
    let active = new Set([nodes[0]]), marked = new Set();
    const build = () => ({
        caption: "Depth " + active.values().next().value.depth, levels, space: levels.length * 51,
        active, marked, rows: [["Candidates", Array.from(active, n => n.v), Array(active.size).fill("brass")]]
    });
    while (true) {
        show("DESCEND", "Record the parent of each child on the next level.", build);
        const next = new Set();
        for (const u of active) {
            for (const child of [u.left, u.right]) {
                if (!child) continue;
                next.add(child);
                parent.set(child, u);
            }
        }
        if (!next.size) break;
        active = next;
    }
    marked = active;
    show("DEEPEST", "The last nonempty level holds all deepest nodes.", build);
    while (active.size > 1) {
        active = new Set(Array.from(active, n => parent.get(n)));
        show("ASCEND", "Move up one level and merge shared parents.", build);
    }
    const queue = [...active], result = [];
    for (const node of queue) {
        result.push(node?.v ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    marked = new Set(queue);
    return show("COMPLETE", "Return the subtree rooted at " + result[0], build, result);
}

export default {
    id: 865, title, stageOnly: true,
    subtitle: "Record parents by level. Lift the deepest nodes together until only one ancestor remains.",
    fields: [
        { key: "root", type: "text", label: "Level order (JSON)", placeholder: "[3,5,1,6,2,0,8,null,null,7,4]" }
    ],
    presets: [
        { name: "Siblings", input: { root: "[3,5,1,6,2,0,8,null,null,7,4]" } },
        { name: "Single leaf", input: { root: "[1,null,2,3]" } },
        { name: "Both branches", input: { root: "[1,2,3,null,4,5]" } }
    ],
    randomInput() {
        const a = roll(100);
        return { root: JSON.stringify([a, a+1, a+2, a+3, roll(2) ? a+4 : null, roll(2) ? a+5 : null]) };
    },
    code: `class Solution {
public:
    TreeNode* subtreeWithAllDeepest(TreeNode* root) {
        vector<set<TreeNode*>> lv(2);
        map<TreeNode*, TreeNode*> parent;
        int prv = 1;
        int cur = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        lv[prv].insert({root});
\x20\x20\x20\x20\x20\x20\x20\x20
        while (lv[prv].size())
        {
            lv[cur].clear();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (auto& u : lv[prv])
            {
                if (u->left)
                {
                    lv[cur].insert(u->left);
                    parent[u->left] = u;
                }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (u->right)
                {
                    lv[cur].insert(u->right);
                    parent[u->right] = u;
                }
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            prv = cur;
            cur = 1 - prv;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        prv = cur;
        cur = 1 - prv;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (lv[prv].size() > 1)
        {
            lv[cur].clear();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (auto& u : lv[prv])
                lv[cur].insert(parent[u]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            prv = cur;
            cur = 1 - prv;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return *begin(lv[prv]);
    }
};`.split("\n"),
    trace
};
