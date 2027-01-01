import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "965. Univalued Binary Tree";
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

function trace({ root }, useSet) {
    const tree = parseTree(root), show = playback(), seen = new Set();
    let focus = tree;
    function build() {
        const row = useSet ? ["Set", [...seen], ["teal", "crimson"]]
            : ["Edge", [focus?.parent?.value ?? "—", focus?.value ?? "—"], ["indigo", focus?.tone]];
        return { nodes: branch(focus), active: focus?.id, rows: [row] };
    }
    function compare(node) {
        if (!node) return true;
        focus = node;
        const equal = !node.parent || node.value === node.parent.value;
        node.tone = equal ? "teal" : "crimson";
        show(node.parent ? "COMPARE" : "ROOT", !node.parent ? "Start at the root." :
            equal ? "The edge matches. Check the left subtree first." : "This child differs from its parent.", build);
        return equal && compare(node.left) && compare(node.right);
    }
    function travel(node) {
        if (!node || seen.size > 1) return;
        focus = node;
        seen.add(node.value);
        node.tone = seen.size === 1 ? "teal" : "crimson";
        show("INSERT", "Insert " + node.value + " into the set of values.", build);
        travel(node.left);
        travel(node.right);
    }
    if (useSet) travel(tree);
    const result = useSet ? seen.size === 1 : compare(tree);
    return show("COMPLETE", "Univalued · " + result, build, result);
}

export default {
    id: 965, title, stageOnly: true,
    subtitle: "Compare adjacent values or collect distinct values in preorder.",
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps (JSON)","placeholder":"[1,1,1,1,1,null,1]"}
    ],
    presets: [
        {"name":"All equal","input":{"root":"[1,1,1,1,1,null,1]"}},
        {"name":"Deep mismatch","input":{"root":"[2,2,2,5,2]"}},
        {"name":"One node","input":{"root":"[0]"}}
    ],
    randomInput() {
        const v = roll(8), values = Array(7).fill(v);
        if (roll(2)) values[1 + roll(6)]++;
        return { root: JSON.stringify(values) };
    },
    approaches: [{
        name: "C++ · Parent and child",
        subtitle: "Check each edge before descending.",
        code: `class Solution {
public:
    bool isUnivalTree(TreeNode* root) {
        if (! root)
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        if ((root->left && root->val != root->left->val) || ! isUnivalTree(root->left))
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        if ((root->right && root->val != root->right->val) || ! isUnivalTree(root->right))
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · Distinct values",
        subtitle: "Stop inserting after the second distinct value.",
        code: `class Solution {
    set<int> ss;
\x20\x20\x20\x20
    void travel(TreeNode* root)
    {
        if (! root || ss.size() > 1)
            return ;
\x20\x20\x20\x20\x20\x20\x20\x20
        ss.insert(root->val);
        travel(root->left);
        travel(root->right);
    }
public:
    bool isUnivalTree(TreeNode* root) {
        travel(root);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ss.size() == 1;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
