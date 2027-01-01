import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "767. Reorganize String";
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
        const rows = build();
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
                const left = width === 420 ? 110 : 176;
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

function trace({ s }) {
    const show = playback(), counts = new Map();
    for (const c of s) counts.set(c, (counts.get(c) ?? 0) + 1);
    const pq = [...counts];
    const rank = () => pq.sort(([a, x], [b, y]) => y - x || b.charCodeAt(0) - a.charCodeAt(0));
    let output = "", pair = "";
    const rows = () => [
        ["Priority", [pq.slice(0, 6).map(([c, n]) => c + "×" + n).join("  ") + (pq.length > 6 ? " …" : "") || "∅"], ["indigo"]],
        ["Picked", [...pair], [...pair].map(() => "brass")],
        ["Output", [(output.length > 26 ? "…" : "") + output.slice(-26) || "∅"], ["teal"]]
    ];
    rank();
    show("COUNT", "Larger letters win ties in frequency.", rows);
    while (pq.length > 1) {
        const top = pq.splice(0, 2);
        pair = top[0][0] + top[1][0];
        output += pair;
        for (const entry of top) if (--entry[1]) pq.push(entry);
        rank();
        show("APPEND", "Append " + pair + " and rank the remaining counts.", rows);
    }
    if (pq.length && pq[0][1] > 1) {
        pair = "";
        return show("BLOCKED", 'Only repeated copies remain. Return "".', rows, "");
    }
    pair = pq.pop()?.[0] ?? "";
    output += pair;
    return show("COMPLETE", pair ? "Append the last single letter." : "All letters placed in pairs.", rows, output);
}

export default {
    id: 767, title, stageOnly: true,
    subtitle: "Take the two most frequent letters and return any remaining copies to the queue.",
    fields: [
        { key: "s", type: "text", label: "Letters", placeholder: "aabbcc" }
    ],
    presets: [
        { name: "Tied counts", input: {"s":"aabbcc"} },
        { name: "Last letter", input: {"s":"aab"} },
        { name: "Impossible", input: {"s":"aaab"} }
    ],
    randomInput() {
        return { s: Array.from({ length: 9 }, () => "aabcd"[roll(5)]).join("") };
    },
    code: `class Solution {
public:
    string reorganizeString(string s) {
        int n = s.size();
        map<char, int> hit;
        priority_queue<pair<int, char>> pq;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : s)
            ++ hit[c];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : hit)
            pq.push({h.second, h.first});
\x20\x20\x20\x20\x20\x20\x20\x20
        string ret = "";
\x20\x20\x20\x20\x20\x20\x20\x20
        while (pq.size() > 1)
        {
            auto a = pq.top();
            pq.pop();
            auto b = pq.top();
            pq.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret += {a.second, b.second};
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (-- a.first)
                pq.push({a.first, a.second});
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (-- b.first)
                pq.push({b.first, b.second});
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (pq.size())
        {
            if (pq.top().first > 1)
                return "";
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret.push_back(pq.top().second);
        }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
