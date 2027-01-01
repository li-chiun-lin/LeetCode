import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "942. DI String Match";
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
                const left = width === 420 ? 110 : 168;
                const height = 154 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 99 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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
    if (!/^[ID]+$/.test(s)) throw Error("Use only I and D.");
    const show = playback(), n = s.length, ret = Array(n + 1).fill("·");
    let idx = 0, pos = 0;
    function build() {
        const start = Math.max(0, Math.min(pos - 3, n - 6));
        const values = ret.slice(start, start + 7);
        return [
            ["Pattern", values.map((_, i) => s[start + i] ?? "end"), values.map((_, i) => start + i === pos ? "brass" : "neutral")],
            ["Index", values.map((_, i) => start + i)],
            ["Output", values, values.map(v => v === "·" ? "neutral" : "teal")]
        ];
    }
    function assign(i, phase) {
        pos = i;
        ret[i] = idx++;
        show(phase, "Set output[" + i + "] to " + ret[i] + ".", build);
    }
    for (let i = 0; i < n; i++) if (s[i] === "I") assign(i, "I →");
    assign(n, "LAST SLOT");
    for (let i = n - 1; i >= 0; i--) if (s[i] === "D") assign(i, "← D");
    return show("COMPLETE", "All " + idx + " ranks are assigned.", build, ret);
}

export default {
    id: 942, title, stageOnly: true,
    subtitle: "Fill I slots forward, the last slot, then D slots backward.",
    fields: [
        {"key":"s","type":"text","label":"Pattern of I and D","placeholder":"IDID"}
    ],
    presets: [
        {"name":"Mixed","input":{"s":"IDID"}},
        {"name":"Rising","input":{"s":"III"}},
        {"name":"Late rise","input":{"s":"DDI"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 6 }, () => roll(2) ? "I" : "D").join("") };
    },
    code: `class Solution {
public:
    vector<int> diStringMatch(string s) {
        int n = s.size();
        vector<int> ret(n + 1);
        int idx = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            if (s[i] == 'I')
                ret[i] = idx ++;
\x20\x20\x20\x20\x20\x20\x20\x20
        ret[n] = idx ++;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = n - 1; i >= 0; --i)
            if (s[i] == 'D')
                ret[i] = idx ++;
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
