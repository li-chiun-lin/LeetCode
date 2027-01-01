import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1316. Distinct Echo Substrings";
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
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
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
    const show = playback(), halves = new Set(), n = text.length;
    const found = () => ["Halves", [...halves].slice(-8)];
    for (let len = 1; len <= Math.floor(n / 2); len++) {
        for (let l = 0, r = len, c = 0; l < n - len; l++, r++) {
            if (text[l] === text[r]) c++;
            else c = 0;
            const echo = c === len;
            if (echo) halves.add(text.slice(l - len + 1, l + 1));
            show(echo ? "ECHO" : c ? "MATCH" : "RESET",
                echo ? "Keep the half once. Retain " + (c - 1) + " matches." : "Compare indices " + l + " and " + r + ".", () => {
                    const start = Math.max(0, l - Math.min(len, 8) + 1);
                    const row = offset => [...text.slice(start + offset, l + offset + 1)];
                    const tones = row(0).map((_, i) => start + i > l - c ? "teal" : start + i === l ? "crimson" : "neutral");
                    return [
                        ["Offset", [len, "Run " + c], ["brass", "teal"]],
                        ["Left", row(0), tones], ["Right", row(len), tones], found()
                    ];
                });
            if (echo) c--;
        }
    }
    return show("COMPLETE", "Each distinct half identifies one echo.", () => [
        found(), ["Distinct", [halves.size], ["emerald"]]
    ], halves.size);
}

export default {
    id: 1316, title, stageOnly: true,
    subtitle: "Compare characters one half-length apart. Store distinct halves and retain overlaps.",
    fields: [
        {"key":"text","type":"text","label":"Text","placeholder":"abcabcabc"}
    ],
    presets: [
        {"name":"Rotations","input":{"text":"abcabcabc"}},
        {"name":"Overlaps","input":{"text":"aaaaa"}},
        {"name":"No repeats","input":{"text":"abcd"}}
    ],
    randomInput() {
        return { text: Array.from({length: 9}, () => "abc"[roll(3)]).join("") };
    },
    code: `class Solution {
public:
    int distinctEchoSubstrings(string text) {
        unordered_set<string> ans;
        int n = size(text);

        for (int len = 1; len <= n/ 2; ++len)
        {
            for (int l = 0, r = len, c = 0; l < n - len; ++l, ++r)
            {
                if (text[l] == text[r])
                    ++ c;
                else
                    c = 0;

                if (c == len)
                {
                    ans.insert(text.substr(l - len + 1, len));
                    -- c;
                }
            }
        }

        return ans.size();
    }
};`.split("\n"),
    trace
};
