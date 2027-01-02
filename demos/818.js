import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "818. Race Car";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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

function trace({ target }) {
    if (!Number.isInteger(target) || target < 0 || target > 10000) throw Error("Choose a target from 0 to 10000.");
    const show = playback("Breadth-first search");
    const queue = [[0, 1, ""]];
    for (let head = 0; head < queue.length; head++) {
        const [pos, speed, path] = queue[head];
        const build = () => [
            ["Target", [target], "emerald"],
            ["Route", [...path], [...path].map(c => c === "A" ? "teal" : "brass")],
            ["Car", ["x = " + pos, "v = " + speed], "indigo"],
            ["Next x,v", queue.slice(head + 1, head + 5).map(([x, v]) => x + "," + v)]
        ];
        if (pos === target) return show("ARRIVED", path.length + " instructions reach " + target, build, path.length);
        if (Math.abs(pos) > 2 * target) {
            show("PRUNE", "Outside the search bound of ±" + 2 * target, build);
            continue;
        }
        const next = pos + speed;
        queue.push([next, speed * 2, path + "A"]);
        const reverse = speed > 0 ? next > target : next < target;
        if (reverse) queue.push([pos, speed > 0 ? -1 : 1, path + "R"]);
        show(reverse ? "BRANCH" : "ACCELERATE", "Queue A to " + next + (reverse ? " and R at " + pos : ""), build);
    }
    return show("EMPTY", "No route found.", () => [], -1);
}

export default {
    id: 818, title, stageOnly: true,
    subtitle: "Explore instructions in order of length. Reverse only when the next move would pass the target.",
    fields: [
        {"key":"target","type":"number","label":"Target","placeholder":"6"}
    ],
    presets: [
        {"name":"Overshoot","input":{"target":6}},
        {"name":"Straight run","input":{"target":7}},
        {"name":"Double reverse","input":{"target":4}}
    ],
    randomInput() {
        return { target: 1 + roll(15) };
    },
    code: `class Solution {
public:
    int racecar(int target) {
        queue<tuple<int, int, int>> que;
        que.push({0, 0, 1});

        while (size(que))
        {
            auto [step, pos, speed] = que.front();
            que.pop();

            if (pos == target)
                return step;

            if (abs(pos) > target * 2)
                continue;

            que.push({step + 1, pos + speed, speed * 2});

            if (pos + speed > target && speed > 0)
                que.push({step + 1, pos, -1});
            else if (pos + speed < target && speed < 0)
                que.push({step + 1, pos, 1});
        }

        return -1;
    }
};`.split("\n"),
    trace
};
