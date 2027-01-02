import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1379. Find a Corresponding Node of a Binary Tree in a Clone of That Tree";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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
    const values = Array.isArray(root) ? root : JSON.parse(root.trim().startsWith("[") ? root : "[" + root + "]");
    const nodes = values.map(v => v === null ? null : { val: v });
    let next = 1;
    for (const node of nodes) {
        if (!node) continue;
        node.left = nodes[next++] ?? null;
        node.right = nodes[next++] ?? null;
    }
    return nodes;
}

function trace({ root, targetVal }) {
    const show = playback(), original = parseTree(root), cloned = parseTree(root);
    const target = original.find(node => node?.val === targetVal);
    if (original[0] && !target) throw Error("Choose a value in the original tree.");
    const visited = [];
    function rows(a, b, path) {
        const band = (name, nodes, current) => [name, nodes.map(v => v?.val ?? "·"),
            nodes.map(v => v && v === current ? "brass" : v && visited.includes(v.val) ? "teal" : "neutral")];
        return [band("Original", original, a), band("Clone", cloned, b),
            ["Path", ["root", ...path]], ["Visited", visited], ["Target", [targetVal], ["emerald"]]];
    }
    function search(a, b, path) {
        if (!a) return null;
        visited.push(a.val);
        if (a === target) return { node: b, path };
        show("PREORDER", "Visit " + a.val + " in both trees. Try left first.", rows(a, b, path));
        return search(a.left, b.left, path + "L") ?? search(a.right, b.right, path + "R");
    }
    const match = search(original[0], cloned[0], "");
    const result = match?.node.val ?? null;
    return show("COMPLETE", "Corresponding clone value = " + result,
        rows(target, match?.node, match?.path ?? ""), result);
}

export default {
    id: 1379, title, stageOnly: true,
    subtitle: "Walk both trees in preorder and stop at the target reference.",
    fields: [
        {"key":"root","type":"text","label":"Level order (null for missing children)","placeholder":"[7,4,3,null,null,6,19]"},
        {"key":"targetVal","type":"number","label":"Target value","placeholder":"3"}
    ],
    presets: [
        {"name":"Right subtree","input":{"root":"[7,4,3,null,null,6,19]","targetVal":3}},
        {"name":"Deep left","input":{"root":"[5,2,8,1]","targetVal":1}},
        {"name":"Root","input":{"root":"[9]","targetVal":9}}
    ],
    randomInput() {
        const a = 1 + roll(20);
        return { root: JSON.stringify([a,a+1,a+2,null,a+3]), targetVal: a + roll(4) };
    },
    code: `class Solution {
public:
    TreeNode* getTargetCopy(TreeNode* original, TreeNode* cloned, TreeNode* target) {
        if (original == NULL)
            return NULL;

        if (original == target)
            return cloned;

        TreeNode* ptr = getTargetCopy(original->left, cloned->left, target);

        if (ptr)
            return ptr;

        return getTargetCopy(original->right, cloned->right, target);
    }
};`.split("\n"),
    trace
};
