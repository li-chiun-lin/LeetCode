import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1008. Construct Binary Search Tree from Preorder Traversal";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + chart.height;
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
                plot(svg, width, chart);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function plot(svg, width, { tree, focus }) {
    const pitch = Math.min(92, (width - 70) / Math.max(1, tree.length - 1));
    const points = new Map(tree.map(({ value, depth }, i) => [value, {
        x: width / 2 + (i - (tree.length - 1) / 2) * pitch, y: 100 + depth * 48
    }]));
    for (const { value, parent } of tree) {
        const p = points.get(parent), q = points.get(value);
        if (p) svg.appendChild(svgEl("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y,
            stroke: TONES.indigo.border, "stroke-width": 2 }));
    }
    for (const [v, { x, y }] of points) {
        drawPill(svg, x, y, Math.min(64, pitch * 1.85), 34, v, {
            ...(v === focus ? TONES.brass : TONES.teal), fontSize: 16
        });
    }
}

function construct({ preorder }, bounded) {
    if (!preorder.length || preorder.length > 100 || !preorder.every(Number.isInteger) ||
        new Set(preorder).size !== preorder.length) throw Error("Use 1 to 100 distinct integers.");
    const show = playback(), nodes = [], result = [];
    let i = 0;
    function build(index, focus) {
        const start = Math.max(0, Math.min(index - 4, preorder.length - 9));
        const values = preorder.slice(start, start + 9);
        const rows = [[start ? "From " + start : "Preorder", values,
            values.map((_, j) => j + start === index ? "brass" : j + start < index ? "teal" : "neutral")]];
        if (result.length) rows.push([result.length > 12 ? "First 12" : "Level order", result.slice(0, 12).map(v => v ?? "null")]);
        let root = focus || nodes[0];
        for (let d = 0; d < 3 && root.parent; d++) root = root.parent;
        const tree = [];
        function visit(node, depth) {
            if (!node || depth > 3) return;
            visit(node.left, depth + 1);
            tree.push({ value: node.value, depth, parent: node.parent?.value });
            visit(node.right, depth + 1);
        }
        visit(root, 0);
        return { rows, chart: { height: 200, tree, focus: focus?.value } };
    }
    function attach(index, parent, side) {
        const node = { value: preorder[index], parent };
        if (parent) parent[side] = node;
        nodes.push(node);
        return node;
    }
    function split(start, len, parent, side) {
        if (start >= preorder.length || len <= 0) return;
        let ll = 0, idx = start + 1;
        while (ll < len && idx < preorder.length && preorder[idx] < preorder[start]) {
            ll++;
            idx++;
        }
        const node = attach(start, parent, side);
        show("PARTITION", "Root " + node.value + " · left " + ll + " · right " + (len - ll - 1), () => build(start, node));
        if (ll) split(start + 1, ll, node, "left");
        if (ll !== len) split(idx, len - ll - 1, node, "right");
        return node;
    }
    function travel(upper, parent, side) {
        if (i >= preorder.length) return;
        if (preorder[i] > upper) {
            show("BACKTRACK", preorder[i] + " exceeds " + upper + ". Leave it for an ancestor.", () => build(i, parent));
            return;
        }
        const node = attach(i++, parent, side);
        show("ATTACH", "Take " + node.value + " under upper bound " + (upper === Infinity ? "∞" : upper) + ".", () => build(i - 1, node));
        travel(node.value, node, "left");
        travel(upper, node, "right");
        return node;
    }
    const root = bounded ? travel(Infinity) : split(0, preorder.length);
    const queue = [root];
    for (const node of queue) {
        result.push(node?.value ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", "Level order · " + nodes.length + " nodes. Trim trailing nulls.", () => build(preorder.length), result);
}

export default {
    id: 1008, title, stageOnly: true,
    subtitle: "Build the root before its left and right subtrees.",
    fields: [
        { key: "preorder", type: "array", label: "Preorder", placeholder: "8,5,1,7,10,12" }
    ],
    presets: [
        { name: "Balanced", input: { preorder: [8,5,1,7,10,12] } },
        { name: "Interior gaps", input: { preorder: [6,2,4,9,7] } },
        { name: "Right spine", input: { preorder: [1,2,3,4] } }
    ],
    randomInput() {
        function visit(lo, hi) {
            if (lo > hi) return [];
            const root = lo + roll(hi - lo + 1);
            return [root, ...visit(lo, root - 1), ...visit(root + 1, hi)];
        }
        return { preorder: visit(1, 7) };
    },
    approaches: [{
        name: "C++ · Split the range",
        subtitle: "Scan the smaller prefix after each root to find the left subtree.",
        code: `class Solution {
public:
    TreeNode* rec(vector<int> &po, int start, int len)
    {
        if (start >= po.size() || len <= 0)
            return NULL;

        int ll = 0;
        int idx = start + 1;

        while (ll < len && idx < po.size() && po[idx] < po[start])
        {
            ++ ll;
            ++ idx;
        }

        return new TreeNode(po[start],
                            ll == 0   ? NULL : rec(po, start + 1, ll),
                            ll == len ? NULL : rec(po, start + 1 + ll, len - ll - 1)
                           );
    }

    TreeNode* bstFromPreorder(vector<int>& preorder) {
        return rec(preorder, 0, preorder.size());
    }
};`.split("\n"),
        trace: input => construct(input, false)
    }, {
        name: "C++ · Upper bound",
        subtitle: "Share a cursor and leave larger values for an ancestor.",
        code: `class Solution {
    TreeNode* travel(vector<int>& preorder, int& i, int ub)
    {
        if (i >= preorder.size() || preorder[i] > ub)
            return NULL;

        auto t = new TreeNode(preorder[i ++]);
        t->left = travel(preorder, i, t->val);
        t->right = travel(preorder, i, ub);

        return t;
    }

public:
    TreeNode* bstFromPreorder(vector<int>& preorder) {
        int i = 0;

        return travel(preorder, i, INT_MAX);
    }
};`.split("\n"),
        trace: input => construct(input, true)
    }]
};
