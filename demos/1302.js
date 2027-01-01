import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1302. Deepest Leaves Sum";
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

function trace({ root }, breadthFirst) {
    const first = parseTree(root), show = playback();
    if (!first) throw Error("Enter a nonempty tree.");
    const pending = [first], sums = [];
    let head = 0, sum = 0, current = first;
    function build() {
        const next = breadthFirst ? pending.slice(head, head + 6) : pending.slice(-6).reverse();
        return { scene: branch(current), rows: [
            [breadthFirst ? "Queue" : "Stack", next.map(n => n.value), ["indigo"]],
            ["Depth", [current.depth], ["brass"]],
            breadthFirst ? ["Level sum", [sum], ["teal"]]
                : ["Leaf sums", sums.slice(-8), sums.slice(-8).map((_, i) =>
                    i + Math.max(0, sums.length - 8) === current.depth ? "teal" : "neutral")]
        ] };
    }
    if (breadthFirst) {
        while (head < pending.length) {
            let size = pending.length - head;
            sum = 0;
            current = pending[head];
            show("NEW LEVEL", "Reset the sum for " + size + " nodes.", build);
            while (size--) {
                current = pending[head++];
                current.visited = true;
                if (current.left === current.right) {
                    sum += current.value;
                    show("LEAF", "Add " + current.value + " to this level.", build);
                } else {
                    if (current.left) pending.push(current.left);
                    if (current.right) pending.push(current.right);
                    show("ENQUEUE", "Queue children for the next level.", build);
                }
            }
        }
    } else {
        while (pending.length) {
            current = pending.pop();
            current.visited = true;
            if (current.depth >= sums.length) sums.push(0);
            if (current.left === current.right) {
                sums[current.depth] += current.value;
                show("LEAF", "Add " + current.value + " at depth " + current.depth + ".", build);
            } else {
                // Push right first to reproduce left-first recursion.
                if (current.right) pending.push(current.right);
                if (current.left) pending.push(current.left);
                show("DESCEND", "Visit children from left to right.", build);
            }
        }
        sum = sums.at(-1);
    }
    return show("COMPLETE", "Deepest leaves sum to " + sum + ".", () => ({
        scene: branch(first), rows: [
            ["Depth", [breadthFirst ? current.depth : sums.length - 1], ["indigo"]],
            ["Leaf sum", [sum], ["emerald"]]
        ]
    }), sum);
}

export default {
    id: 1302, title, stageOnly: true,
    subtitle: "Add only leaf values. Keep the sum from the last depth reached.",
    fields: [
        {key: "root",type: "text",label: "Level order (JSON)",placeholder: "[1,2,3,4,5,null,6,7,null,null,null,null,8]"}
    ],
    presets: [
        {name: "Uneven depths",input: {root: "[1,2,3,4,5,null,6,7,null,null,null,null,8]"}},
        {name: "Full tree",input: {root: "[1,2,3,4,5,6,7]"}},
        {name: "One leaf",input: {root: "[9]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({length: 3 + roll(10)}, () => 1 + roll(30))) };
    },
    approaches: [
        { name: "DFS · Leaf sums by depth", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
    void travel(TreeNode *root, int l, vector<int> &ret)
    {
        if (! root)
            return ;

        if (l >= ret.size())
            ret.push_back(0);

        if (root->left == root->right)
            ret[l] += root->val;
        else
        {
            travel(root->left, l + 1, ret);
            travel(root->right, l + 1, ret);
        }
    }

public:
    int deepestLeavesSum(TreeNode* root) {
        vector<int> ret;

        travel(root, 0, ret);

        return ret.back();
    }
};`.split("\n") },
        { name: "BFS · Reset each level", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
public:
    int deepestLeavesSum(TreeNode* root) {
        int ret = 0;
        int s = 0;
        queue<TreeNode*> que;

        que.push(root);

        while (s = que.size())
        {
            ret = 0;

            while (s --)
            {
                auto u = que.front();
                que.pop();

                if (u->left == u->right)
                    ret += u->val;
                else
                {
                    if (u->left)
                        que.push(u->left);

                    if (u->right)
                        que.push(u->right);
                }
            }
        }

        return ret;
    }
};`.split("\n") }
    ]
};
