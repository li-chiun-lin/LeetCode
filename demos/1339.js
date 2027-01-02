import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1339. Maximum Product of Splitted Binary Tree";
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
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 242;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                plot(svg, width, state);
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function plot(svg, width, { tree, focus, cutting }) {
    const points = tree.map(({ depth, slot }) => ({
        x: width * (slot + 0.5) / 2 ** depth, y: 88 + 58 * depth
    }));
    tree.forEach(({ parent, id }, i) => {
        if (parent < 0) return;
        const cut = cutting && id === focus;
        svg.appendChild(svgEl("line", {
            x1: points[parent].x, y1: points[parent].y, x2: points[i].x, y2: points[i].y,
            stroke: cut ? TONES.crimson.fg : TONES.neutral.border,
            "stroke-width": cut ? 3 : 2, "stroke-dasharray": cut ? "5 5" : null
        }));
    });
    tree.forEach(({ id, value }, i) => {
        drawPill(svg, points[i].x, points[i].y, 74, 34, value,
            { ...(id === focus ? TONES.brass : TONES.indigo), fontFamily: FONT_MONO, fontSize: 15 });
    });
}

function trace({ root }) {
    const raw = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(raw) || !raw[0] || !raw.every(v => v === null || (Number.isInteger(v) && v > 0)))
        throw Error("Use positive node values and null gaps.");
    const nodes = [], show = playback();
    let cursor = 0;
    function read(parent) {
        const value = raw[cursor++];
        if (value == null) return null;
        const node = { id: nodes.length, value, parent };
        nodes.push(node);
        return node;
    }
    const head = read(null);
    for (const node of nodes) {
        node.left = read(node);
        node.right = read(node);
    }
    let focus = head, best = head, total = 0, ret = 0n, cutting = false;
    function build() {
        const anchor = focus.parent?.parent ?? focus.parent ?? focus;
        const visible = [{ node: anchor, parent: -1, depth: 0, slot: 0 }];
        for (const [i, { node, depth, slot }] of visible.entries()) {
            if (depth === 2) continue;
            [node.left, node.right].forEach((child, side) => {
                if (child) visible.push({ node: child, parent: i, depth: depth + 1, slot: slot * 2 + side });
            });
        }
        const tree = visible.map(({ node, parent, depth, slot }) => ({ id: node.id, value: node.value, parent, depth, slot }));
        return { tree, focus: focus.id, cutting, caption: cutting ? "Pass 2 · Edge products" : "Pass 1 · Subtree sums", rows: [
            ["Subtree", [focus.left?.sum ?? 0, "+ " + focus.value, "+ " + (focus.right?.sum ?? 0), "= " + focus.sum], "brass"],
            ...(cutting ? [
                ["Product", [focus.sum + " × " + (total - focus.sum), String(BigInt(focus.sum) * BigInt(total - focus.sum))], "teal"],
                ["Maximum", [String(ret)], "emerald"]
            ] : [])
        ] };
    }
    // Explicit postorder frames keep both DFS passes safe on skewed trees.
    function dfs() {
        const stack = [[head, false]];
        while (stack.length) {
            const [node, visited] = stack.pop();
            if (!visited) {
                stack.push([node, true]);
                if (node.right) stack.push([node.right, false]);
                if (node.left) stack.push([node.left, false]);
                continue;
            }
            node.sum = (node.left?.sum ?? 0) + (node.right?.sum ?? 0) + node.value;
            focus = node;
            if (cutting) {
                const product = BigInt(total - node.sum) * BigInt(node.sum);
                if (product > ret) {
                    ret = product;
                    best = node;
                }
                show("COMPARE", node.parent ? "Cut the dashed edge above the gold node." : "The root leaves no outside sum.", build);
            } else show("SUM", "Add both child sums and the node value.", build);
        }
        return head.sum;
    }
    total = dfs();
    cutting = true;
    dfs();
    focus = best;
    const result = Number(ret % 1000000007n);
    return show("COMPLETE", "Maximum modulo 1,000,000,007 · " + result, build, result);
}

export default {
    id: 1339, title, stageOnly: true,
    subtitle: "Sum the tree in postorder, then compare every cut before reducing the maximum modulo 1,000,000,007.",
    fields: [
        { key: "root", type: "text", label: "Level order with null gaps (JSON)" }
    ],
    presets: [
        { name: "Balanced", input: { root: "[1,2,3,4,5,6]" } },
        { name: "Gaps", input: { root: "[1,null,2,3,4,null,null,5,6]" } },
        { name: "Large product", input: { root: "[10000,10000,10000,10000,10000,10000,10000]" } }
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => 1 + roll(20))) };
    },
    trace,
    code: `class Solution {
    int dfs1(TreeNode* root)
    {
        if (! root)
            return 0;

        return dfs1(root->left) + dfs1(root->right) + root->val;
    }

    int dfs2(TreeNode* root, int total, long long &ret)
    {
        if (! root)
            return 0;

        int val = dfs2(root->left, total, ret) + dfs2(root->right, total, ret) + root->val;
        ret = max(ret, (long long)(total - val) * val);
        return val;
    }

public:
    int maxProduct(TreeNode* root) {
        int m = 1e9 + 7;
        long long ret = 0;
        int total = dfs1(root);

        dfs2(root, total, ret);
        return ret % m;
    }
};`.split("\n")
};
