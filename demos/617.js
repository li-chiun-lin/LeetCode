import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, svgEl } from "../site/atelier_svg.js";

const title = "617. Merge Two Binary Trees";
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

function serialize(root) {
    const queue = [root], values = [];
    for (const item of queue) {
        values.push(item?.value ?? null);
        if (item) queue.push(item.left, item.right);
    }
    while (values.at(-1) === null) values.pop();
    return values;
}

function trace({ root1, root2 }) {
    const holder = { root: tree(root1) };
    const { show, finish } = playback();
    const frame = (active, caption, detail) => () => ({ nodes: layout(holder.root, active), caption, detail });
    const calls = [{ parent: holder, side: "root", b: tree(root2) }];
    while (calls.length) {
        const { parent, side, b, combine } = calls.pop();
        const a = parent[side];
        const pair = (a?.value ?? "null") + "  |  " + (b?.value ?? "null");
        if (!a || !b) {
            parent[side] = a || b;
            show("REUSE", a ? "Keep the first subtree." : "Return the second subtree.",
                frame(parent[side], "Pair at " + side, pair));
        } else if (combine) {
            const sum = a.value + b.value;
            const expression = a.value + " + " + b.value + " = " + sum;
            a.value = sum;
            a.fresh = true;
            show("ADD", "Both child pairs are resolved.", frame(a, "Update first tree", expression));
        } else {
            show("PAIR", "Merge left, then right.", frame(a, "First tree · " + side, pair));
            calls.push({ parent, side, b, combine: true },
                { parent: a, side: "right", b: b.right }, { parent: a, side: "left", b: b.left });
        }
    }
    const result = serialize(holder.root);
    return finish(result, "Return the merged tree.", frame(null, "Level order", JSON.stringify(result)));
}

export default {
    id: 617, title, stageOnly: true,
    subtitle: "Merge child pairs before adding values. Reuse each unmatched subtree.",
    fields: [
        {"key":"root1","type":"text","label":"First tree","placeholder":"1,3,2,5"},
        {"key":"root2","type":"text","label":"Second tree","placeholder":"2,1,3,null,4,null,7"}
    ],
    presets: [
        {"name":"Overlapping roots","input":{"root1":"1,3,2,5","root2":"2,1,3,null,4,null,7"}},
        {"name":"Adopt second","input":{"root1":"null","root2":"4,null,6"}},
        {"name":"Cancellation","input":{"root1":"-2,1","root2":"2"}},
        {"name":"Both empty","input":{"root1":"null","root2":"null"}}
    ],
    randomInput() {
        const sample = () => Array.from({ length: 7 }, (_, i) => i > 2 && !roll(3) ? "null" : roll(19) - 9).join(",");
        return { root1: sample(), root2: sample() };
    },
    code: `class Solution {
public:
    TreeNode* mergeTrees(TreeNode* root1, TreeNode* root2) {
        if (! root1)
            return root2;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (! root2)
            return root1;
\x20\x20\x20\x20\x20\x20\x20\x20
        root1->left = mergeTrees(root1->left, root2->left);
        root1->right = mergeTrees(root1->right, root2->right);
        root1->val += root2->val;
\x20\x20\x20\x20\x20\x20\x20\x20
        return root1;
    }
};`.split("\n"),
    trace
};
