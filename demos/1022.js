import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1022. Sum of Root To Leaf Binary Numbers";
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
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76 + 160;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, state);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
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

// Snapshot three levels around the current branch, preserving left/right slots.
function frame(path, rows) {
    const tree = [];
    function visit(node, level, slot) {
        if (!node || level === 3) return;
        tree.push({ value: node.value, level, slot, active: path.includes(node), focus: node === path.at(-1) });
        visit(node.left, level + 1, slot * 2);
        visit(node.right, level + 1, slot * 2 + 1);
    }
    visit(path.at(-3) ?? path[0], 0, 0);
    return { tree, rows };
}

function plot(svg, width, { tree }) {
    const span = Math.min(width - 56, 640);
    const x = (level, slot) => width / 2 + span * ((slot + .5) / 2 ** level - .5);
    for (const { level, slot, active } of tree) {
        if (level) svg.appendChild(svgEl("line", {
            x1: x(level - 1, slot >> 1), y1: 42 + level * 54,
            x2: x(level, slot), y2: 96 + level * 54,
            stroke: active ? TONES.teal.border : TONES.neutral.border, "stroke-width": 2
        }));
    }
    for (const { value, level, slot, active, focus } of tree) {
        drawPill(svg, x(level, slot), 96 + level * 54, Math.max(40, String(value).length * 7 + 16), 36, value,
            { ...(focus ? TONES.brass : active ? TONES.teal : TONES.neutral), fontSize: 16, fontFamily: FONT_MONO });
    }
}

function parseTree(root) {
    const values = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Enter a level-order array with null gaps.");
    const nodes = [];
    function add(value) {
        if (value == null) return null;
        const node = { value };
        nodes.push(node);
        return node;
    }
    let i = 0;
    const first = add(values[i++]);
    for (const node of nodes) {
        node.left = add(values[i++]);
        node.right = add(values[i++]);
    }
    return first;
}

function trace({ root }) {
    const tree = parseTree(root), path = [], leaves = [], show = playback();
    function visit(node, acc) {
        if (!node) return 0;
        path.push(node);
        const bit = node.value;
        if (bit !== 0 && bit !== 1) throw Error("Use only binary digits.");
        const next = (acc << 1) + bit;
        const leaf = !node.left && !node.right;
        if (leaf) leaves.push(next);
        const build = () => frame(path, [
            ["Bits", path.slice(-10).map(n => n.value)],
            ["Shift", [acc + " × 2 + " + bit + " = " + next], ["brass"]],
            ["Leaves", leaves.slice(-6), leaves.slice(-6).map(() => "teal")]
        ]);
        show(leaf ? "LEAF" : "DESCEND", leaf ? "Return " + next + " for this path." : "Pass " + next + " to both children.", build);
        const sum = leaf ? next : visit(node.left, next) + visit(node.right, next);
        if (!leaf) show("COMBINE", "Children return a total of " + sum + ".", build);
        path.pop();
        return sum;
    }
    const result = visit(tree, 0);
    return show("COMPLETE", "Sum of all paths · " + result, () => frame(tree ? [tree] : [], [
        ["Leaves", leaves.slice(-6)], ["Total", [result], ["emerald"]]
    ]), result);
}

export default {
    id: 1022, title, stageOnly: true,
    subtitle: "Shift the path value left and add the next bit. Sum the leaves.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,0,1,0,1,0,1]"}
    ],
    presets: [
        {"name":"Four paths","input":{"root":"[1,0,1,0,1,0,1]"}},
        {"name":"Right branch","input":{"root":"[1,null,0,1]"}},
        {"name":"Single bit","input":{"root":"[0]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 3 + roll(6) }, () => roll(2))) };
    },
    code: `class Solution {
public:
    int rec(TreeNode *root, int acc)
    {
        if (! root)
            return 0;

        acc <<= 1;
        acc += root->val;

        if (! root->left && ! root->right)
            return acc;

        return rec(root->left, acc) + rec(root->right, acc);
    }

    int sumRootToLeaf(TreeNode* root) {
        return rec(root, 0);
    }
};`.split("\n"),
    trace
};
