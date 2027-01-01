import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1093. Statistics from a Large Sample";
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

function sample(entries) {
    return Object.assign(Array(256).fill(0), entries);
}

function trace({ count }) {
    if (count.length !== 256 || !count.every(v => Number.isInteger(v) && v >= 0))
        throw Error("Use 256 nonnegative integer frequencies.");
    const total = count.reduce((a, b) => a + b, 0);
    const peak = Math.max(...count);
    if (!total || count.filter(v => v === peak).length !== 1)
        throw Error("Use a nonempty sample with a unique mode.");
    const show = playback(), ranks = [Math.floor((total + 1) / 2), Math.floor(total / 2) + 1];
    const occupied = count.flatMap((v, i) => v ? [i] : []);
    const stats = [255, 0, 0, 0, 0], middle = [];
    let seen = 0, index = -1;
    function build() {
        const start = Math.max(0, Math.min(index - 2, occupied.length - 6));
        return {
            chart: occupied.slice(start, start + 6).map((v, j) =>
                [count[v], v, j + start === index ? "brass" : middle.includes(v) ? "teal" : "neutral"]),
            rows: [
                ["Ranks", ranks, ["indigo", "indigo"]],
                ["Middle", middle, ["teal", "teal"]],
                ["Range", [stats[0], stats[1]]],
                ["Stats", ["Mean " + +stats[2].toFixed(4), "Median " + stats[3], "Mode " + stats[4]], ["teal", "teal", "emerald"]]
            ]
        };
    }
    for (let i = 0; i < count.length; i++) {
        const freq = count[i];
        if (!freq) continue;
        index++;
        stats[0] = Math.min(stats[0], i);
        stats[1] = i;
        stats[2] += i * freq / total;
        for (const rank of ranks) {
            if (seen < rank && rank <= seen + freq) {
                middle.push(i);
                stats[3] += i / 2;
            }
        }
        if (count[stats[4]] < freq) stats[4] = i;
        seen += freq;
        show("BUCKET", "Value " + i + " covers ranks " + (seen - freq + 1) + " to " + seen + ".", build);
    }
    return show("COMPLETE", "Statistics for " + total + " observations.", build, stats);
}

export default {
    id: 1093, title, stageOnly: true,
    subtitle: "Track cumulative rank across occupied buckets. Each middle rank contributes half its value.",
    fields: [
        { key: "count", type: "array", label: "Frequencies for 0 through 255", placeholder: "256 frequencies" }
    ],
    presets: [
        { name: "Split median", input: { count: sample({ 1: 1, 2: 3, 5: 2, 8: 2 }) } },
        { name: "Odd sample", input: { count: sample({ 0: 2, 4: 4, 255: 1 }) } },
        { name: "Single bucket", input: { count: sample({ 17: 6 }) } }
    ],
    randomInput() {
        return { count: sample({ 1: 1 + roll(4), 3: 5 + roll(4), 7: 1 + roll(4), 10: 1 + roll(4) }) };
    },
    code: `class Solution {
public:
    vector<double> sampleStats(vector<int>& count) {
        vector<double> ans(5);

        ans[0] = 255;
        int total = accumulate(begin(count), end(count), 0);
        int m_idx = 0;
        int m1 = (total + 1) / 2;
        int m2 = m1 + (total % 2 == 0 ? 1 : 0);

        double& minimum = ans[0];
        double& maximum = ans[1];
        double& mean = ans[2];
        double& median = ans[3];
        double& mode = ans[4];

        for (int i = 0, accu = 0; i < size(count); accu += count[i ++])
        {
            minimum = count[i] ? min((int)minimum, i) : minimum;
            maximum = count[i] ? i : maximum;
            mean += (double)i * count[i] / total;

            if (accu < m1 && accu + count[i] >= m1)
                median += (double)i / 2;

            if (accu < m2 && accu + count[i] >= m2)
                median += (double)i / 2;

            if (count[mode] < count[i])
                mode = i;
        }

        return ans;
    }
};`.split("\n"),
    trace
};
