import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "849. Maximize Distance to Closest Person";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ seats }) {
    if (!seats.includes(0) || !seats.includes(1) || seats.some(x => x !== 0 && x !== 1))
        throw Error("Include both empty (0) and occupied (1) seats.");
    const show = playback(), n = seats.length;
    let p = -1, m = -2147483648, d = 0, left = 0, right = 0, best = 0;
    function build() {
        const start = Math.max(0, Math.min(right - 7, n - 9));
        const row = seats.slice(start, start + 9);
        return { rows: [
            ["Seat", row.map((_, i) => start + i)],
            ["Taken", row, row.map((x, i) => x ? "indigo" :
                start + i >= left && start + i <= right ? "brass" : "neutral")],
            ["Span", [d, "max " + m], ["brass", "teal"]],
            ["Best seat", [m < 2 ? "–" : best], ["emerald"]]
        ] };
    }
    for (let i = 0; i < n; ++i) {
        if (!seats[i]) continue;
        left = Math.max(0, p);
        right = i;
        d = p === -1 ? 2 * i : i - p;
        if (d > m) best = p === -1 ? 0 : p + Math.floor(d / 2);
        m = Math.max(m, d);
        show(p === -1 ? "LEFT EDGE" : "INTERIOR", p === -1 ? "Double the leading gap." : "Measure between occupied seats.", build);
        p = i;
    }
    left = p;
    right = n - 1;
    d = 2 * (n - 1 - p);
    if (d > m) best = n - 1;
    m = Math.max(m, d);
    show("RIGHT EDGE", "Double the trailing gap.", build);
    const result = Math.floor(m / 2);
    return show("COMPLETE", "Floor of " + m + " ÷ 2 = " + result, build, result);
}

export default {
    id: 849, title, stageOnly: true,
    subtitle: "Double the end gaps, keep interior spans unchanged, then halve the maximum.",
    fields: [
        {"key":"seats","label":"Seats (0 empty, 1 occupied)","type":"array","placeholder":"1,0,0,0,1,0,1"}
    ],
    presets: [
        {"name":"Middle","input":{"seats":[1,0,0,0,1,0,1]}},
        {"name":"Left edge","input":{"seats":[0,0,0,1,0,1]}},
        {"name":"Right edge","input":{"seats":[1,0,0,0]}}
    ],
    randomInput() {
        return { seats: [roll(2), 0, ...Array.from({ length: 5 }, () => roll(2)), 1, roll(2)] };
    },
    code: `class Solution {
public:
    int maxDistToClosest(vector<int>& seats) {
        int n = seats.size();
        int m = INT_MIN;
        int p = -1;
        int d = 0;

        for (int i = 0; i < n; ++i)
        {
            if (seats[i])
            {
                if (p == -1)
                    d = i * 2;
                else
                    d = i - p;

                m = max(m, d);
                p = i;
            }
        }

        d = (n - 1 - p) * 2;;
        m = max(m, d);

        return m / 2;
    }
};`.split("\n"),
    trace
};
