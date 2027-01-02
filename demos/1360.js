import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1360. Number of Days Between Two Dates";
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
        const [metric, ...rows] = structuredClone(build());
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
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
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

const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function trace({ date1, date2 }) {
    const show = playback(), totals = [];
    let current, years, months, days;
    const build = () => [current,
        ["Year days", [years], ["indigo"]],
        ["Month days", [months], ["brass"]],
        ["Day", [days], ["teal"]],
        ["Ordinals", totals, ["emerald", "emerald"]]
    ];
    function ordinal(date) {
        const [Y, M, D] = date.split("-").map(Number);
        const lengths = [31, leap(Y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Y < 1971 || Y > 2100 ||
            M < 1 || M > 12 || D < 1 || D > lengths[M - 1])
            throw Error("Enter a valid YYYY-MM-DD date from 1971 through 2100.");
        current = date;
        years = months = days = 0;
        for (let y = 1971; y < Y; y++) years += leap(y) ? 366 : 365;
        show("YEARS", "Count " + (Y - 1971) + " complete years from 1971.", build);
        for (let m = 1; m < M; m++) {
            months += lengths[m - 1];
            show("MONTH", "Month " + m + " adds " + lengths[m - 1] + " days.", build);
        }
        days = D;
        const value = years + months + days;
        totals.push(value);
        show("DAY", "Add day " + D + " to reach ordinal " + value + ".", build);
        return value;
    }
    const b = ordinal(date2), a = ordinal(date1);
    const result = Math.abs(b - a);
    return show("COMPLETE", "|" + b + " − " + a + "| = " + result + " days", () => [
        "Gap " + result, [date2, [b], ["brass"]], [date1, [a], ["teal"]], ["Days", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1360, title, stageOnly: true,
    subtitle: "Count whole years, whole months and the day of each date from 1971.",
    fields: [
        {key: "date1", type: "text", label: "First date (YYYY-MM-DD)"},
        {key: "date2", type: "text", label: "Second date (YYYY-MM-DD)"}
    ],
    presets: [
        {name: "Leap day", input: {"date1":"2020-02-28", "date2":"2020-03-01"}},
        {name: "Reverse", input: {"date1":"2021-01-03", "date2":"2020-12-31"}},
        {name: "Century", input: {"date1":"2100-02-28", "date2":"2100-03-01"}},
        {name: "Same day", input: {"date1":"1971-01-01", "date2":"1971-01-01"}}
    ],
    randomInput() {
        const date = () => [1971 + roll(130), 1 + roll(12), 1 + roll(28)]
            .map(v => String(v).padStart(2, "0")).join("-");
        return { date1: date(), date2: date() };
    },
    code: `class Solution {
public:
    int daysBetweenDates(string date1, string date2) {
        return abs(date_to_int(date2) - date_to_int(date1));
    }

    int date_to_int(string s_date)
    {
        int Y = stoi(s_date.substr(0, 4));
        int M = stoi(s_date.substr(5, 2));
        int D = stoi(s_date.substr(8, 2));

        int date = 0;

        for(int y = 1971; y < Y; ++y)
            date += is_leap_year(y) ? 366 : 365;

        for(int m = 1; m < M; ++m)
            date += days_in_month(m, Y);

        return date + D;
    }

    bool is_leap_year(int year)
    {
        return (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
    }

    int days_in_month(int m, int year)
    {
        if(m == 1 || m == 3 || m == 5 || m == 7 || m == 8 || m == 10 || m == 12)
            return 31;

        if(m == 2)
            return is_leap_year(year) ? 29 : 28;

        return 30;
    }
};`.split("\n"),
    trace
};
