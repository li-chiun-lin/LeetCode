import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1491. Average Salary Excluding the Minimum and Maximum Salary";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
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

function trace({ salary }) {
    if (salary.length < 3 || new Set(salary).size !== salary.length)
        throw Error("Enter at least three distinct salaries.");
    const show = playback(), sorted = [...salary].sort((a, b) => a - b);
    const last = sorted.length - 1;
    let sum = 0;
    const rows = i => [
        ["Original", salary],
        ["Sorted", sorted, sorted.map((_, j) => !j || j === last ? "crimson" :
            j === i ? "brass" : j < i ? "teal" : "neutral")],
        ["Sum", [sum], ["teal"]]
    ];
    show("SORT", "Exclude the red endpoints.", rows(0));
    for (let i = 1; i < last; i++) {
        const previous = sum;
        sum += sorted[i];
        show("ADD", previous + " + " + sorted[i] + " = " + sum, rows(i));
    }
    const result = sum / (last - 1);
    return show("COMPLETE", sum + " ÷ " + (last - 1) + " = " + result,
        [...rows(last), ["Mean", [result], ["emerald"]]], result);
}

export default {
    id: 1491, title, stageOnly: true,
    subtitle: "Sort the salaries and average only the interior entries.",
    fields: [
        {"key":"salary","type":"array","label":"Distinct salaries","placeholder":"4000,3000,1000,2000"}
    ],
    presets: [
        {"name":"Unsorted","input":{"salary":[4000,3000,1000,2000]}},
        {"name":"One remains","input":{"salary":[6000,1000,5000]}},
        {"name":"Fractional","input":{"salary":[1000,3500,2000,4500,9000]}}
    ],
    randomInput() {
        const salary = Array.from({ length: 6 }, (_, i) => 1000 * (i + 1) + roll(900));
        return { salary: salary.reverse() };
    },
    code: `class Solution {
public:
    double average(vector<int>& salary) {
        double sum = 0;
        int n1 = salary.size() - 1;

        sort(salary.begin(), salary.end());

        for (int i = 1; i < n1; ++i)
            sum += salary[i];

        return sum / (n1 - 1);
    }
};`.split("\n"),
    trace
};
