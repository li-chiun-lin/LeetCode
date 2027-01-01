import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1147. Longest Chunked Palindrome Decomposition";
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
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ text }) {
    const show = playback(), chunks = [];
    let l = "", r = "", count = 0;
    const clip = s => s.length > 18 ? s.slice(0, 8) + "…" + s.slice(-8) : s;
    function frame(i, match) {
        const color = match ? "teal" : "brass";
        return [
            ["Scanned", [i + " / " + text.length], ["indigo"]],
            ["Left →", [clip(l) || "∅"], [color]],
            ["← Right", [clip([...r].reverse().join("")) || "∅"], [color]],
            [chunks.length > 5 ? "Last 5" : "Chunks", chunks.slice(-5).map(clip), Array(5).fill("emerald")],
            ["Count", [count], ["emerald"]]
        ];
    }
    function check() {
        for (let j = 0; j < l.length; j++)
            if (l[j] !== r[l.length - 1 - j]) return false;
        return true;
    }
    for (let i = 0; i < text.length; i++) {
        l += text[i];
        r += text[text.length - 1 - i];
        if (check()) {
            count++;
            chunks.push(l);
            show("MATCH", "Count one chunk, then clear both buffers.", () => frame(i + 1, true));
            l = r = "";
        } else show("EXTEND", "The buffers differ. Read one more letter from each end.", () => frame(i + 1, false));
    }
    return show("COMPLETE", "Maximum chunks · " + count, () => frame(text.length, true), count);
}

export default {
    id: 1147, title, stageOnly: true,
    subtitle: "Grow two buffers from opposite ends. Clear both whenever the left matches the reversed right.",
    fields: [
        {key: "text", type: "text", label: "Lowercase text", placeholder: "ghiabcdefhelloadamhelloabcdefghi"}
    ],
    presets: [
        {name: "Nested chunks", input: {text: "ghiabcdefhelloadamhelloabcdefghi"}},
        {name: "No split", input: {text: "merchant"}},
        {name: "Repeated pairs", input: {text: "ababab"}},
        {name: "Single letters", input: {text: "aaa"}}
    ],
    randomInput() {
        const part = Array.from({ length: 2 + roll(4) }, () => "abc"[roll(3)]).join("");
        return { text: part + "xy" + part };
    },
    code: `class Solution {
    bool check(string& l, string& r)
    {
        int n = size(l);

        for (int i = 0; i < n; ++i)
            if (l[i] != r[n - 1 - i])
                return false;

        return true;
    }

public:
    int longestDecomposition(string text) {
        int n = size(text);
        int ans = 0;
        string l = "", r = "";

        for (int i = 0; i < n; ++i)
        {
            l.push_back(text[i]);
            r.push_back(text[n - 1 - i]);

            if (check(l, r))
            {
                ++ ans;
                l = "";
                r = "";
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
