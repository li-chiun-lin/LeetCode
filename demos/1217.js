import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES, drawCard } from "../site/atelier_svg.js";

const title = "1217. Minimum Cost to Move Chips to The Same Position";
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
                const height = 325;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function strip(width, pill, values, index, colors) {
    const count = Math.min(values.length, width === 420 ? 6 : 12);
    const start = Math.max(0, Math.min(index - Math.floor(count / 2), values.length - count));
    const pitch = Math.min(88, (width - 32) / count);
    for (let j = 0; j < count; j++) {
        const i = start + j;
        pill(width / 2 + (j - (count - 1) / 2) * pitch, 92, pitch - 5, values[i],
            i === index ? "brass" : colors(i));
    }
}


function plot(svg, width, pill, { position, index, counts }) {
    strip(width, pill, position, index, i => i > index ? "neutral" : position[i] % 2 ? "indigo" : "teal");
    counts.forEach((count, parity) => {
        const y = 158 + parity * 58;
        const tone = parity ? "indigo" : "teal";
        pill(82, y, 130, (parity ? "Odd " : "Even ") + count, tone);
        const span = width - 184;
        drawCard(svg, 162, y - 9, span, 18);
        if (count) drawCard(svg, 162, y - 9, span * count / position.length, 18,
            TONES[tone].border, 1, TONES[tone].border);
    });
}

function trace({ position }) {
    const show = playback(), counts = [0, 0];
    for (let index = 0; index < position.length; index++) {
        const parity = position[index] % 2;
        counts[parity]++;
        show("COUNT", position[index] + (parity ? " is odd." : " is even."), () => ({ position, index, counts }));
    }
    const cost = Math.min(...counts);
    return show("COMPLETE", "Move the smaller group · cost " + cost,
        () => ({ position, index: position.length, counts }), cost);
}

export default {
    id: 1217, title, stageOnly: true,
    subtitle: "Group chips by parity. Only a move between groups costs one.",
    fields: [
        {"key":"position","type":"array","label":"Chip positions","placeholder":"1,2,3"}
    ],
    presets: [
        {"name":"Mixed","input":{"position":[1,2,3]}},
        {"name":"Stacked","input":{"position":[2,2,2,3,3]}},
        {"name":"Free moves","input":{"position":[1,5,9]}}
    ],
    randomInput() {
        return { position: Array.from({ length: 4 + roll(8) }, () => 1 + roll(12)) };
    },
    code: `class Solution {
public:
    int minCostToMoveChips(vector<int>& position) {
        int cnt[2] = {0};

        for (int i = 0; i < position.size(); ++i)
            ++ cnt[position[i] % 2];

        return min(cnt[0], cnt[1]);
    }
};`.split("\n"),
    trace
};
