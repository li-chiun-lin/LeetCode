import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO } from "../site/atelier_svg.js";

const title = "696. Count Binary Substrings";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 98 : 168;
                let y = 74 + 0;
                const bands = state.rows.map(([label, values, colors = [], size = 42]) => {
                    const columns = Math.max(1, Math.floor((width - left - 16) / size));
                    const pitch = Math.min(size * 1.6, (width - left - 16) / Math.min(columns, values.length || 1));
                    const top = y;
                    y += 46 * Math.max(1, Math.ceil(values.length / columns)) + 8;
                    return {label, values, colors, columns, pitch, top};
                });
                const svg = createAtelierCanvas(width, y + 68, note);
                drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 122, 33, 210, 30, "696 · Binary runs", {...TONES.indigo, fontSize: 15});

                for (const {label, values, colors, columns, pitch, top} of bands) {
                    drawPill(svg, left / 2 + 3, top + 21, left - 14, 32, label, {...TONES.indigo, fontSize: mobile ? 13 : 16});
                    values.forEach((v, i) => {
                        const x = left + (i % columns + 0.5) * pitch;
                        const cy = top + 21 + 46 * Math.floor(i / columns);
                        drawPill(svg, x, cy, pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 26, width - 32, 44, note, {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) Object.assign(step, {result, computationComplete: true, ...(truncated && {playbackTruncated: true})});
        steps.push(step);
        return steps;
    }
    return show;
}


function validate(s) {
    if (typeof s !== "string" || /[^01]/.test(s)) throw Error("Use only zeros and ones.");
}

function expand({s}) {
    validate(s);
    const show = playback();
    let cnt = 0, i = 0, j = 0;
    function build() {
        const start = Math.max(0, i - 10);
        const bits = [...s.slice(start, start + 22)];
        const colors = bits.map((_, t) => {
            const k = start + t;
            if (k <= i - j || k > i + j) return "";
            return k <= i ? "teal" : "brass";
        });
        return {rows: [
            ["Index", bits.map((_, t) => start + t), colors, 46],
            ["Bits", bits, colors, 46],
            ["Matches", ["j = " + j, "Total " + cnt], ["brass","emerald"], 112]
        ]};
    }
    show("SCAN", "Look for a change between adjacent bits.", build);
    for (i = 0; i + 1 < s.length; i++) {
        j = 0;
        if (s[i] === s[i+1]) continue;
        while (j <= i && i + j < s.length && s[i] === s[i-j] && s[i+1] === s[i+1+j]) {
            j++;
            show("EXPAND", "Match indices " + (i-j+1) + " through " + (i+j) + ".", build);
        }
        cnt += j;
        show("ADD", "This boundary contributes " + j + ".", build);
    }
    j = 0;
    return show("COMPLETE", "Balanced substrings · " + cnt, build, cnt);
}

function groups({s}) {
    validate(s);
    const show = playback(), g = s.length ? [1] : [];
    let cnt = 0, focus = 0, end = 1;
    function build() {
        const start = Math.max(0, focus - 10);
        const lengths = g.slice(start, start + 16);
        const colors = lengths.map((_, t) => t + start === focus ? "brass" : t + start === focus - 1 ? "teal" : "");
        return {rows: [
            ["Read", [...s.slice(Math.max(0,end-16), end)], [], 34],
            ["Run bit", lengths.map((_,t) => (+s[0] + start + t) % 2), colors, 48],
            ["Length", lengths, colors, 48],
            ["Total", [cnt], ["emerald"], 90]
        ]};
    }
    show("SEED", "Each new run starts with one bit.", build);
    for (let i = 1; i < s.length; i++) {
        if (s[i-1] === s[i]) g[g.length-1]++;
        else g.push(1);
        focus = g.length - 1;
        end = i + 1;
        show("GROUP", "Run " + g.length + " has length " + g[focus] + ".", build);
    }
    for (let i = 1; i < g.length; i++) {
        focus = i;
        cnt += Math.min(g[i-1], g[i]);
        show("ADD", "Add min(" + g[i-1] + ", " + g[i] + ").", build);
    }
    return show("COMPLETE", "Balanced substrings · " + cnt, build, cnt);
}

export default {
    id: 696,
    title,
    subtitle: "Compare mirrored pairs across a boundary or combine neighboring run lengths.",
    stageOnly: true,
    fields: [
        {"key":"s","type":"text","label":"Binary string","placeholder":"00110011"}
    ],
    presets: [
        {"name":"Paired runs","input":{"s":"00110011"}},
        {"name":"Uneven","input":{"s":"000111100"}},
        {"name":"Alternating","input":{"s":"10101"}},
        {"name":"Single bit","input":{"s":"0"}}
    ],
    randomInput() {
        return {s: Array.from({length: 1 + roll(14)}, () => roll(2)).join("")};
    },
    approaches: [{
        name: "Mirror expansion",
        subtitle: "Expand both sides of each change together.",
        code: `class Solution {
public:
    int countBinarySubstrings(string s) {
        int n = s.size();
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i + 1 < n; ++i)
        {
            if (s[i] == s[i + 1])
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (j <= i && i + j < n && s[i] == s[i - j] && s[i + 1] == s[i + 1 + j])
                ++ j;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            cnt += j;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
        trace: expand
    }, {
        name: "Run lengths",
        subtitle: "Add the smaller length of each neighboring pair.",
        code: `class Solution {
public:
    int countBinarySubstrings(string s) {
        int n = s.size();
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> g = {1};
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < n; ++i)
        {
            if (s[i - 1] == s[i])
                ++ g.back();
            else
                g.push_back(1);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < g.size(); ++i)
            cnt += min(g[i - 1], g[i]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
        trace: groups
    }]
};
