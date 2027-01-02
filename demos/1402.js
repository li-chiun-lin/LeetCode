import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1402. Reducing Dishes";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ satisfaction }) {
    const show = playback(), dishes = [...satisfaction].sort((a, b) => b - a);
    let acc = 0, sum = 0, best = 0, count = 0, end = 0;
    const build = () => [
        ["Sorted", dishes, dishes.map((_, i) => i === end - 1 ? "brass" : i < end ? "teal" : "neutral")],
        ["Cook", dishes.slice(0, end).reverse()],
        ["Gain", [acc], [acc < 0 ? "crimson" : "teal"]],
        ["Score", [sum]],
        ["Best", [best, count + " dishes"], ["emerald", "emerald"]]
    ];
    show("SORT", "Start with an empty menu worth zero.", build);
    for (const x of dishes) {
        end++;
        acc += x;
        sum += acc;
        if (sum > best) {
            best = sum;
            count = end;
        }
        show("PREPEND", "Cook " + x + " first. Score changes by " + acc + ".", build);
    }
    end = count;
    acc = dishes.slice(0, count).reduce((a, b) => a + b, 0);
    sum = best;
    return show("COMPLETE", "Maximum like-time score = " + best, build, best);
}

export default {
    id: 1402, title, stageOnly: true,
    subtitle: "Try every descending prefix and track the best cooking score.",
    fields: [
        {"key":"satisfaction","type":"array","label":"Satisfaction","placeholder":"-1,-8,0,5,-9"}
    ],
    presets: [
        {"name":"Mixed dishes","input":{"satisfaction":[-1,-8,0,5,-9]}},
        {"name":"Discard all","input":{"satisfaction":[-1,-4,-5]}},
        {"name":"Cook all","input":{"satisfaction":[4,3,2]}}
    ],
    randomInput() {
        return { satisfaction: Array.from({ length: 7 }, () => roll(17) - 9) };
    },
    code: `class Solution {
public:
    int maxSatisfaction(vector<int>& satisfaction) {
        sort(begin(satisfaction), end(satisfaction), greater<int>());

        int acc = 0;
        int sum = 0;
        int ret = 0;

        for (int x : satisfaction)
        {
            acc += x;
            sum += acc;
            ret = max(ret, sum);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
