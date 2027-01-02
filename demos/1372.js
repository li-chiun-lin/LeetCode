import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1372. Longest ZigZag Path in a Binary Tree";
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
        const { rows, scene } = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 316;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 9 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 302, width - 32, top - 294);
                plot(svg, width, scene);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, top + 43, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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
    for (const { x, y, parent } of scene) {
        if (parent) svg.appendChild(svgEl("line", {
            x1: width / 2 + parent.x * width, y1: parent.y,
            x2: width / 2 + x * width, y2: y, stroke: TONES.indigo.border, "stroke-width": 2
        }));
    }
    for (const { x, y, value, tone } of scene)
        drawPill(svg, width / 2 + x * width, y, width === 420 ? 48 : 72, 34, value,
            { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
}

function branch(focus, marked = new Set()) {
    const scene = [];
    function visit(node, x, depth, parent) {
        if (!node || depth > 3) return;
        const point = { x, y: 90 + depth * 57, parent, value: node.v,
            tone: node === focus ? "brass" : marked.has(node) ? "teal" : "neutral" };
        scene.push(point);
        const dx = 0.24 / 2 ** depth;
        visit(node.left, x - dx, depth + 1, point);
        visit(node.right, x + dx, depth + 1, point);
    }
    visit(focus?.parent?.parent ?? focus?.parent ?? focus, 0, 0, null);
    return scene;
}

function parseTree(root) {
    const values = JSON.parse(root.trim().startsWith("[") ? root : "[" + root + "]");
    if (!values.every(v => v === null || Number.isInteger(v))) throw Error("Use integers and null gaps.");
    const nodes = [];
    function add(v, parent) {
        if (v == null) return null;
        const node = { v, parent, id: nodes.length };
        nodes.push(node);
        return node;
    }
    add(values[0], null);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node);
        node.right = add(values[i++], node);
    }
    return nodes[0];
}

// Expand children left to right before combining their return values.
function* postorder(root) {
    const stack = root ? [root] : [];
    while (stack.length) {
        const node = stack.at(-1);
        if (node.left && !node.left.dp) stack.push(node.left);
        else if (node.right && !node.right.dp) stack.push(node.right);
        else yield stack.pop();
    }
}

function trace({ root }) {
    const top = parseTree(root), show = playback();
    let focus = top, winner = top, best = 0;
    function build() {
        const [left, right] = focus?.dp ?? [0, 0];
        const path = new Set();
        let node = focus, goLeft = left >= right;
        while (node) {
            path.add(node);
            node = goLeft ? node.left : node.right;
            goLeft = !goLeft;
        }
        return { scene: branch(focus, path), rows: [
            ["Left first", [(left - 1) + " + 1 = " + left], ["teal"]],
            ["Right first", [(right - 1) + " + 1 = " + right], ["indigo"]],
            ["Best", [best + " edges"], ["emerald"]]
        ] };
    }
    for (const node of postorder(top)) {
        focus = node;
        const l = node.left?.dp ?? [-1, -1], r = node.right?.dp ?? [-1, -1];
        node.dp = [l[1] + 1, r[0] + 1];
        const length = Math.max(l[1], r[0]) + 1;
        if (length > best) {
            best = length;
            winner = node;
        }
        show("COMBINE", "Node #" + node.id + " · switch direction after each edge.", build);
    }
    focus = winner;
    return show("COMPLETE", "Longest alternating path · " + best + " edges", build, best);
}

export default {
    id: 1372, title, stageOnly: true,
    subtitle: "A left step continues with the left child’s right length, and vice versa.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,null,2,3,null,null,4,5]"}
    ],
    presets: [
        {"name":"Alternating","input":{"root":"[1,null,2,3,null,null,4,5]"}},
        {"name":"Straight","input":{"root":"[1,2,null,3,null,4]"}},
        {"name":"Two branches","input":{"root":"[1,2,3,null,4,5,6,7]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 + roll(6) }, () => 1 + roll(9))) };
    },
    code: `class Solution {
    vector<int> dfs(TreeNode *root, int& m)
    {
        if (! root)
            return {-1, -1};

        auto l = dfs(root->left, m);
        auto r = dfs(root->right, m);

        m = max(max(l[1], r[0]) + 1, m);

        return {l[1] + 1, r[0] + 1};
    }
public:
    int longestZigZag(TreeNode* root) {
        int m = 0;

        auto ret = dfs(root, m);

        return m;
    }
};`.split("\n"),
    trace
};
