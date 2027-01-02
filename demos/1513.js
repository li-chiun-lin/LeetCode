import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1513. Number of Substrings With Only 1s";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ s }) {
    if (!/^[01]+$/.test(s)) throw Error("Enter only zeros and ones.");
    const show = playback("Runs of ones");
    let count = 0, total = 0;
    function build(i, length) {
        return () => {
            const first = Math.max(0, i - 15);
            const bits = [...s.slice(first, first + 16)];
            return [
                ["Bits", bits, bits.map((_, j) => j + first === i ? "brass" : j + first >= i - length && j + first < i ? "teal" : "neutral")],
                ["Run", [count], "teal"], ["Total", [total], "emerald"]
            ];
        };
    }
    function flush(i) {
        const add = count * (count + 1) / 2;
        total += add;
        show(i === s.length ? "LAST RUN" : "ZERO", count + " × " + (count + 1) + " ÷ 2 adds " + add, build(i, count));
        count = 0;
    }
    for (let i = 0; i < s.length; i++) {
        if (s[i] === "1") {
            count++;
            show("EXTEND", "Run length grows to " + count, build(i, count - 1));
        } else flush(i);
    }
    flush(s.length);
    total %= 1000000007;
    return show("COMPLETE", "Count modulo 1,000,000,007 = " + total, build(s.length, 0), total);
}

export default {
    id: 1513, title, stageOnly: true,
    subtitle: "Each run of length k contributes 1 + 2 + … + k substrings. Include the final run.",
    fields: [
        {"key":"s","type":"text","label":"Binary string","placeholder":"0110111"}
    ],
    presets: [
        {"name":"Mixed runs","input":{"s":"0110111"}},
        {"name":"All ones","input":{"s":"111111"}},
        {"name":"All zeros","input":{"s":"000"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => roll(2)).join("") };
    },
    code: `class Solution {
public:
    int numSub(string s) {
        long long cnt = 0;
        long long ret = 0;
        int m = 1e9 + 7;
        
        for (char c : s)
        {
            if (c == '1')
                ++ cnt;
            else
            {
                ret += cnt * (cnt + 1) / 2;
                cnt = 0;
            }
        }
        
        ret += cnt * (cnt + 1) / 2;
        
        return ret % m;
    }
};`.split("\n"),
    trace
};
