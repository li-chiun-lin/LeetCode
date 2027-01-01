import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1161. Maximum Level Sum of a Binary Tree";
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
        const { rows, data } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 282;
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
                plot(svg, width, data);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(180, space / columns);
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

function plot(svg, width, levels) {
    const x = (row, i) => width / 2 + 28 + (i - (row.nodes.length - 1) / 2) * Math.min(96, (width - 100) / row.nodes.length);
    levels.forEach((row, d) => {
        const y = 96 + 52 * d;
        if (d) row.nodes.forEach(({ parent }, i) => {
            if (parent < 6) svg.appendChild(svgEl("line", {
                x1: x(levels[d - 1], parent), y1: y - 36, x2: x(row, i), y2: y - 16,
                stroke: TONES.indigo.border, "stroke-width": 2
            }));
        });
        drawPill(svg, 48, y, 52, 26, row.level + (row.more ? "+" : ""), TONES.indigo);
        row.nodes.forEach(({ value }, i) => drawPill(svg, x(row, i), y,
            Math.min(76, (width - 100) / row.nodes.length - 3), 32, value,
            { ...(row.winner ? TONES.emerald : TONES.neutral), fontSize: 15 }));
    });
}

export function trace({ root }) {
    const values = JSON.parse(root);
    if (!Array.isArray(values) || !Number.isInteger(values[0]) ||
        !values.every(v => v === null || Number.isInteger(v))) throw Error("Enter a nonempty tree.");
    const show = playback(), queue = [{ value: values[0], parent: -1 }];
    let head = 0, child = 1, level = 1, best = -Infinity, answer = 0;
    const levels = [];
    const build = () => {
        const start = Math.max(0, level - 4);
        return {
            data: levels.slice(start, start + 4).map((nodes, i) => ({
                level: start + i + 1, nodes: nodes.slice(0, 6), more: nodes.length > 6,
                winner: start + i + 1 === answer
            })),
            rows: [
                ["Level", [level, "sum " + sum], ["brass", "brass"]],
                ["Best", [answer, "sum " + best], ["emerald", "emerald"]]
            ]
        };
    };
    let sum = 0;
    while (head < queue.length) {
        const begin = head, end = queue.length;
        sum = 0;
        levels.push(queue.slice(begin, end));
        while (head < end) {
            const parent = head - begin;
            sum += queue[head++].value;
            for (let side = 0; side < 2; side++) {
                const value = values[child++];
                if (value != null) queue.push({ value, parent });
            }
        }
        const improved = sum > best;
        if (improved) {
            best = sum;
            answer = level;
        }
        show("LEVEL " + level, improved ? "A larger sum makes this level the leader."
            : "Keep level " + answer + " with sum " + best + ".", build);
        level++;
    }
    level--;
    return show("COMPLETE", "Level " + answer + " reaches the maximum sum first.", build, answer);
}

export default {
    id: 1161, title, stageOnly: true,
    subtitle: "Process one queue level at a time. Keep the earlier level when sums tie.",
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps (JSON)","placeholder":"[1,7,0,7,-8,null,null]"}
    ],
    presets: [
        {"name":"Mixed signs","input":{"root":"[1,7,0,7,-8,null,null]"}},
        {"name":"Tie","input":{"root":"[5,2,3]"}},
        {"name":"Negative levels","input":{"root":"[-8,-2,-1,null,-6]"}}
    ],
    randomInput() {
        return { root: JSON.stringify(Array.from({ length: 7 }, () => roll(19) - 9)) };
    },
    code: `class Solution {
public:
    int maxLevelSum(TreeNode* root) {
        int ret = 0;
        queue<TreeNode*> que;
        int s = 0;
        int v = INT_MIN;
        int lv = 1;
        que.push(root);

        while (s = que.size())
        {
            int a = 0;

            while (s --)
            {
                auto u = que.front();
                que.pop();

                a += u->val;

                if (u->left)
                    que.push(u->left);

                if (u->right)
                    que.push(u->right);
            }

            if (v < a)
            {
                v = a;
                ret = lv;
            }

            ++ lv;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
