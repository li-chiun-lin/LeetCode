import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "859. Buddy Strings";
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


function trace({ s, goal }) {
    const show = playback(), diff = [], seen = new Map();
    let i = 0, repeat = -1;
    function build() {
        const n = Math.max(s.length, goal.length);
        const start = Math.max(0, Math.min(i - 3, n - 7));
        const indices = Array.from({ length: Math.min(n, 7) }, (_, j) => start + j);
        const tones = indices.map(j => j === i ? "brass" : j === repeat ? "teal" : diff.includes(j) ? "crimson" : "neutral");
        return { metric: "Differences " + diff.length, rows: [
            ["Index", indices, tones], ["Start", indices.map(j => s[j] ?? "—"), tones],
            ["Goal", indices.map(j => goal[j] ?? "—"), tones],
            [diff.length ? "Mismatch" : "Seen", [diff.length ? diff.slice(0, 4).join(", ") : [...seen.keys()].join("") || "—"], ["indigo"]]
        ] };
    }
    const finish = (ok, why) => show("COMPLETE", why + " · " + ok, build, ok);
    if (s.length !== goal.length) return finish(false, "Lengths differ");
    for (i = 0; i < s.length; ++i) {
        if (s[i] !== goal[i]) diff.push(i);
        show("COMPARE", "Index " + i + (s[i] === goal[i] ? " matches." : " differs."), build);
    }
    if (!diff.length) {
        for (i = 0; i < s.length; ++i) {
            if (seen.has(s[i])) {
                repeat = seen.get(s[i]);
                return finish(true, "Swap identical letters at " + repeat + " and " + i);
            }
            seen.set(s[i], i);
            show("DUPLICATES", "Look for a second copy of a seen letter.", build);
        }
        return finish(false, "Every letter is unique");
    }
    if (diff.length !== 2) return finish(false, "Need exactly two mismatches");
    const [a, b] = diff;
    i = b;
    return finish(s[a] === goal[b] && s[b] === goal[a], "Cross-check positions " + a + " and " + b);
}

export default {
    id: 859, title, stageOnly: true,
    subtitle: "Check the mismatch pair, or find a repeated letter when the strings already match.",
    fields: [
        { key: "s", type: "text", label: "Start" },
        { key: "goal", type: "text", label: "Goal" }
    ],
    presets: [
        { name: "Cross match", input: {"s":"abcd","goal":"adcb"} },
        { name: "Equal with repeat", input: {"s":"aba","goal":"aba"} },
        { name: "All unique", input: {"s":"abc","goal":"abc"} },
        { name: "Three differences", input: {"s":"abc","goal":"bca"} }
    ],
    randomInput() {
        const s = Array.from({ length: 7 }, () => "abcde"[roll(5)]).join("");
        const a = [...s], j = 1 + roll(6);
        [a[0], a[j]] = [a[j], a[0]];
        return { s, goal: roll(3) ? a.join("") : s.slice(1) + s[0] };
    },
    code: `class Solution {
public:
    bool buddyStrings(string s, string goal) {
        vector<int> diff;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (s.size() != goal.size())
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < s.size(); ++i)
        {
            if (s[i] != goal[i])
                diff.push_back(i);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (diff.size() == 0)
        {
            map<char, bool> hit;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (char c : s)
            {
                if (hit[c])
                    return true;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                hit[c] = true;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            return false;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (diff.size() != 2)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        return s[diff[0]] == goal[diff[1]] && s[diff[1]] == goal[diff[0]];
    }
};`.split("\n"),
    trace
};
