import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1578. Minimum Time to Make Rope Colorful";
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
        const snapshot = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ colors, neededTime }) {
    const show = playback();
    if (!colors.length || colors.length !== neededTime.length ||
        !neededTime.every(x => Number.isInteger(x) && x > 0)) throw Error("Enter one positive time per balloon.");
    const removed = new Set();
    let last = 0, cost = 0, i = 0;
    function rows() {
        const tones = neededTime.map((_, j) => removed.has(j) ? "crimson" :
            j === last ? "brass" : j <= i ? "emerald" : "neutral");
        return [
            ["Colors", [...colors], tones], ["Seconds", neededTime, tones],
            ["Kept", [...colors].filter((_, j) => j <= i && !removed.has(j))],
            ["Cost", [cost], ["emerald"]]
        ];
    }
    show("START", "Keep the first balloon.", rows);
    for (i = 1; i < colors.length; ++i) {
        if (colors[last] !== colors[i]) {
            last = i;
            show("NEW RUN", "Keep the first " + colors[i] + " in this run.", rows);
            continue;
        }
        const drop = neededTime[last] > neededTime[i] ? i : last;
        cost += neededTime[drop];
        removed.add(drop);
        if (drop === last) last = i;
        show("REMOVE", "Remove index " + drop + " for " + neededTime[drop] + " seconds.", rows);
    }
    last = -1;
    return show("COMPLETE", "Minimum time = " + cost + " seconds", rows, cost);
}

export default {
    id: 1578, title, stageOnly: true,
    subtitle: "Keep the most expensive balloon in each run and add the removal times of the others.",
    fields: [
        {"key":"colors","type":"text","label":"Balloon colors","placeholder":"aabbba"},
        {"key":"neededTime","type":"array","label":"Removal times","placeholder":"1,4,6,2,7,5"}
    ],
    presets: [
        {"name":"Two runs","input":{"colors":"aabbba","neededTime":[1,4,6,2,7,5]}},
        {"name":"Equal costs","input":{"colors":"aaa","neededTime":[3,3,3]}},
        {"name":"Alternating","input":{"colors":"aba","neededTime":[2,3,1]}},
        {"name":"Single","input":{"colors":"a","neededTime":[5]}}
    ],
    randomInput() {
        const length = 7;
        return { colors: Array.from({ length }, () => "abc"[roll(3)]).join(""),
            neededTime: Array.from({ length }, () => 1 + roll(9)) };
    },
    code: `class Solution {
public:
    int minCost(string colors, vector<int>& neededTime) {
        int ret = 0;
        int n = colors.size();

        char last_color = colors[0];
        int last_idx = 0;

        for (int i = 1; i < n; ++i)
        {
            // if we encounter two consecutive ballons with same color,
            if (last_color == colors[i])
            {
                // if remove the earlier one takes more time,
                if (neededTime[last_idx] > neededTime[i])
                {
                    // we remove the latter ballon,
                    ret += neededTime[i];
                }
                else
                {
                    // or otherwise we remove the earlier one,
                    ret += neededTime[last_idx];
                    // and set the latter one for next comparison.
                    last_idx = i;
                }
            }
            else
            {
                // ballon with different color? good, keep it.
                last_color = colors[i];
                last_idx = i;
            }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
