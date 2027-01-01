import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "729. My Calendar I";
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
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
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

function createCalendar(frame) {
    const events = [];
    const label = e => e ? "[" + e.join(", ") + ")" : "∅";
    return (start, end) => {
        let lo = 0, hi = events.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            const [s, e] = events[mid];
            if (s < start || (s === start && e < end)) lo = mid + 1;
            else hi = mid;
        }
        const next = events[lo], prev = events[lo - 1];
        const right = next && next[0] < end;
        const left = !right && prev && prev[1] > start;
        frame("LOWER BOUND", right ? "The next booking starts too early." :
            left ? "The previous booking ends too late." : "The interval fits between its neighbors.", [
            ["Previous", [label(prev)], [left ? "crimson" : "neutral"]],
            ["Next", [label(next)], [right ? "crimson" : "neutral"]]
        ]);
        if (right || left) return false;
        events.splice(lo, 0, [start, end]);
        return true;
    };
}

function trace({ ops }) {
    const show = playback(), result = [];
    const book = createCalendar(frame);
    let request = "";
    function frame(phase, note, rows) {
        show(phase, note, () => [
            ["Request", [request], ["brass"]],
            ...rows,
            ["Returns", [result.length ? (result.length > 6 ? "… " : "") + result.slice(-6).join(" · ") : "∅"], ["teal"]]
        ]);
    }
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^book\(\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(op);
        if (!match) throw Error("Use book(start,end).");
        const start = Number(match[1]), end = Number(match[2]);
        if (start < 0 || start >= end || end > 1e9) throw Error("Require 0 ≤ start < end ≤ 10⁹.");
        request = "[" + start + ", " + end + ")";
        result.push(book(start, end));
        frame("RETURN", request + " → " + result.at(-1), [["Call", [result.length]]]);
    }
    return show("COMPLETE", result.length + " bookings processed", () =>
        Array.from({ length: Math.max(1, Math.ceil(Math.min(24, result.length) / 6)) }, (_, i) => {
            const start = Math.max(0, result.length - 24) + i * 6;
            const values = result.slice(start, start + 6);
            return ["From #" + (start + 1), values, values.map(v => v ? "teal" : "crimson")];
        }), result);
}

export default {
    id: 729, title, stageOnly: true,
    subtitle: "Find the insertion point and check the two neighboring bookings.",
    fields: [
        {"key":"ops","type":"text","label":"Bookings separated by semicolons","placeholder":"book(10,20); book(50,60); book(10,40); book(5,15); book(5,10); book(25,55)"}
    ],
    presets: [
        {"name":"Overlaps","input":{"ops":"book(10,20); book(50,60); book(10,40); book(5,15); book(5,10); book(25,55)"}},
        {"name":"Touching ends","input":{"ops":"book(1,5); book(5,9); book(2,7)"}},
        {"name":"Nested","input":{"ops":"book(3,12); book(4,9); book(4,9); book(6,8)"}}
    ],
    randomInput() {
        return { ops: Array.from({ length: 6 }, () => {
            const start = 1 + roll(20);
            return "book(" + start + "," + (start + 1 + roll(10)) + ")";
        }).join("; ") };
    },
    code: `class MyCalendar {
    set<pair<int, int>> ss;
\x20\x20\x20\x20
public:
    MyCalendar() {
\x20\x20\x20\x20\x20\x20\x20\x20
    }
\x20\x20\x20\x20
    bool book(int start, int end) {
        pair<int, int> e = {start, end};
\x20\x20\x20\x20\x20\x20\x20\x20
        auto it = ss.lower_bound(e);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (it != ss.end() && it->first < end)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (it != begin(ss))
            if ((--it)->second > start)
                return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        ss.insert(e);
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
    trace
};
