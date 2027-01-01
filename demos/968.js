import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "968. Binary Tree Cameras";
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
                const left = width === 420 ? 112 : 166;
                const room = width - left - 26;
                let top = 288;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 22;
                    top += Math.ceil(cells.length / cols) * 46 + 8;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 62);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 35, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state);
                for (const { label, cells, colors, cols, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + Math.floor(i / cols) * 46, pitch - 5, String(v), colors[i]));
                }
                drawPill(svg, width / 2, top + 38, width - 32, 44, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function parseTree(root) {
    const values = JSON.parse(root);
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Enter a level-order array of integers and null gaps.");
    const nodes = [];
    let i = 0;
    function read(parent) {
        const value = values[i++];
        if (value == null) return null;
        const node = { value, parent, id: nodes.length };
        nodes.push(node);
        return node;
    }
    const tree = read(null);
    for (const node of nodes) {
        node.left = read(node);
        node.right = read(node);
    }
    return tree;
}

function branch(focus) {
    const visible = [];
    function visit(node, level, slot) {
        if (!node || level > 3) return;
        const { id, value, tone } = node;
        visible.push({ id, value, tone, level, slot, parent: node.parent?.id });
        visit(node.left, level + 1, slot * 2);
        visit(node.right, level + 1, slot * 2 + 1);
    }
    visit(focus?.parent?.parent ?? focus?.parent ?? focus, 0, 0);
    return visible;
}

function plot(svg, width, { nodes, active }) {
    const positions = new Map();
    for (const node of nodes) {
        const { level, slot, id, parent } = node;
        const x = 28 + (width - 56) * (slot + 0.5) / 2 ** level;
        const y = 94 + level * 54;
        positions.set(id, { x, y });
        const p = positions.get(parent);
        if (p) svg.appendChild(svgEl("line", { x1: p.x, y1: p.y, x2: x, y2: y,
            stroke: id === active ? TONES.brass.border : TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const { id, value, tone } of nodes) {
        const { x, y } = positions.get(id);
        if (id === active) svg.appendChild(svgEl("circle", { cx: x, cy: y, r: 21, fill: "none", stroke: TONES.brass.border }));
        drawPill(svg, x, y, 36, 32, value, { ...TONES[tone ?? "neutral"], fontSize: 15 });
    }
}

function trace({ root }) {
    const tree = parseTree(root), show = playback();
    const labels = ["Covered", "Needs", "Camera"], colors = ["teal", "crimson", "emerald"];
    let count = 0;
    function build(node) {
        return { nodes: branch(node), active: node?.id, rows: [
            ["States", ["0 Covered", "1 Needs help", "2 Camera"], colors], ["Cameras", [count], ["emerald"]]
        ] };
    }
    function dfs(node) {
        if (!node) return 0;
        const left = dfs(node.left), right = dfs(node.right);
        const mask = left | right;
        const state = mask & 1 ? 2 : mask & 2 ? 0 : 1;
        if (state === 2) {
            ++count;
            for (const child of [node.left, node.right])
                if (child?.tone === colors[1]) child.tone = colors[0];
        }
        node.tone = colors[state];
        show("POSTORDER", left + " OR " + right + " = " + mask + " · " + labels[state] +
            (state === 1 ? " parent coverage" : ""), () => build(node));
        return state;
    }
    const extra = dfs(tree) & 1;
    count += extra;
    if (extra) tree.tone = colors[2];
    return show("COMPLETE", extra ? "Add a camera at the uncovered root." : "All nodes are covered.", () => build(tree), count);
}

export default {
    id: 968, title, stageOnly: true,
    subtitle: "Combine child states in postorder and check the root once more.",
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps (JSON)","placeholder":"[0,0,null,0,0]"}
    ],
    presets: [
        {"name":"One camera","input":{"root":"[0,0,null,0,0]"}},
        {"name":"Root alone","input":{"root":"[0]"}},
        {"name":"Chain","input":{"root":"[0,null,0,null,0,null,0]"}},
        {"name":"Full tree","input":{"root":"[0,0,0,0,0,0,0]"}}
    ],
    randomInput() {
        return { root: JSON.stringify([0, 0, 0, ...Array.from({ length: 4 }, () => roll(2) ? 0 : null)]) };
    },
    code: `class Solution {
    int dfs(TreeNode *root, int &ret)
    {
        if (! root)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int r = dfs(root->left, ret) | dfs(root->right, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (r & 1)
        {
            ++ ret;
            return 2;
        }
        else if (r & 2)
            return 0;
        else
            return 1;
    }
public:
    int minCameraCover(TreeNode* root) {
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int r = dfs(root, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret + (r & 1);
    }
};`.split("\n"),
    trace
};
