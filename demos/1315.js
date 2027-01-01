import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1315. Sum of Nodes with Even-Valued Grandparent";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ root }) {
    const values = JSON.parse(root), show = playback(), nodes = [];
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v)))
        throw Error("Enter a level-order array with null gaps.");
    function add(value, parent) {
        if (value == null) return null;
        const node = { value, parent, sum: 0 };
        nodes.push(node);
        return node;
    }
    const tree = add(values[0], null);
    let index = 1;
    for (const node of nodes) {
        node.left = add(values[index++], node);
        node.right = add(values[index++], node);
    }
    // Resume each call after the left and right subtrees have returned.
    const stack = tree ? [tree] : [];
    while (stack.length) {
        const node = stack.pop();
        const { left, right, parent, value } = node;
        if (!node.resume) {
            node.resume = true;
            stack.push(node);
            if (right) stack.push(right);
            if (left) stack.push(left);
            continue;
        }
        const grand = parent?.parent;
        const include = grand?.value % 2 === 0;
        const l = left?.sum ?? 0, r = right?.sum ?? 0;
        node.sum = l + r;
        if (include) node.sum += value;
        show(include ? "INCLUDE" : "SKIP", grand ? "Grandparent " + grand.value + (include ? " is even." : " is odd.") : "No grandparent at this depth.", () => [
            ["Lineage", [grand?.value ?? "–", "→", parent?.value ?? "–", "→", value],
                [include ? "teal" : "neutral", "neutral", "indigo", "neutral", "brass"]],
            ["Children", ["Left " + l, "Right " + r]],
            ["Return", [l + " + " + r + " + " + (include ? value : 0), node.sum], ["teal", "emerald"]]
        ]);
    }
    const result = tree?.sum ?? 0;
    return show("COMPLETE", "The root returns the combined sum.", () => [
        ["Subtrees", [tree?.left?.sum ?? 0, tree?.right?.sum ?? 0]], ["Total", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1315, title, stageOnly: true,
    subtitle: "Return each subtree sum after visiting both children. Include the node only for an even grandparent.",
    fields: [
        {"key":"root","type":"text","label":"Level-order tree (JSON)","placeholder":"[6,7,8,2,7,1,3,9,null,1,4,null,null,null,5]"}
    ],
    presets: [
        {"name":"Mixed generations","input":{"root":"[6,7,8,2,7,1,3,9,null,1,4,null,null,null,5]"}},
        {"name":"Odd ancestor","input":{"root":"[3,4,2,1,5]"}},
        {"name":"Sparse branches","input":{"root":"[2,null,5,6,7]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({length: 7 + roll(5)}, () => 1 + roll(15))) };
    },
    code: `class Solution {
public:
    int sumEvenGrandparent(TreeNode* root, TreeNode *par = NULL, TreeNode *gra = NULL) {
        if (! root)
            return 0;

        int s = sumEvenGrandparent(root->left, root, par) +
            sumEvenGrandparent(root->right, root, par);

        if (gra && gra->val % 2 == 0)
            s += root->val;

        return s;
    }
};`.split("\n"),
    trace
};
