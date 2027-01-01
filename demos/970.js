import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "970. Powerful Integers";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 22;
                    top += Math.ceil(cells.length / cols) * 46 + 8;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 62);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 35, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, cols, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + Math.floor(i / cols) * 46, pitch - 5, String(v), colors[i]));
                }
                drawPill(svg, width / 2, top + 38, width - 32, 44, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function trace({ x, y, bound }) {
    if (![x, y, bound].every(Number.isInteger) || Math.min(x, y) < 1 || Math.max(x, y) > 100 || bound < 0 || bound > 1e6)
        throw Error("Use bases from 1 to 100 and a bound from 0 to 1000000.");
    const show = playback(), result = [], sums = new Set();
    function record(a, b, fixed) {
        const sum = a + b, duplicate = sums.has(sum);
        if (fixed) result.push(sum);
        else sums.add(sum);
        show(duplicate ? "DUPLICATE" : "INSERT", duplicate ? "This sum is already present." : "Keep the sum within " + bound + ".", () => ({ rows: [
            ["Powers", [a, b], ["indigo", "teal"]],
            ["Sum", [sum], ["brass"]],
            ["Recent", (fixed ? result : [...sums]).slice(-8)]
        ] }));
    }
    if (x === 1 && y === 1) {
        if (2 <= bound) record(1, 1, true);
    } else if (x === 1 || y === 1) {
        for (let b = 1; 1 + b <= bound; b *= x * y) record(1, b, true);
    } else {
        for (let a = 1; a < bound; a *= x)
            for (let b = 1; a + b <= bound; b *= y) record(a, b, false);
        result.push(...[...sums].sort((a, b) => a - b));
    }
    return show("COMPLETE", result.length + " distinct sums up to " + bound + ".", () => ({ rows: [
        ["Bases", [x, y], ["indigo", "teal"]],
        [result.length > 20 ? "First 20" : "Sums", result.slice(0, 20)]
    ] }), result);
}

export default {
    id: 970, title, stageOnly: true,
    subtitle: "Enumerate bounded power sums and keep each distinct sum in ascending order.",
    fields: [
        {"key":"x","type":"number","label":"Base x","placeholder":"2"},
        {"key":"y","type":"number","label":"Base y","placeholder":"3"},
        {"key":"bound","type":"number","label":"Upper bound","placeholder":"10"}
    ],
    presets: [
        {"name":"Two bases","input":{"x":2,"y":3,"bound":10}},
        {"name":"One fixed","input":{"x":1,"y":3,"bound":14}},
        {"name":"Both fixed","input":{"x":1,"y":1,"bound":2}},
        {"name":"Too small","input":{"x":3,"y":5,"bound":1}}
    ],
    randomInput() {
        return { x: 1 + roll(5), y: 1 + roll(6), bound: roll(60) };
    },
    code: `class Solution {
public:
    vector<int> powerfulIntegers(int x, int y, int bound) {
        vector<int> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        // corner case 1:
        if (x == 1 && y == 1)
        {
            if (x + y <= bound)
                ret.push_back(x + y);
        }
        // corner case 2:
        else if (x == 1 || y == 1)
        {
            int xy = x * y;
            int b = 1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (1 + b <= bound)
            {
                ret.push_back(b + 1);
                b *= xy;
            }
        }
        // general case:
        else
        {
            set<int> ss;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int a = 1; a < bound; a *= x)
                for (int b = 1; a + b <= bound; b *= y)
                    ss.insert(a + b);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int x : ss)
                ret.push_back(x);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
