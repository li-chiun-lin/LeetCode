import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "956. Tallest Billboard";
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

function trace({ rods }) {
    const dp = new Map([[0, 0]]), show = playback();
    let rod = 0, gap = 0, shorter = 0;
    const build = () => {
        const gaps = [...new Set([0, gap, gap + rod, Math.abs(gap - rod)])].sort((a, b) => a - b);
        const colors = gaps.map(d => d === 0 ? "emerald" : d === gap ? "brass" : "teal");
        return [
            ["Rod", [rod], ["brass"]],
            ["Before", ["short " + shorter, "tall " + (shorter + gap)]],
            ["Gap", gaps, colors],
            ["Best low", gaps.map(d => dp.get(d)), colors],
            ["Balanced", [dp.get(0)], ["emerald"]]
        ];
    };
    for (const x of rods) {
        rod = x;
        const previous = new Map(dp);
        for (const [d, v] of previous) {
            gap = d;
            shorter = v;
            const diff = Math.abs(d - x);
            dp.set(d + x, Math.max(dp.get(d + x) ?? 0, v));
            dp.set(diff, Math.max(dp.get(diff) ?? 0, v + Math.min(d, x)));
            show("ROD " + x, "Skip it or add to either side for gaps " + (d + x) + " and " + diff + ".", build);
        }
    }
    return show("RETURN " + dp.get(0), "At gap zero both supports reach " + dp.get(0) + ".", build, dp.get(0));
}

export default {
    id: 956, title, stageOnly: true,
    subtitle: "For each gap, retain the greatest possible shorter support.",
    fields: [
        {"key":"rods","type":"array","label":"Rod lengths","placeholder":"1,2,3,6"}
    ],
    presets: [
        {"name":"Balance","input":{"rods":[1,2,3,6]}},
        {"name":"Skip a rod","input":{"rods":[1,2,3,4,5,6]}},
        {"name":"No match","input":{"rods":[1,2]}}
    ],
    randomInput() {
        return { rods: Array.from({ length: 5 }, () => 1 + roll(8)) };
    },
    code: String.raw`class Solution {
public:
    int tallestBillboard(vector<int>& rods) {
        vector<unordered_map<int, int>> dp(2);
        dp[0][0] = 0;

        for (int x : rods)
        {
            dp[1] = dp[0];

            for (auto [d, v] : dp[1])
            {
                dp[0][d + x] = max(dp[0][d + x], dp[1][d]);
                dp[0][abs(d - x)] = max(dp[0][abs(d - x)], dp[1][d] + min(d, x));
            }
        }

        return dp[0][0];
    }
};`.split("\n"),
    trace
};
