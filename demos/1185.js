import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1185. Day of the Week";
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


function trace({ day: d, month: m, year: y }) {
    const show = playback(), days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    const date = () => [["Day", [d]], ["Month", [m], ["brass"]], ["Year", [y], ["teal"]]];
    show("DATE", "March begins the calculation year.", date);
    if (m < 3) {
        m += 12;
        y--;
        show("SHIFT", "Add 12 months and subtract one year.", date);
    }
    const c = Math.floor(y / 100);
    y %= 100;
    const terms = [Math.floor(c/4), -2*c, y, Math.floor(y/4), Math.floor(13*(m+1)/5), d-1];
    const w = terms.reduce((a,b) => a+b, 0) % 7;
    show("CONGRUENCE", "Sum the integer terms and take the remainder modulo 7.", () => [
        ["Century", [c]], ["Year part", [y]], ["Terms", terms, ["indigo","indigo","teal","teal","brass","brass"]],
        ["Remainder", [w]]
    ]);
    const index = (w + 7) % 7;
    return show("COMPLETE", "(" + w + " + 7) % 7 = " + index + " · " + days[index], () => [
        ["Week", days.map(v => v.slice(0,3)), days.map((_,i) => i === index ? "emerald" : "neutral")],
        ["Weekday", [days[index]], ["emerald"]]
    ], days[index]);
}

export default {
    id: 1185, title, stageOnly: true,
    subtitle: "Shift January and February to the previous year before evaluating the weekday.",
    fields: [
        { key: "day", type: "number", label: "Day", placeholder: "31" },
        { key: "month", type: "number", label: "Month", placeholder: "8" },
        { key: "year", type: "number", label: "Year", placeholder: "2019" }
    ],
    presets: [
        { name: "Summer", input: { day: 31, month: 8, year: 2019 } },
        { name: "Leap day", input: { day: 29, month: 2, year: 2024 } },
        { name: "New year", input: { day: 1, month: 1, year: 1971 } }
    ],
    randomInput() {
        return { day: 1 + roll(28), month: 1 + roll(12), year: 1971 + roll(130) };
    },
    code: `class Solution {
public:
    string dayOfTheWeek(int d, int m, int y) {
        vector<string> days= {"Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"};

        if (m < 3){
            m += 12;
            y -= 1;
        }

        int c = y / 100;
        y = y % 100;
        int w = (c / 4 - 2 * c + y + y / 4 + 13 * (m + 1) / 5 + d - 1) % 7;

        return days[(w + 7) % 7];
    }
};`.split("\n"),
    trace
};
