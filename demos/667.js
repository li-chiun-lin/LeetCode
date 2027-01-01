import { createAtelierCanvas, drawAtelierHeader, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, stats, paint) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 470, note);
                const tone = phase === "COMPLETE" ? "emerald" : "brass";
                drawAtelierHeader(svg, { width, title: "667. Beautiful Arrangement II", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Endpoint picks", "indigo", 28);
                pill(width / 2, 85, width - 44, stats, "teal", 40);
                paint((y, label, values, color, focus = 0) => {
                    const start = Math.max(0, Math.min(focus - 4, values.length - 9));
                    const cells = values.slice(start, start + 9);
                    const pitch = Math.min(100, (width - 34) / Math.max(1, cells.length));
                    const range = values.length > 9 ? "  [" + start + "…" + (start + 8) + "]" : "";
                    pill(width / 2, y - 36, 240, label + range, "indigo", 26);
                    cells.forEach((v, i) => pill(width / 2 + (i - (cells.length - 1) / 2) * pitch,
                        y, pitch - 4, v, color(start + i)));
                });
                pill(width / 2, 429, width - 36, note, tone, 46);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result) {
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get capped() { return truncated; } };
}

export default {
    id: 667,
    title: "667. Beautiful Arrangement II",
    subtitle: "Take the low end for odd k and the high end for even k. Append the rest in order.",
    stageOnly: true,
    fields: [
        {"key":"n","type":"number","label":"Size","placeholder":"8"},
        {"key":"k","type":"number","label":"Distinct differences","placeholder":"5"}
    ],
    presets: [
        {"name":"Odd start","input":{"n":8,"k":5}},
        {"name":"Even start","input":{"n":7,"k":4}},
        {"name":"All gaps","input":{"n":6,"k":5}},
        {"name":"One gap","input":{"n":5,"k":1}}
    ],
    randomInput() {
        const n = 2 + roll(8);
        return { n, k: 1 + roll(n - 1) };
    },
    code: `class Solution {
public:
    vector<int> constructArray(int n, int k) {
        vector<int> ret;
        int start = 1;
        int end = n;
        int i = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (k > 0)
            ret.push_back(k -- % 2 ? start ++ : end --);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (start <= end)
            ret.push_back(start ++);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace({ n, k }) {
        const player = playback();
        const { show, finish } = player;
        const ret = [];
        let start = 1, end = n;
        function frame(phase, note) {
            if (player.capped && phase !== "COMPLETE") return;
            const values = ret.slice(), gaps = values.map((v,i) => i ? Math.abs(v - values[i-1]) : "·");
            const focus = values.length - 1;
            const bounds = start <= end ? [start, end] : ["empty"];
            show(phase, note, "n = " + n + "     remaining k = " + k, row => {
                row(172, "Unused bounds", bounds, () => "indigo");
                row(265, "Permutation", values, i => i === focus ? "brass" : "neutral", focus);
                row(358, "Absolute gaps", gaps, i => i ? "teal" : "neutral", focus);
            });
        }
        frame("START", "Begin with both endpoints available.");
        while (k > 0) {
            const odd = k-- % 2;
            ret.push(odd ? start++ : end--);
            frame(odd ? "LOW" : "HIGH", (odd ? "Odd" : "Even") + " k selects " + ret.at(-1) + ".");
        }
        while (start <= end) {
            ret.push(start++);
            frame("FILL", "Append " + ret.at(-1) + " in ascending order.");
        }
        frame("COMPLETE", "All " + n + " values have been placed.");
        return finish(ret);
    }
};
