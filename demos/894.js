import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "894. All Possible Full Binary Trees";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 170;
                let bottom = 78 + 222;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(39, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.floor((width - left - 28) / size));
                    const pitch = Math.min(Math.max(86, size + 32), (width - left - 28) / Math.min(cols, cells.length));
                    const y = bottom + 24;
                    bottom += 48 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, pitch, y };
                });
                const svg = createAtelierCanvas(width, bottom + 84, note);
                drawAtelierHeader(svg, { width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 54);
                plot(svg, width, state);
                for (const { label, cells, colors, cols, pitch, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 29, label, { ...TONES.indigo, fontSize: 13 });
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, y + Math.floor(i / cols) * 48, pitch - 5, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, bottom + 46, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontFamily: FONT_MONO, fontSize: 15
                });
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

function plot(svg, width, { trees, size }) {
    const span = (width - 56) / Math.max(1, trees.length);
    trees.forEach((tree, index) => {
        const pitch = Math.min(40, span / size);
        const radius = Math.min(14, pitch * .85);
        let rank = 0;
        function place(node, depth) {
            if (!node) return null;
            const left = place(node.left, depth + 1);
            const x = 28 + span * (index + .5) + (rank++ - (size - 1) / 2) * pitch;
            const y = 102 + depth * Math.min(48, 176 / Math.max(1, (size - 1) / 2));
            const right = place(node.right, depth + 1);
            for (const child of [left, right]) {
                if (child) svg.appendChild(svgEl("line", { x1: x, y1: y, x2: child.x, y2: child.y, stroke: TONES.indigo.border }));
            }
            const tone = depth ? TONES.teal : TONES.brass;
            svg.appendChild(svgEl("circle", { cx: x, cy: y, r: radius, fill: tone.fill, stroke: tone.border }));
            if (radius >= 7) svg.appendChild(svgEl("text", { x, y: y + 4, fill: tone.fg, "font-size": 12, "text-anchor": "middle" }, 0));
            return { x, y };
        }
        place(tree, 0);
    });
}

function levelOrder(root) {
    const queue = [root], values = [];
    for (const node of queue) {
        values.push(node ? 0 : null);
        if (node) queue.push(node.left, node.right);
    }
    while (values.at(-1) === null) values.pop();
    return values;
}

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 20) throw Error("Use 1 to 20 nodes.");
    const dp = Array.from({ length: n + 1 }, () => []), show = playback();
    const build = (size, split) => ({
        size, trees: dp[size].slice(size <= 7 ? -5 : -2),
        rows: [["Nodes", [size], ["brass"]], ["Split", [split]], ["Total", [dp[size].length], ["teal"]]]
    });
    function dfs(size) {
        if (size % 2 === 0) return [];
        if (dp[size].length) return dp[size];
        if (size === 1) {
            dp[1].push({ left: null, right: null });
            show("LEAF", "Cache a single zero-valued leaf.", () => build(1, "leaf"));
            return dp[1];
        }
        for (let i = 0, j = size - 1; i < size; i++, j--) {
            for (const left of dfs(i)) {
                for (const right of dfs(j)) {
                    dp[size].push({ left, right });
                    show("COMBINE", "Attach both cached shapes to a new root.", () => build(size, i + " + 1 + " + j));
                }
            }
        }
        return dp[size];
    }
    const result = dfs(n).map(levelOrder);
    return show("COMPLETE", n % 2 ? "Full trees found · " + result.length : "Full trees require an odd node count.",
        () => build(n, n % 2 ? "all splits" : "none"), result);
}

export default {
    id: 894, title, stageOnly: true,
    subtitle: "Combine cached left and right subtrees for each split of the remaining nodes.",
    fields: [
        { key: "n", type: "number", label: "Node count", placeholder: "7" }
    ],
    presets: [
        { name: "7 nodes", input: {"n":7} },
        { name: "5 nodes", input: {"n":5} },
        { name: "3 nodes", input: {"n":3} },
        { name: "Leaf", input: {"n":1} }
    ],
    randomInput() {
        return { n: 1 + 2 * roll(4) };
    },
    code: `class Solution {
    vector<TreeNode*> dfs(int n, vector<vector<TreeNode*>>& dp)
    {
        if (n % 2 == 0)
            return {};
\x20\x20\x20\x20\x20\x20\x20\x20
        if (dp[n].size())
            return dp[n];
\x20\x20\x20\x20\x20\x20\x20\x20
        if (n == 1)
            return dp[n] = {new TreeNode(0)};
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0, j = n - 1; i < n; ++i, --j)
            for (auto l : dfs(i, dp))
                for (auto r : dfs(j, dp))
                    dp[n].push_back(new TreeNode(0, l, r));
\x20\x20\x20\x20\x20\x20\x20\x20
        return dp[n];
    }
\x20\x20\x20\x20
public:
    vector<TreeNode*> allPossibleFBT(int n) {
        vector<vector<TreeNode*>> dp(n + 1);
\x20\x20\x20\x20\x20\x20\x20\x20
        return dfs(n, dp);
    }
};`.split("\n"),
    trace
};
