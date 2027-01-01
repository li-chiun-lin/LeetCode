import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, svgEl } from "../site/atelier_svg.js";

const title = "623. Add One Row to Tree";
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

function trace(input) {
    let root = tree(input.root);
    const { val, depth } = input;
    if (!Number.isInteger(depth) || depth < 1) throw Error("Use a positive depth.");
    const { show, finish } = playback();
    const frame = (active, detail) => () => ({ nodes: layout(root, active), caption: "Insert " + val + " at depth " + depth, detail });
    const create = (left, right) => ({ value: val, left, right, fresh: true });
    function add(node, d) {
        if (!node) return null;
        show("VISIT", "Check the remaining depth.", frame(node, "depth = " + d));
        if (d === 1) return create(node, null);
        if (d === 2) {
            node.left = create(node.left, null);
            node.right = create(null, node.right);
            show("INSERT", "Attach two new children.", frame(node, "Keep old left and right outside"));
        } else {
            node.left = add(node.left, d - 1);
            node.right = add(node.right, d - 1);
        }
        return node;
    }
    root = add(root, depth);
    const result = serialize(root);
    return finish(result, depth === 1 && root ? "Old root becomes the left child." : "Return the tree.",
        frame(null, JSON.stringify(result)));
}

export default {
    id: 623, title, stageOnly: true,
    subtitle: "Insert at the parent level and preserve the outer child links.",
    fields: [
        {"key":"root","type":"text","label":"Tree · level order","placeholder":"4,2,6,3,1,5"},
        {"key":"val","type":"number","label":"Value","placeholder":"1"},
        {"key":"depth","type":"number","label":"Depth","placeholder":"2"}
    ],
    presets: [
        {"name":"Split branches","input":{"root":"4,2,6,3,1,5","val":1,"depth":2}},
        {"name":"New root","input":{"root":"2,1,3","val":8,"depth":1}},
        {"name":"Below leaves","input":{"root":"1,null,2","val":5,"depth":3}},
        {"name":"Single node","input":{"root":"7","val":-1,"depth":2}}
    ],
    randomInput() {
        return { root: Array.from({ length: 7 }, (_, i) => i > 2 && !roll(3) ? "null" : roll(19) - 9).join(","), val: roll(11), depth: 1 + roll(3) };
    },
    code: `class Solution {
public:
    TreeNode* addOneRow(TreeNode* root, int val, int depth) {
        if (! root)
            return root;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (depth == 1)
            return new TreeNode(val, root, NULL);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (depth == 2)
        {
            root->left = new TreeNode(val, root->left, NULL);
            root->right = new TreeNode(val, NULL, root->right);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            return root;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        root->left = addOneRow(root->left, val, depth - 1);
        root->right = addOneRow(root->right, val, depth - 1);
\x20\x20\x20\x20\x20\x20\x20\x20
        return root;
    }
};`.split("\n"),
    trace
};
