import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "987. Vertical Order Traversal of a Binary Tree";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result, focus) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 284;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, focus);
                drawCard(svg, 16, 270, width - 32, top - 262);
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

function parseTree(root) {
    const values = JSON.parse(root);
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Use a level-order array with null gaps.");
    const nodes = [];
    function add(value, parent, col) {
        if (value == null) return null;
        const node = { value, parent, col, id: nodes.length };
        nodes.push(node);
        return node;
    }
    add(values[0], null, 0);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node, node.col - 1);
        node.right = add(values[i++], node, node.col + 1);
    }
    return nodes[0];
}

function plot(svg, width, focus) {
    if (!focus) return;
    const root = focus.parent?.parent ?? focus.parent ?? focus;
    function visit(node, x, y, gap, depth) {
        if (depth < 3) {
            for (const child of [node.left, node.right]) {
                if (!child) continue;
                const next = x + (child === node.left ? -gap : gap);
                svg.appendChild(svgEl("line", { x1: x, y1: y, x2: next, y2: y + 50,
                    stroke: TONES.neutral.border, "stroke-width": 2 }));
                visit(child, next, y + 50, gap / 2, depth + 1);
            }
        }
        const tone = node === focus ? TONES.brass : node.col === focus.col ? TONES.teal : TONES.neutral;
        drawPill(svg, x, y, 40, 32, node.value, { ...tone, fontFamily: FONT_MONO, fontSize: 15 });
    }
    visit(root, width / 2, 86, Math.min(160, (width - 48) / 4), 0);
}

function trace({ root }) {
    const tree = parseTree(root), show = playback(), columns = new Map(), result = [];
    const queue = tree ? [tree] : [];
    let head = 0, h = 0;
    while (head < queue.length) {
        let size = queue.length - head;
        while (size--) {
            const node = queue[head++], col = node.col;
            if (!columns.has(col)) columns.set(col, []);
            columns.get(col).push([h, node.value]);
            if (node.left) queue.push(node.left);
            if (node.right) queue.push(node.right);
            show("BFS", "Record the row and value in this column.", () => [
                ["Position", ["row " + h, "col " + col], ["brass", "teal"]],
                ["Column", columns.get(col).slice(-5).map(pair => pair.join(", "))],
                ["Queue", queue.slice(head, head + 6).map(n => n.value)]
            ], undefined, node);
        }
        h++;
    }
    const output = () => [result.length > 4 ? "Last 4" : "Columns",
        result.slice(-4).map(row => "[" + row.join(",") + "]")];
    for (const col of [...columns.keys()].sort((a, b) => a - b)) {
        const pairs = columns.get(col);
        pairs.sort(([r, v], [s, w]) => r - s || v - w);
        result.push(pairs.map(pair => pair[1]));
        show("COLUMN " + col, "Sort by row, then by value for ties.", () => [
            ["Rows", pairs.slice(0, 6).map(p => p[0])],
            ["Values", result.at(-1).slice(0, 6)], output()
        ], undefined, queue.find(n => n.col === col));
    }
    return show("COMPLETE", result.length + " columns from left to right.", () => [output()], result, tree);
}

export default {
    id: 987, title, stageOnly: true,
    subtitle: "Visit one level at a time, then sort each column by row and value.",
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps (JSON)","placeholder":"[3,9,20,null,null,15,7]"}
    ],
    presets: [
        {"name":"Five columns","input":{"root":"[3,9,20,null,null,15,7]"}},
        {"name":"Same position","input":{"root":"[1,2,3,4,6,5,7]"}},
        {"name":"Single column","input":{"root":"[8]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => roll(30))) };
    },
    code: `class Solution {
public:
    vector<vector<int>> verticalTraversal(TreeNode* root) {
        map<int, vector<pair<int, int>>> lst;

        queue<pair<TreeNode*, int>> que;
        int size = 0;
        int h = 0;

        que.push({root, 0});

        while (size = que.size())
        {
            while (size --)
            {
                auto u = que.front();
                que.pop();

                lst[u.second].push_back({h, u.first->val});

                if (u.first->left)
                    que.push({u.first->left, u.second - 1});

                if (u.first->right)
                    que.push({u.first->right, u.second + 1});
            }

            ++ h;
        }

        vector<vector<int>> ret;

        for (auto& n : lst)
        {
            sort(begin(n.second), end(n.second));

            ret.push_back({});

            for (auto& x : n.second)
                ret.back().push_back(x.second);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
