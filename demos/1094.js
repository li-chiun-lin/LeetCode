import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1094. Car Pooling";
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

function trace({ trips, capacity }) {
    const list = typeof trips === "string" ? JSON.parse(trips) : trips;
    if (!Array.isArray(list) || !list.every(t => Array.isArray(t) && t.length === 3 &&
        t.every(Number.isInteger) && t[0] > 0 && t[1] >= 0 && t[1] < t[2]))
        throw Error("Use trips of the form [passengers, start, end].");
    const show = playback(), changes = new Map();
    let load = 0, active = [];
    function build() {
        const stops = [...changes.keys()].sort((a, b) => a - b);
        const start = Math.max(0, Math.min(stops.indexOf(active[0]) - 2, stops.length - 6));
        const window = stops.slice(start, start + 6);
        const colors = window.map(x => active.includes(x) ? "brass" : "neutral");
        return [
            ["Stop", window, colors],
            ["Change", window.map(x => (changes.get(x) > 0 ? "+" : "") + changes.get(x)), colors],
            ["On board", [load + " / " + capacity], [load > capacity ? "crimson" : "teal"]]
        ];
    }
    for (const [p, from, to] of list) {
        changes.set(from, (changes.get(from) ?? 0) + p);
        changes.set(to, (changes.get(to) ?? 0) - p);
        active = [from, to];
        show("BOOK", "+" + p + " at stop " + from + " and −" + p + " at stop " + to + ".", build);
    }
    for (const [stop, delta] of [...changes].sort(([a], [b]) => a - b)) {
        active = [stop];
        load += delta;
        if (load > capacity) return show("OVER LIMIT", "Too many passengers at stop " + stop + ".", build, false);
        show("DRIVE", "Stop " + stop + " · " + (capacity - load) + " seats free.", build);
    }
    return show("COMPLETE", "All passengers fit.", build, true);
}

export default {
    id: 1094, title, stageOnly: true,
    subtitle: "Combine pickups and drop-offs at each stop before checking the running passenger count.",
    fields: [
        { key: "trips", type: "text", label: "Trips (JSON)", placeholder: "[[2,1,5],[3,3,7]]" },
        { key: "capacity", type: "number", label: "Seats", placeholder: "4" }
    ],
    presets: [
        { name: "Over capacity", input: { trips: "[[2,1,5],[3,3,7]]", capacity: 4 } },
        { name: "Seat exchange", input: { trips: "[[3,0,4],[3,4,7]]", capacity: 3 } },
        { name: "Exact fit", input: { trips: "[[2,1,5],[3,3,7]]", capacity: 5 } }
    ],
    randomInput() {
        const trips = Array.from({ length: 4 }, () => {
            const from = roll(6);
            return [1 + roll(4), from, from + 1 + roll(5)];
        });
        return { trips: JSON.stringify(trips), capacity: 3 + roll(7) };
    },
    code: `class Solution {
public:
    bool carPooling(vector<vector<int>>& trips, int capacity) {
        int n = trips.size();
        map<int, int> hist;

        for (auto &t : trips)
        {
            hist[t[1]] += t[0];
            hist[t[2]] -= t[0];
        }

        int acc = 0;

        for (auto &h : hist)
            if ((acc += h.second) > capacity)
                return false;

        return true;
    }
};`.split("\n"),
    trace
};
