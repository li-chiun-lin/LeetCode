import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1529. Minimum Suffix Flips";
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
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = cells.reduce((w, v) => Math.max(w, String(v).length * 10 + 22), mobile ? 32 : 46);
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const limit = Math.floor((w - 10) / 6);
                    const text = String(value).length > limit ? String(value).slice(0, limit - 1) + "…" : String(value);
                    drawPill(svg, x, y, w, h, text, {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 10, mobile ? 14 : 17)
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ target }) {
    const show = playback();
    if (!/^[01]+$/.test(target)) throw Error("Enter a binary string.");
    let val = 0, count = 0, i = -1;
    const flips = [];
    const build = () => [
        ["Target", [...target], [...target].map((_, k) => k === i ? "brass" : "neutral")],
        ["Current", [...target].map((c, k) => k <= i ? c : val),
            [...target].map((_, k) => k <= i ? "emerald" : "teal")],
        ["Flip at", flips], ["Flips", [count], ["brass"]]
    ];
    show("INITIAL", "Every bit starts at zero.", build);
    for (i = 0; i < target.length; ++i) {
        if (Number(target[i]) !== val) {
            val = 1 - val;
            ++count;
            flips.push(i);
            show("FLIP", "Flip from index " + i + " onward to " + val + ".", build);
        } else show("KEEP", "Index " + i + " already matches.", build);
    }
    return show("COMPLETE", "Minimum suffix flips = " + count, build, count);
}

export default {
    id: 1529, title, stageOnly: true,
    subtitle: "Flip the remaining suffix whenever its bit differs from the target.",
    fields: [
        {"key":"target","type":"text","label":"Binary target","placeholder":"10111"}
    ],
    presets: [
        {"name":"Runs","input":{"target":"10111"}},
        {"name":"All zero","input":{"target":"000"}},
        {"name":"Alternating","input":{"target":"010101"}}
    ],
    randomInput() {
        return { target: Array.from({ length: 8 }, () => roll(2)).join("") };
    },
    code: `class Solution {
public:
    int minFlips(string target) {
        int val = 0;
        int cnt = 0;

        for (char c : target)
        {
            if (c - '0' != val)
            {
                val = 1 - val;
                ++ cnt;
            }
        }

        return cnt;
    }
};`.split("\n"),
    trace
};
