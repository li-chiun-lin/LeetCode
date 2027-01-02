import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1375. Number of Times Binary String Is Prefix-Aligned";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 9 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, top + 43, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ flips }) {
    const show = playback(), one = new Set();
    let max = 0, count = 0, active = 0;
    function build() {
        const start = Math.max(1, Math.min(active - 5, flips.length - 11));
        const positions = Array.from({ length: Math.min(12, flips.length) }, (_, i) => start + i);
        return [
            ["Position", positions, positions.map(p => p === active ? "brass" : "neutral")],
            ["Bits", positions.map(p => Number(one.has(p))), positions.map(p =>
                one.has(p) ? "teal" : p <= max ? "crimson" : "neutral")],
            ["Set", ["Max " + max, "Size " + one.size], ["brass", "indigo"]],
            ["Aligned", [count], ["emerald"]]
        ];
    }
    show("START", "All positions start at zero.", build);
    for (const f of flips) {
        if (!Number.isInteger(f) || f < 1 || f > flips.length || one.has(f)) throw Error("Use each position once.");
        active = f;
        one.add(f);
        max = Math.max(max, f);
        if (max === one.size) count++;
        show(max === one.size ? "ALIGNED" : "GAP", "Flip " + f + " · " + (max - one.size) + " gaps through position " + max, build);
    }
    return show("COMPLETE", "Prefix-aligned moments · " + count, build, count);
}

export default {
    id: 1375, title, stageOnly: true,
    subtitle: "After each insertion, compare the largest flipped position with the size of the set.",
    fields: [
        {"key":"flips","type":"array","label":"Flip order","placeholder":"3,2,4,1,5"}
    ],
    presets: [
        {"name":"Closing gaps","input":{"flips":[3,2,4,1,5]}},
        {"name":"In order","input":{"flips":[1,2,3,4]}},
        {"name":"Late start","input":{"flips":[5,1,2,3,4]}}
    ],
    randomInput() {
        const flips = Array.from({ length: 5 + roll(6) }, (_, i) => i + 1);
        for (let i = flips.length - 1; i; i--) {
            const j = roll(i + 1);
            [flips[i], flips[j]] = [flips[j], flips[i]];
        }
        return { flips };
    },
    code: `class Solution {
public:
    int numTimesAllBlue(vector<int>& flips) {
        set<int> one;
        int cnt = 0;

        for (int f : flips)
        {
            one.insert(f);

            if ((*one.rbegin()) == one.size())
                ++ cnt;
        }

        return cnt;
    }
};`.split("\n"),
    trace
};
