import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1123. Lowest Common Ancestor of Deepest Leaves";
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
                let top = 283;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, scene);
                drawCard(svg, 16, 269, width - 32, top - 261);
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

function plot(svg, width, scene) {
    const points = scene.map(({ level, slot }) => [
        (slot + 0.5) * width / 2 ** level, 82 + level * 52
    ]);
    scene.forEach(({ parent }, i) => {
        if (parent < 0) return;
        const [x1,y1] = points[parent], [x2,y2] = points[i];
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES.indigo.border, "stroke-width": 2 }));
    });
    scene.forEach(({ value, tone }, i) => drawPill(svg, ...points[i], 46, 34, value,
        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 15 }));
}

export function trace({ root }) {
    const values = JSON.parse(root);
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Enter a level-order array of integers and nulls.");
    const show = playback(), nodes = [];
    let cursor = 0;
    function read(parent) {
        const value = values[cursor++];
        if (value == null) return null;
        const node = { value, parent };
        nodes.push(node);
        return node;
    }
    const tree = read(null);
    for (const node of nodes) {
        node.left = read(node);
        node.right = read(node);
    }
    function build(node, candidate, rows) {
        const scene = [];
        function visit(n, parent, level, slot) {
            if (!n || level > 3) return;
            const tone = n === candidate ? "emerald" : n === node ? "brass" : n.done ? "teal" : "neutral";
            const id = scene.push({ value: n.value, parent, level, slot, tone }) - 1;
            visit(n.left, id, level + 1, slot * 2);
            visit(n.right, id, level + 1, slot * 2 + 1);
        }
        visit(node?.parent ?? node, -1, 0, 0);
        return { scene, rows };
    }
    function dfs(node) {
        if (!node) return [-1, null];
        const [a, left] = dfs(node.left);
        const [b, right] = dfs(node.right);
        const candidate = a > b ? left : b > a ? right : node;
        const height = Math.max(a, b) + 1;
        node.done = true;
        show(a === b ? "TIE" : "PROPAGATE", "At " + node.value + (a === b ?
            " both heights match." : " keep the " + (a > b ? "left" : "right") + " candidate."),
            () => build(node, candidate, [
                ["Heights", ["L " + a, "R " + b], ["indigo", "indigo"]],
                ["Return", ["height " + height, "node " + candidate.value], ["teal", "emerald"]]
            ]));
        return [height, candidate];
    }
    const [, ancestor] = dfs(tree);
    const result = [], queue = [ancestor];
    for (const node of queue) {
        result.push(node?.value ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", ancestor ? "Return the subtree rooted at " + ancestor.value + "." : "Empty tree.",
        () => build(ancestor, ancestor, [[result.length > 12 ? "First 12" : "Subtree",
            result.slice(0, 12).map(v => v ?? "null"), ["emerald"]]]), result);
}

export default {
    id: 1123, title, stageOnly: true,
    subtitle: "Compare child heights in postorder. Equal heights select the current node.",
    fields: [
        { key: "root", type: "text", label: "Level order with null gaps (JSON)", placeholder: "[3,5,1,6,2,0,8,null,null,7,4]" }
    ],
    presets: [
        { name: "Sibling leaves", input: { root: "[3,5,1,6,2,0,8,null,null,7,4]" } },
        { name: "Single deepest", input: { root: "[0,1,3,null,2]" } },
        { name: "Balanced", input: { root: "[1,2,3]" } },
        { name: "One node", input: { root: "[8]" } }
    ],
    randomInput() {
        const x = roll(90);
        return { root: JSON.stringify([x,x+1,x+2,x+3,null,x+4,roll(2) ? x+5 : null]) };
    },
    code: `class Solution {
    // Helper function to perform DFS and return both depth and the corresponding node
    pair<int, TreeNode*> dfs(TreeNode* node)
    {
        // Base case: if node is null, return depth -1 and null node
        if (!node)
            return {-1, nullptr};

        // Recursively get depth and node from left and right subtrees
        auto left = dfs(node->left);
        auto right = dfs(node->right);

        // If left subtree is deeper, propagate its node and increment depth
        if (left.first > right.first)
            return {left.first + 1, left.second};
        // If right subtree is deeper, propagate its node and increment depth
        else if (left.first < right.first)
            return {right.first + 1, right.second};
        // If both subtrees are of equal depth, current node is the LCA
        else
            return {left.first + 1, node};
    }

public:
    // Returns the lowest common ancestor of the deepest leaves
    TreeNode* lcaDeepestLeaves(TreeNode* root) {
        return dfs(root).second;
    }
};`.split("\n"),
    trace
};
