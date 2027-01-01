import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1014. Best Sightseeing Pair";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(29, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 28, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 30, y, 52, 32, "∅");
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 4, 34, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18
                        }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

export function trace({ values }) {
    const show = playback();
    let best = 0, contribution = 0, source = 0, pair = [];
    function spots(i, highlighted) {
        const start = Math.max(0, i - 8);
        const cells = values.slice(start, start + 9);
        const colors = cells.map((_, k) => highlighted.includes(start + k) ? "brass" : "neutral");
        return [["Index", cells.map((_, k) => start + k), colors], ["Value", cells, colors]];
    }
    for (let i = 0; i < values.length; i++) {
        const v = values[i], old = contribution, left = source;
        const score = v + old;
        if (i && (score > best || !pair.length)) pair = [left, i];
        best = Math.max(best, score);
        if (v >= old) source = i;
        contribution = Math.max(old, v) - 1;
        show(i ? "SCORE" : "INITIALIZE", "Next contribution = max(" + old + ", " + v + ") − 1.", () => [
            ...spots(i, [left, i]),
            ["Score", [v + " + " + old + " = " + score, "Best " + best], ["brass", "emerald"]],
            ["Next", ["From " + source, contribution], ["indigo", "teal"]]
        ]);
    }
    return show("COMPLETE", "Maximum score · " + best, () => [
        ...spots(pair[1], pair), ["Pair", pair, ["brass", "brass"]],
        ["Score", [values[pair[0]] + " + " + values[pair[1]] + " − " + (pair[1] - pair[0]) + " = " + best], ["emerald"]]
    ], best);
}

export default {
    id: 1014, title, stageOnly: true,
    subtitle: "Score the current spot before reducing the best contribution by one for the next spot.",
    fields: [
        {"key":"values","type":"array","label":"Spot values","placeholder":"8,1,5,2,6"}
    ],
    presets: [
        {"name":"Distant pair","input":{"values":[8,1,5,2,6]}},
        {"name":"Adjacent","input":{"values":[1,2]}},
        {"name":"Late peak","input":{"values":[2,2,1,7,8]}}
    ],
    randomInput() {
        return { values: Array.from({ length: 2 + roll(8) }, () => 1 + roll(12)) };
    },
    code: `class Solution
{
public:
    int maxScoreSightseeingPair(vector<int>& values)
    {
        int maxScore = 0;
        int maxContribution = 0;

        for (int i = 0; i < values.size(); ++i)
        {
            // Update the maximum score considering the current element
            maxScore = max(maxScore, values[i] + maxContribution);

            // Update the maximum contribution for future iterations
            maxContribution = max(maxContribution, values[i]) - 1;
        }

        return maxScore;
    }
};`.split("\n"),
    trace
};
