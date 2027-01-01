import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1026. Maximum Difference Between Node and Ancestor";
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
    const tree = parseTree(root), path = [], show = playback();
    if (!tree) throw Error("Enter a nonempty tree.");
    let best = 0, pair = [tree.value, tree.value];
    function visit(node, low, high) {
        if (!node) return;
        path.push(node);
        const v = node.value;
        for (const bound of [low, high]) {
            const diff = Math.abs(v - bound);
            if (diff > best) {
                best = diff;
                pair = [bound, v];
            }
        }
        show("COMPARE", "Check " + v + " against both bounds before extending the path.", () => frame(path, [
            ["Min / max", [low, high], ["teal", "teal"]],
            ["Gaps", [Math.abs(v - low), Math.abs(v - high)], ["brass", "brass"]],
            ["Best", [best], ["emerald"]]
        ]));
        low = Math.min(low, v);
        high = Math.max(high, v);
        visit(node.left, low, high);
        visit(node.right, low, high);
        path.pop();
    }
    visit(tree, tree.value, tree.value);
    return show("COMPLETE", "Maximum ancestor difference · " + best, () => frame([tree], [
        ["Pair", pair, ["teal", "brass"]], ["Gap", [best], ["emerald"]]
    ]), best);
}

export default {
    id: 1026, title, stageOnly: true,
    subtitle: "Compare each node with the smallest and largest ancestors on its path.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[8,3,10,1,6,null,14,null,null,4,7,13]"}
    ],
    presets: [
        {"name":"Branch extremes","input":{"root":"[8,3,10,1,6,null,14,null,null,4,7,13]"}},
        {"name":"Chain","input":{"root":"[1,null,9,3]"}},
        {"name":"Equal values","input":{"root":"[5,5,5]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 3 + roll(6) }, () => roll(50))) };
    },
    code: `class Solution {
public:
    void rec(TreeNode *root, int l, int r, int &m)
    {
        if (! root)
            return ;

        m = max(m, abs(root->val - l));
        m = max(m, abs(root->val - r));

        l = min(l, root->val);
        r = max(r, root->val);

        rec(root->left, l, r, m);
        rec(root->right, l, r, m);
    }

    int maxAncestorDiff(TreeNode* root) {
        int m = 0;
        rec(root, root->val, root->val, m);

        return m;
    }
};`.split("\n"),
    trace
};
