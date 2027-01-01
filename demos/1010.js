import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1010. Pairs of Songs With Total Durations Divisible by 60";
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

function trace({ time }) {
    if (!time.every(t => Number.isInteger(t) && t > 0)) throw Error("Use positive integer durations.");
    const show = playback(), rem = Array(60).fill(0);
    let count = 0;
    function build(a, b) {
        const active = rem.flatMap((v, r) => v ? [r] : []);
        const visible = active.length <= 10 ? active : a === undefined ? active.slice(0, 10) : active.filter(r => r === a || r === b);
        return [
            [active.length > 10 ? (a === undefined ? "First 10" : "Focus") : "Remainder", visible, visible.map(r => r === a ? "brass" : r === b ? "teal" : "neutral")],
            ["Songs", visible.map(r => rem[r]), visible.map(r => r === a ? "brass" : r === b ? "teal" : "neutral")],
            ["Pairs", [count], ["emerald"]]
        ];
    }
    for (const t of time) {
        const r = t % 60;
        rem[r]++;
        show("BUCKET", t + " seconds leaves remainder " + r + ".", () => build(r));
    }
    for (let r = 1; r < 30; r++) {
        const other = 60 - r, pairs = rem[r] * rem[other];
        count += pairs;
        if (pairs) show("PAIR", r + " + " + other + " = 60 · add " + rem[r] + " × " + rem[other] + " pairs.", () => build(r, other));
    }
    for (const r of [0, 30]) {
        const m = rem[r];
        if (!m) continue;
        count += m * (m - 1) / 2;
        show("CHOOSE TWO", "Bucket " + r + " · add " + m + " × " + (m - 1) + " / 2 pairs.", () => build(r));
    }
    return show("COMPLETE", "Pairs totaling whole minutes · " + count, () => build(), count);
}

export default {
    id: 1010, title, stageOnly: true,
    subtitle: "Pair complementary remainders once. Choose two within buckets 0 and 30.",
    fields: [
        { key: "time", type: "array", label: "Durations in seconds", placeholder: "30,20,150,100,40" }
    ],
    presets: [
        { name: "Complements", input: { time: [30,20,150,100,40] } },
        { name: "Whole minutes", input: { time: [60,60,60] } },
        { name: "Two special buckets", input: { time: [30,90,150,60,120] } },
        { name: "No match", input: { time: [1,2,3] } }
    ],
    randomInput() {
        const t = 1 + roll(59);
        return { time: [t, 120 - t, ...Array.from({ length: 6 }, () => 1 + roll(240))] };
    },
    code: `class Solution {
public:
    int numPairsDivisibleBy60(vector<int>& time) {
        vector<int> rem(60);
        int cnt = 0;

        for (int t : time)
            ++ rem[t % 60];

        for (int r = 1; r < 30; ++r)
            cnt += rem[r] * rem[60 - r];

        if (rem[0])
            cnt += rem[0] * (rem[0] - 1) / 2;

        if (rem[30])
            cnt += rem[30] * (rem[30] - 1) / 2;

        return cnt;
    }
};`.split("\n"),
    trace
};
