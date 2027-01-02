import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1465. Maximum Area of a Piece of Cake After Horizontal and Vertical Cuts";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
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

function trace({ h, w, horizontalCuts, verticalCuts }) {
    const show = playback();
    const maxima = [];
    function cut(vec, edge, axis) {
        const marks = [0, ...[...vec].sort((a, b) => a - b), edge];
        let best = marks[1];
        const gaps = [];
        for (let i = 1; i < marks.length; i++) {
            const gap = marks[i] - marks[i - 1];
            gaps.push(gap);
            best = Math.max(best, gap);
            show(axis, marks[i] + " − " + marks[i - 1] + " = " + gap, () => [
                ["Edges", marks, marks.map((_, j) => j === i || j === i - 1 ? "brass" : "neutral")],
                ["Gaps", gaps, gaps.map(g => g === best ? "emerald" : "neutral")],
                ["Best", [best], ["emerald"]],
                ...maxima
            ]);
        }
        maxima.push([axis, [best], ["teal"]]);
        return best;
    }
    const x = cut(verticalCuts, w, "Width");
    const y = cut(horizontalCuts, h, "Height");
    const result = Number(BigInt(x) * BigInt(y) % 1000000007n);
    return show("AREA", "Product modulo 1,000,000,007", () => [
        ...maxima, ["Area", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1465, title, stageOnly: true,
    subtitle: "Scan sorted cut positions, including the far edge, then multiply the widest gaps.",
    fields: [
        {"key":"h","type":"number","label":"Height","placeholder":"5"},
        {"key":"w","type":"number","label":"Width","placeholder":"4"},
        {"key":"horizontalCuts","type":"array","label":"Horizontal cuts","placeholder":"3,1,2"},
        {"key":"verticalCuts","type":"array","label":"Vertical cuts","placeholder":"3,1"}
    ],
    presets: [
        {"name":"Uneven slices","input":{"h":5,"w":4,"horizontalCuts":[3,1,2],"verticalCuts":[3,1]}},
        {"name":"Far edge","input":{"h":9,"w":8,"horizontalCuts":[2],"verticalCuts":[1]}},
        {"name":"Large product","input":{"h":1000000000,"w":1000000000,"horizontalCuts":[1],"verticalCuts":[1]}}
    ],
    randomInput() {
        return { h: 10, w: 12, horizontalCuts: [6 + roll(4), 1 + roll(4)], verticalCuts: [2, 4 + roll(7)] };
    },
    code: `class Solution {
public:
    int cut(vector<int>& vec, int edge)
    {
        sort(vec.begin(), vec.end());
        vec.push_back(edge);
        int maxGap = vec[0];
        int gap = 0;
        int i = 1;
        while (i < vec.size())
        {
            gap = vec[i] - vec[i - 1];
            maxGap = max(maxGap, gap);
            ++ i;
        }
        return maxGap;
    }
    int maxArea(int h, int w, vector<int>& horizontalCuts, vector<int>& verticalCuts) {
        int maxVGap = cut(verticalCuts, w);
        int maxHGap = cut(horizontalCuts, h);
        int mod = 1e9 + 7;
        return ((long)maxVGap * maxHGap) % mod;
    }
};`.split("\n"),
    trace
};
