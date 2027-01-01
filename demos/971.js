import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "971. Flip Binary Tree To Match Preorder Traversal";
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
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 270;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                plot(svg, width, state);
                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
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
    if (!Array.isArray(values) || !Number.isInteger(values[0]) ||
        values.some(v => v !== null && !Number.isInteger(v))) throw Error("Use a level-order array with null gaps.");
    const nodes = [];
    function add(value, parent) {
        if (value == null) return null;
        const node = { value, id: nodes.length, parent };
        nodes.push(node);
        return node;
    }
    add(values[0], null);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node);
        node.right = add(values[i++], node);
    }
    if (values.slice(i).some(v => v !== null)) throw Error("Each node needs a parent.");
    return nodes;
}

function treeView(active, labels, flipped = []) {
    const tree = [];
    function visit(node, level, offset) {
        if (!node || level > 2) return;
        const swap = flipped.includes(node.value);
        tree.push({ level, offset, value: node.value, parent: node.parent?.id, id: node.id,
            label: labels[node.id], active: node === active, swap });
        visit(swap ? node.right : node.left, level + 1, offset - 1 / 2 ** level);
        visit(swap ? node.left : node.right, level + 1, offset + 1 / 2 ** level);
    }
    visit(active.parent?.parent ?? active.parent ?? active, 0, 0);
    return tree;
}

function plot(svg, width, { tree }) {
    const points = new Map();
    for (const node of tree) {
        const x = width / 2 + node.offset * (width - 60) / 4, y = 100 + node.level * 66;
        const p = points.get(node.parent);
        points.set(node.id, { x, y });
        if (p) svg.appendChild(svgEl("line", { x1: p.x, y1: p.y, x2: x, y2: y,
            stroke: node.active ? TONES.brass.border : TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const node of tree) {
        const { x, y } = points.get(node.id);
        const tone = node.active ? "brass" : node.swap ? "emerald" : node.label != null ? "teal" : "neutral";
        drawPill(svg, x, y, 78, 34, node.value + (node.label == null ? "" : " → " + node.label),
            { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 14 });
    }
}

function trace({ root, voyage }) {
    const nodes = parseTree(root), show = playback(), flips = [];
    const permutation = a => a.length === nodes.length && new Set(a).size === a.length &&
        a.every(x => Number.isInteger(x) && x >= 1 && x <= nodes.length);
    if (!permutation(nodes.map(n => n.value)) || !permutation(voyage))
        throw Error("Use each value from 1 to n once in both inputs.");
    let i = 0, frames = 0;
    function frame(node, phase, note, result) {
        frames++;
        return show(phase, note, () => ({
            tree: treeView(node, [], flips),
            rows: [
                ["Voyage", voyage, voyage.map((_, k) => k < i ? "teal" : k === i ? "brass" : "neutral")],
                ["Flips", result ?? flips, flips.map(() => "emerald")]
            ]
        }), result);
    }
    function travel(node) {
        if (!node || i === voyage.length) return true;
        if (node.value !== voyage[i]) {
            frame(node, "MISMATCH", "Expected " + voyage[i] + " but reached " + node.value + ".");
            return false;
        }
        const saved = ++i;
        frame(node, "MATCH", "Consume " + node.value + " and try the left branch first.");
        if (travel(node.left) && travel(node.right)) return true;
        i = saved;
        frame(node, "RETRY", "Restore index " + i + " and try the right branch first.");
        // Beyond playback, swapping a lone child would repeat the same failed traversal.
        if (frames > 100 && (!node.left || !node.right)) return false;
        if (travel(node.right) && travel(node.left)) {
            flips.push(node.value);
            frame(node, "FLIP", "Both branches match. Record " + node.value + ".");
            return true;
        }
        return false;
    }
    const ok = travel(nodes[0]);
    if (!ok) {
        flips.length = 0;
        i = 0;
    }
    return frame(nodes[0], "COMPLETE", ok ? "Voyage matched · flips " + flips.length : "No matching preorder.",
        ok ? flips : [-1]);
}

export default {
    id: 971, title, stageOnly: true,
    subtitle: "Try left first. Restore the voyage index before trying right first.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,2,3]"},
        {"key":"voyage","type":"array","label":"Target preorder","placeholder":"1,3,2"}
    ],
    presets: [
        {"name":"Flip root","input":{"root":"[1,2,3]","voyage":[1,3,2]}},
        {"name":"Nested flips","input":{"root":"[1,2,3,4,5]","voyage":[1,3,2,5,4]}},
        {"name":"Already matched","input":{"root":"[1,null,2]","voyage":[1,2]}},
        {"name":"Wrong start","input":{"root":"[1,2]","voyage":[2,1]}}
    ],
    randomInput() {
        const voyage = [1, ...(roll(2) ? [2,5,4] : [2,4,5]), 3];
        if (roll(2)) voyage.splice(1, 0, voyage.pop());
        return { root: "[1,2,3,4,5]", voyage };
    },
    code: `class Solution {
    bool travel(TreeNode *root, vector<int>& voyage, int& i, vector<int>& ret)
    {
        // end case
        if (! root || i == voyage.size())
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        // not match the voyage,\x20
        // this is an invalid traversal
        if (root->val != voyage[i])
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        // consume the current node since it matches the voyage.
        ++ i;
\x20\x20\x20\x20\x20\x20\x20\x20
        // make a backup of the index
        // we will need it when we try to flip the path
        int tmp = i;
\x20\x20\x20\x20\x20\x20\x20\x20
        // if every goes smoothly, no flip, no record, good.
        if (travel(root->left, voyage, i, ret) && travel(root->right, voyage, i, ret))
        {
            return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // if things went sour...
        // we restore the index and flip the subtrees, and try again.
        i = tmp;
\x20\x20\x20\x20\x20\x20\x20\x20
        // if this time we got a valid path, we record the node.
        if (travel(root->right, voyage, i, ret) && travel(root->left, voyage, i, ret))
        {
            ret.push_back(root->val);
            return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // if even flip won't help, then we are on a invalid path...sad.
        return false;
    }
\x20\x20\x20\x20
public:
    vector<int> flipMatchVoyage(TreeNode* root, vector<int>& voyage) {
        int i = 0;
        vector<int> ret;
        int r = travel(root, voyage, i, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (r)
            return ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        return {-1};
    }
};`.split("\n"),
    trace
};
