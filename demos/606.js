import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, svgEl } from "../site/atelier_svg.js";

const title = "606. Construct String from Binary Tree";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const svg = createAtelierCanvas(w, 500, note);
                drawAtelierHeader(svg, { title, width: w, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, width, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, width, h, String(value), {
                        ...TONES[tone], fontSize: mobile ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, w - 32, 500 - 143);
                draw({ svg, w, pill }, state);
                pill(w / 2, 500 - 41, w - 32, note, "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function tree(text) {
    const values = String(text ?? "").replace(/[\[\]]/g, "").split(",").map(s => {
        if (!s.trim() || s.trim() === "null") return null;
        if (!Number.isInteger(Number(s))) throw Error("Use integers or null.");
        return { value: Number(s), left: null, right: null };
    });
    const root = values[0];
    const queue = root ? [root] : [];
    let pos = 1;
    for (const parent of queue) {
        for (const side of ["left", "right"]) {
            const child = values[pos++] ?? null;
            parent[side] = child;
            if (child) queue.push(child);
        }
    }
    return root;
}

function layout(root, active) {
    const nodes = [];
    function visit(node, level) {
        if (!node) return null;
        if (level > 4 || nodes.length >= 9) {
            nodes.partial = true;
            return null;
        }
        const point = { value: node.value, level, active: node === active, fresh: node.fresh };
        nodes.push(point);
        return { point, left: visit(node.left, level + 1), right: visit(node.right, level + 1) };
    }
    let index = 0;
    function position(branch, parent) {
        if (!branch) return;
        const { point, left, right } = branch;
        position(left, point);
        point.index = index++;
        point.parent = parent;
        position(right, point);
    }
    position(visit(root, 0));
    if (active && !nodes.some(p => p.active)) {
        const subtree = layout(active, active);
        subtree.partial = true;
        return subtree;
    }
    return nodes;
}

function draw({ svg, w, pill }, { nodes, caption, detail }) {
    pill(w / 2, 99, w - 62, nodes.partial ? caption + " · partial view" : caption, "indigo");
    const pitch = Math.min(92, (w - 50) / nodes.length);
    const x = p => w / 2 + (p.index - (nodes.length - 1) / 2) * pitch;
    const y = p => 148 + p.level * 52;
    for (const p of nodes) if (p.parent) {
        svg.appendChild(svgEl("line", { x1: x(p.parent), y1: y(p.parent), x2: x(p), y2: y(p),
            stroke: TONES.teal.border, "stroke-width": 2 }));
    }
    for (const p of nodes) pill(x(p), y(p), Math.min(72, pitch - 2), p.value,
        p.active ? "brass" : p.fresh ? "emerald" : "neutral", 38);
    if (!nodes.length) pill(w / 2, 228, 126, "null");
    pill(w / 2, 404, w - 62, detail.length > 36 ? detail.slice(0, 35) + "…" : detail, "teal");
}

function trace(input) {
    const root = tree(input.root);
    const { show, finish } = playback();
    const frame = (active, caption, detail) => () => ({ nodes: layout(root, active), caption, detail });
    const calls = [{ node: root }], parts = [];
    while (calls.length) {
        const { node, combine } = calls.pop();
        if (!node) {
            parts.push("");
            show("EMPTY", "A null subtree returns empty text.", frame(null, "Base case", '""'));
        } else if (!combine && (node.left || node.right)) {
            show("DESCEND", "Evaluate children left to right.", frame(node, "Visit " + node.value,
                node.right ? "value(left)(right)" : "value(left)"));
            calls.push({ node, combine: true });
            if (node.right) calls.push({ node: node.right });
            calls.push({ node: node.left });
        } else {
            const right = node.right ? "(" + parts.pop() + ")" : "";
            const left = combine ? "(" + parts.pop() + ")" : "";
            const text = node.value + left + right;
            parts.push(text);
            show("RETURN", right && !node.left ? "Keep () before the right child." : "Return this subtree.",
                frame(node, "Node " + node.value, text));
        }
    }
    return finish(parts[0], "Return the root expression.", frame(root, "Encoded tree", parts[0] || '""'));
}

export default {
    id: 606, title, stageOnly: true,
    subtitle: "Keep an empty left pair when a right child exists.",
    fields: [
        {"key":"root","type":"text","label":"Tree · level order","placeholder":"1,2,3,4"}
    ],
    presets: [
        {"name":"Two branches","input":{"root":"1,2,3,4"}},
        {"name":"Right only","input":{"root":"1,null,2,3"}},
        {"name":"Leaf","input":{"root":"-7"}},
        {"name":"Empty","input":{"root":"null"}}
    ],
    randomInput() {
        return { root: Array.from({ length: 7 }, (_, i) => i > 2 && !roll(3) ? "null" : roll(19) - 9).join(",") };
    },
    code: `class Solution {
public:
    string tree2str(TreeNode* root) {
        if (! root)
            return "";
\x20\x20\x20\x20\x20\x20\x20\x20
        if (root->right)
        {
            return to_string(root->val) +\x20
                "(" + tree2str(root->left) + ")" +\x20
                "(" + tree2str(root->right) + ")";
        }
        else if (root->left)
        {
            return to_string(root->val) +\x20
                "(" + tree2str(root->left) + ")";
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return to_string(root->val);
    }
};`.split("\n"),
    trace
};
