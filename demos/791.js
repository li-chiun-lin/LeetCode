import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "791. Custom Sort String";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 162 + state.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 112 : 176;
                state.forEach(([label, values, colors = []], row) => {
                    const y = 102 + row * 56;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / values.length;
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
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

function trace({ order, s }) {
    const show = playback(), idx = new Map(), pairs = [];
    for (let i = 0; i < order.length; i++) idx.set(order[i], i);
    let output = "";
    const frame = focus => () => {
        const start = Math.max(0, Math.min(focus - 3, pairs.length - 8));
        const part = pairs.slice(start, start + 8);
        const colors = part.map((_, j) => start + j === focus ? "brass" : "teal");
        return [
            ["Order", [order], ["indigo"]],
            ["Index", part.map((_, j) => start + j)],
            ["Letter", part.map(p => p[1]), colors],
            ["Rank", part.map(p => p[0]), colors],
            ["Written", [output.length > 28 ? "…" + output.slice(-27) : output || "∅"], ["emerald"]]
        ];
    };
    for (const c of s) {
        if (!idx.has(c)) idx.set(c, 0);
        pairs.push([idx.get(c), c]);
        show("PAIR", c + " takes rank " + idx.get(c) + ".", frame(pairs.length - 1));
    }
    pairs.sort(([a, x], [b, y]) => a - b || x.charCodeAt(0) - y.charCodeAt(0));
    show("SORT", "Sort by rank, then by letter.", frame(-1));
    for (let i = 0; i < pairs.length; i++) {
        output += pairs[i][1];
        show("WRITE", "Copy the letter at index " + i + ".", frame(i));
    }
    return show("COMPLETE", "Wrote " + output.length + " letters in pair order.", frame(output.length - 1), output);
}

export default {
    id: 791, title, stageOnly: true,
    subtitle: "Sort pairs by rank, breaking ties by character. Unlisted letters get rank zero.",
    fields: [
        {"key":"order","type":"text","label":"Custom order","placeholder":"cba"},
        {"key":"s","type":"text","label":"Input string","placeholder":"abcd"}
    ],
    presets: [
        {"name":"Default rank","input":{"order":"cba","s":"abcd"}},
        {"name":"Repeated letters","input":{"order":"bac","s":"abbaca"}},
        {"name":"Alphabetic ties","input":{"order":"zxy","s":"zabyx"}}
    ],
    randomInput() {
        return { order: "cba", s: Array.from({ length: 8 }, () => "abcd"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    string customSortString(string order, string s) {
        int m = order.size();
        int n = s.size();
        map<char, int> idx;
        vector<pair<int, char>> ord(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m; ++i)
           idx[order[i]] = i;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            ord[i] = {idx[s[i]], s[i]};
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(ord), end(ord));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            s[i] = ord[i].second;
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
};`.split("\n"),
    trace
};
