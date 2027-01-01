import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "957. Prison Cells After N Days";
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
                const left = width === 420 ? 112 : 170;
                const space = width - left - 26;
                let bottom = 76;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(34, ...cells.map(v => 20 + String(v).length * 9));
                    const count = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += Math.ceil(cells.length / count) * 44 + 8;
                    return { label, cells, colors, count, top };
                });
                const svg = createAtelierCanvas(width, bottom + 72, note);
                const tone = done ? result === false ? "crimson" : "emerald" : "brass";
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: tone });
                drawCard(svg, 16, 64, width - 32, bottom - 62);
                const pill = (x, y, w, value, color = "neutral") =>
                    drawPill(svg, x, y, w, 32, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, count, top } of bands) {
                    pill((left + 22) / 2, top + 20, left - 30, label, "indigo");
                    const pitch = space / count;
                    cells.forEach((v, i) => pill(left + (i % count + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / count), pitch - 4, v, colors[i]));
                }
                drawPill(svg, width / 2, bottom + 36, width - 32, 42, note,
                    { ...TONES[done ? tone : "teal"], fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ cells, n }) {
    if (cells.length !== 8 || cells.some(x => x !== 0 && x !== 1) || !Number.isInteger(n) || n < 1 || n > 1e9)
        throw Error("Enter eight bits and a positive day count up to one billion.");
    const show = playback(), seen = new Map(), mask = [];
    let prev = 0, cur = 0, day = 0;
    for (let i = 0; i < 8; ++i) {
        prev = (prev << 1) | cells[i];
        mask.push(1 << (7 - i));
    }
    const bits = value => mask.map(m => Number((value & m) !== 0));
    const row = (label, value) => [label, bits(value), bits(value).map(x => x ? "teal" : "neutral")];
    const build = () => [
        ["Target", [n], ["brass"]],
        row("Day " + day, prev),
        row("Day " + (day + 1), cur)
    ];
    for (; day < n; ++day) {
        let cycle = 0;
        if (seen.has(prev)) {
            cycle = day - seen.get(prev);
            n %= cycle;
            while (n <= day) n += cycle;
        }
        seen.set(prev, day);
        cur = 0;
        for (let j = 1; j < 7; ++j) {
            const leftEmpty = (prev & mask[j - 1]) === 0;
            const rightEmpty = (prev & mask[j + 1]) === 0;
            if (leftEmpty === rightEmpty) cur |= mask[j];
        }
        if (cycle) show("CYCLE " + cycle, "Repeat every " + cycle + " days. Equivalent target is " + n + ".", build);
        else show("ADVANCE", "Equal neighbors fill a cell. Both ends empty.", build);
        prev = cur;
    }
    return show("COMPLETE", "Read the final mask from left to right.", () => [
        row("Initial", cells.reduce((v, x) => (v << 1) | x, 0)), row("Final", prev)
    ], bits(prev));
}

export default {
    id: 957, title, stageOnly: true,
    subtitle: "Pack eight bits and reduce the target day when a state repeats.",
    fields: [
        {"key":"cells","type":"array","label":"Eight binary cells","placeholder":"0,1,0,1,1,0,0,1"},
        {"key":"n","type":"number","label":"Days","placeholder":"7"}
    ],
    presets: [
        {"name":"One week","input":{"cells":[0,1,0,1,1,0,0,1],"n":7}},
        {"name":"Billion days","input":{"cells":[1,0,0,1,0,0,1,0],"n":1000000000}},
        {"name":"Uniform","input":{"cells":[0,0,0,0,0,0,0,0],"n":1}}
    ],
    randomInput() {
        return { cells: Array.from({ length: 8 }, () => roll(2)), n: 1 + roll(50) };
    },
    code: String.raw`class Solution {
public:
    vector<int> prisonAfterNDays(vector<int>& cells, int n) {
        int prv = 0;
        int cur = 0;
        vector<int> mask(8);
        map<int, int> hit;

        for (int i = 0; i < 8; ++i)
        {
            prv = (prv << 1) | cells[i];
            mask[i] = 1 << (7 - i);
        }

        for (int i = 0; i < n; ++i)
        {
            if (hit.find(prv) != end(hit))
            {
                int m = i - hit[prv];

                n %= m;
                while (n <= i)
                    n += m;
            }

            hit[prv] = i;
            cur = 0;

            for (int j = 1; j < 7; ++j)
            {
                bool b1 = ((prv & mask[j - 1]) == 0);
                bool b2 = ((prv & mask[j + 1]) == 0);

                if (b1 == b2)
                    cur |= mask[j];
            }

            prv = cur;
        }

        for (int i = 0; i < 8; ++i)
            cells[i] = (prv & mask[i]) != 0;

        return cells;
    }
};`.split("\n"),
    trace
};
