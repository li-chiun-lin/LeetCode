import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1367. Linked List in Binary Tree";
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

function trace({ head, root }) {
    const top = parseTree(root), show = playback();
    const starts = top ? [top] : [];
    let focus = top, index = 0, path = [];
    function build() {
        const start = Math.max(0, index - 7);
        const list = head.slice(start, start + 10);
        return { scene: branch(focus, new Set(path)), rows: [
            ["List", list, list.map((_, i) => i + start === index ? "brass" : i + start < index ? "teal" : "neutral")],
            ["Matched", path.length ? path.slice(-10).map(n => n.v) : ["∅"], path.slice(-10).map(() => "teal")],
            ["Progress", [path.length + " / " + head.length], ["indigo"]]
        ] };
    }
    while (starts.length) {
        const start = starts.pop();
        const stack = [[start, 0]];
        while (stack.length) {
            [focus, index] = stack.pop();
            path.length = index;
            if (index === head.length) {
                focus = path.at(-1) ?? start;
                return show("COMPLETE", "Every list value matched · true", build, true);
            }
            if (!focus) continue;
            const match = head[index] === focus.v;
            if (match) path.push(focus);
            show(match ? "MATCH" : "MISMATCH", "Node #" + focus.id + " · " + focus.v +
                (match ? " = " : " ≠ ") + head[index] + " at list index " + index, build);
            if (match) stack.push([focus.right, index + 1], [focus.left, index + 1]);
        }
        if (start.right) starts.push(start.right);
        if (start.left) starts.push(start.left);
    }
    focus = top;
    path = [];
    index = 0;
    return show("COMPLETE", "No downward path matched · false", build, false);
}

export default {
    id: 1367, title, stageOnly: true,
    subtitle: "Try each starting node in preorder. Follow matching list values down either branch.",
    fields: [
        {"key":"head","type":"array","label":"List values","placeholder":"4,2,8"},
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,4,4,null,2,2,null,1,null,6,8]"}
    ],
    presets: [
        {"name":"Below root","input":{"head":[4,2,8],"root":"[1,4,4,null,2,2,null,1,null,6,8]"}},
        {"name":"Broken path","input":{"head":[1,2,3],"root":"[1,2,3]"}},
        {"name":"Restart","input":{"head":[1,2],"root":"[1,1,null,2]"}}
    ],
    randomInput() {
        const values = Array.from({ length: 9 }, () => 1 + roll(4));
        return { head: [values[1], values[3], roll(2) ? values[7] : 1 + roll(4)], root: JSON.stringify(values) };
    },
    code: `class Solution {
    bool dfs(ListNode* head, TreeNode* root)
    {
        if (! head)
            return true;

        if (! root)
            return false;

        if (head->val == root->val)
            return dfs(head->next, root->left) || dfs(head->next, root->right);

        return false;
    }
public:
    bool isSubPath(ListNode* head, TreeNode* root) {
        if (! root)
            return false;
        return dfs(head, root) || isSubPath(head, root->left) || isSubPath(head, root->right);
    }
};`.split("\n"),
    trace
};
