import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1370. Increasing Decreasing String";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 9 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, top + 43, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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
    if (!/^[a-z]+$/.test(s)) throw Error("Enter lowercase letters.");
    const show = playback(), hist = Array(26).fill(0);
    for (const c of s) hist[c.charCodeAt(0) - 97]++;
    const letters = [...new Set(s)].sort();
    let out = "", active = "";
    const build = () => [
        ["Stock", letters.map(c => c + " ×" + hist[c.charCodeAt(0) - 97]),
            letters.map(c => c === active ? "brass" : "neutral")],
        ["Written", [out.length + " / " + s.length], ["teal"]],
        ["Output", [out.length > 32 ? "…" + out.slice(-31) : out || "∅"], ["emerald"]]
    ];
    show("COUNT", "Count the copies of each letter.", build);
    while (out.length < s.length) {
        for (const dir of [1, -1]) {
            for (let i = dir === 1 ? 0 : 25; i >= 0 && i < 26; i += dir) {
                if (!hist[i]) continue;
                active = String.fromCharCode(97 + i);
                out += active;
                hist[i]--;
                show(dir === 1 ? "ASCENDING" : "DESCENDING", "Append " + active + " and reduce its count.", build);
            }
        }
    }
    active = "";
    return show("COMPLETE", "All " + s.length + " letters have been placed.", build, out);
}

export default {
    id: 1370, title, stageOnly: true,
    subtitle: "Take one copy of each available letter in alternating alphabetical passes.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase letters","placeholder":"aaaabbbbcccc"}
    ],
    presets: [
        {"name":"Three groups","input":{"s":"aaaabbbbcccc"}},
        {"name":"Uneven counts","input":{"s":"leetcode"}},
        {"name":"One letter","input":{"s":"zzzzz"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 + roll(9) }, () => "abcdef"[roll(6)]).join("") };
    },
    code: `class Solution {
public:
    string sortString(string s) {
        int n = s.size();
        vector<int> hist(26);
        int idx = 0;
        string ret(n, ' ');

        for (char c : s)
            ++ hist[c - 'a'];

        while (idx < n)
        {
            for (int i = 0; i < hist.size(); ++i)
                if (hist[i])
                {
                    ret[idx ++] = 'a' + i;
                    -- hist[i];
                }

            for (int i = hist.size() - 1; i >= 0; --i)
                if (hist[i])
                {
                    ret[idx ++] = 'a' + i;
                    -- hist[i];
                }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
