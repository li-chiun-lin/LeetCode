import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1373. Maximum Sum BST in Binary Tree";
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
    const empty = [Infinity, -Infinity, 0, true];
    let focus = top, winner = null, best = 0;
    function build() {
        const [lo, hi, sum, valid] = focus?.dp ?? empty;
        const l = focus?.left?.dp ?? empty, r = focus?.right?.dp ?? empty;
        return { scene: branch(focus), rows: [
            ["Children", [l[3] ? "L max " + l[1] : "L invalid", r[3] ? "R min " + r[0] : "R invalid"],
                [l[3] ? "teal" : "crimson", r[3] ? "teal" : "crimson"]],
            ["Return", [!focus ? "Empty" : valid ? "[" + lo + ", " + hi + "]" : "Invalid", "Sum " + sum],
                [valid ? "teal" : "crimson", "brass"]],
            ["Best", [best], ["emerald"]]
        ] };
    }
    for (const node of postorder(top)) {
        focus = node;
        const l = node.left?.dp ?? empty, r = node.right?.dp ?? empty;
        const valid = l[3] && r[3] && l[1] < node.v && node.v < r[0];
        const sum = valid ? node.v + l[2] + r[2] : Math.max(l[2], r[2]);
        node.dp = valid ? [Math.min(node.v, l[0]), Math.max(node.v, r[1]), sum, true] : [0, 0, sum, false];
        if (sum > best) {
            best = sum;
            winner = node;
        }
        show(valid ? "BST" : "REJECT", valid ? l[2] + " + " + node.v + " + " + r[2] + " = " + sum :
            "Pass up the larger child sum with a false flag.", build);
    }
    focus = winner;
    return show("COMPLETE", winner ? "Maximum BST sum · " + best : "The empty BST gives zero.", build, best);
}

export default {
    id: 1373, title, stageOnly: true,
    subtitle: "Combine subtree bounds and sums in postorder. Only strict BSTs contribute their full sum.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,4,3,2,4,2,5,null,null,null,null,null,null,4,6]"}
    ],
    presets: [
        {"name":"Best on right","input":{"root":"[1,4,3,2,4,2,5,null,null,null,null,null,null,4,6]"}},
        {"name":"All negative","input":{"root":"[-4,-5,-2]"}},
        {"name":"Strict order","input":{"root":"[5,3,8,1,4,7,9]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 + roll(6) }, () => roll(19) - 6)) };
    },
    code: `class Solution {
    tuple<int, int, int, bool> dfs(TreeNode* root, int& ans)
    {
        if (! root)
            return {INT_MAX, INT_MIN, 0, true};

        auto [l_min, l_max, l_sum, l_bst] = dfs(root->left, ans);
        auto [r_min, r_max, r_sum, r_bst] = dfs(root->right, ans);

        if (l_bst && r_bst && l_max < root->val && root->val < r_min)
        {
            int s = root->val + l_sum + r_sum;
            ans = max(ans, s);

            return {
                min(root->val, l_min),
                max(root->val, r_max),
                s,
                true};
        }
        else
        {
            int s = max(l_sum, r_sum);
            ans = max(ans, s);
            return {0, 0, s, false};
        }
    }

public:
    int maxSumBST(TreeNode* root) {
        int ans = 0;

        dfs(root, ans);

        return ans;
    }
};`.split("\n"),
    trace
};
