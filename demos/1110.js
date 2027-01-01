import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1110. Delete Nodes And Return Forest";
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
        const [scene, ...rows] = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 284;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(38, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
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

function plot(svg, width, nodes) {
    const pitch = Math.min(88, (width - 64) / Math.max(nodes.length, 1));
    const dy = Math.min(55, 160 / Math.max(1, ...nodes.map(n => n.level)));
    const points = new Map(nodes.map(({ v, level }, i) =>
        [v, [width / 2 + (i - (nodes.length - 1) / 2) * pitch, 94 + level * dy]]));
    for (const { v, parent } of nodes) {
        if (!points.has(parent)) continue;
        const [x1, y1] = points.get(parent), [x2, y2] = points.get(v);
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES.indigo.border, "stroke-width": 2 }));
    }
    for (const { v, tone } of nodes)
        drawPill(svg, ...points.get(v), Math.min(64, pitch - 2), 32, v, { ...TONES[tone], fontSize: 16 });
}

function serialize(root) {
    const queue = [root], values = [];
    for (const node of queue) {
        values.push(node?.v ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (values.at(-1) === null) values.pop();
    return values;
}

export function trace({ root, to_delete }) {
    const values = JSON.parse(root), nodes = [], show = playback();
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)) ||
        !Array.isArray(to_delete) || !to_delete.every(Number.isInteger))
        throw Error("Use integer node values and null gaps.");
    function add(v, parent, level) {
        if (v == null) return null;
        const node = { v, parent, level };
        nodes.push(node);
        return node;
    }
    const tree = add(values[0], null, 0);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node.v, node.level + 1);
        node.right = add(values[i++], node.v, node.level + 1);
    }
    const order = [];
    function layout(node) {
        if (!node) return;
        layout(node.left);
        order.push(node);
        layout(node.right);
    }
    layout(tree);
    const del = new Set(to_delete), removed = new Set(), forest = [];
    function rows(focus) {
        const roots = forest.map(n => n.v);
        const start = Math.max(0, Math.min(order.indexOf(focus) - 4, order.length - 9));
        const visible = order.slice(start, start + 9);
        const base = Math.min(...visible.map(n => n.level));
        return [
            visible.map(({ v, parent, level }) => ({
                v, level: level - base, parent: removed.has(v) || removed.has(parent) ? null : parent,
                tone: removed.has(v) ? "crimson" : focus?.v === v ? "brass" : roots.includes(v) ? "emerald" : "neutral"
            })),
            ["Removed", [...removed].slice(-9), Array(9).fill("crimson")],
            ["Roots", roots.slice(-9), Array(9).fill("emerald")]
        ];
    }
    function dfs(node) {
        if (!node) return null;
        node.left = dfs(node.left);
        node.right = dfs(node.right);
        if (del.has(node.v)) {
            if (node.left) forest.push(node.left);
            if (node.right) forest.push(node.right);
            removed.add(node.v);
            show("CUT", "Remove " + node.v + " and promote surviving children.", () => rows(node));
            return null;
        }
        show("KEEP", "Return node " + node.v + " with its updated children.", () => rows(node));
        return node;
    }
    const survivor = dfs(tree);
    if (survivor) forest.push(survivor);
    return show("COMPLETE", "Forest size · " + forest.length, () => rows(tree), forest.map(serialize));
}

export default {
    id: 1110, title, stageOnly: true,
    subtitle: "Visit children first. A deleted node releases its surviving children as new roots.",
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps (JSON)","placeholder":"[1,2,3,4,5,6,7]"},
        {"key":"to_delete","type":"array","label":"Values to delete","placeholder":"3,5"}
    ],
    presets: [
        {"name":"Two cuts","input":{"root":"[1,2,3,4,5,6,7]","to_delete":[3,5]}},
        {"name":"Remove root","input":{"root":"[8,3,10,null,6]","to_delete":[8]}},
        {"name":"Empty forest","input":{"root":"[1]","to_delete":[1]}}
    ],
    randomInput() {
        const values = Array.from({ length: 7 }, (_, i) => i + 1);
        const first = 1 + roll(3);
        return { root: JSON.stringify(values), to_delete: [first, 4 + roll(4)] };
    },
    code: `class Solution {
    TreeNode* dfs(TreeNode* root, set<int>& del, vector<TreeNode*>& ret)
    {
        if (! root)
            return root;
\x20\x20\x20\x20\x20\x20\x20\x20
        root->left = dfs(root->left, del, ret);
        root->right = dfs(root->right, del, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (del.count(root->val))
        {
            if (root->left)
                ret.push_back(root->left);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (root->right)
                ret.push_back(root->right);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            return NULL;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return root;
    }
public:
    vector<TreeNode*> delNodes(TreeNode* root, vector<int>& to_delete) {
        set<int> del(begin(to_delete), end(to_delete));
        vector<TreeNode*> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        root = dfs(root, del, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (root)
            ret.push_back(root);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
