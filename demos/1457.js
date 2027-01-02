import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1457. Pseudo-Palindromic Paths in a Binary Tree";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ root }, mask) {
    const values = Array.isArray(root) ? root : JSON.parse(root.trim().startsWith("[") ? root : "[" + root + "]");
    if (!Array.isArray(values) || values.some(v => v !== null && (!Number.isInteger(v) || v < 1 || v > 9)))
        throw Error("Use digits 1–9 and null for absent nodes.");
    const nodes = values.map(v => v === null ? null : { v });
    let next = 1;
    for (const node of nodes) {
        if (!node || next >= nodes.length) continue;
        node.left = nodes[next++];
        node.right = nodes[next++];
    }
    const show = playback(mask ? "DFS · parity mask" : "DFS · frequency map");
    const path = [], hit = new Map(), digits = Array.from({ length: 9 }, (_, i) => 9 - i);
    let accepted = 0;
    function build(buf) {
        const counts = digits.map(d => mask ? (buf >> d) & 1 : hit.get(d) || 0);
        return [
            ["Path", path.slice(-12), path.slice(-12).map((_, i, a) => i === a.length - 1 ? "brass" : "indigo")],
            ["Digit", digits], [mask ? "Bit" : "Count", counts, counts.map(x => x % 2 ? "brass" : x ? "teal" : "neutral")],
            [mask ? "Mask" : "Odd", [mask ? buf.toString(2).padStart(10, "0") : counts.filter(x => x % 2).length], "teal"],
            ["Valid", [accepted], "emerald"]
        ];
    }
    function dfs(node, buf, side) {
        if (!node) return 0;
        const { v, left, right } = node;
        path.push(v);
        if (mask) buf ^= 1 << v;
        else hit.set(v, (hit.get(v) || 0) + 1);
        show(side, (mask ? "Toggle bit " : "Count digit ") + v, () => build(buf));
        let total;
        if (!left && !right) {
            const valid = mask ? (buf & (buf - 1)) === 0 : [...hit.values()].filter(x => x % 2).length < 2;
            total = Number(valid);
            accepted += total;
            show(valid ? "ACCEPT" : "REJECT", mask ? "buf & (buf − 1) = " + (buf & (buf - 1)) :
                valid ? "At most one odd count." : "Several digits have odd counts.", () => build(buf));
        } else total = dfs(left, buf, "LEFT") + dfs(right, buf, "RIGHT");
        if (!mask) hit.set(v, hit.get(v) - 1);
        path.pop();
        show("RETURN", "Subtree at " + v + " returns " + total, () => build(mask ? buf ^ (1 << v) : 0));
        return total;
    }
    const result = dfs(nodes[0], 0, "ROOT");
    return show("COMPLETE", "Valid paths = " + result, () => build(0), result);
}

export default {
    id: 1457, title, stageOnly: true,
    subtitle: "Follow each root-to-leaf path. At most one digit may have an odd count.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[2,3,1,3,1,null,1]"}
    ],
    presets: [
        {"name":"Two valid paths","input":{"root":"[2,3,1,3,1,null,1]"}},
        {"name":"Even counts","input":{"root":"[4,null,4]"}},
        {"name":"Single leaf","input":{"root":"[9]"}},
        {"name":"Empty","input":{"root":"[]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => 1 + roll(4))) };
    },
    approaches: [
        { name: "DFS with frequency map", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
    int dfs(TreeNode *root, map<int, int> &hit)
    {
        if (! root)
            return 0;

        if (! root->left && ! root->right)
        {
            ++ hit[root->val];

            int odd = 0;

            for (auto &h : hit)
                odd += h.second % 2;

            -- hit[root->val];

            return odd < 2;
        }
        else
        {
            ++ hit[root->val];
            int c = dfs(root->left, hit) + dfs(root->right, hit);
            -- hit[root->val];

            return c;
        }
    }
public:
    int pseudoPalindromicPaths (TreeNode* root) {
        map<int, int> hit;

        return dfs(root, hit);
    }
};`.split("\n") },
        { name: "DFS with bitmask parity", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
    int dfs(TreeNode *root, int buf)
    {
        if (! root)
            return 0;

        buf ^= 1 << root->val;

        if (! root->left && ! root->right)
            return (buf & (buf - 1)) == 0;
        else
            return dfs(root->left, buf) + dfs(root->right, buf);
    }
public:
    int pseudoPalindromicPaths (TreeNode* root) {
        return dfs(root, 0);
    }
};`.split("\n") }
    ]
};
