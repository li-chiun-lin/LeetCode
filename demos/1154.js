import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1154. Day of the Year";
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
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ date }) {
    const [year, month, day] = date.split("-").map(Number);
    const dm = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const am = Array(13).fill(0), show = playback();
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    if (leap) dm[2]++;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !dm[month] || day < 1 || day > dm[month])
        throw Error("Enter a valid date in YYYY-MM-DD format.");
    function frame(i, done = false) {
        const start = i <= 6 ? 1 : 7;
        const months = Array.from({ length: 6 }, (_, j) => start + j);
        const colors = months.map(m => m === i ? "brass" : m === month ? "teal" : "neutral");
        return [
            ["Date", [date, leap ? "Leap year" : "Common year"], ["indigo","teal"]],
            ["Month", months, colors],
            ["Days", months.map(m => dm[m]), colors],
            ["Before", months.map(m => done || m <= i ? am[m] : "·"), colors]
        ];
    }
    show("FEBRUARY", year + " has " + dm[2] + " days in February.", () => frame(0));
    for (let i = 1; i <= 12; i++) {
        am[i] = am[i - 1] + dm[i - 1];
        show("PREFIX", "Before month " + i + " · " + am[i - 1] + " + " + dm[i - 1] + " = " + am[i], () => frame(i));
    }
    const result = am[month] + day;
    return show("COMPLETE", am[month] + " + " + day + " = day " + result, () => frame(month, true), result);
}

export default {
    id: 1154, title, stageOnly: true,
    subtitle: "Adjust February, then add the days before the selected month to its day number.",
    fields: [
        {key: "date", type: "text", label: "Date (YYYY-MM-DD)", placeholder: "2024-02-29"}
    ],
    presets: [
        {name: "Leap day", input: {date: "2024-02-29"}},
        {name: "Common century", input: {date: "1900-03-01"}},
        {name: "Leap century", input: {date: "2000-12-31"}},
        {name: "New year", input: {date: "2025-01-01"}}
    ],
    randomInput() {
        const pad = v => String(v).padStart(2, "0");
        return { date: [1900 + roll(120), pad(1 + roll(12)), pad(1 + roll(28))].join("-") };
    },
    code: `class Solution {
public:
    int dayOfYear(string date) {
        stringstream ss(date);
        string y = "";
        string m = "";
        string d = "";
        int n = 0;

        int dm [] = {0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
        int am [13] = {0};

        getline(ss, y, '-');
        getline(ss, m, '-');
        getline(ss, d, '-');

        int yi = stoi(y);

        if (((yi % 4 == 0) && (yi % 100 != 0)) || (yi % 400 == 0))
            ++ dm[2];

        for (int i = 1; i <= 12; ++i)
            am[i] = am[i - 1] + dm[i - 1];


        return am[stoi(m)] + stoi(d);

    }
};`.split("\n"),
    trace
};
