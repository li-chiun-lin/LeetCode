import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1305. All Elements in Two Binary Search Trees";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + scene.height;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, scene);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(230, space / columns);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function parseTree(raw) {
    const values = JSON.parse(raw);
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Use a level-order array with null gaps.");
    const nodes = [];
    function add(value, parent) {
        if (value == null) return null;
        const node = { value, parent, depth: parent ? parent.depth + 1 : 0 };
        nodes.push(node);
        return node;
    }
    const root = add(values[0], null);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node);
        node.right = add(values[i++], node);
    }
    return root;
}

// Keep the current node and up to two ancestors in view.
function branch(focus) {
    const nodes = [];
    function visit(node, parent, level, x) {
        if (!node || level > 2) return;
        const index = nodes.length;
        nodes.push({ parent, level, x, value: node.value, tone: node === focus ? "brass"
            : node.visited ? "teal" : "neutral" });
        visit(node.left, index, level + 1, x - 1 / (4 << level));
        visit(node.right, index, level + 1, x + 1 / (4 << level));
    }
    visit(focus?.parent?.parent ?? focus?.parent ?? focus, -1, 0, 0.5);
    return { nodes, height: nodes.length ? 172 : 0 };
}

function plot(svg, width, { nodes }) {
    const points = nodes.map(({ x, level }) => ({
        x: width / 2 + (x - 0.5) * Math.min(width - 48, 600), y: 106 + level * 56
    }));
    nodes.forEach(({ parent }, i) => {
        if (parent < 0) return;
        svg.appendChild(svgEl("line", { x1: points[parent].x, y1: points[parent].y,
            x2: points[i].x, y2: points[i].y, stroke: TONES.indigo.border, "stroke-width": 2 }));
    });
    nodes.forEach(({ value, tone }, i) => {
        drawPill(svg, points[i].x, points[i].y, 68, 36, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
    });
}

function trace({ root1, root2 }) {
    const show = playback(), ret = [];
    function inorder(root, label) {
        const stack = [];
        let node = root;
        const build = () => ({ scene: branch(node), rows: [
            ["Tree", [label], ["indigo"]],
            ["Ancestors", stack.slice(-5).map(n => n.value)],
            [ret.length > 10 ? "Last 10" : "Vector", ret.slice(-10), ret.slice(-10).map(() => "teal")]
        ] });
        show("INORDER", root ? "Descend left in tree " + label + "." : "Tree " + label + " is empty.", build);
        while (node || stack.length) {
            while (node) {
                stack.push(node);
                node = node.left;
            }
            node = stack.pop();
            node.visited = true;
            ret.push(node.value);
            show("APPEND", "Append " + node.value + " before visiting its right subtree.", build);
            node = node.right;
        }
    }
    inorder(parseTree(root1), 1);
    inorder(parseTree(root2), 2);
    const before = ret.slice(0, 12);
    ret.sort((a, b) => a - b);
    return show("SORT", "Sort all " + ret.length + " values, keeping duplicates.", () => ({
        scene: branch(null), rows: [
            ["Before", before],
            [ret.length > 12 ? "First 12" : "Sorted", ret.slice(0, 12), before.map(() => "emerald")]
        ]
    }), ret);
}

export default {
    id: 1305, title, stageOnly: true,
    subtitle: "Append both inorder traversals to the same vector, then sort all values together.",
    fields: [
        {key: "root1",type: "text",label: "First BST (level-order JSON)",placeholder: "[2,1,4]"},
        {key: "root2",type: "text",label: "Second BST (level-order JSON)",placeholder: "[1,0,3]"}
    ],
    presets: [
        {name: "Shared value",input: {root1: "[2,1,4]",root2: "[1,0,3]"}},
        {name: "Negative keys",input: {root1: "[-2,-5,null]",root2: "[3,null,8]"}},
        {name: "Empty first tree",input: {root1: "[]",root2: "[4,2,7]"}}
    ],
    randomInput() {
        function tree() {
            const x = roll(15) - 7;
            return JSON.stringify([x, x - 3, x + 3, null, x - 1, x + 1]);
        }
        return { root1: tree(), root2: tree() };
    },
    trace,
    code: `class Solution {
public:
    void rec(TreeNode *root, vector<int> &vec)
    {
        if (! root)
            return ;

        rec(root->left, vec);
        vec.push_back(root->val);
        rec(root->right, vec);
    }

    vector<int> getAllElements(TreeNode* root1, TreeNode* root2) {
        vector<int> ret;

        rec(root1, ret);
        rec(root2, ret);

        sort(ret.begin(), ret.end());

        return ret;
    }
};`.split("\n")
};
