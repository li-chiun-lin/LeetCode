import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1237. Find Positive Integer Solution for a Given Equation";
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

const formulas = [
    ["x + y", (x,y) => x+y], ["xy", (x,y) => x*y],
    ["x² + y", (x,y) => x*x+y], ["x + y²", (x,y) => x+y*y],
    ["x² + y²", (x,y) => x*x+y*y], ["(x + y)²", (x,y) => (x+y)*(x+y)],
    ["x³ + y³", (x,y) => x*x*x+y*y*y], ["x²y", (x,y) => x*x*y], ["xy²", (x,y) => x*y*y]
];

function trace({ function_id, z }) {
    if (!formulas[function_id-1] || !Number.isInteger(z) || z < 1) throw Error("Use ID 1–9 and a positive target.");
    const [formula, f] = formulas[function_id-1], show = playback(), pairs = [];
    const matches = () => [pairs.length > 6 ? "Last 6" : "Pairs", pairs.slice(-6).map(p => "(" + p + ")"), Array(6).fill("emerald")];
    for (let x = 1; x <= 1000; ++x) {
        for (let y = 1; y <= 1000; ++y) {
            const value = f(x,y);
            if (value < z && y < 1000) continue;
            if (value === z) pairs.push([x,y]);
            const relation = value === z ? "=" : value > z ? ">" : "<";
            show(value === z ? "MATCH" : "NEXT X", "f(" + x + ", " + y + ") = " + value + " " + relation + " " + z, () => [
                ["Function", [formula, "z = " + z], ["indigo","brass"]],
                ["Scan", ["x = " + x, "y = 1 … " + y], ["teal","brass"]],
                matches()
            ]);
            break;
        }
    }
    return show("COMPLETE", "Checked all 1000 rows · " + pairs.length + " matches.", () => [
        ["Equation", [formula + " = " + z], ["brass"]], matches()
    ], pairs);
}

export default {
    id: 1237, title, stageOnly: true,
    subtitle: "For each x, increase y until the value reaches or exceeds z.",
    fields: [
        {"key":"function_id","type":"number","label":"Function ID (1–9)","placeholder":"1","min":1,"max":9},
        {"key":"z","type":"number","label":"Target z","placeholder":"5"}
    ],
    presets: [
        {"name":"Sum","input":{"function_id":1,"z":5}},
        {"name":"Product","input":{"function_id":2,"z":12}},
        {"name":"Two squares","input":{"function_id":5,"z":25}},
        {"name":"No match","input":{"function_id":6,"z":10}}
    ],
    randomInput() {
        return { function_id: 1 + roll(9), z: 2 + roll(80) };
    },
    code: `class Solution {
public:
    vector<vector<int>> findSolution(CustomFunction& customfunction, int z) {
        vector<vector<int>> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x = 1; x <= 1000; ++x)
            for (int y = 1; y <= 1000; ++y)
            {
                int zz = customfunction.f(x, y);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (zz < z)
                    continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (zz == z)
                    ret.push_back({x, y});
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                break;
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
