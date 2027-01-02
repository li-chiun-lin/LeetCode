import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1526. Minimum Number of Increments on Subarrays to Form a Target Array";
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
    if (!target.length || target.some(x => !Number.isInteger(x) || x < 0))
        throw Error("Enter nonnegative integer heights.");
    const starts = [target[0]];
    let total = target[0];
    function build() {
        const i = starts.length - 1;
        const rows = [["Height", target, target.map((_, k) => k === i ? "brass" : "neutral")]];
        const peak = target.reduce((a, b) => Math.max(a, b), 0);
        for (let h = Math.min(peak, 6); h > 0; --h) {
            const level = Math.ceil(h * peak / Math.min(peak, 6));
            rows.push(["≥ " + level, target.map(x => x >= level ? "■" : "·"),
                target.map((x, k) => k > i || x < level ? "neutral" : (target[k - 1] ?? 0) < level ? "brass" : "teal")]);
        }
        return [...rows, ["Starts", target.map((_, k) => starts[k] ?? "·")], ["Total", [total], ["emerald"]]];
    }
    show("INITIAL", "Start " + total + " layers at the first column.", build);
    for (let i = 1; i < target.length; ++i) {
        const rise = Math.max(target[i] - target[i - 1], 0);
        starts.push(rise);
        total += rise;
        show(rise ? "RISE" : "REUSE", rise ? "Start " + rise + " new layers in gold." : "Existing layers cover this height.", build);
    }
    return show("COMPLETE", "Minimum operations = " + total, build, total);
}

export default {
    id: 1526, title, stageOnly: true,
    subtitle: "Start new layers only when the height rises.",
    fields: [
        {"key":"target","type":"array","label":"Target heights","placeholder":"1,2,3,2,1"}
    ],
    presets: [
        {"name":"Mountain","input":{"target":[1,2,3,2,1]}},
        {"name":"Second climb","input":{"target":[3,1,1,2,4]}},
        {"name":"One column","input":{"target":[5]}}
    ],
    randomInput() {
        return { target: Array.from({ length: 7 }, () => 1 + roll(6)) };
    },
    code: `class Solution {
public:
    int minNumberOperations(vector<int>& target) {
        int ans = target[0];

        for (int i = 1; i < size(target); ++i)
            ans += max(target[i] - target[i - 1], 0);

        return ans;
    }
};`.split("\n"),
    trace
};
