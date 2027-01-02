import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1347. Minimum Number of Steps to Make Two Strings Anagram";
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

function trace({ s, t }) {
    if (s.length !== t.length || !/^[a-z]+$/.test(s) || !/^[a-z]+$/.test(t))
        throw Error("Use two lowercase words of equal length.");
    const show = playback(), hit = new Map();
    let total = 0, focus = "";
    function build() {
        const letters = [...hit.keys()].sort();
        return [
            ["Balance", letters.map(c => c + " " + hit.get(c)), letters.map(c => focus.includes(c) ? "brass"
                : hit.get(c) > 0 ? "teal" : hit.get(c) < 0 ? "crimson" : "neutral")],
            ["Abs sum", [total], ["indigo"]]
        ];
    }
    for (let i = 0; i < s.length; i++) {
        hit.set(s[i], (hit.get(s[i]) ?? 0) + 1);
        hit.set(t[i], (hit.get(t[i]) ?? 0) - 1);
        focus = s[i] + t[i];
        show("BALANCE", "Index " + i + " · add " + s[i] + " from s, subtract " + t[i] + " from t.", build);
    }
    for (const c of [...hit.keys()].sort()) {
        focus = c;
        total += Math.abs(hit.get(c));
        show("SUM", "Add |" + hit.get(c) + "| for " + c + ".", build);
    }
    focus = "";
    const answer = Math.floor((total + 1) / 2);
    return show("COMPLETE", "⌊(" + total + " + 1) / 2⌋ = " + answer + " replacements", build, answer);
}

export default {
    id: 1347, title, stageOnly: true,
    subtitle: "Add letters from s and subtract letters from t. Each replacement fixes two units of imbalance.",
    fields: [
        {"key":"s","type":"text","label":"Target s","placeholder":"bab"},
        {"key":"t","type":"text","label":"Source t","placeholder":"aba"}
    ],
    presets: [
        {"name":"One change","input":{"s":"bab","t":"aba"}},
        {"name":"Several changes","input":{"s":"leetcode","t":"practice"}},
        {"name":"Anagrams","input":{"s":"listen","t":"silent"}}
    ],
    randomInput() {
        const word = () => Array.from({ length: 7 }, () => "abcde"[roll(5)]).join("");
        return { s: word(), t: word() };
    },
    code: `class Solution {
public:
    int minSteps(string s, string t) {
        map<char, int> hit;
        int n = s.size();
        int cnt = 0;

        for (int i = 0; i < n; ++i)
        {
            ++ hit[s[i]];
            -- hit[t[i]];
        }

        for (auto& p : hit)
            cnt += abs(p.second);

        return (cnt + 1) / 2;
    }
};`.split("\n"),
    trace
};
