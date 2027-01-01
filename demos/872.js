import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "872. Leaf-Similar Trees";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 103 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function tree(text) {
    const values = JSON.parse(text);
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Use a JSON array with null gaps.");
    const queue = [];
    function add(value) {
        if (value == null) return null;
        const node = { value };
        queue.push(node);
        return node;
    }
    const root = add(values[0]);
    let i = 1;
    for (const node of queue) {
        node.left = add(values[i++]);
        node.right = add(values[i++]);
    }
    return root;
}

function trace({ root1, root2 }) {
    const show = playback(), leaves = [[], []], path = [];
    const rows = () => leaves.map((list, i) => [
        "Tree " + (i + 1), list.slice(-6), list.slice(-6).map(() => i ? "teal" : "indigo")
    ]);
    function visit(node, t) {
        if (!node) return;
        path.push(node.value);
        const leaf = !node.left && !node.right;
        if (leaf) leaves[t].push(node.value);
        show(leaf ? "LEAF" : "DESCEND", "Tree " + (t + 1) + (leaf ? " · append " : " · visit ") + node.value, () => [
            ["Path", path.slice(-6), path.slice(-6).map(v => "brass")], ...rows()
        ]);
        visit(node.left, t);
        visit(node.right, t);
        path.pop();
    }
    visit(tree(root1), 0);
    visit(tree(root2), 1);
    const [a, b] = leaves;
    const same = a.length === b.length && a.every((v, i) => v === b[i]);
    return show("COMPARE", same ? "Both leaf sequences match." : "The leaf sequences differ.", () => [
        ...rows(), ["Lengths", [a.length, b.length]], ["Equal", [same], [same ? "emerald" : "crimson"]]
    ], same);
}

export default {
    id: 872, title, stageOnly: true,
    subtitle: "Collect leaves from left to right in each tree and compare their order.",
    fields: [
        {key: "root1", type: "text", label: "First tree (level-order JSON)", placeholder: "[1,2,3,4,5]"},
        {key: "root2", type: "text", label: "Second tree (level-order JSON)", placeholder: "[8,4,9,null,null,5,3]"}
    ],
    presets: [
        {name: "Different shapes", input: {root1: "[1,2,3,4,5]", root2: "[8,4,9,null,null,5,3]"}},
        {name: "Swapped leaves", input: {root1: "[1,2,3]", root2: "[1,3,2]"}},
        {name: "Single leaf", input: {root1: "[7]", root2: "[2,null,7]"}}
    ],
    randomInput() {
        const a = roll(10), b = roll(10);
        return { root1: JSON.stringify([1,a,b]), root2: JSON.stringify([2,a,3,null,roll(2) ? b : roll(10)]) };
    },
    code: `class Solution {
public:
    void rec(TreeNode *root, vector<int> &ord)
    {
        if (! root)
            return;

        if (! root->left && ! root->right)
            ord.push_back(root->val);

        rec(root->left, ord);
        rec(root->right, ord);
    }
    bool leafSimilar(TreeNode* root1, TreeNode* root2) {
        vector<int> ord1;
        vector<int> ord2;

        rec(root1, ord1);
        rec(root2, ord2);

        return ord1 == ord2;
    }
};`.split("\n"),
    trace
};
