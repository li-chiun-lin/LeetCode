import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1163. Last Substring in Lexicographical Order";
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
                    const pitch = Math.min(180, space / columns);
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

export function trace({ s }) {
    const show = playback();
    let ans = 0, candidate = 1, len = 0;
    function suffix(start, tone) {
        const offset = Math.max(0, len - 4);
        const cells = [...s.slice(start + offset, start + offset + 10)];
        return ["@" + start, cells, cells.map((_, i) => i + offset === len ? tone
            : i + offset < len ? "teal" : "neutral")];
    }
    while (candidate + len < s.length) {
        const a = s[ans + len], b = s[candidate + len];
        const next = Math.max(ans + len + 1, candidate);
        const note = a > b ? a + " > " + b + " · advance candidate to " + (candidate + len + 1)
            : a < b ? a + " < " + b + " · move leader to " + next
            : a + " = " + b + " · extend the shared prefix.";
        show("COMPARE", note, () => [
            ["Offset", [len]], suffix(ans, "brass"), suffix(candidate, "indigo")
        ]);
        if (a > b) {
            candidate += len + 1;
            len = 0;
        } else if (a < b) {
            ans = next;
            candidate = ans + 1;
            len = 0;
        } else len++;
    }
    const result = s.slice(ans);
    return show("COMPLETE", "The largest suffix begins at index " + ans + ".", () => [
        ["Start", [ans]], ["Suffix", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1163, title, stageOnly: true,
    subtitle: "Compare two suffixes at the same offset and skip the losing run.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase string","placeholder":"abab"}
    ],
    presets: [
        {"name":"Overlap","input":{"s":"abab"}},
        {"name":"New leader","input":{"s":"leetcode"}},
        {"name":"Equal run","input":{"s":"zzzz"}},
        {"name":"Late mismatch","input":{"s":"bababx"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => "abcd"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    string lastSubstring(string s) {
        int n = size(s);
        int ans = 0;
        int candidate = 1;
        int len = 0;

        while (candidate + len < n)
        {
            if (s[ans + len] > s[candidate + len])
            {
                candidate += len + 1;
                len = 0;
            }
            else if (s[ans + len] < s[candidate + len])
            {
                ans = max(ans + len + 1, candidate);
                candidate = ans + 1;
                len = 0;
            }
            else
            {
                ++ len;
            }
        }

        return s.substr(ans);
    }
};`.split("\n"),
    trace
};
