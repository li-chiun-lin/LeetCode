import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1396. Design Underground System";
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
                const left = width === 420 ? 120 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ ops }) {
    const show = playback(), entries = new Map(), routes = new Map(), result = [];
    let call, route, last = -1;
    function build() {
        const keys = [...routes.keys()];
        const colors = keys.map(k => k === route ? "brass" : "neutral");
        return [
            ["Call", [call], ["indigo"]],
            ["Last in", [...entries].map(([id, [name, t]]) => id + ": " + name + " @" + t)],
            ["Route", keys, colors],
            ["Time", keys.map(k => routes.get(k).sum), colors],
            ["Trips", keys.map(k => routes.get(k).count), colors],
            ["Returns", result.slice(-8).map(x => x === null ? "null" : +x.toFixed(4))]
        ];
    }
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        call = raw.trim();
        const match = /^(checkIn|checkOut|getAverageTime)\s*\((.*)\)$/.exec(call);
        if (!match) throw Error("Use checkIn, checkOut or getAverageTime.");
        const args = match[2].split(",").map(x => x.trim().replace(/^["']|["']$/g, ""));
        const [a, b, time] = args;
        if (match[1] === "getAverageTime") {
            route = a + "-" + b;
            const trip = routes.get(route);
            if (args.length !== 2 || !trip) throw Error("Complete this route before querying it.");
            const avg = trip.sum / trip.count;
            result.push(avg);
            show("AVERAGE", trip.sum + " ÷ " + trip.count + " = " + avg, build);
            continue;
        }
        const id = Number(a), t = Number(time);
        if (args.length !== 3 || !Number.isInteger(id) || !b || !Number.isInteger(t) || t < last)
            throw Error("Use an ID, station and chronological time.");
        last = t;
        result.push(null);
        if (match[1] === "checkIn") {
            route = "";
            entries.set(id, [b, t]);
            show("CHECK IN", "Store the start for rider " + id + ".", build);
        } else {
            const entry = entries.get(id);
            if (!entry || t <= entry[1]) throw Error("Check in before checking out.");
            route = entry[0] + "-" + b;
            const trip = routes.get(route) || { sum: 0, count: 0 };
            trip.sum += t - entry[1];
            trip.count++;
            routes.set(route, trip);
            show("CHECK OUT", "Travel time = " + t + " − " + entry[1] + " = " + (t - entry[1]), build);
        }
    }
    return show("COMPLETE", result.length + " operations processed.", build, result);
}

export default {
    id: 1396, title, stageOnly: true,
    subtitle: "Record each arrival and accumulate travel time and trip count for each directed route.",
    fields: [
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"checkIn(1, Park, 1); checkIn(2, Park, 3); checkOut(1, Bay, 9); getAverageTime(Park, Bay); checkOut(2, Bay, 14); getAverageTime(Park, Bay)"}
    ],
    presets: [
        {"name":"Two riders","input":{"ops":"checkIn(1, Park, 1); checkIn(2, Park, 3); checkOut(1, Bay, 9); getAverageTime(Park, Bay); checkOut(2, Bay, 14); getAverageTime(Park, Bay)"}},
        {"name":"Round trip","input":{"ops":"checkIn(7,A,1); checkOut(7,B,5); checkIn(7,B,6); checkOut(7,A,13); getAverageTime(A,B); getAverageTime(B,A)"}},
        {"name":"Single trip","input":{"ops":"checkIn(4,East,2); checkOut(4,West,10); getAverageTime(East,West)"}}
    ],
    randomInput() {
        const t = 5 + roll(8);
        return { ops: "checkIn(1,A,1); checkIn(2,A,3); checkOut(1,B," + t +
            "); checkOut(2,B," + (t + 1 + roll(6)) + "); getAverageTime(A,B)" };
    },
    code: `class UndergroundSystem {
    map<int, pair<string, int>> in;
    map<string, pair<int, int>> out;
public:
    UndergroundSystem() {

    }

    void checkIn(int id, string stationName, int t) {
        in[id] = {stationName, t};
    }

    void checkOut(int id, string stationName, int t) {
        string route = in[id].first + "-" + stationName;

        out[route].first += t - in[id].second;
        out[route].second += 1;
    }

    double getAverageTime(string startStation, string endStation) {
        string route = startStation + "-" + endStation;
        return (double)out[route].first / out[route].second;
    }
};`.split("\n"),
    trace
};
