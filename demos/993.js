import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "993. Cousins in Binary Tree";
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
                const left = width === 420 ? 108 : 168;
                let y = 84 + 52 * depth(state.tree);
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);
                plot(svg, width, state);
                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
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
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Enter a level-order array with null gaps.");
    const queue = [];
    function add(v) {
        if (v == null) return null;
        const node = { v };
        queue.push(node);
        return node;
    }
    const tree = add(values[0]);
    let i = 1;
    for (const node of queue) {
        node.left = add(values[i++]);
        node.right = add(values[i++]);
    }
    return { tree, size: queue.length };
}

function plot(svg, width, { tree, focus, marked }) {
    const nodes = [];
    function visit(node, depth, parent) {
        if (!node) return;
        const point = { v: node.v, y: 100 + depth * 52, parent };
        visit(node.left, depth + 1, point);
        nodes.push(point);
        visit(node.right, depth + 1, point);
    }
    visit(tree, 0);
    const pitch = Math.min(98, (width - 56) / nodes.length);
    nodes.forEach((p, i) => p.x = width / 2 + (i - (nodes.length - 1) / 2) * pitch);
    for (const { x, y, parent, v } of nodes) {
        if (parent) svg.appendChild(svgEl("line", { x1: parent.x, y1: parent.y, x2: x, y2: y,
            stroke: focus.includes(v) ? TONES.brass.border : TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const { x, y, v } of nodes) {
        const tone = marked.includes(v) ? TONES.teal : focus.includes(v) ? TONES.brass : TONES.neutral;
        drawPill(svg, x, y, Math.min(68, pitch * 1.85), 34, v, { ...tone, fontSize: 16 });
    }
}

function depth(node) {
    return node ? 1 + Math.max(depth(node.left), depth(node.right)) : 0;
}

function trace({ root, x, y }) {
    const { tree, size } = parseTree(root);
    if (!tree || x === y) throw Error("Choose two different nodes in a nonempty tree.");
    const queue = [[tree, null]], show = playback();
    let px = null, py = null, level = 0, head = 0, focus = [];
    const compact = depth(tree) > 6 || size > 15;
    const build = () => ({ tree: compact ? null : tree, focus, marked: [x, y], caption: "Breadth first · depth " + level, rows: [
        ...(compact ? [["Level", focus, focus.map(v => v === x || v === y ? "teal" : "brass")]] : []),
        ["Targets", [x, y], ["teal", "teal"]],
        ["Parents", [px?.v ?? "—", py?.v ?? "—"], ["brass", "brass"]]
    ] });
    while (head < queue.length) {
        const end = queue.length;
        focus = [];
        while (head < end) {
            const [node, parent] = queue[head++];
            focus.push(node.v);
            if (node.v === x) px = parent;
            else if (node.v === y) py = parent;
            if (node.left) queue.push([node.left, node]);
            if (node.right) queue.push([node.right, node]);
        }
        show("LEVEL", "Inspect all " + focus.length + " nodes at depth " + level + ".", build);
        if (px && py) return show("COMPLETE", px !== py ? "Different parents at equal depth → true" :
            "The nodes share a parent → false", build, px !== py);
        if (px || py) return show("COMPLETE", "Only one parent found at this depth → false", build, false);
        level++;
    }
    return show("COMPLETE", "No matching pair → false", build, false);
}

export default {
    id: 993, title, stageOnly: true,
    subtitle: "Visit a full level before comparing the two parents.",
    fields: [
        { key: "root", type: "text", label: "Level order (JSON)", placeholder: "[1,2,3,null,4,null,5]" },
        { key: "x", type: "number", label: "First node", placeholder: "4" },
        { key: "y", type: "number", label: "Second node", placeholder: "5" }
    ],
    presets: [
        { name: "Cousins", input: { root: "[1,2,3,null,4,null,5]", x: 4, y: 5 } },
        { name: "Siblings", input: { root: "[1,2,3,4,5]", x: 4, y: 5 } },
        { name: "Different depths", input: { root: "[1,2,3,4]", x: 3, y: 4 } }
    ],
    randomInput() {
        const x = 1 + roll(7);
        return { root: "[1,2,3,4,5,6,7]", x, y: 1 + (x + roll(6)) % 7 };
    },
    code: `/**
 * Definition for a binary tree node.
 * struct TreeNode {
 *     int val;
 *     TreeNode *left;
 *     TreeNode *right;
 *     TreeNode() : val(0), left(nullptr), right(nullptr) {}
 *     TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
 *     TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
 * };
 */
class Solution {
public:
    bool isCousins(TreeNode* root, int x, int y) {
        queue<pair<TreeNode*, TreeNode*>> que;
        int s = 0;
        TreeNode* px = NULL;
        TreeNode* py = NULL;

        que.push({root, NULL});

        while (s = que.size())
        {
            while (-- s >= 0)
            {
                auto u = que.front().first;
                auto p = que.front().second;
                que.pop();

                if (u->val == x)
                    px = p;
                else if (u->val == y)
                    py = p;

                if (u->left)
                    que.push({u->left, u});

                if (u->right)
                    que.push({u->right, u});
            }

            if (px && py)
                return px != py;
            else if (px || py)
                return false;
        }

        return false;
    }
};`.split("\n"),
    trace
};
