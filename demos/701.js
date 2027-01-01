import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, svgEl } from "../site/atelier_svg.js";

const title = "701. Insert into a Binary Search Tree";
const roll = n => Math.floor(Math.random() * n);

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ svg, width, mid, pill }, { nodes, path, val, inserted }) {
    pill(mid, 94, 260, "Insert " + val, "indigo");
    if (!nodes.length) pill(mid, 211, 160, "null");
    const points = nodes.map(({ level, slot }) => [
        mid + ((slot + 0.5) / 2 ** level - 0.5) * Math.min(650, width - 50), 144 + level * 62
    ]);
    nodes.forEach(({ parent, value }, i) => {
        if (parent < 0) return;
        const [x1, y1] = points[parent], [x2, y2] = points[i];
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, "stroke-width": 2,
            stroke: path.includes(value) ? TONES.teal.border : TONES.neutral.border }));
    });
    nodes.forEach(({ value }, i) => pill(...points[i], 78, value,
        value === path.at(-1) ? (inserted ? "emerald" : "brass") : path.includes(value) ? "teal" : "neutral", 38));
    pill(mid, 322, 350, "Path  " + (path.join(" → ") || "∅"), "teal");
}

function trace({ root, val }) {
    const raw = Array.isArray(root) ? root : root.trim();
    const values = Array.isArray(raw) ? raw : JSON.parse(raw.startsWith("[") ? raw : "[" + raw + "]");
    if (!values.every(v => v === null || Number.isInteger(v)) || !Number.isInteger(val))
        throw Error("Use integer values and null gaps.");
    const make = value => value == null ? null : { value, left: null, right: null };
    const tree = { root: make(values[0]) };
    const queue = tree.root ? [tree.root] : [];
    let i = 1;
    for (const node of queue) {
        for (const side of ["left", "right"]) {
            node[side] = make(values[i++]);
            if (node[side]) queue.push(node[side]);
        }
    }
    const path = [];
    let inserted = false;
    const show = playback(() => {
        const top = path.at(-3) ?? tree.root;
        const nodes = [];
        function visit(node, level, slot, parent) {
            if (!node || level > 2) return;
            const id = nodes.push({ value: node.value, level, slot, parent }) - 1;
            visit(node.left, level + 1, slot * 2, id);
            visit(node.right, level + 1, slot * 2 + 1, id);
        }
        visit(top, 0, 0, -1);
        return { nodes, path: path.slice(-4).map(n => n.value), val, inserted };
    });
    // Keep the parent link explicitly so deep trees do not exhaust the call stack.
    let parent = tree, side = "root";
    while (parent[side]) {
        parent = parent[side];
        path.push(parent);
        side = val < parent.value ? "left" : "right";
        show("COMPARE", val + (side === "left" ? " < " : " ≥ ") + parent.value + " · go " + side);
    }
    show("NULL LINK", "Create a new " + (side === "root" ? "root" : side + " child") + ".");
    parent[side] = make(val);
    path.push(parent[side]);
    inserted = true;
    const result = [], order = [tree.root];
    for (const node of order) {
        result.push(node?.value ?? null);
        if (node) order.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", "Inserted " + val + " · return root " + tree.root.value, result);
}

export default {
    id: 701, title, stageOnly: true,
    subtitle: "Descend by comparing values. Create a leaf at the first null link and return the root.",
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps","placeholder":"[4,2,7,1,3]"},
        {"key":"val","type":"number","label":"Value to insert","placeholder":"5"}
    ],
    presets: [
        {"name":"Left of seven","input":{"root":"[4,2,7,1,3]","val":5}},
        {"name":"Right branch","input":{"root":"[8,3,10,null,6,null,14]","val":7}},
        {"name":"Empty tree","input":{"root":"[]","val":2}}
    ],
    randomInput() {
        const x = roll(30);
        return { root: JSON.stringify([x + 4, x + 2, x + 6, x + 1, x + 3]), val: x + (roll(2) ? 5 : 7) };
    },
    code: `class Solution {
public:
    TreeNode* insertIntoBST(TreeNode* root, int val) {
        if (! root)
            return new TreeNode(val);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (val < root->val)
            root->left = insertIntoBST(root->left, val);
        else
            root->right = insertIntoBST(root->right, val);
\x20\x20\x20\x20\x20\x20\x20\x20
        return root;
    }
};`.split("\n"),
    trace
};
