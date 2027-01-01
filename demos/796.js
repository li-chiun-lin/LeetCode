import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "796. Rotate String";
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

function trace({ s, goal }) {
    const show = playback();
    const short = str => str.length > 28 ? str.slice(0, 27) + "…" : str;
    const lengths = () => [
        ["Source", [short(s)], ["teal"]], ["Goal", [short(goal)], ["brass"]],
        ["Lengths", [s.length, goal.length]]
    ];
    show("LENGTHS", "A shift preserves the length.", lengths);
    if (s.length !== goal.length) return show("COMPLETE", "Different lengths rule out a rotation.", lengths, false);
    const ss = s + s;
    let pos = -1;
    function frame() {
        const start = Math.max(0, pos - 1);
        const chars = [...ss.slice(start, start + 10)];
        const indices = chars.map((_, i) => i + start);
        const hit = i => pos >= 0 && i >= pos && i < pos + goal.length;
        return [
            ["Index", indices],
            ["s + s", chars, indices.map(i => hit(i) ? "emerald" : i < s.length ? "teal" : "indigo")],
            ["Goal", [short(goal)], ["brass"]],
            ["Offset", [pos < 0 ? "—" : pos], ["emerald"]]
        ];
    }
    show("DOUBLE", "Join two copies to expose every rotation.", frame);
    pos = ss.indexOf(goal);
    return show("COMPLETE", pos < 0 ? "No matching substring." : "Match after " + pos + " left shifts.", frame, pos !== -1);
}

export default {
    id: 796, title, stageOnly: true,
    subtitle: "Check lengths, then find the goal inside two consecutive copies of the source.",
    fields: [
        {"key":"s","type":"text","label":"Source","placeholder":"abcde"},
        {"key":"goal","type":"text","label":"Goal","placeholder":"cdeab"}
    ],
    presets: [
        {"name":"Wrap around","input":{"s":"abcde","goal":"cdeab"}},
        {"name":"Mismatch","input":{"s":"abcde","goal":"abced"}},
        {"name":"Unequal lengths","input":{"s":"ab","goal":"aba"}}
    ],
    randomInput() {
        const s = Array.from({ length: 6 }, () => "abcd"[roll(4)]).join("");
        const k = roll(s.length);
        return { s, goal: roll(2) ? s.slice(k) + s.slice(0, k) : s.slice(1) + "z" };
    },
    code: `class Solution {
public:
    bool rotateString(string s, string goal) {
        if (s.size() != goal.size())
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        string ss = s + s;
\x20\x20\x20\x20\x20\x20\x20\x20
        return ss.find(goal) != -1;
    }
};`.split("\n"),
    trace
};
