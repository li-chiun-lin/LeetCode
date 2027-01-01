import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "814. Binary Tree Pruning";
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
                const top = 300;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                plot(svg, width, scene);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function plot(svg, width, scene) {
    for (const { x, y, parent, color } of scene) {
        if (parent) svg.appendChild(svgEl("line", { x1: parent.x * width, y1: parent.y,
            x2: x * width, y2: y, stroke: TONES[color].border, "stroke-width": 2 }));
    }
    for (const { x, y, value, color } of scene)
        drawPill(svg, x * width, y, 35, 34, value, { ...TONES[color], fontSize: 17 });
    if (!scene.length) drawPill(svg, width / 2, 180, 102, 36, "∅", TONES.neutral);
}

function trace({ root }, sums) {
    const values = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(values) || values.some(v => ![null, 0, 1].includes(v))) throw Error("Use 0, 1 and null.");
    const nodes = [], show = playback();
    let index = 0;
    function read(parent) {
        const value = values[index++];
        if (value == null) return null;
        const node = { value, parent };
        nodes.push(node);
        return node;
    }
    let tree = read(null);
    for (const node of nodes) {
        node.left = read(node);
        node.right = read(node);
    }
    function frame(active, rows) {
        const scene = [];
        function visit(node, x, depth, parent) {
            if (!node || depth > 3) return;
            const color = node === active ? "brass" : node.kept === false ? "crimson" : node.kept ? "teal" : "neutral";
            const point = { x, y: 94 + depth * 58 };
            scene.push({ ...point, parent, color, value: node.value });
            const gap = 0.225 / 2 ** depth;
            visit(node.left, x - gap, depth + 1, point);
            visit(node.right, x + gap, depth + 1, point);
        }
        visit(active?.parent?.parent ?? tree, 0.5, 0, null);
        return { scene, rows };
    }
    function count(node) {
        if (!node) return 0;
        const l = count(node.left), r = count(node.right);
        if (!l) node.left = null;
        if (!r) node.right = null;
        const total = node.value + l + r;
        node.kept = total > 0;
        show("SUM", total ? "Keep this subtree." : "Return zero so the caller can cut this branch.",
            () => frame(node, [["Ones", ["L " + l, "R " + r, "Sum " + total], ["indigo", "indigo", "brass"]]]));
        return total;
    }
    function prune(node) {
        if (!node) return null;
        node.left = prune(node.left);
        node.right = prune(node.right);
        node.kept = Boolean(node.value || node.left || node.right);
        show(node.kept ? "KEEP" : "PRUNE", node.kept ? "A one survives in this subtree." : "Return null for a zero leaf.",
            () => frame(node, [["Children", [node.left?.value ?? "null", node.right?.value ?? "null"]]]));
        return node.kept ? node : null;
    }
    show("START", "Process the left and right branches first.", () => frame(null, [["Nodes", [nodes.length]]]));
    tree = sums ? (count(tree) ? tree : null) : prune(tree);
    const queue = [tree], result = [];
    for (const node of queue) {
        result.push(node?.value ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", tree ? "Every remaining subtree contains a one." : "The entire tree was pruned.",
        () => frame(null, [["Level order", [JSON.stringify(result)], ["emerald"]]]), result);
}

export default {
    id: 814, title, stageOnly: true,
    subtitle: "Visit children before deciding whether their parent still leads to a one.",
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps (JSON)","placeholder":"[1,null,0,0,1]"}
    ],
    presets: [
        {"name":"Right branch","input":{"root":"[1,null,0,0,1]"}},
        {"name":"All zeros","input":{"root":"[0,0,0]"}},
        {"name":"Keep ancestors","input":{"root":"[0,0,1,0,1,0,0]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => roll(2))) };
    },
    approaches: [
        {
            name: "C++ · Subtree sums",
            code: `class Solution {
    int dfs(TreeNode* root)
    {
        if (! root)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int l = dfs(root->left);
        int r = dfs(root->right);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (l == 0)
            root->left = NULL;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (r == 0)
            root->right = NULL;
\x20\x20\x20\x20\x20\x20\x20\x20
        return root->val + l + r;
    }
public:
    TreeNode* pruneTree(TreeNode* root) {
        int r = dfs(root);
\x20\x20\x20\x20\x20\x20\x20\x20
        return r ? root : NULL;
    }
};`.split("\n"),
            trace: input => trace(input, true)
        },
        {
            name: "C++ · Remove zero leaves",
            code: `class Solution {
public:
    TreeNode* pruneTree(TreeNode* root) {
        if (! root)
            return NULL;
\x20\x20\x20\x20\x20\x20\x20\x20
        root->left = pruneTree(root->left);
        root->right = pruneTree(root->right);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (! root->val && ! root->left && ! root->right)
            return NULL;
\x20\x20\x20\x20\x20\x20\x20\x20
        return root;
    }
};`.split("\n"),
            trace: input => trace(input, false)
        }
    ]
};
