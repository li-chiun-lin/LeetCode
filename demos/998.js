import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "998. Maximum Binary Tree II";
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
                const left = width === 420 ? 108 : 168;
                let y = 84 + 52 * depth(state.tree);
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);
                plot(svg, width, state);
                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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
        throw Error("Enter a level-order array with null gaps.");
    const queue = [];
    function add(v) {
        if (v == null) return null;
        const node = { v };
        queue.push(node);
        return node;
    }
    const tree = add(values[0]);
    let i = 1;
    for (const node of queue) {
        node.left = add(values[i++]);
        node.right = add(values[i++]);
    }
    return tree;
}

function plot(svg, width, { tree, focus, marked }) {
    const nodes = [];
    function visit(node, depth, parent) {
        if (!node) return;
        const point = { v: node.v, y: 100 + depth * 52, parent };
        visit(node.left, depth + 1, point);
        nodes.push(point);
        visit(node.right, depth + 1, point);
    }
    visit(tree, 0);
    const pitch = Math.min(98, (width - 56) / nodes.length);
    nodes.forEach((p, i) => p.x = width / 2 + (i - (nodes.length - 1) / 2) * pitch);
    for (const { x, y, parent, v } of nodes) {
        if (parent) svg.appendChild(svgEl("line", { x1: parent.x, y1: parent.y, x2: x, y2: y,
            stroke: focus.includes(v) ? TONES.brass.border : TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const { x, y, v } of nodes) {
        const tone = marked.includes(v) ? TONES.teal : focus.includes(v) ? TONES.brass : TONES.neutral;
        drawPill(svg, x, y, Math.min(68, pitch * 1.85), 34, v, { ...tone, fontSize: 16 });
    }
}

function depth(node) {
    return node ? 1 + Math.max(depth(node.left), depth(node.right)) : 0;
}

function trace({ root, val }) {
    let tree = parseTree(root);
    if (!Number.isInteger(val)) throw Error("Enter an integer to append.");
    const show = playback(), focus = [];
    const build = () => {
        // Keep the insertion point visible on long right branches.
        let branch = tree;
        const skip = Math.max(0, focus.length - (focus.at(-1) < val ? 2 : 3));
        for (let i = 0; i < skip; i++) branch = branch.right;
        function crop(node, levels) {
            if (!node || !levels) return null;
            return { v: node.v, left: crop(node.left, levels - 1), right: crop(node.right, levels - 1) };
        }
        return { tree: crop(branch, 4), focus, marked: [val],
            caption: "Append " + val + (skip || depth(branch) > 4 ? " · branch view" : ""), rows: [
                ["Right path", focus.length ? focus.slice(-8) : ["∅"], focus.slice(-8).map(() => "brass")]
            ] };
    };
    function insert(node) {
        if (!node) {
            show("LEAF", "Create a new node at the empty position.", build);
            return { v: val, left: null, right: null };
        }
        focus.push(node.v);
        if (node.v < val) {
            show("PROMOTE", node.v + " becomes the left child of " + val + ".", build);
            return { v: val, left: node, right: null };
        }
        show("DESCEND", node.v + " stays above " + val + " · follow its right child.", build);
        node.right = insert(node.right);
        return node;
    }
    tree = insert(tree);
    const result = [], queue = [tree];
    for (const node of queue) {
        result.push(node?.v ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", "Inserted " + val + " · root " + tree.v, () => ({
        ...build(), rows: [["Level order", result.map(v => v ?? "null"),
            result.map(v => v === val ? "teal" : "neutral")]]
    }), result);
}

export default {
    id: 998, title, stageOnly: true,
    subtitle: "Descend the right branch until the appended value can take over a subtree.",
    fields: [
        { key: "root", type: "text", label: "Level order (JSON)", placeholder: "[4,1,3,null,null,2]" },
        { key: "val", type: "number", label: "Appended value", placeholder: "5" }
    ],
    presets: [
        { name: "New root", input: { root: "[4,1,3,null,null,2]", val: 5 } },
        { name: "Middle insertion", input: { root: "[5,2,4,null,1]", val: 3 } },
        { name: "Right leaf", input: { root: "[5,3,4,null,2]", val: 1 } }
    ],
    randomInput() {
        const a = 1 + roll(30);
        return { root: JSON.stringify([a + 8, a + 3, a + 5, null, a + 1]), val: a + [0, 4, 6, 9][roll(4)] };
    },
    code: `class Solution {
public:
    TreeNode* insertIntoMaxTree(TreeNode* root, int val) {
        if (! root)
            return new TreeNode(val);

        if (root->val < val)
            return new TreeNode(val, root, NULL);
        else
        {
            root->right = insertIntoMaxTree(root->right, val);
            return root;
        }
    }
};`.split("\n"),
    trace
};
