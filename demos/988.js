import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "988. Smallest String Starting From Leaf";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result, focus) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 284;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, focus);
                drawCard(svg, 16, 270, width - 32, top - 262);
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

function parseTree(root) {
    const values = JSON.parse(root);
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Use a level-order array with null gaps.");
    const nodes = [];
    function add(value, parent, col) {
        if (value == null) return null;
        const node = { value, parent, col, id: nodes.length };
        nodes.push(node);
        return node;
    }
    add(values[0], null, 0);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node, node.col - 1);
        node.right = add(values[i++], node, node.col + 1);
    }
    return nodes[0];
}

function plot(svg, width, focus) {
    if (!focus) return;
    const root = focus.parent?.parent ?? focus.parent ?? focus;
    const path = new Set();
    for (let n = focus; n; n = n.parent) path.add(n);
    function visit(node, x, y, gap, depth) {
        if (depth < 3) {
            for (const child of [node.left, node.right]) {
                if (!child) continue;
                const next = x + (child === node.left ? -gap : gap);
                svg.appendChild(svgEl("line", { x1: x, y1: y, x2: next, y2: y + 50,
                    stroke: TONES.neutral.border, "stroke-width": 2 }));
                visit(child, next, y + 50, gap / 2, depth + 1);
            }
        }
        const tone = node === focus ? TONES.brass : path.has(node) ? TONES.teal : TONES.neutral;
        drawPill(svg, x, y, 40, 32, letter(node), { ...tone, fontFamily: FONT_MONO, fontSize: 15 });
    }
    visit(root, width / 2, 86, Math.min(160, (width - 48) / 4), 0);
}

const letter = node => String.fromCharCode(97 + node.value);

function trace({ root }) {
    const tree = parseTree(root), show = playback(), path = [];
    let best = "", winner = null;
    const rows = () => [
        ["Path", path.slice(-10)],
        ["Best", [best || "–"], ["teal"]]
    ];
    // Exit frames perform the recursive pop even on very deep trees.
    const stack = tree ? [[tree, false]] : [];
    while (stack.length) {
        const [node, exit] = stack.pop();
        if (exit) {
            path.pop();
            show("BACKTRACK", "Remove the last letter before returning.", rows, undefined, node.parent);
            continue;
        }
        path.push(letter(node));
        stack.push([node, true]);
        if (!node.left && !node.right) {
            const candidate = path.slice().reverse().join("");
            const better = !best || best > candidate;
            if (better) {
                best = candidate;
                winner = node;
            }
            show(better ? "NEW BEST" : "COMPARE", "Reverse the path to read from leaf to root.", () => [
                ["Reversed", [candidate], ["brass"]], ...rows()
            ], undefined, node);
        } else {
            show("DESCEND", "Append this letter and visit left before right.", rows, undefined, node);
            if (node.right) stack.push([node.right, false]);
            if (node.left) stack.push([node.left, false]);
        }
    }
    return show("COMPLETE", "Smallest leaf-to-root string.", () => [
        ["Best", [best], ["emerald"]]
    ], best, winner);
}

export default {
    id: 988, title, stageOnly: true,
    subtitle: "Push letters during depth-first search. Reverse each leaf path before comparing it.",
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps (JSON)","placeholder":"[0,1,2,3,4,3,4]"}
    ],
    presets: [
        {"name":"Four leaves","input":{"root":"[0,1,2,3,4,3,4]"}},
        {"name":"Shorter prefix","input":{"root":"[0,0,0,null,null,0]"}},
        {"name":"Right branch","input":{"root":"[25,null,1,0]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => roll(26))) };
    },
    code: `class Solution {
    void dfs(TreeNode* root, string& str, string& ret)
    {
        if (! root)
            return ;

        str.push_back(root->val + 'a');

        if (! root->left && ! root->right)
        {
            string r = str;
            reverse(begin(r), end(r));

            if (ret.empty() || ret > r)
                ret = r;
        }
        else
        {
            dfs(root->left, str, ret);
            dfs(root->right, str, ret);
        }

        str.pop_back();
    }
public:
    string smallestFromLeaf(TreeNode* root) {
        string str = "";
        string ret = "";

        dfs(root, str, ret);

        return ret;
    }
};`.split("\n"),
    trace
};
