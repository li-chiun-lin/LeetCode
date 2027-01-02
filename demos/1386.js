import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1386. Cinema Seat Allocation";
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
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ n, reservedSeats }) {
    const show = playback(), reserved = new Map();
    const left = 15 << 2, mid = 15 << 4, right = 15 << 6;
    let count = 2 * n;
    const seats = Array.from({ length: 10 }, (_, i) => i + 1);
    for (const [r, s] of typeof reservedSeats === "string" ? JSON.parse(reservedSeats) : reservedSeats) {
        reserved.set(r, (reserved.get(r) ?? 0) | (1 << s));
    }
    const summary = () => [["Rows", [n]], ["Reserved rows", [reserved.size]], ["Families", [count], ["emerald"]]];
    show("BASELINE", "Allow two families in every row.", summary());
    for (const [r, mask] of [...reserved].sort(([a], [b]) => a - b)) {
        const groups = [];
        if (!(mask & left)) {
            groups.push(left);
            if (!(mask & right)) groups.push(right);
        } else if (!(mask & mid)) groups.push(mid);
        else if (!(mask & right)) groups.push(right);
        count += groups.length - 2;
        const colors = seats.map(s => mask & (1 << s) ? "crimson" :
            groups.some(g => g & (1 << s)) ? "emerald" : "neutral");
        show("ROW " + r, "Replace 2 families with " + groups.length + " in row " + r + ".",
            [["Seats 1–5", seats.slice(0, 5), colors.slice(0, 5)], ["6–10", seats.slice(5), colors.slice(5)],
                ["Blocks", ["2–5", "4–7", "6–9"], [left, mid, right].map(g =>
                    groups.includes(g) ? "emerald" : mask & g ? "crimson" : "neutral")],
                ["Families", [count], ["emerald"]]]);
    }
    return show("COMPLETE", "Maximum families = " + count, summary(), count);
}

export default {
    id: 1386, title, stageOnly: true,
    subtitle: "Start with two families per row. Test the left, middle and right seat masks only in reserved rows.",
    fields: [
        {"key":"n","type":"number","label":"Rows","placeholder":"3"},
        {"key":"reservedSeats","type":"text","label":"Reserved seats (JSON)","placeholder":"[[1,2],[1,3],[1,8],[2,6],[3,1],[3,10]]"}
    ],
    presets: [
        {"name":"Three rows","input":{"n":3,"reservedSeats":"[[1,2],[1,3],[1,8],[2,6],[3,1],[3,10]]"}},
        {"name":"Middle only","input":{"n":1,"reservedSeats":"[[1,2],[1,9]]"}},
        {"name":"Sparse rows","input":{"n":1000000000,"reservedSeats":"[[8,4],[8,7]]"}}
    ],
    randomInput() {
        const seats = Array.from({ length: 4 }, (_, i) => [i + 1, 1 + roll(10)]);
        return { n: 5, reservedSeats: JSON.stringify(seats) };
    },
    code: `class Solution {
public:
    int maxNumberOfFamilies(int n, vector<vector<int>>& reservedSeats) {
        int left = 0x0f << 2;
        int mid = 0x0f << 4;
        int right = 0x0f << 6;

        map<int, int> reserved;
        int cnt = n * 2;

        for (auto &r : reservedSeats)
            reserved[r[0]] |= 1 << r[1];

        for (auto &h : reserved)
        {
            int a = 0;
            if ((h.second & left) == 0)
            {
                ++ a;

                if ((h.second & right) == 0)
                    ++ a;
            }
            else if ((h.second & mid) == 0)
                ++ a;
            else if ((h.second & right) == 0)
                ++ a;

            cnt += a - 2;
        }

        return cnt;

    }
};`.split("\n"),
    trace
};
