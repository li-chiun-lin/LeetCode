import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "979. Distribute Coins in Binary Tree";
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
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 270;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                plot(svg, width, state);
                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function parseTree(root) {
    const values = JSON.parse(root);
    if (!Array.isArray(values) || !Number.isInteger(values[0]) ||
        values.some(v => v !== null && !Number.isInteger(v))) throw Error("Use a level-order array with null gaps.");
    const nodes = [];
    function add(value, parent) {
        if (value == null) return null;
        const node = { value, id: nodes.length, parent };
        nodes.push(node);
        return node;
    }
    add(values[0], null);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node);
        node.right = add(values[i++], node);
    }
    if (values.slice(i).some(v => v !== null)) throw Error("Each node needs a parent.");
    return nodes;
}

function treeView(active, labels, flipped = []) {
    const tree = [];
    function visit(node, level, offset) {
        if (!node || level > 2) return;
        const swap = flipped.includes(node.value);
        tree.push({ level, offset, value: node.value, parent: node.parent?.id, id: node.id,
            label: labels[node.id], active: node === active, swap });
        visit(swap ? node.right : node.left, level + 1, offset - 1 / 2 ** level);
        visit(swap ? node.left : node.right, level + 1, offset + 1 / 2 ** level);
    }
    visit(active.parent?.parent ?? active.parent ?? active, 0, 0);
    return tree;
}

function plot(svg, width, { tree }) {
    const points = new Map();
    for (const node of tree) {
        const x = width / 2 + node.offset * (width - 60) / 4, y = 100 + node.level * 66;
        const p = points.get(node.parent);
        points.set(node.id, { x, y });
        if (p) svg.appendChild(svgEl("line", { x1: p.x, y1: p.y, x2: x, y2: y,
            stroke: node.active ? TONES.brass.border : TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const node of tree) {
        const { x, y } = points.get(node.id);
        const tone = node.active ? "brass" : node.swap ? "emerald" : node.label != null ? "teal" : "neutral";
        drawPill(svg, x, y, 78, 34, node.value + (node.label == null ? "" : " → " + node.label),
            { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 14 });
    }
}

function trace({ root }) {
    const nodes = parseTree(root), show = playback(), balances = [];
    if (nodes.some(n => n.value < 0) || nodes.reduce((s, n) => s + n.value, 0) !== nodes.length)
        throw Error("Use nonnegative coin counts totaling the number of nodes.");
    let moves = 0;
    function build(node) {
        return {
            tree: treeView(node, balances),
            rows: [
                ["Left / right", [balances[node.left?.id] ?? 0, balances[node.right?.id] ?? 0], ["teal", "teal"]],
                ["Balance", [balances[node.id]], ["brass"]],
                ["Moves", [moves], ["emerald"]]
            ]
        };
    }
    function dfs(node) {
        if (!node) return 0;
        const l = dfs(node.left), r = dfs(node.right);
        const cost = Math.abs(l) + Math.abs(r);
        moves += cost;
        balances[node.id] = node.value + l + r - 1;
        show("POSTORDER", "Coins → balance · add " + cost + " moves across child edges.", () => build(node));
        return balances[node.id];
    }
    dfs(nodes[0]);
    return show("COMPLETE", "Root balance is zero · " + moves + " moves.", () => build(nodes[0]), moves);
}

export default {
    id: 979, title, stageOnly: true,
    subtitle: "Each node keeps one coin and returns its signed balance to its parent.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[3,0,0]"}
    ],
    presets: [
        {"name":"Root surplus","input":{"root":"[3,0,0]"}},
        {"name":"Across branches","input":{"root":"[0,3,0]"}},
        {"name":"Deep surplus","input":{"root":"[1,0,0,null,3]"}},
        {"name":"Balanced","input":{"root":"[1,1,1]"}}
    ],
    randomInput() {
        const coins = Array(5 + roll(3)).fill(0);
        for (let i = 0; i < coins.length; i++) coins[roll(coins.length)]++;
        return { root: JSON.stringify(coins) };
    },
    code: `class Solution {
    int dfs(TreeNode* node, int& ret)
    {
        if (! node)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int l = dfs(node->left, ret);
        int r = dfs(node->right, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        ret += abs(l) + abs(r);
\x20\x20\x20\x20\x20\x20\x20\x20
        return node->val + l + r - 1;
    }
public:
    int distributeCoins(TreeNode* root) {
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(root, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
