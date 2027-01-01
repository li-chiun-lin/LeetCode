import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1080. Insufficient Nodes in Root to Leaf Paths";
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
        const { rows, plot } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 318;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPlot(svg, width, plot);
                drawCard(svg, 16, 304, width - 32, top - 296);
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

function drawPlot(svg, width, plot) {
    function point(pos) {
        const depth = Math.floor(Math.log2(pos)), slots = 2 ** depth;
        return [14 + (width - 28) * (pos - slots + 0.5) / slots, 88 + depth * 60];
    }
    for (const { pos, tone } of plot) {
        if (pos === 1) continue;
        const [x1, y1] = point(pos >> 1), [x2, y2] = point(pos);
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES[tone].border, "stroke-width": 2 }));
    }
    for (const { pos, value, tone } of plot) {
        drawPill(svg, ...point(pos), width === 420 ? 46 : 70, 36, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
    }
}

export function trace({ root, limit }) {
    const values = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(values) || !values.every(x => x === null || Number.isInteger(x))) throw Error("Use integers and null gaps.");
    const show = playback(), nodes = [];
    function add(value, parent) {
        if (value == null) return null;
        const node = { value, parent };
        nodes.push(node);
        return node;
    }
    const tree = add(values[0], null);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node);
        node.right = add(values[i++], node);
    }
    function build(focus, rows) {
        const top = focus?.parent?.parent ?? focus?.parent ?? focus;
        const plot = [];
        function visit(node, pos) {
            if (!node || pos >= 16) return;
            const tone = node === focus && node.keep == null ? "brass"
                : node.keep == null ? "neutral" : node.keep ? "emerald" : "crimson";
            plot.push({ pos, value: node.value, tone });
            visit(node.left, pos * 2);
            visit(node.right, pos * 2 + 1);
        }
        visit(top, 1);
        return { plot, rows };
    }
    // A second visit combines both child returns after left-to-right DFS.
    const stack = tree ? [tree] : [];
    while (stack.length) {
        const node = stack.pop();
        if (node.remaining == null) {
            node.remaining = (node.parent?.remaining ?? limit) - node.value;
            show("DESCEND", `Subtract ${node.value} from the remaining limit.`, () => build(node, [
                ["Limit", [limit]], ["Remaining", [node.remaining], ["brass"]]
            ]));
            if (node.left || node.right) {
                stack.push(node);
                if (node.right) stack.push(node.right);
                if (node.left) stack.push(node.left);
                continue;
            }
            node.keep = node.remaining <= 0;
        } else {
            node.keep = Boolean(node.left?.keep || node.right?.keep);
            if (node.keep) {
                if (!node.left?.keep) node.left = null;
                if (!node.right?.keep) node.right = null;
            }
        }
        show(node.keep ? "KEEP" : "PRUNE", node.keep ? "A qualifying path passes through this node." : "No original leaf here meets the limit.", () => build(node, [
            ["Node", [node.value], [node.keep ? "emerald" : "crimson"]], ["Remaining", [node.remaining]]
        ]));
    }
    const result = [], queue = tree?.keep ? [tree] : [];
    for (const node of queue) {
        result.push(node?.value ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", tree?.keep ? "Read the surviving tree in level order." : "All paths failed. Return [].", () =>
        build(queue[0], [["Level order", result.slice(0, 14).map(x => x ?? "null")]]), result);
}

export default {
    id: 1080, title, stageOnly: true,
    subtitle: "Subtract each node from the remaining limit. Keep a branch only if an original leaf meets the threshold.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[5,4,8,11,null,17,4,7,1,null,null,5,3]"},
        {"key":"limit","type":"number","label":"Path limit","placeholder":"22"}
    ],
    presets: [
        {"name":"Mixed branches","input":{"root":"[5,4,8,11,null,17,4,7,1,null,null,5,3]","limit":22}},
        {"name":"Negative leaves","input":{"root":"[1,2,-3,-5,null,4,null]","limit":0}},
        {"name":"Remove root","input":{"root":"[1,2,3]","limit":5}},
        {"name":"Exact limit","input":{"root":"[2]","limit":2}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => roll(13) - 5)), limit: roll(12) - 2 };
    },
    code: `class Solution {
    bool dfs(TreeNode* root, int limit)
    {
        // base case
        if (! root)
            return false;

        limit -= root->val;

        // leaf node
        if (! root->left && ! root->right)
            return limit <= 0;

        // check subtrees
        bool l = dfs(root->left, limit);
        bool r = dfs(root->right, limit);

        // if both subtree fail the condition, we remove this node, too.
        if (l == false && r == false)
            return NULL;

        // if either subtree fails the condition, we remove that subtree and keep this node.
        if (l == false)
            root->left = NULL;

        if (r == false)
            root->right = NULL;

        return root;
    }
public:
    TreeNode* sufficientSubset(TreeNode* root, int limit) {
        auto r = dfs(root, limit);

        // we might need to remove the root, if all the path are failed.
        return r ? root : NULL;
    }
};`.split("\n"),
    trace
};
