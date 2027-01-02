import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1361. Validate Binary Tree Nodes";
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
        const [metric, ...rows] = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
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

export function trace({ n, leftChild, rightChild }) {
    if (!Number.isInteger(n) || n < 1 || ![leftChild, rightChild].every(a =>
        a.length === n && a.every(x => Number.isInteger(x) && x >= -1 && x < n)))
        throw Error("Supply n child indices per side, each from -1 to n − 1.");
    const show = playback(), parent = Array(n).fill(-1), sizes = Array(n).fill(0);
    let focus = 0, root = -1;
    const build = () => {
        const start = Math.max(0, Math.min(focus - 2, n - 6));
        const nodes = parent.slice(start, start + 6).map((_, i) => start + i);
        return ["Nodes " + n,
            ["Node", nodes, nodes.map(i => i === focus ? "brass" : i === root ? "teal" : "neutral")],
            ["Parent", nodes.map(i => parent[i]), nodes.map(i => parent[i] === -1 ? "indigo" : "teal")],
            ["Subtree", nodes.map(i => sizes[i] || "·"), nodes.map(i => sizes[i] ? "emerald" : "neutral")],
            ["Root", root < 0 ? [] : [root], ["brass"]]
        ];
    };
    show("INITIALIZE", "Each node starts without a parent.", build);
    for (let i = 0; i < n; i++) {
        for (const child of [leftChild[i], rightChild[i]]) {
            if (child === -1) continue;
            focus = child;
            if (parent[child] !== -1)
                return show("INVALID", "Node " + child + " already has a parent · false", build, false);
            parent[child] = i;
            show("LINK", "Assign " + i + " as parent of " + child + ".", build);
        }
    }
    const roots = parent.filter(v => v === -1).length;
    if (roots !== 1) return show("INVALID", "Found " + roots + " roots instead of one · false", build, false);
    root = focus = parent.indexOf(-1);
    show("ROOT", "Start DFS at the only parentless node.", build);
    // Push right before left so each left subtree returns first.
    const stack = [[root, false]];
    while (stack.length) {
        const [i, returning] = stack.pop();
        if (i === -1) continue;
        focus = i;
        if (!returning) {
            stack.push([i, true], [rightChild[i], false], [leftChild[i], false]);
            show("DESCEND", "Visit node " + i + " before its children.", build);
        } else {
            const l = sizes[leftChild[i]] ?? 0, r = sizes[rightChild[i]] ?? 0;
            sizes[i] = l + r + 1;
            show("RETURN", "Node " + i + " · " + l + " + " + r + " + 1 = " + sizes[i], build);
        }
    }
    const valid = sizes[root] === n;
    return show(valid ? "COMPLETE" : "INVALID", "Reached " + sizes[root] + " of " + n + " · " + valid, build, valid);
}

export default {
    id: 1361, title, stageOnly: true,
    subtitle: "Reject repeated parents, find the unique root and count its subtree in postorder.",
    fields: [
        {key: "n", type: "number", label: "Nodes"},
        {key: "leftChild", type: "array", label: "Left children (-1 for none)"},
        {key: "rightChild", type: "array", label: "Right children (-1 for none)"}
    ],
    presets: [
        {name: "One tree", input: {n: 4, leftChild: [1,-1,3,-1], rightChild: [2,-1,-1,-1]}},
        {name: "Two parents", input: {n: 4, leftChild: [1,-1,3,-1], rightChild: [2,3,-1,-1]}},
        {name: "No root", input: {n: 2, leftChild: [1,0], rightChild: [-1,-1]}},
        {name: "Detached cycle", input: {n: 4, leftChild: [1,-1,3,2], rightChild: [-1,-1,-1,-1]}}
    ],
    randomInput() {
        const n = 3 + roll(6);
        const leftChild = Array(n).fill(-1), rightChild = [...leftChild];
        for (let i = 1; i < n; i++) (i % 2 ? leftChild : rightChild)[(i - 1) >> 1] = i;
        if (roll(2)) leftChild[n - 1] = roll(n);
        return { n, leftChild, rightChild };
    },
    code: `class Solution {
    int dfs(vector<int>& leftChild, vector<int>& rightChild, int i)
    {
        if (i == -1)
            return 0;

        int l = dfs(leftChild, rightChild, leftChild[i]);
        int r = dfs(leftChild, rightChild, rightChild[i]);

        return l + r + 1;
    }

public:
    bool validateBinaryTreeNodes(int n, vector<int>& leftChild, vector<int>& rightChild) {
        vector<int> parent(n, -1);

        for (int i = 0; i < n; ++i)
        {
            if (leftChild[i] != -1)
            {
                if (parent[leftChild[i]] != -1)
                    return false;

                parent[leftChild[i]] = i;
            }

            if (rightChild[i] != -1)
            {
                if (parent[rightChild[i]] != -1)
                    return false;

                parent[rightChild[i]] = i;
            }
        }

        if (count(begin(parent), end(parent), -1) != 1)
            return false;

        int root = find(begin(parent), end(parent), -1) - begin(parent);

        return dfs(leftChild, rightChild, root) == n;
    }
};`.split("\n"),
    trace
};
