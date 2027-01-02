import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1392. Longest Happy Prefix";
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

function trace({ s }) {
    const show = playback(), mod = 1000992299;
    let h1 = 0, h2 = 0, mul = 1, len = 0, size = 0, bestHash = 0;
    function build() {
        const chars = [...s.slice(0, 40)];
        return [
            ["Prefix", chars, chars.map((_, i) => i < size ? "teal" : "neutral")],
            ["Suffix", [...s.slice(-40)], [...s.slice(-40)].map((_, i, a) => i >= a.length - size ? "brass" : "neutral")],
            ["Hashes", [h1, h2], ["teal", "brass"]],
            ["Best", [len, s.slice(0, len) || '""'], ["emerald", "emerald"]]
        ];
    }
    show("START", "Exclude the full string.", build);
    for (let l = 0, r = s.length - 1; r > 0; l++, r--) {
        h1 = (h1 * 26 + s.charCodeAt(l) - 97) % mod;
        h2 = (h2 + mul * (s.charCodeAt(r) - 97)) % mod;
        mul = mul * 26 % mod;
        size = l + 1;
        if (h1 === h2) {
            len = size;
            bestHash = h1;
        }
        show(h1 === h2 ? "MATCH" : "COMPARE", "Length " + size + (h1 === h2 ? " sets a new best." : " gives different hashes."), build);
    }
    size = len;
    h1 = h2 = bestHash;
    return show("COMPLETE", "Longest matching length = " + len, build, s.slice(0, len));
}

export default {
    id: 1392, title, stageOnly: true,
    subtitle: "Grow two base-26 hashes from opposite ends and remember the longest match.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase string","placeholder":"ababab"}
    ],
    presets: [
        {"name":"Overlap","input":{"s":"ababab"}},
        {"name":"No match","input":{"s":"abcd"}},
        {"name":"Repeated","input":{"s":"aaaa"}},
        {"name":"Single","input":{"s":"x"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => "abc"[roll(3)]).join("") };
    },
    code: `class Solution {
public:
    string longestPrefix(string s) {
        long long h1 = 0, h2 = 0, mul = 1;
        int len = 0;
        //long long mod = 1e9 + 7;  // this prime fails some test cases.
        long long mod = 1000992299;
        int n = size(s);

        for (int l = 0, r = n - 1; r > 0; ++l, --r)
        {
            int head = s[l] - 'a';
            int tail = s[r] - 'a';

            h1 = (h1 * 26 + head) % mod;
            h2 = (h2 + mul * tail) % mod;
            mul = mul * 26 % mod;

            if (h1 == h2)
                len = l + 1;
        }

        return s.substr(0, len);
    }
};`.split("\n"),
    trace
};
