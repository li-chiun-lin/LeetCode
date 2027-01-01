import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "897. Increasing Order Search Tree";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 170;
                let bottom = 78 + 182;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(39, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.floor((width - left - 28) / size));
                    const pitch = Math.min(Math.max(86, size + 32), (width - left - 28) / Math.min(cols, cells.length));
                    const y = bottom + 24;
                    bottom += 48 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, pitch, y };
                });
                const svg = createAtelierCanvas(width, bottom + 84, note);
                drawAtelierHeader(svg, { width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 54);
                plot(svg, width, state);
                for (const { label, cells, colors, cols, pitch, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 29, label, { ...TONES.indigo, fontSize: 13 });
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, y + Math.floor(i / cols) * 48, pitch - 5, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, bottom + 46, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontFamily: FONT_MONO, fontSize: 15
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

function plot(svg, width, { tree, visited, focus }) {
    const pitch = Math.min(78, (width - 104) / Math.max(1, tree.length - 1));
    const points = new Map(tree.map(({ id, depth }, i) => [id, {
        x: width / 2 + (i - (tree.length - 1) / 2) * pitch, y: 98 + depth * 46
    }]));
    for (const { id, parent } of tree) {
        const a = points.get(parent), b = points.get(id);
        if (a) svg.appendChild(svgEl("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y,
            stroke: TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const { id, value } of tree) {
        const { x, y } = points.get(id);
        const tone = id === focus ? TONES.brass : visited.has(id) ? TONES.teal : TONES.neutral;
        drawPill(svg, x, y, Math.min(60, pitch * 1.8), 32, value, { ...tone, fontSize: 15 });
    }
}

function trace({ root }) {
    const values = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Use a level-order array with null gaps.");
    const nodes = [], show = playback();
    function add(value, parent, depth) {
        if (value == null) return null;
        const node = { value, parent, depth, id: nodes.length };
        nodes.push(node);
        return node;
    }
    const first = add(values[0], -1, 0);
    let index = 1;
    for (const node of nodes) {
        node.left = add(values[index++], node.id, node.depth + 1);
        node.right = add(values[index++], node.id, node.depth + 1);
    }
    // Retain the original edges for the traversal view while rewiring the nodes.
    const source = nodes.map(({ id, parent, depth, value, left, right }) =>
        ({ id, parent, depth, value, left: left?.id, right: right?.id }));
    const head = {}, chain = [], visited = new Set();
    let tail = head;
    function build() {
        let top = source[tail.id ?? 0];
        for (let i = 0; i < 2 && top?.parent >= 0; i++) top = source[top.parent];
        const tree = [];
        function layout(node, depth) {
            if (!node || depth > 3) return;
            layout(source[node.left], depth + 1);
            tree.push({ ...node, depth });
            layout(source[node.right], depth + 1);
        }
        layout(top, 0);
        return { tree, visited: new Set(visited), focus: tail.id, rows: [
            ["Chain", chain.slice(-9), chain.slice(-9).map(() => "teal")],
            ["Tail", [tail.value ?? "dummy"], ["brass"]]
        ] };
    }
    function rec(node) {
        if (!node) return;
        rec(node.left);
        tail.right = node;
        tail = node;
        tail.left = null;
        chain.push(node.value);
        visited.add(node.id);
        show("APPEND", "Link " + node.value + " to the tail and clear its left child.", build);
        rec(node.right);
    }
    show("INORDER", "Start at a dummy head and descend left.", build);
    rec(first);
    tail.right = null;
    const result = [];
    for (let node = head.right; node; node = node.right) {
        result.push(node.value);
        if (node.right) result.push(null);
    }
    return show("COMPLETE", "End the right chain with null.", build, result);
}

export default {
    id: 897, title, stageOnly: true,
    subtitle: "Visit the BST in order and append each node to a right-only chain.",
    fields: [
        { key: "root", type: "text", label: "Level order (JSON)", placeholder: "[5,3,6,2,4,null,8,1,null,null,null,7,9]" }
    ],
    presets: [
        { name: "Branching", input: {"root":"[5,3,6,2,4,null,8,1,null,null,null,7,9]"} },
        { name: "Left spine", input: {"root":"[4,3,null,2,null,1]"} },
        { name: "Already ordered", input: {"root":"[1,null,3,null,5]"} }
    ],
    randomInput() {
        const x = 3 + roll(40);
        return { root: JSON.stringify([x, x-2, x+2, x-3, x-1, null, x+3]) };
    },
    code: `class Solution {
    TreeNode *h = NULL;
    TreeNode *t = NULL;
public:
    void rec(TreeNode *root)
    {
        if (! root)
            return;
\x20\x20\x20\x20\x20\x20\x20\x20
        rec(root->left);
\x20\x20\x20\x20\x20\x20\x20\x20
        t->right = root;
        t = root;
        t->left = NULL;
\x20\x20\x20\x20\x20\x20\x20\x20
        rec(root->right);
    }
    TreeNode* increasingBST(TreeNode* root) {
        h = new TreeNode();
        t = h;
\x20\x20\x20\x20\x20\x20\x20\x20
        rec(root);
        t->right = NULL;
\x20\x20\x20\x20\x20\x20\x20\x20
        return h->right;
    }
};`.split("\n"),
    trace
};
