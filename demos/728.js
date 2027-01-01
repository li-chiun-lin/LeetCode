import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "728. Self Dividing Numbers";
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
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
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

function trace({ left, right }) {
    if (![left, right].every(Number.isInteger) || left < 0 || left > right || right > 10000)
        throw Error("Use ordered integer bounds up to 10000.");
    const show = playback(), result = [];
    const matches = () => ["Found " + result.length, [result.length ? (result.length > 6 ? "… " : "") + result.slice(-6).join(" · ") : "∅"], ["teal"]];
    function divides(x) {
        if (!x) return false;
        const digits = [...String(x)];
        for (let n = x; n; n = Math.trunc(n / 10)) {
            const d = n % 10, i = String(n).length - 1;
            const ok = d !== 0 && x % d === 0;
            show(ok ? "DIVIDES" : "REJECT", d ? x + " % " + d + " = " + x % d : "A zero digit rules out " + x + ".", () => [
                ["Candidate", digits, digits.map((_, j) => j === i ? (ok ? "brass" : "crimson") : j > i ? "teal" : "neutral")],
                ["Remaining", [n], ["brass"]], matches()
            ]);
            if (!ok) return false;
        }
        return true;
    }
    for (let x = left; x <= right; ++x) {
        if (!divides(x)) continue;
        result.push(x);
        show("KEEP", x + " passes every digit test.", () => [["Candidate", [x], ["emerald"]], matches()]);
    }
    return show("COMPLETE", result.length + " self-dividing numbers", () => [
        ["Range", [left, right]], matches()
    ], result);
}

export default {
    id: 728, title, stageOnly: true,
    subtitle: "Test each digit against the original candidate, starting with the units.",
    fields: [
        {"key":"left","type":"number","label":"Left","placeholder":"1"},
        {"key":"right","type":"number","label":"Right","placeholder":"22"}
    ],
    presets: [
        {"name":"First matches","input":{"left":1,"right":22}},
        {"name":"Zero digit","input":{"left":98,"right":106}},
        {"name":"Two digits","input":{"left":47,"right":52}}
    ],
    randomInput() {
        const left = 1 + roll(200);
        return { left, right: left + 12 };
    },
    code: `class Solution {
public:
    bool isdn(int x)
    {
        int n = x;
        int d = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (n == 0)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (n)
        {
            d = n % 10;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (d == 0 || x % d != 0)
                return false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            n /= 10;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
\x20\x20\x20\x20
    vector<int> selfDividingNumbers(int left, int right) {
        vector<int> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = left; i <= right; ++i)
            if (isdn(i))
                ret.push_back(i);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
