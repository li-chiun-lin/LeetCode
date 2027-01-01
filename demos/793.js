import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "793. Preimage Size of Factorial Zeroes Function";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 162 + state.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 112 : 176;
                state.forEach(([label, values, colors = []], row) => {
                    const y = 102 + row * 56;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / values.length;
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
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

function trace({ k }) {
    if (!Number.isInteger(k) || k < 0 || k > 1e9) throw Error("Use an integer from 0 to 10⁹.");
    const show = playback();
    let l = 0, r = 2147483647, mid = 0, count = 0;
    const frame = () => [
        ["Bounds", ["l " + l, "r " + r], ["indigo", "indigo"]],
        ["Block m", [mid], ["brass"]],
        ["Range", [5 * mid, 5 * mid + 4]],
        ["Zeroes", [count, "k = " + k], [count === k ? "emerald" : "teal", "brass"]]
    ];
    while (l < r) {
        mid = l + Math.floor((r - l) / 2);
        count = 0;
        for (let m = mid; m; m = Math.floor(m / 5)) count += m;
        if (count === k) return show("COMPLETE", "All five integers in this block match.", frame, 5);
        if (count < k) {
            show("GO RIGHT", "Too few zeroes. Set l to m + 1.", frame);
            l = mid + 1;
        } else {
            show("GO LEFT", "Too many zeroes. Set r to m.", frame);
            r = mid;
        }
    }
    return show("COMPLETE", "Bounds met. No block matches.", frame, 0);
}

export default {
    id: 793, title, stageOnly: true,
    subtitle: "Search blocks of five consecutive integers. Block m starts at 5m and has m + ⌊m/5⌋ + … trailing zeroes.",
    fields: [
        {"key":"k","type":"number","label":"Trailing zeroes","placeholder":"5"}
    ],
    presets: [
        {"name":"Skipped count","input":{"k":5}},
        {"name":"Five answers","input":{"k":6}},
        {"name":"Zero","input":{"k":0}}
    ],
    randomInput() {
        return { k: roll(50) };
    },
    code: `class Solution {
public:
    int preimageSizeFZF(int k) {
        int l = 0;
        int r = INT_MAX;
        int m = 0;

        while (l < r)
        {
            m = l + (r - l) / 2;
            int c = 0;
            int mm = m;

            while (m)
            {
                c += m;
                m /= 5;
            }

            if (c < k)
                l = mm + 1;
            else if (c > k)
                r = mm;
            else
                return 5;
        }

        return 0;
    }
};`.split("\n"),
    trace
};
