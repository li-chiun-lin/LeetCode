import { createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1325. Delete Leaves With a Given Value";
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
                const height = 408;
                const svg = createAtelierCanvas(width, height, note);
                plot(svg, width, state);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { visible, remove, subtree }) {
    const x = (d, s) => 16 + (width - 32) * (s + 0.5) / 2 ** d;
    for (const { depth, slot } of visible) {
        if (!depth) continue;
        svg.appendChild(svgEl("line", { x1: x(depth - 1, Math.floor(slot / 2)), y1: 20 + depth * 66,
            x2: x(depth, slot), y2: 86 + depth * 66, stroke: TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const { value, depth, slot, active, more } of visible) {
        const tone = active ? (remove ? TONES.crimson : TONES.teal) : TONES.neutral;
        drawPill(svg, x(depth, slot), 86 + depth * 66, width === 420 ? 43 : 70, 34, value,
            { ...tone, fontSize: 16, fontFamily: FONT_MONO });
        if (more) drawPill(svg, x(depth, slot), 317, 28, 16, "…", TONES.indigo);
    }
    if (!visible.length) drawPill(svg, width / 2, 188, 100, 40, "∅", TONES.indigo);
    if (subtree) drawPill(svg, 82, 86, 110, 28, "Subtree", TONES.indigo);
}

function trace({ root, target }) {
    const values = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v))
        || !Number.isInteger(target)) throw Error("Use integers and null gaps.");
    const show = playback(), nodes = [];
    function add(value, parent) {
        if (value == null) return null;
        const node = { value, parent };
        nodes.push(node);
        return node;
    }
    let tree = add(values[0], null), i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node);
        node.right = add(values[i++], node);
    }
    function build(focus, remove) {
        const visible = [];
        function visit(node, depth, slot) {
            if (!node || depth > 3) return;
            visible.push({ value: node.value, depth, slot, active: node === focus,
                more: depth === 3 && !!(node.left || node.right) });
            visit(node.left, depth + 1, 2 * slot);
            visit(node.right, depth + 1, 2 * slot + 1);
        }
        const top = focus?.parent?.parent?.parent ?? tree;
        visit(top, 0, 0);
        return { caption: "Target · " + target, visible, remove, subtree: top !== tree };
    }
    function prune(node) {
        if (!node) return null;
        node.left = prune(node.left);
        node.right = prune(node.right);
        const remove = node.left === node.right && node.value === target;
        show(remove ? "DELETE" : "KEEP", remove ? "Matching leaf · return null."
            : node.left ? "A left child remains." : node.right ? "A right child remains." : "Leaf value differs from the target.",
            () => build(node, remove));
        return remove ? null : node;
    }
    tree = prune(tree);
    const result = [], queue = [tree];
    for (const node of queue) {
        result.push(node?.value ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", tree ? "No matching leaves remain." : "The tree is empty.", () => build(), result);
}

export default {
    id: 1325, title, stageOnly: true,
    subtitle: "Prune both children before testing whether their parent is now a matching leaf.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,2,3,2,null,2,4]"},
        {"key":"target","type":"number","label":"Target","placeholder":"2"}
    ],
    presets: [
        {"name":"Cascade","input":{"root":"[1,2,3,2,null,2,4]","target":2}},
        {"name":"Empty result","input":{"root":"[2,2,2]","target":2}},
        {"name":"Keep parent","input":{"root":"[1,null,2,3]","target":2}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => 1 + roll(3))), target: 1 + roll(3) };
    },
    code: `class Solution {
public:
    TreeNode* removeLeafNodes(TreeNode* root, int target) {
        if (! root)
            return root;

        root->left = removeLeafNodes(root->left, target);
        root->right = removeLeafNodes(root->right, target);

        if (root->left == root->right && root->val == target)
            return NULL;

        return root;
    }
};`.split("\n"),
    trace
};
