import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1450. Number of Students Doing Homework at a Given Time";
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

function trace({ startTime, endTime, queryTime }) {
    const show = playback();

    if (startTime.length !== endTime.length) throw Error("Provide one end time per start.");
    let count = 0;
    const intervals = startTime.map((t, i) => "[" + t + ", " + endTime[i] + "]");
    const tones = intervals.map(() => "neutral"), status = intervals.map(() => "·");
    const build = () => [
        ["Query", [queryTime], ["indigo"]],
        ["Hours", intervals, tones],
        ["Busy?", status, tones],
        ["Count", [count], ["emerald"]]
    ];
    show("START", "Both endpoints count.", build);
    for (let i = 0; i < startTime.length; i++) {
        const busy = startTime[i] <= queryTime && queryTime <= endTime[i];
        if (busy) count++;
        tones[i] = busy ? "emerald" : "brass";
        status[i] = busy ? "Yes" : "No";
        show(busy ? "COUNT" : "SKIP", "Student " + i + " at time " + queryTime +
            (busy ? " is working." : queryTime < startTime[i] ? " has yet to start." : " has finished."), build);
    }
    return show("COMPLETE", "Students working at time " + queryTime + " = " + count, build, count);
}

export default {
    id: 1450, title, stageOnly: true,
    subtitle: "Test each inclusive time interval. Count students who have started and have yet to pass their end time.",
    fields: [
        {"key":"startTime","type":"array","label":"Start times","placeholder":"1,2,3"},
        {"key":"endTime","type":"array","label":"End times","placeholder":"3,2,7"},
        {"key":"queryTime","type":"number","label":"Query time","placeholder":"3"}
    ],
    presets: [
        {"name":"Overlapping intervals","input":{"startTime":[1,2,3],"endTime":[3,2,7],"queryTime":3}},
        {"name":"Both endpoints","input":{"startTime":[1,4,4],"endTime":[4,4,6],"queryTime":4}},
        {"name":"Before class","input":{"startTime":[3,5],"endTime":[4,8],"queryTime":2}}
    ],
    randomInput() {
        const startTime = Array.from({ length: 5 }, () => 1 + roll(6));
        return { startTime, endTime: startTime.map(t => t + roll(5)), queryTime: 1 + roll(9) };
    },
    code: `class Solution {
public:
    int busyStudent(vector<int>& startTime, vector<int>& endTime, int queryTime) {
        int ret = 0;

        for (int i = 0; i < startTime.size(); ++i)
            if (startTime[i] <= queryTime && queryTime <= endTime[i])
                ++ ret;

        return ret;
    }
};`.split("\n"),
    trace
};
