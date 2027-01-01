import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "754. Reach a Number";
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
                const height = 156 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 138);
                const left = width === 420 ? 120 : 180;
                rows.forEach(([label, values, colors = [], size = 160], r) => {
                    const y = 100 + r * 54;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const cells = values.length ? values : ["∅"];
                    const pitch = Math.min(size, (width - left - 24) / cells.length);
                    cells.forEach((value, i) => {
                        const x = (left + width - 24) / 2 + (i + 0.5 - cells.length / 2) * pitch;
                        drawPill(svg, x, y, pitch - 4, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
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

function trace({ target }) {
    if (!Number.isInteger(target) || Math.abs(target) > 1e9) throw Error("Use an integer within ±10⁹.");
    const goal = Math.abs(target), show = playback();
    let step = 0, sum = 0;
    const build = () => [
        ["|target|", [goal], ["indigo"]],
        ["Move", [step], ["brass"]],
        ["Sum", [sum - step, "+" + step, sum], ["neutral", "brass", "teal"]],
        ["Excess", [sum - goal, sum < goal ? "short" : (sum - goal) % 2 ? "odd" : "even"],
            ["brass", sum < goal || (sum - goal) % 2 ? "crimson" : "emerald"]]
    ];
    show("DISTANCE", "Measure the distance from zero in either direction.", build);
    while (sum < goal || (sum - goal) % 2) {
        sum += ++step;
        show("ADVANCE", sum < goal ? "Still short of the target." : (sum - goal) % 2 ?
            "An odd excess cannot be removed by reversing moves." : "The excess can be removed in pairs.", build);
    }
    return show("COMPLETE", step + " moves · reverse a total length of " + (sum - goal) / 2 + ".", build, step);
}

export default {
    id: 754, title, stageOnly: true,
    subtitle: "Reversing a move changes the sum by twice its length. Stop at the first nonnegative even excess.",
    fields: [
        {"key":"target","type":"number","label":"Target","placeholder":"2"}
    ],
    presets: [
        {"name":"Odd excess","input":{"target":2}},
        {"name":"Exact hit","input":{"target":6}},
        {"name":"Mirror left","input":{"target":-12}}
    ],
    randomInput() {
        return { target: (roll(2) ? 1 : -1) * (1 + roll(50)) };
    },
    code: `class Solution {
public:
    int reachNumber(int target) {
        target = abs(target);
        int step = 0;
        int sum = 0;

        while (sum < target || (sum - target) % 2)
            sum += ++ step;

        return step;
    }
};`.split("\n"),
    trace
};
