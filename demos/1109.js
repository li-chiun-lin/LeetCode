import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1109. Corporate Flight Bookings";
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
                    const size = Math.max(38, ...cells.map(v => String(v).length * 10 + 22));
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

export function trace({ bookings, n }) {
    const list = JSON.parse(bookings), show = playback();
    if (!Number.isInteger(n) || n < 1 || n > 20000 || !Array.isArray(list) ||
        list.some(b => !Array.isArray(b) || b.length !== 3 || !b.every(Number.isInteger) ||
            b[0] < 1 || b[0] > b[1] || b[1] > n || b[2] < 1))
        throw Error("Use inclusive flight ranges within 1 to n and positive seats.");
    const prefix = Array(n + 2).fill(0), ret = [];
    function rows(first, stop) {
        const start = Math.max(1, Math.min(first - 2, n - 6));
        const ids = Array.from({ length: Math.min(n + 1, 8) }, (_, i) => start + i);
        if (stop > ids.at(-1)) ids.splice(-2, 2, "…", stop);
        const colors = ids.map(v => v === first ? "brass" : v === stop ? "crimson" : "neutral");
        return [
            ["Index", ids, colors],
            ["Change", ids.map(v => prefix[v] ?? "…"), colors],
            ["Seats", ids.map(v => v > n ? "–" : ret[v - 1] ?? "·"), ids.map(v => v <= ret.length ? "teal" : "neutral")]
        ];
    }
    for (const [first, last, seats] of list) {
        prefix[first] += seats;
        prefix[last + 1] -= seats;
        show("BOUNDARIES", "+" + seats + " at " + first + " · −" + seats + " at " + (last + 1), () => rows(first, last + 1));
    }
    let acc = 0;
    for (let i = 0; i < n; ++i) {
        ret[i] = acc += prefix[i + 1];
        show("ACCUMULATE", "Flight " + (i + 1) + " has " + acc + " seats reserved.", () => rows(i + 1));
    }
    return show("COMPLETE", "Computed totals for " + n + " flights.", () => rows(n), ret);
}

export default {
    id: 1109, title, stageOnly: true,
    subtitle: "Mark both boundaries of each reservation, then accumulate the seat changes in flight order.",
    fields: [
        {"key":"bookings","type":"text","label":"Bookings as [first,last,seats] (JSON)","placeholder":"[[1,2,10],[2,3,20],[2,5,25]]"},
        {"key":"n","type":"number","label":"Flights","placeholder":"5"}
    ],
    presets: [
        {"name":"Overlap","input":{"bookings":"[[1,2,10],[2,3,20],[2,5,25]]","n":5}},
        {"name":"Gap","input":{"bookings":"[[1,1,4],[3,4,7]]","n":4}},
        {"name":"Full range","input":{"bookings":"[[1,3,9]]","n":3}}
    ],
    randomInput() {
        const n = 3 + roll(5);
        const bookings = Array.from({ length: 4 }, () => {
            const first = 1 + roll(n);
            return [first, first + roll(n - first + 1), 1 + roll(25)];
        });
        return { bookings: JSON.stringify(bookings), n };
    },
    code: `class Solution {
public:
    vector<int> corpFlightBookings(vector<vector<int>>& bookings, int n) {
        vector<int> prefix(n + 2);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& b : bookings)
        {
            prefix[b[0]] += b[2];
            prefix[b[1] + 1] -= b[2];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> ret(n);
        int acc = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            ret[i] = acc += prefix[i + 1];
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
