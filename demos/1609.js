import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1609. Even Odd Tree";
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
                const left = width === 420 ? 126 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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
    const data = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(data) || data[0] == null) throw Error("Supply a nonempty level-order tree.");
    const levels = [[data[0]]];
    let next = 1;
    while (next < data.length) {
        const children = data.slice(next, next + 2 * levels.at(-1).length).filter(x => x != null);
        next += 2 * levels.at(-1).length;
        if (!children.length) break;
        levels.push(children);
    }
    let depth = 0, index = 0, previous = 0, valid = true;
    const build = () => [
        ...levels.map((level, d) => ["Level " + d, level, level.map((_, i) =>
            d === depth && i === index ? (valid ? "brass" : "crimson") :
            d < depth || (d === depth && i < index) ? "emerald" : "neutral")]),
        ["Rule", [depth % 2 ? "Even, decreasing" : "Odd, increasing"]],
        ["Previous", [previous === 2147483647 ? "INT_MAX" : previous]]
    ];
    for (const level of levels) {
        const even = depth % 2 === 0;
        previous = even ? 0 : 2147483647;
        for (index = 0; index < level.length; index++) {
            const x = level[index];
            const parity = even ? x % 2 !== 0 : x % 2 === 0;
            valid = parity && (even ? x > previous : x < previous);
            if (!valid) return show("INVALID", parity ? "Strict order fails at " + x : "Wrong parity at " + x, build, false);
            show("CHECK", x + " passes both checks.", build);
            previous = x;
        }
        depth++;
    }
    return show("COMPLETE", "Every level passed.", () => levels.map((row, d) =>
        ["Level " + d, row, row.map(() => "emerald")]), true);
}

export default {
    id: 1609, title, stageOnly: true,
    subtitle: "Read each level from left to right. Alternate increasing odd values and decreasing even values.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON with null gaps)","placeholder":"[1,10,4,3,null,7,9,12,8,6,null,null,2]"}
    ],
    presets: [
        {"name":"Sparse tree","input":{"root":"[1,10,4,3,null,7,9,12,8,6,null,null,2]"}},
        {"name":"Equal neighbors","input":{"root":"[5,4,2,3,3,7]"}},
        {"name":"Wrong parity","input":{"root":"[1,8,5]"}}
    ],
    randomInput() {
        const first = 1 + 2 * roll(4);
        const tree = [first, 10, 4, 1, null, 5, 9];
        if (roll(2)) tree[5] = roll(10) + 1;
        return { root: JSON.stringify(tree) };
    },
    code: `class Solution {
public:
    bool isEvenOddTree(TreeNode* root) {
        queue<TreeNode*> que;
        int s = 0;
        bool isEven = true;

        que.push(root);

        while (s = que.size())
        {
            if (isEven)
            {
                int val = 0;

                while (s --)
                {
                    TreeNode *u = que.front();
                    que.pop();

                    // must have strictly increasing odd values
                    if (u->val % 2 == 0 || u->val <= val)
                        return false;

                    val = u->val;

                    if (u->left)
                        que.push(u->left);

                    if (u->right)
                        que.push(u->right);
                }
            }
            else
            {
                int val = INT_MAX;

                while (s --)
                {
                    TreeNode *u = que.front();
                    que.pop();

                    // must have strictly decreasing even values
                    if (u->val % 2 || u->val >= val)
                        return false;

                    val = u->val;

                    if (u->left)
                        que.push(u->left);

                    if (u->right)
                        que.push(u->right);
                }
            }

            isEven ^= true;
        }

        return true;
    }
};`.split("\n"),
    trace
};
