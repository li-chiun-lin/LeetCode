import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "855. Exam Room";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 370, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, 232);
                const pill = (x, y, w, text, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                pill(117, 33, 198, state.metric, "indigo", 28);
                plot(svg, width, state, pill);
                drawPill(svg, width / 2, 332, width - 32, 42, note, { ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { rows }, pill) {
    const left = width === 420 ? 114 : 178;
    rows.forEach(([label, values, tones = []], r) => {
        const y = 180 + (r - (rows.length - 1) / 2) * 52;
        pill((left + 24) / 2, y, left - 34, label, "indigo", 28);
        const pitch = (width - left - 26) / (values.length || 1);
        if (!values.length) pill(left + 28, y, 52, "∅");
        values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
    });
}


function trace({ n, ops }) {
    if (!Number.isInteger(n) || n < 1 || n > 1e9) throw Error("Use 1 to 10⁹ seats.");
    const show = playback(), v = [], result = [];
    let call = "", p = -1, distance = null;
    function build() {
        const index = v.findIndex(x => x >= p);
        const limit = n > 1e6 ? 3 : 5;
        const start = Math.max(0, Math.min((index < 0 ? v.length : index) - Math.floor(limit / 2), v.length - limit));
        const seats = v.slice(start, start + limit);
        const recent = result.slice(-limit).map(x => x ?? "null");
        return { metric: v.length + " / " + n, rows: [
            ["Call", [call || "—"], ["brass"]],
            [v.length > limit ? "Nearby" : "Taken", seats, seats.map(x => x === p ? "brass" : "teal")],
            ["Distance", [distance ?? "—"]], ["Recent", recent, recent.map(x => x === "null" ? "crimson" : "teal")]
        ] };
    }
    function seat() {
        if (v.length === n) throw Error("No free seat.");
        if (!v.length) {
            v.push(0);
            return 0;
        }
        const half = i => Math.floor((v[i + 1] - v[i]) / 2);
        distance = Math.max(v[0], n - 1 - v.at(-1));
        for (let i = 0; i + 1 < v.length; ++i) distance = Math.max(distance, half(i));
        show("MAX GAP", "Check the left edge, then gaps, then the right edge.", build);
        if (v[0] === distance) {
            v.unshift(0);
            return 0;
        }
        for (let i = 0; i + 1 < v.length; ++i) {
            if (half(i) !== distance) continue;
            v.splice(i + 1, 0, Math.floor((v[i] + v[i + 1]) / 2));
            return v[i + 1];
        }
        v.push(n - 1);
        return n - 1;
    }
    for (const op of ops.split(";").map(x => x.trim()).filter(Boolean)) {
        call = op;
        distance = null;
        p = -1;
        if (/^seat\(\s*\)$/.test(op)) {
            p = seat();
            result.push(p);
            show("SEAT", "Assign seat " + p, build);
        } else {
            const match = /^leave\(\s*(\d+)\s*\)$/.exec(op);
            const index = match ? v.indexOf(Number(match[1])) : -1;
            if (index < 0) throw Error("Use seat() or leave(p) for an occupied seat.");
            p = Number(match[1]);
            v.splice(index, 1);
            result.push(null);
            show("LEAVE", "Seat " + p + " is free again.", build);
        }
    }
    return show("COMPLETE", result.length + " calls · " + v.length + " seats occupied", build, result);
}

export default {
    id: 855, title, stageOnly: true,
    subtitle: "Compare edge distances and half-gaps, then take the leftmost best seat.",
    fields: [
        { key: "n", type: "number", label: "Seats" },
        { key: "ops", type: "text", label: "Calls separated by semicolons" }
    ],
    presets: [
        { name: "Reopen gap", input: {"n":10,"ops":"seat(); seat(); seat(); seat(); leave(4); seat()"} },
        { name: "Edge tie", input: {"n":7,"ops":"seat(); seat(); seat(); leave(0); seat()"} },
        { name: "Single seat", input: {"n":1,"ops":"seat(); leave(0); seat()"} }
    ],
    randomInput() {
        const n = 5 + roll(12);
        return { n, ops: "seat(); seat(); seat(); leave(" + (roll(2) ? n - 1 : 0) + "); seat(); seat()" };
    },
    code: `class ExamRoom {
    int n;
    vector<int> v;
public:
    ExamRoom(int n) {
        this->n = n;
    }
\x20\x20\x20\x20
    int seat() {
        if (v.empty())
        {
            v.push_back(0);
            return 0;
        }

        int d = max(v[0], n - 1 - v.back());

        for (int i = 0; i < size(v) - 1; ++i)
            d = max(d, (v[i + 1] - v[i]) / 2);

        if (v[0] == d)
        {
            v.insert(begin(v), 0);
            return 0;
        }

        for (int i = 0; i < size(v) - 1; ++i)
            if ((v[i + 1] - v[i]) / 2 == d)
            {
                v.insert(begin(v) + i + 1, (v[i + 1] + v[i]) / 2);
                return v[i + 1];
            }

        v.push_back(n - 1);
        return n - 1;
    }
\x20\x20\x20\x20
    void leave(int p) {
        for (int i = 0; i < size(v); ++i)
            if (v[i] == p)
                v.erase(begin(v) + i);
    }
};`.split("\n"),
    trace
};
