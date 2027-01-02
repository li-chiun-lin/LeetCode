import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1560. Most Visited Sector in a Circular Track";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "Circular track") {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ n, rounds }) {
    if (!Number.isInteger(n) || n < 1 || !rounds.length || rounds.some(v => v < 1 || v > n))
        throw Error("Use sector numbers from 1 to n.");
    const show = playback(), result = [];
    const sectors = Array.from({ length: n }, (_, i) => i + 1);
    let s = rounds[0] - 1;
    const e = rounds.at(-1) - 1;
    const build = () => [
        ["Rounds", rounds, rounds.map((_, i) => !i || i === rounds.length - 1 ? "indigo" : "neutral")],
        ["Sectors", sectors, sectors.map(v => v === result.at(-1) ? "brass" : result.includes(v) ? "teal" : "neutral")],
        ["Leaders", result, "emerald"]
    ];
    function take() {
        result.push(++s);
        show("VISIT", "Include sector " + s + ".", build);
    }
    show("ARC", "Travel from " + (s + 1) + " through " + (e + 1) + ".", build);
    if (s > e) {
        while (s < n) take();
        s = 0;
        show("WRAP", "Continue from sector 1.", build);
    }
    while (s <= e) take();
    result.sort((a, b) => a - b);
    return show("SORT", "Return the leaders in ascending order.", build, result);
}

export default {
    id: 1560, title, stageOnly: true,
    subtitle: "Full laps visit every sector equally. Collect the inclusive arc from start to finish.",
    fields: [
        {"key":"n","type":"number","label":"Sectors","placeholder":"6"},
        {"key":"rounds","type":"array","label":"Round endpoints","placeholder":"5,2,4,1"}
    ],
    presets: [
        {"name":"Wrap around","input":{"n":6,"rounds":[5,2,4,1]}},
        {"name":"Forward","input":{"n":4,"rounds":[1,3,1,2]}},
        {"name":"Full lap","input":{"n":3,"rounds":[2,1,2]}}
    ],
    randomInput() {
        return { n: 6, rounds: [1 + roll(5), 6, 1 + roll(5)] };
    },
    code: `class Solution {
public:
    vector<int> mostVisited(int n, vector<int>& rounds) {
        vector<int> ret;
        int s = rounds[0] - 1;
        int e = rounds.back() - 1;
        if (s > e)
        {
            while (s < n)
                ret.push_back(++ s);
            s = 0;
        }
        while (s <= e)
            ret.push_back(++ s);
        sort(ret.begin(), ret.end());
        return ret;
    }
};`.split("\n"),
    trace
};
