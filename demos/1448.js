import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1448. Count Good Nodes in Binary Tree";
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

function trace({ root }) {
    const show = playback();
    if (typeof root === "string") root = JSON.parse(root);

    const nodes = root.map((value, i) => value == null ? null : { value, i });
    let next = 1;
    for (let i = 0; i < next && next < nodes.length; i++) {
        if (!nodes[i]) continue;
        nodes[i].left = nodes[next++];
        nodes[i].right = nodes[next++];
    }
    const tones = root.map(() => "neutral"), path = [];
    const build = () => [["Level order", root.map(v => v ?? "·"), tones], ["Path", path, path.map(() => "teal")]];
    function dfs(node, bound) {
        if (!node) return 0;
        const { value, i } = node;
        const good = value >= bound;
        tones[i] = good ? "emerald" : "brass";
        path.push(value);
        const limit = Math.max(bound, value);
        show(good ? "GOOD" : "BELOW MAX", path.length === 1 ? "The root always qualifies." :
            value + (good ? " ≥ " : " < ") + bound + " along this path.", () => [
            ...build(), ["Path max", [limit], ["indigo"]]
        ]);
        const left = dfs(node.left, limit), right = dfs(node.right, limit);
        const total = left + right + Number(good);
        show("RETURN", "Left + right + current = " + total, () => [
            ...build(), ["Subtree", [left, right, Number(good)], ["teal", "teal", tones[i]]]
        ]);
        path.pop();
        return total;
    }
    const result = dfs(nodes[0], -2147483648);
    return show("COMPLETE", result + " good nodes.", () => [
        build()[0], ["Good", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1448, title, stageOnly: true,
    subtitle: "Walk left then right. Count a node when its value reaches or exceeds the largest ancestor on its path.",
    fields: [
        {"key":"root","type":"text","label":"Level order (null for missing children)","placeholder":"[3,1,4,3,null,1,5]"}
    ],
    presets: [
        {"name":"Two branches","input":{"root":"[3,1,4,3,null,1,5]"}},
        {"name":"Equal values","input":{"root":"[-2,null,-2,-3,0]"}},
        {"name":"Singleton","input":{"root":"[8]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => roll(11) - 5)) };
    },
    code: `class Solution {
    int dfs(TreeNode *root, int ub)
    {
        if (! root)
            return 0;

        int c = root->val >= ub ? 1 : 0;

        ub = max(ub, root->val);

        return dfs(root->left, ub) + dfs(root->right, ub) + c;
    }
public:
    int goodNodes(TreeNode* root) {
        return dfs(root, INT_MIN);
    }
};`.split("\n"),
    trace
};
