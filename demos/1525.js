import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1525. Number of Good Ways to Split a String";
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
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = cells.reduce((w, v) => Math.max(w, String(v).length * 10 + 22), mobile ? 32 : 46);
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const limit = Math.floor((w - 10) / 6);
                    const text = String(value).length > limit ? String(value).slice(0, limit - 1) + "…" : String(value);
                    drawPill(svg, x, y, w, h, text, {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 10, mobile ? 14 : 17)
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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
    const show = playback();
    const left = new Map(), right = new Map();
    for (const c of s) right.set(c, (right.get(c) ?? 0) + 1);
    let remaining = right.size, good = 0, i = 0;
    const entries = map => [...map].filter(([, n]) => n).map(([c, n]) => c + "×" + n);
    const build = () => [
        ["Split", [...s.slice(0, i), "│", ...s.slice(i)],
            Array.from({ length: s.length + 1 }, (_, k) => k < i ? "teal" : k === i ? "brass" : "neutral")],
        ["Left", entries(left)], ["Right", entries(right)],
        ["Distinct", [left.size, remaining], ["teal", "neutral"]], ["Good", [good], ["emerald"]]
    ];
    show("INITIAL", "All letters start on the right.", build);
    for (const c of s) {
        left.set(c, (left.get(c) ?? 0) + 1);
        right.set(c, right.get(c) - 1);
        if (!right.get(c)) --remaining;
        ++i;
        const match = left.size === remaining;
        if (match) ++good;
        show(match ? "GOOD CUT" : "MOVE", "Move " + c + ". Distinct counts " + left.size + (match ? " = " : " ≠ ") + remaining, build);
    }
    return show("COMPLETE", "Good splits = " + good, build, good);
}

export default {
    id: 1525, title, stageOnly: true,
    subtitle: "Transfer one letter at a time and compare distinct counts.",
    fields: [
        {"key":"s","type":"text","label":"Letters","placeholder":"aacaba"}
    ],
    presets: [
        {"name":"Two cuts","input":{"s":"aacaba"}},
        {"name":"Repeated","input":{"s":"aaaa"}},
        {"name":"Single","input":{"s":"a"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => "abcd"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    int numSplits(string s) {
        map<char, int> left, right;

        for (char c : s)
            ++ right[c];

        int right_cnt = right.size();
        int good_cnt = 0;

        for (char c: s)
        {
            ++ left[c];

            if (-- right[c] == 0)
                -- right_cnt;

            if (left.size() == right_cnt)
                ++ good_cnt;
        }

        return good_cnt;
    }
};`.split("\n"),
    trace
};
