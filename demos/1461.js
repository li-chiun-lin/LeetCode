import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1461. Check If a String Contains All Binary Codes of Size K";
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

function trace({ s, k }) {
    if (!/^[01]+$/.test(s) || !Number.isInteger(k) || k < 1 || k > 20) throw Error("Use binary digits and k from 1 to 20.");
    const show = playback("Binary coverage"), hit = new Map(), need = 1 << k;
    let start = 0, code = "";
    function build() {
        const offset = Math.max(0, start - 3);
        const bits = [...s.slice(offset, offset + Math.max(14, k + 3))];
        const codes = [...hit.keys()].slice(-10);
        return [
            ["Bits", bits, bits.map((_, i) => offset + i >= start && offset + i < start + k ? "brass" : "neutral")],
            ["Code", [code || "–"], "brass"],
            ["Recent", codes, codes.map(c => c === code ? "teal" : "indigo")],
            ["Distinct", [hit.size + " / " + need], hit.size === need ? "emerald" : "teal"]
        ];
    }
    for (let i = 0; i + k <= s.length; i++) {
        start = i;
        code = s.slice(i, i + k);
        const seen = hit.has(code);
        hit.set(code, true);
        show(seen ? "REPEAT" : "NEW CODE", code + (seen ? " was already counted." : " adds one distinct code."), build);
    }
    return show("COMPLETE", hit.size === need ? "Every code occurs." : (need - hit.size) + " codes missing.", build, hit.size === need);
}

export default {
    id: 1461, title, stageOnly: true,
    subtitle: "Slide by one bit and compare the distinct substring count with 2ᵏ.",
    fields: [
        {"key":"s","type":"text","label":"Binary string","placeholder":"00110110"},
        {"key":"k","type":"number","label":"Code length","placeholder":"2"}
    ],
    presets: [
        {"name":"All pairs","input":{"s":"00110110","k":2}},
        {"name":"Missing pairs","input":{"s":"0110","k":2}},
        {"name":"Too short","input":{"s":"01","k":3}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => roll(2)).join(""), k: 1 + roll(3) };
    },
    code: `class Solution {
public:
    bool hasAllCodes(string s, int k) {
        int n = s.size();
        map<string, bool> hit;

        for (int i = 0; i + k <= n; ++i)
            hit[s.substr(i, k)] = true;

        return hit.size() == 1 << k;
    }
};`.split("\n"),
    trace
};
