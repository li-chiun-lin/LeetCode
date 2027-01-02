import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1619. Mean of Array After Removing Some Elements";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1619 Trimmed mean" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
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
    if (!arr.length || arr.length % 20 || !arr.every(Number.isInteger)) throw Error("Enter a positive multiple of 20 integers.");
    const show = playback(), values = [...arr], trim = values.length / 20;
    const end = values.length - trim;
    let sum = 0, count = 0, pos = -1;
    const build = () => [
        ["Values", values, values.map((_, i) => pos < 0 ? "neutral" :
            i < trim || i >= end ? "crimson" : i === pos ? "brass" : i < pos ? "teal" : "neutral")],
        ["Sum", [sum], ["teal"]],
        ["Count", [count], ["indigo"]],
        ["Mean", [count ? sum / count : "-"], ["emerald"]]
    ];
    show("INPUT", "Trim " + trim + " from each end after sorting.", build);
    values.sort((a, b) => a - b);
    pos = trim - 1;
    show("TRIM", "Exclude the red entries.", build);
    for (pos = trim; pos < end; pos++) {
        sum += values[pos];
        count++;
        show("ADD", "Include " + values[pos] + " in the running sum.", build);
    }
    return show("COMPLETE", sum + " / " + count + " = " + sum / count, build, sum / count);
}

export default {
    id: 1619, title, stageOnly: true,
    subtitle: "Sort the values, trim five percent from each end and average the remaining entries.",
    fields: [
        {"key":"arr","type":"array","label":"Values in groups of 20","placeholder":"6,2,4,5,1,7,9,4,8,9,3,2,1,2,5,8,6,9,0,99"}
    ],
    presets: [
        {"name":"Outliers","input":{"arr":[6,2,4,5,1,7,9,4,8,9,3,2,1,2,5,8,6,9,0,99]}},
        {"name":"Equal values","input":{"arr":[4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4]}},
        {"name":"Trim two","input":{"arr":[40,39,38,37,36,35,34,33,32,31,30,29,28,27,26,25,24,23,22,21,20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4,3,2,1]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 20 }, () => roll(100)) };
    },
    code: `class Solution {
public:
    double trimMean(vector<int>& arr) {
        sort(arr.begin(), arr.end());
        int percent = arr.size() / 20;
        double sum = 0;
        int cnt = 0;

        for (int i = percent; i < arr.size() - percent; ++i, ++cnt)
            sum += arr[i];

        return sum / cnt;
    }
};`.split("\n"),
    trace
};
