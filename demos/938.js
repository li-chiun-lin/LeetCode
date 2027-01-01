import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "938. Range Sum of BST";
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
                const top = 286, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                plot(svg, width, state, pill);
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function plot(svg, width, { tree }, pill) {
    const sorted = [...tree].sort((a, b) => a.value - b.value);
    const pitch = Math.min(100, (width - 76) / Math.max(1, tree.length - 1));
    const points = new Map(sorted.map(({ value, level }, i) =>
        [value, [width / 2 + (i - (tree.length - 1) / 2) * pitch, 88 + 52 * level]]));
    for (const { value, parent } of tree) {
        if (!points.has(parent)) continue;
        const [x1, y1] = points.get(parent), [x2, y2] = points.get(value);
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const { value, tone } of tree) pill(...points.get(value), Math.min(74, pitch * 1.85), value, tone);
}

function trace({ root, low, high }) {
    const values = JSON.parse(root);
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)) ||
        !Number.isInteger(low) || !Number.isInteger(high) || low > high)
        throw Error("Use a level-order array and integer bounds with low ≤ high.");
    const nodes = [], show = playback();
    function add(value, parent) {
        if (value == null) return null;
        const node = { value, parent, depth: parent ? parent.depth + 1 : 0 };
        nodes.push(node);
        return node;
    }
    const start = add(values[0], null);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node);
        node.right = add(values[i++], node);
    }
    const contribution = node => low <= node.value && node.value <= high ? node.value : 0;
    function build(node, done = false) {
        const anchor = node?.parent?.parent ?? start;
        const visible = anchor ? [anchor] : [], tree = [];
        for (const v of visible) {
            const level = v.depth - anchor.depth;
            const tone = v === node && !done ? "brass" : v.sum === undefined ? "neutral" :
                contribution(v) ? "teal" : "crimson";
            tree.push({ value: v.value, parent: v.parent?.value, level, tone });
            if (level < 3) visible.push(...[v.left, v.right].filter(Boolean));
        }
        return { tree, rows: [
            ["Range", ["[" + low + ", " + high + "]"], ["indigo"]],
            ["L + R + own", [node?.left?.sum ?? 0, node?.right?.sum ?? 0, node ? contribution(node) : 0],
                ["neutral", "neutral", "brass"]],
            ["Subtotal", [node?.sum ?? 0], ["emerald"]]
        ] };
    }
    // Explicit return frames preserve postorder even on a long single branch.
    const stack = start ? [start] : [];
    while (stack.length) {
        const node = stack.pop();
        if (!node.entered) {
            node.entered = true;
            stack.push(node);
            if (node.right) stack.push(node.right);
            if (node.left) stack.push(node.left);
            continue;
        }
        node.sum = (node.left?.sum ?? 0) + (node.right?.sum ?? 0) + contribution(node);
        show("RETURN", "Node " + node.value + " contributes " + contribution(node) + ".", () => build(node));
    }
    const result = start?.sum ?? 0;
    return show("COMPLETE", "Sum of all values in range = " + result, () => build(start, true), result);
}

export default {
    id: 938, title, stageOnly: true,
    subtitle: "Visit both subtrees and add the node value only when it lies inside the inclusive range.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON with null gaps)","placeholder":"[10,5,15,3,7,null,18]"},
        {"key":"low","type":"number","label":"Lower bound","placeholder":"7"},
        {"key":"high","type":"number","label":"Upper bound","placeholder":"15"}
    ],
    presets: [
        {"name":"Inclusive ends","input":{"root":"[10,5,15,3,7,null,18]","low":7,"high":15}},
        {"name":"Inner range","input":{"root":"[10,5,15,3,7,13,18,1,null,6]","low":6,"high":10}},
        {"name":"No matches","input":{"root":"[5,2,8]","low":3,"high":4}}
    ],
    randomInput() {
        const x = 1 + roll(20);
        return { root: JSON.stringify([x + 4, x + 2, x + 6, x, x + 3, null, x + 7]),
            low: x + [0, 2, 3][roll(3)], high: x + [4, 6, 7][roll(3)] };
    },
    code: `class Solution {
public:
    int rangeSumBST(TreeNode* root, int low, int high) {
        if (! root)
            return 0;

        return rangeSumBST(root->left, low, high)
             + rangeSumBST(root->right, low, high)
             + (low <= root->val && root->val <= high
                ? root->val
                : 0);
    }
};`.split("\n"),
    trace
};
