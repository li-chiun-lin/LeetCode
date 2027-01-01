import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1029. Two City Scheduling";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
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

function trace({ costs }) {
    const fares = typeof costs === "string" ? JSON.parse(costs) : costs;
    if (!Array.isArray(fares) || fares.length % 2 || !fares.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger)))
        throw Error("Enter an even number of integer fare pairs.");
    const show = playback(), diff = [];
    let sum = 0, switched = 0;
    function build(ticket) {
        const offset = Math.max(0, (ticket ? diff.length : switched) - 8);
        const window = diff.slice(offset, offset + 10);
        return { rows: [
            ...(ticket ? [["A / B", ticket, ["brass", "teal"]]] : []),
            ["B − A", window, window.map((_, k) => k + offset < switched ? "teal" :
                k + offset === (ticket ? diff.length - 1 : fares.length / 2 - 1) ? "brass" : "neutral")],
            ["To B", [switched + " / " + fares.length / 2], ["teal"]],
            ["Total", [sum], ["emerald"]]
        ] };
    }
    for (const pair of fares) {
        sum += pair[0];
        diff.push(pair[1] - pair[0]);
        show("PRICE A", "Add " + pair[0] + " and record the cost of switching.", () => build(pair));
    }
    diff.sort((a, b) => a - b);
    show("SORT", "Order the changes from lowest to highest.", build);
    for (let i = 0; i < fares.length / 2; i++) {
        sum += diff[i];
        switched++;
        show("SWITCH", "Send one traveler to B · change " + diff[i], build);
    }
    return show("COMPLETE", "Minimum total fare · " + sum, build, sum);
}

export default {
    id: 1029, title, stageOnly: true,
    subtitle: "Price every ticket to A, then switch half the travelers using the lowest cost differences.",
    fields: [
        {"key":"costs","type":"text","label":"Ticket pairs (JSON)","placeholder":"[[10,20],[30,200],[400,50],[30,20]]"}
    ],
    presets: [
        {"name":"Mixed fares","input":{"costs":"[[10,20],[30,200],[400,50],[30,20]]"}},
        {"name":"A cheaper","input":{"costs":"[[20,80],[30,40]]"}},
        {"name":"Tie","input":{"costs":"[[20,30],[40,50],[80,20],[90,30]]"}}
    ],
    randomInput() {
        return { costs: JSON.stringify(Array.from({ length: 6 }, () => [10 + roll(90), 10 + roll(90)])) };
    },
    code: `class Solution {
public:
    int twoCitySchedCost(vector<vector<int>>& costs) {
        int n = costs.size();
        int n2 = n / 2;
        vector<int> diff(n);
        int sum = 0;

        for (int i = 0; i < n; ++i)
        {
            sum += costs[i][0];
            diff[i] = costs[i][1] - costs[i][0];
        }

        sort(diff.begin(), diff.end());

        for (int i = 0; i < n2; ++i)
            sum += diff[i];

        return sum;
    }
};`.split("\n"),
    trace
};
