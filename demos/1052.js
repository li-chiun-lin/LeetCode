import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1052. Grumpy Bookstore Owner";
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

function trace({ customers, grumpy, minutes }) {
    const show = playback(), n = customers.length;
    if (n !== grumpy.length || !grumpy.every(v => v === 0 || v === 1))
        throw Error("Supply one binary flag per minute.");
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > n) throw Error("Choose a duration from 1 to n.");
    let sum = 0, gain = 0, bestStart = 0;
    for (let i = 0; i < n; i++) if (!grumpy[i]) sum += customers[i];
    for (let i = 0; i < minutes; i++) if (grumpy[i]) gain += customers[i];
    let best = gain;
    function frame(start, note, result) {
        return show(result === undefined ? "SLIDE" : "COMPLETE", note, () => {
            const offset = Math.max(0, Math.min(start - 1, n - 10));
            const line = customers.slice(offset, offset + 10);
            const colors = line.map((_, t) => {
                const i = t + offset;
                return !grumpy[i] ? "teal" : i >= start && i < start + minutes ? "brass" : "neutral";
            });
            return [
                ["Customers", line, colors], ["Grumpy", grumpy.slice(offset, offset + 10), colors],
                ["Window", [start + " … " + (start + minutes - 1), "gain " + gain], ["brass", "brass"]],
                ["Totals", ["base " + sum, "best +" + best], ["teal", "emerald"]]
            ];
        }, result);
    }
    frame(0, "Teal counts normally. Gold counts inside the window.");
    for (let i = minutes; i < n; i++) {
        const enter = grumpy[i] ? customers[i] : 0;
        const leave = grumpy[i - minutes] ? customers[i - minutes] : 0;
        gain += enter;
        gain -= leave;
        if (gain > best) {
            best = gain;
            bestStart = i - minutes + 1;
        }
        frame(i - minutes + 1, "Add " + enter + " entering and subtract " + leave + " leaving.");
    }
    gain = best;
    return frame(bestStart, sum + " + " + best + " = " + (sum + best) + " satisfied customers.", sum + best);
}

export default {
    id: 1052, title, stageOnly: true,
    subtitle: "Count satisfied customers first. Slide a fixed window to maximize the extra customers saved.",
    fields: [
        {"key":"customers","type":"array","label":"Customers","placeholder":"1,0,1,2,1,1,7,5"},
        {"key":"grumpy","type":"array","label":"Grumpy flags (0 or 1)","placeholder":"0,1,0,1,0,1,0,1"},
        {"key":"minutes","type":"number","label":"Minutes","placeholder":"3"}
    ],
    presets: [
        {"name":"Late rush","input":{"customers":[1,0,1,2,1,1,7,5],"grumpy":[0,1,0,1,0,1,0,1],"minutes":3}},
        {"name":"Full day","input":{"customers":[3,2,4],"grumpy":[1,1,1],"minutes":3}},
        {"name":"Already calm","input":{"customers":[2,1,3],"grumpy":[0,0,0],"minutes":1}}
    ],
    randomInput() {
        const length = 6 + roll(4);
        return { customers: Array.from({ length }, () => roll(10)),
            grumpy: Array.from({ length }, () => roll(2)), minutes: 1 + roll(length) };
    },
    code: `class Solution {
public:
    int maxSatisfied(vector<int>& customers, vector<int>& grumpy, int minutes) {
        int sum = 0;
        int n = customers.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            if (grumpy[i] == 0)
                sum += customers[i];
\x20\x20\x20\x20\x20\x20\x20\x20
        int s = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < minutes; ++i)
            if (grumpy[i])
                s += customers[i];
\x20\x20\x20\x20\x20\x20\x20\x20
        int ma = s;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = minutes; i < n; ++i)
        {
            if (grumpy[i])
                s += customers[i];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (grumpy[i - minutes])
                s -= customers[i - minutes];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ma = max(ma, s);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return sum + ma;
    }
};`.split("\n"),
    trace
};
