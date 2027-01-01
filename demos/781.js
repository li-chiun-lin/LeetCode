import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "781. Rabbits in Forest";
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
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ answers }) {
    const show = playback();
    const frequency = new Map();
    let total = 0;
    const rows = (x, groups) => [
        ["Reply", [x], ["brass"]],
        ["Reports", [frequency.get(x)]],
        ["Group size", [x + 1]],
        ...(groups ? [["Groups", [groups + " × " + (x + 1) + " = " + groups * (x + 1)], ["teal"]]] : []),
        ["Total", [total], ["emerald"]]
    ];
    for (const x of answers) {
        frequency.set(x, (frequency.get(x) ?? 0) + 1);
        show("COUNT", "Tally rabbits reporting " + x + " others.", () => rows(x));
    }
    for (const x of [...frequency.keys()].sort((a, b) => a - b)) {
        const size = x + 1;
        const groups = Math.floor((frequency.get(x) + size - 1) / size);
        total += groups * size;
        show("PACK GROUPS", "Include unasked rabbits in any partial group.", () => rows(x, groups));
    }
    return show("MINIMUM", "The forest contains at least " + total + " rabbits.", () => [
        ["Asked", [answers.length]], ["Unasked", [total - answers.length]], ["Total", [total], ["emerald"]]
    ], total);
}

export default {
    id: 781, title, stageOnly: true,
    subtitle: "Count equal replies and round each color group up to full size.",
    fields: [
        {"key":"answers","type":"array","label":"Rabbit replies","placeholder":"1,1,2"}
    ],
    presets: [
        {"name":"Two colors","input":{"answers":[1,1,2]}},
        {"name":"Overflow","input":{"answers":[2,2,2,2]}},
        {"name":"Solitary","input":{"answers":[0,0,1]}}
    ],
    randomInput() {
        return { answers: Array.from({ length: 8 }, () => roll(4)) };
    },
    code: `class Solution {
public:
    // Calculates the minimum number of rabbits in the forest
    // based on the answers they give.
    int numRabbits(vector<int>& answers) {
        map<int, int> frequency;  // Tracks how many rabbits gave each answer

        // Count the frequency of each answer
        for (int x : answers) {
            ++frequency[x];
        }

        int totalRabbits = 0;

        for (const auto& [groupSize, count] : frequency) {
            // groupSize: a rabbit says there are groupSize others like it
            // So total group size is groupSize + 1
            int fullGroupSize = groupSize + 1;

            // If we have 'count' rabbits reporting the same answer,
            // we need ceil(count / fullGroupSize) groups to account for them.
            int numGroups = (count + fullGroupSize - 1) / fullGroupSize;

            // Each group contributes 'fullGroupSize' rabbits
            totalRabbits += numGroups * fullGroupSize;
        }

        return totalRabbits;
    }
};`.split("\n"),
    trace
};
