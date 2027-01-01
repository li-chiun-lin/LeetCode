import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "732. My Calendar III";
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

const sorted = map => [...map.keys()].sort((a, b) => a - b);

function sweep(frame) {
    const diff = new Map();
    return (start, end) => {
        diff.set(start, (diff.get(start) ?? 0) + 1);
        diff.set(end, (diff.get(end) ?? 0) - 1);
        let active = 0, peak = 0;
        for (const x of sorted(diff)) {
            active += diff.get(x);
            peak = Math.max(peak, active);
            frame("SWEEP", "Accumulate endpoint changes in time order.", [
                ["Time", [x]], ["Change", [diff.get(x)], ["indigo"]],
                ["Active", [active], ["brass"]], ["Peak", [peak], ["teal"]]
            ]);
        }
        return peak;
    };
}

function tree(frame) {
    const vals = new Map(), lazy = new Map();
    function update(s, e, l, r, i) {
        if (e < l || r < s) return vals.get(i) ?? 0;
        const base = lazy.get(i) ?? 0;
        if (s <= l && r <= e) {
            lazy.set(i, base + 1);
            vals.set(i, (vals.get(i) ?? 0) + 1);
            frame("COVER", "Increment both counters on a fully covered node.", [
                ["Inclusive", ["[" + l + ", " + r + "]"]],
                ["Lazy", [base + 1], ["brass"]], ["Node max", [vals.get(i)], ["teal"]]
            ]);
        } else {
            const m = Math.floor((l + r) / 2);
            const left = update(s, e, l, m, i * 2);
            const right = update(s, e, m + 1, r, i * 2 + 1);
            vals.set(i, base + Math.max(left, right));
            if (i === 1) frame("ROOT", "Add the root offset to the larger child maximum.", [
                ["Children", [left, right]], ["Lazy", [base]], ["Peak", [vals.get(i)], ["teal"]]
            ]);
        }
        return vals.get(i);
    }
    return (start, end) => update(start, end - 1, 1, 1e9, 1);
}

function splitMap(frame) {
    const counts = new Map([[0, 0], [1e9, 0]]);
    let peak = 0;
    function split(x) {
        const key = sorted(counts).findLast(k => k <= x);
        counts.set(x, counts.get(key));
    }
    return (start, end) => {
        split(start);
        split(end);
        const keys = sorted(counts);
        for (let i = keys.indexOf(start); keys[i] < end; ++i) {
            const x = keys[i], count = counts.get(x) + 1;
            counts.set(x, count);
            peak = Math.max(peak, count);
            frame("INCREMENT", "Raise the count on this split interval.", [
                ["Segment", ["[" + x + ", " + keys[i + 1] + ")"]],
                ["Count", [count - 1, count], ["neutral", "brass"]], ["Peak", [peak], ["teal"]]
            ]);
        }
        return peak;
    };
}

function trace({ ops }, createCalendar) {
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
        if (start < 1 || start >= end || end > 1e9) throw Error("Require 1 ≤ start < end ≤ 10⁹.");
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
    id: 732, title, stageOnly: true,
    subtitle: "Track the maximum overlap after every booking.",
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
    approaches: [{
        name: "C++ · Sweep line",
        subtitle: "Sum ordered endpoint deltas.",
        code: `class MyCalendarThree {
    map<int, int> diff;
\x20\x20\x20\x20
public:
    MyCalendarThree() {
\x20\x20\x20\x20\x20\x20\x20\x20
    }
\x20\x20\x20\x20
    int book(int start, int end) {
        int acc = 0;
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        ++ diff[start];
        -- diff[end];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& [x, d] : diff)
        {
            acc += d;
            ret = max(ret, acc);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, sweep)
    }, {
        name: "C++ · Segment tree",
        subtitle: "Update [start, end − 1] on [1, 10⁹].",
        code: `class MyCalendarThree {
    unordered_map<int, int> vals;
    unordered_map<int, int> lazy;
\x20\x20\x20\x20
public:
    MyCalendarThree() {
\x20\x20\x20\x20\x20\x20\x20\x20
    }
\x20\x20\x20\x20
    int update(int s, int e, int l, int r, int i)
    {
        if (e < l || r < s)
        {
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
        }
        else if (s <= l && r <= e)
        {
            ++ lazy[i];
            ++ vals[i];
        }
        else
        {
            int m = (l + r) / 2;
            vals[i] = lazy[i]\x20
                    + max(update(s, e, l    , m, i * 2),\x20
                          update(s, e, m + 1, r, i * 2 + 1));
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return vals[i];
    }
\x20\x20\x20\x20
    int book(int start, int end) {
        return update(start, end - 1, 1, 1e9, 1);
    }
};`.split("\n"),
        trace: input => trace(input, tree)
    }, {
        name: "C++ · Interval splitting",
        subtitle: "Split at both ends and increment covered segments.",
        code: `class MyCalendarThree {
    map<int, int> s;
    int ret;
\x20\x20\x20\x20
public:
    MyCalendarThree() {
        s[0] = 0;
        s[1e9] = 0;
        ret = 0;
    }
\x20\x20\x20\x20
    void split(int x)
    {
        s[x] = (--s.upper_bound(x))->second;
    }
\x20\x20\x20\x20
    int book(int start, int end) {
        split(start);
        split(end);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto it = s.find(start); it->first < end; ++it)
            ret = max(ret, ++(it->second));
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, splitMap)
    }]
};
