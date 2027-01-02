import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1588. Sum of All Odd Length Subarrays";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        const bands = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 120 : 168, space = width - left - 26;
                let top = 78;
                const layout = bands.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["–"];
                    const size = Math.max(34, ...cells.map(v => String(v).length * 10 + 20));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 58);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, colors, cols, y } of layout) {
                    pill((left + 20) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, v, colors[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ arr }) {
    if (!arr.length || arr.length > 16 || !arr.every(x => Number.isInteger(x) && x > 0))
        throw Error("Use 1 to 16 positive integers.");
    const show = playback(), prefix = [0];
    let total = 0;
    const rows = (l, r) => [
        ["Values", arr, arr.map((_, i) => i >= l && i < r ? "brass" : "neutral")],
        ["Prefix", prefix, prefix.map((_, i) => i === l || i === r ? "teal" : "neutral")],
        ["Total", [total], ["emerald"]]
    ];
    for (const x of arr) prefix.push(prefix.at(-1) + x);
    show("PREFIX", "Start with zero for the empty prefix.", rows());
    for (let len = 1; len < prefix.length; len += 2) {
        for (let i = 0; i + len < prefix.length; i++) {
            const r = i + len, sum = prefix[r] - prefix[i];
            total += sum;
            show("LENGTH " + len, prefix[r] + " − " + prefix[i] + " = " + sum, rows(i, r));
        }
    }
    return show("COMPLETE", "Sum of all odd windows = " + total, rows(), total);
}

export default {
    id: 1588, title, stageOnly: true,
    subtitle: "Subtract prefix sums for each window of length 1, 3, 5 and so on.",
    fields: [
        {"key":"arr","type":"array","label":"Positive integers","placeholder":"1,4,2,5,3"}
    ],
    presets: [
        {"name":"Odd widths","input":{"arr":[1,4,2,5,3]}},
        {"name":"Even size","input":{"arr":[1,2,3,4]}},
        {"name":"Singleton","input":{"arr":[7]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, () => 1 + roll(9)) };
    },
    code: `class Solution {
public:
    int sumOddLengthSubarrays(vector<int>& arr) {
        vector<int> accu(arr.size() + 1);
        int total = 0;

        for (int i = 0; i < arr.size(); ++i)
            accu[i + 1] = accu[i] + arr[i];

        for (int len = 1; len < accu.size(); len += 2)
            for (int i = 0; i + len < accu.size(); ++i)
                total += accu[i + len] - accu[i];

        return total;
    }
};`.split("\n"),
    trace
};
