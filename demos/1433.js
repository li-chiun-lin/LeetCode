import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1433. Check If a String Can Break Another String";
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

function trace({ s1, s2 }) {
    if (s1.length !== s2.length || /[^a-z]/.test(s1 + s2)) throw Error("Use equal lengths and lowercase letters.");
    const show = playback(), a = new Map(), b = new Map();
    for (let i = 0; i < s1.length; ++i) {
        a.set(s1[i], (a.get(s1[i]) || 0) + 1);
        b.set(s2[i], (b.get(s2[i]) || 0) + 1);
    }
    let n1 = s1.length, n2 = s2.length, first = true, second = true, letter = "";
    function build() {
        const colors = s => [...s].map(c => c === letter ? "brass" : c > letter ? "teal" : "neutral");
        return [
            ["First", [...s1], colors(s1)], ["Second", [...s2], colors(s2)],
            ["Above " + letter, [n1, n2], ["teal", "teal"]],
            ["Possible", ["1 ≥ 2 " + first, "2 ≥ 1 " + second], [first, second].map(ok => ok ? "emerald" : "neutral")]
        ];
    }
    for (const c of "abcdefghijklmnopqrstuvwxyz") {
        if (!first && !second) break;
        n1 -= a.get(c) || 0;
        n2 -= b.get(c) || 0;
        first = first && n1 >= n2;
        second = second && n2 >= n1;
        if (!a.has(c) && !b.has(c)) continue;
        letter = c;
        show("COUNT > " + c, "Letters above " + c + " remaining in each string.", build);
    }
    return show("COMPLETE", first && second ? "Both directions work." : first ? "First can break second." :
        second ? "Second can break first." : "Neither direction works.", build, first || second);
}

export default {
    id: 1433, title, stageOnly: true,
    subtitle: "Count letters above each threshold. A direction survives only if it passes every comparison.",
    fields: [
        {"key":"s1","type":"text","label":"First lowercase string","placeholder":"abc"},
        {"key":"s2","type":"text","label":"Second lowercase string","placeholder":"xya"}
    ],
    presets: [
        {"name":"Second wins","input":{"s1":"abc","s2":"xya"}},
        {"name":"Crossing counts","input":{"s1":"abe","s2":"acd"}},
        {"name":"Anagrams","input":{"s1":"cab","s2":"abc"}}
    ],
    randomInput() {
        const word = () => Array.from({ length: 6 }, () => "abcdef"[roll(6)]).join("");
        return { s1: word(), s2: word() };
    },
    code: `class Solution {
public:
    bool checkIfCanBreak(string s1, string s2) {
        map<char, int> hit1, hit2;
        int n = s1.size();

        for (int i = 0; i < n; ++i)
        {
            ++ hit1[s1[i]];
            ++ hit2[s2[i]];
        }

        int n1 = n;
        int n2 = n;
        bool s1breaks2 = true;
        bool s2breaks1 = true;

        for (char i = 'a'; i <= 'z' && (s1breaks2 || s2breaks1); ++i)
        {
            n1 -= hit1[i];
            n2 -= hit2[i];

            s1breaks2 &= n1 >= n2;
            s2breaks1 &= n2 >= n1;
        }

        return s1breaks2 || s2breaks1;
    }
};`.split("\n"),
    trace
};
