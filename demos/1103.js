import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1103. Distribute Candies to People";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 308;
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
                plot(svg, width, chart);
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

function plot(svg, width, chart) {
    const pitch = Math.min(92, (width - 52) / chart.length);
    const max = Math.max(1, ...chart.map(([v]) => v));
    chart.forEach(([v, label, color], i) => {
        const x = width / 2 + (i + 0.5 - chart.length / 2) * pitch;
        const h = 4 + 150 * v / max, tone = TONES[color];
        drawCard(svg, x - pitch * .32, 268 - h, pitch * .64, h, tone.border, 1.5, tone.fill, 4);
        for (const [y, text] of [[255 - h, v], [291, label]]) {
            svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "text-anchor": "middle",
                "font-family": FONT_MONO, "font-size": Math.min(16, pitch * 1.45 / String(text).length) }, text));
        }
    });
}

function trace({ candies, num_people }) {
    if (![candies, num_people].every(v => Number.isInteger(v) && v > 0))
        throw Error("Enter positive integers.");
    const show = playback(), totals = Array(num_people).fill(0);
    let i = 0, n = 1;
    function build() {
        const start = Math.max(0, Math.min(i - 2, num_people - 6));
        return {
            chart: totals.slice(start, start + 6).map((v, j) =>
                [v, "P" + (start + j + 1), start + j === i ? "brass" : "teal"]),
            rows: [["Gift", [n], ["brass"]], ["Left", [candies], ["indigo"]]]
        };
    }
    while (candies >= n) {
        totals[i] += n;
        candies -= n;
        show("GIVE", "Person " + (i + 1) + " receives " + n + ".", build);
        n++;
        i = (i + 1) % num_people;
    }
    totals[i] += candies;
    n = candies;
    candies = 0;
    return show("COMPLETE", n ? "Person " + (i + 1) + " takes the last " + n + "." : "No candies remain.", build, totals);
}

export default {
    id: 1103, title, stageOnly: true,
    subtitle: "Pass increasing gifts around the row, then hand over the remainder.",
    fields: [
        { key: "candies", type: "number", label: "Candies", placeholder: "7" },
        { key: "num_people", type: "number", label: "People", placeholder: "4" }
    ],
    presets: [
        { name: "Partial gift", input: { candies: 7, num_people: 4 } },
        { name: "Full round", input: { candies: 10, num_people: 4 } },
        { name: "Wrap around", input: { candies: 23, num_people: 3 } }
    ],
    randomInput() {
        return { candies: 1 + roll(60), num_people: 2 + roll(5) };
    },
    code: `class Solution {
public:
    vector<int> distributeCandies(int candies, int num_people) {
        vector<int> ret(num_people);

        int n = 1;
        int i = 0;

        while (candies >= n)
        {
            ret[i] += n;
            candies -= n;

            ++n;
            ++i;
            i %= num_people;
        }

        ret[i] += candies;

        return ret;
    }
};`.split("\n"),
    trace
};
