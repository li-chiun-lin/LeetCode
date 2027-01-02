import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1603. Design Parking System";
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
                const left = width === 420 ? 126 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ big, medium, small, ops }) {
    const show = playback();
    const counters = [big, medium, small], result = [];
    const sizes = ["Big", "Medium", "Small"];
    let index = -1;
    const build = () => [
        ["Size", sizes, sizes.map((_, i) => i === index ? "brass" : "neutral")],
        ["Counter", counters, counters.map(x => x < 0 ? "crimson" : "teal")],
        ["Returns", result, result.map(ok => ok ? "emerald" : "crimson")]
    ];
    show("OPEN", "Each size has its own counter.", build);
    for (const call of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^addCar\(\s*(\d+)\s*\)$/.exec(call);
        if (!match) throw Error("Use addCar(1), addCar(2) or addCar(3).");
        index = Number(match[1]) - 1;
        const ok = index >= 0 && index < 3 && --counters[index] >= 0;
        result.push(ok);
        show(ok ? "PARK" : "REJECT", call + " returns " + ok, build);
    }
    return show("COMPLETE", result.filter(Boolean).length + " cars parked.", build, result);
}

export default {
    id: 1603, title, stageOnly: true,
    subtitle: "Decrement the matching counter on every attempt. A negative counter means the car is rejected.",
    fields: [
        {"key":"big","type":"number","label":"Big spaces","placeholder":"1"},
        {"key":"medium","type":"number","label":"Medium spaces","placeholder":"1"},
        {"key":"small","type":"number","label":"Small spaces","placeholder":"0"},
        {"key":"ops","type":"text","label":"Calls separated by semicolons","placeholder":"addCar(1); addCar(2); addCar(3); addCar(1)"}
    ],
    presets: [
        {"name":"Mixed sizes","input":{"big":1,"medium":1,"small":0,"ops":"addCar(1); addCar(2); addCar(3); addCar(1)"}},
        {"name":"Full lot","input":{"big":0,"medium":0,"small":0,"ops":"addCar(2); addCar(2)"}},
        {"name":"Exact fit","input":{"big":0,"medium":0,"small":2,"ops":"addCar(3); addCar(3)"}}
    ],
    randomInput() {
        return { big: roll(3), medium: roll(3), small: roll(3),
            ops: Array.from({ length: 7 }, () => "addCar(" + (1 + roll(3)) + ")").join("; ") };
    },
    code: `class ParkingSystem {
    int b;
    int m;
    int s;
public:
    ParkingSystem(int big, int medium, int small) {
        b = big;
        m = medium;
        s = small;
    }

    bool addCar(int carType) {
        if (carType == 1)
            return --b >= 0;
        else if (carType == 2)
            return --m >= 0;
        else if (carType == 3)
            return --s >= 0;
        else
            return false;
    }
};`.split("\n"),
    trace
};
