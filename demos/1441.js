import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1441. Build an Array With Stack Operations";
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

function trace({ target, n }) {
    if (!Number.isInteger(n) || target.some((v, i) => !Number.isInteger(v) || v <= (target[i - 1] ?? 0) || v > n))
        throw Error("Use increasing integers from 1 to n.");
    const show = playback(), stack = [], result = [];
    let top = 1, index = 0;
    function build() {
        return [
            ["Target", target, target.map((_, i) => i < index ? "emerald" : i === index ? "brass" : "neutral")],
            ["Read", [index === target.length ? top - 1 : top, "End " + n]],
            ["Stack", stack, stack.map((v, i) => v === target[i] ? "emerald" : "brass")],
            ["Actions", result, result.map(op => op === "Push" ? "teal" : "brass")]
        ];
    }
    for (; index < target.length; ++index) {
        while (target[index] > top) {
            result.push("Push");
            stack.push(top);
            show("PUSH", top + " is below the next target.", build);
            result.push("Pop");
            stack.pop();
            show("POP", "Discard " + top + ".", build);
            ++top;
        }
        result.push("Push");
        stack.push(top);
        show("PUSH", "Keep " + top + " in the stack.", build);
        ++top;
    }
    return show("COMPLETE", "Target reached in " + result.length + " operations.", build, result);
}

export default {
    id: 1441, title, stageOnly: true,
    subtitle: "Push each number in order and pop skipped values. Stop as soon as the target is complete.",
    fields: [
        {"key":"target","type":"array","label":"Increasing target","placeholder":"1,3"},
        {"key":"n","type":"number","label":"Stream end","placeholder":"3"}
    ],
    presets: [
        {"name":"Skip 2","input":{"target":[1,3],"n":3}},
        {"name":"Stop early","input":{"target":[1,2],"n":5}},
        {"name":"Leading skips","input":{"target":[3,5],"n":6}}
    ],
    randomInput() {
        const n = 5 + roll(4);
        const target = Array.from({ length: n }, (_, i) => i + 1).filter(() => roll(2));
        return { target: target.length ? target : [n], n };
    },
    code: `class Solution {
public:
    vector<string> buildArray(vector<int>& target, int n) {
        vector<string> ret;
        int top = 1;
        int idx = 0;

        for (int i = 0; i < target.size(); ++i)
        {
            while (target[i] > top)
            {
                ret.push_back("Push");
                ret.push_back("Pop");
                ++ top;
            }

            ret.push_back("Push");
            ++ top;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
