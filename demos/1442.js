import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1442. Count Triplets That Can Form Two Arrays of Equal XOR";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ arr }) {
    const show = playback();

    let total = 0, sum = 0;
    const build = (start, end) => [
        ["Index", arr.map((_, i) => i), arr.map((_, i) => i > start && i <= end && !sum ? "emerald" : "neutral")],
        ["Values", arr, arr.map((_, i) => i === end ? "brass" : i >= start && i < end ? "teal" : "neutral")],
        ["XOR", [sum], [sum ? "neutral" : "emerald"]],
        ["Triplets", [total], ["emerald"]]
    ];
    for (let i = 0; i < arr.length; i++) {
        sum = arr[i];
        show("START", "Start at index " + i + ".", () => build(i, i));
        for (let j = i + 1; j < arr.length; j++) {
            sum ^= arr[j];
            if (!sum) total += j - i;
            show(sum ? "EXTEND" : "SPLIT", sum ? "XOR through index " + j + " is " + sum + "." :
                "Split before any green index. Add " + (j - i) + ".", () => build(i, j));
        }
    }
    return show("COMPLETE", total + " valid triplets.", () => [["Values", arr], ["Triplets", [total], ["emerald"]]], total);
}

export default {
    id: 1442, title, stageOnly: true,
    subtitle: "Extend each range by XOR. A zero gives one valid split at every interior boundary.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"2,3,1,6,7"}
    ],
    presets: [
        {"name":"Two matches","input":{"arr":[2,3,1,6,7]}},
        {"name":"Repeated ones","input":{"arr":[1,1,1,1,1]}},
        {"name":"Singleton","input":{"arr":[3]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, () => 1 + roll(7)) };
    },
    code: `class Solution {
public:
    int countTriplets(vector<int>& arr) {
        int n = arr.size();
        int ret = 0;

        for (int i = 0; i < n; ++i)
        {
            int sum = arr[i];

            for (int j = i + 1; j < n; ++j)
                if ((sum ^= arr[j]) == 0)
                    ret += j - i;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
