import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "951. Flip Equivalent Binary Trees";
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
                const left = width === 420 ? 112 : 170;
                const space = width - left - 26;
                let bottom = 76;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(34, ...cells.map(v => 20 + String(v).length * 9));
                    const count = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += Math.ceil(cells.length / count) * 44 + 8;
                    return { label, cells, colors, count, top };
                });
                const svg = createAtelierCanvas(width, bottom + 72, note);
                const tone = done ? result === false ? "crimson" : "emerald" : "brass";
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: tone });
                drawCard(svg, 16, 64, width - 32, bottom - 62);
                const pill = (x, y, w, value, color = "neutral") =>
                    drawPill(svg, x, y, w, 32, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, count, top } of bands) {
                    pill((left + 22) / 2, top + 20, left - 30, label, "indigo");
                    const pitch = space / count;
                    cells.forEach((v, i) => pill(left + (i % count + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / count), pitch - 4, v, colors[i]));
                }
                drawPill(svg, width / 2, bottom + 36, width - 32, 42, note,
                    { ...TONES[done ? tone : "teal"], fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function parseTree(text) {
    const values = typeof text === "string" ? JSON.parse(text) : text;
    if (!Array.isArray(values)) throw Error("Enter a level-order JSON array.");
    const node = val => val == null ? null : { val };
    const root = node(values[0]), queue = root ? [root] : [];
    let index = 1;
    for (const parent of queue) {
        for (const side of ["left", "right"]) {
            const child = node(values[index++]);
            parent[side] = child;
            if (child) queue.push(child);
        }
    }
    return root;
}

function trace(input) {
    const a = parseTree(input.root1), b = parseTree(input.root2), show = playback();
    const row = (label, node, flip) => {
        const children = [node?.left?.val ?? "∅", node?.right?.val ?? "∅"];
        return [label, [node?.val ?? "∅", ...children], ["brass", flip ? "indigo" : "teal", flip ? "teal" : "indigo"]];
    };
    const frame = (x, y, flip = false) => () => [
        ["Branch", ["Root", "Left", "Right"]],
        row("Tree A", x, false), row("Tree B", y, flip)
    ];
    function compare(x, y) {
        if (!x && !y) return true;
        if (!x || !y || x.val !== y.val) {
            show("MISMATCH", "The roots differ or one branch is empty.", frame(x, y));
            return false;
        }
        show("ALIGNED", "At " + x.val + ", compare children on the same side.", frame(x, y));
        if (compare(x.left, y.left) && compare(x.right, y.right)) return true;
        show("CROSSED", "At " + x.val + ", match left to right and right to left.", frame(x, y, true));
        return compare(x.left, y.right) && compare(x.right, y.left);
    }
    const result = compare(a, b);
    return show("RETURN " + result, result ? "All branches match under allowed flips." : "No sequence of flips matches both trees.", frame(a, b), result);
}

export default {
    id: 951, title, stageOnly: true,
    subtitle: "Compare corresponding branches first, then try crossing them.",
    fields: [
        {"key":"root1","type":"text","label":"First tree (JSON)","placeholder":"[1,2,3,4,5]"},
        {"key":"root2","type":"text","label":"Second tree (JSON)","placeholder":"[1,3,2,null,null,5,4]"}
    ],
    presets: [
        {"name":"Nested flips","input":{"root1":"[1,2,3,4,5]","root2":"[1,3,2,null,null,5,4]"}},
        {"name":"Different leaves","input":{"root1":"[1,2]","root2":"[1,null,3]"}},
        {"name":"Empty trees","input":{"root1":"[]","root2":"[]"}}
    ],
    randomInput() {
        const x = roll(90);
        return { root1: JSON.stringify([x,x+1,x+2]), root2: JSON.stringify([x,x+2,x+1+2*roll(2)]) };
    },
    code: String.raw`class Solution {
public:
    bool flipEquiv(TreeNode* root1, TreeNode* root2) {
        if (! root1 && ! root2)
            return true;

        if (! root1 || ! root2)
            return false;

        if (root1->val != root2->val)
            return false;

        if (flipEquiv(root1->left, root2->left) && flipEquiv(root1->right, root2->right))
            return true;

        return flipEquiv(root1->left, root2->right) && flipEquiv(root1->right, root2->left);
    }
};`.split("\n"),
    trace
};
