import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "889. Construct Binary Tree from Preorder and Postorder Traversal";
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
                const top = 124 + 48 * Math.max(...scene.nodes.map(node => node.depth));
                const height = top + 92 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 132);
                plot(svg, width, scene);
                const left = width === 420 ? 122 : 184;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 36 + r * 54;
                    drawPill(svg, (left + 22) / 2, y, left - 34, 30, label, TONES.indigo);
                    const pitch = (width - left - 26) / Math.max(1, cells.length);
                    (cells.length ? cells : ["∅"]).forEach((v, i) => {
                        const limit = Math.floor((pitch - 22) / 5.2);
                        const text = String(v);
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 5, 36,
                            text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                            { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                    });
                });
                drawPill(svg, width / 2, height - 35, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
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

function plot(svg, width, { nodes, focus, closed }) {
    const pitch = Math.min(90, (width - 72) / Math.max(1, nodes.length - 1));
    const points = new Map(nodes.map(({ val, depth }, i) =>
        [val, [width / 2 + (i - (nodes.length - 1) / 2) * pitch, 94 + depth * 48]]));
    for (const { val, parent } of nodes) {
        if (parent == null) continue;
        const [x1, y1] = points.get(parent), [x2, y2] = points.get(val);
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const [val, [x, y]] of points) {
        const tone = val === focus ? TONES.brass : closed.has(val) ? TONES.teal : TONES.indigo;
        drawPill(svg, x, y, Math.min(52, pitch * 1.9), 30, val, { ...tone, fontSize: 15 });
    }
}

function trace({ preorder, postorder }) {
    const n = preorder.length, show = playback();
    if (!n || n > 30 || n !== postorder.length || new Set(preorder).size !== n ||
        !preorder.every(v => Number.isInteger(v) && postorder.includes(v))) throw Error("Use matching distinct traversal values.");
    const closed = new Set();
    let pre = 0, post = 0, root;
    function build(focus) {
        const nodes = [];
        function visit(node, depth, parent) {
            if (!node) return;
            visit(node.left, depth + 1, node.val);
            nodes.push({ val: node.val, depth, parent });
            visit(node.right, depth + 1, node.val);
        }
        visit(root, 0);
        return { scene: { nodes, focus, closed }, rows: [
            ["Next pre", preorder.slice(pre, pre + 5), ["brass"]],
            ["Next post", postorder.slice(post, post + 5), ["teal"]]
        ] };
    }
    function construct(parent, side) {
        if (pre >= n) throw Error("Inconsistent traversal order.");
        const val = preorder[pre++], node = { val };
        if (parent) parent[side] = node;
        else root = node;
        const role = parent ? side + " child" : "root";
        show("OPEN", "Read " + val + " from preorder as the " + role + ".", () => build(val));
        if (val !== postorder[post]) construct(node, "left");
        if (val !== postorder[post]) construct(node, "right");
        if (val !== postorder[post++]) throw Error("Inconsistent traversal order.");
        closed.add(val);
        show("CLOSE", "Postorder confirms the subtree rooted at " + val + ".", () => build(val));
        return node;
    }
    const queue = [construct(null, "root")], result = [];
    if (pre !== n) throw Error("Unused traversal values.");
    for (const node of queue) {
        result.push(node?.val ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", "Read each level from left to right.", () => ({
        scene: build().scene, rows: [["Level order", [JSON.stringify(result)], ["emerald"]]]
    }), result);
}

export default {
    id: 889, title, stageOnly: true,
    subtitle: "Open nodes in preorder and finish each subtree when its root matches postorder.",
    fields: [
        { key: "preorder", type: "array", label: "Preorder", placeholder: "1,2,4,5,3,6,7" },
        { key: "postorder", type: "array", label: "Postorder", placeholder: "4,5,2,6,7,3,1" }
    ],
    presets: [
        { name: "Balanced", input: {"preorder":[1,2,4,5,3,6,7],"postorder":[4,5,2,6,7,3,1]} },
        { name: "Single children", input: {"preorder":[1,2,3,4],"postorder":[4,3,2,1]} },
        { name: "Right branch", input: {"preorder":[1,2,3,4,5],"postorder":[2,4,5,3,1]} }
    ],
    randomInput() {
        const values = Array.from({ length: 3 + roll(6) }, (_, i) => i + 1);
        const preorder = [], postorder = [];
        function walk(i) {
            if (i >= values.length) return;
            preorder.push(values[i]);
            walk(2 * i + 1);
            walk(2 * i + 2);
            postorder.push(values[i]);
        }
        walk(0);
        return { preorder, postorder };
    },
    code: `class Solution {
    int preorderIndex = 0;  // Tracks the current index in the preorder traversal
    int postorderIndex = 0; // Tracks the current index in the postorder traversal

public:
    TreeNode* constructFromPrePost(vector<int>& preorder, vector<int>& postorder) {
        // Create a new node using the current value in the preorder traversal
        TreeNode* node = new TreeNode(preorder[preorderIndex++]);

        // If the current node's value does not match the current postorder value,
        // it means we haven't completed the left subtree, so we recursively construct it.
        if (node->val != postorder[postorderIndex]) {
            node->left = constructFromPrePost(preorder, postorder);
        }

        // If the current node's value still does not match the postorder value,
        // it means we haven't completed the right subtree, so we recursively construct it.
        if (node->val != postorder[postorderIndex]) {
            node->right = constructFromPrePost(preorder, postorder);
        }

        // Move to the next index in postorder after constructing this node's subtrees
        postorderIndex++;
\x20\x20\x20\x20\x20\x20\x20\x20
        return node;
    }
};`.split("\n"),
    trace
};
