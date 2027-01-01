import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "739. Daily Temperatures";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                function row(y, values, tone, h = 36) {
                    const pitch = Math.min(106, (width - 52) / values.length);
                    values.forEach((v, i) => pill(mid + (i - (values.length - 1) / 2) * pitch,
                        y, pitch - 4, v, tone(i), h));
                }
                draw({ mid, pill, row }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ mid, pill, row }, { start, temps, waits, stack, day, popped }) {
    pill(mid, 100, 260, "Days " + start + "–" + (start + temps.length - 1), "indigo");
    row(150, temps, i => i + start === day ? "brass" : i + start === popped ? "teal" : "neutral");
    pill(mid, 199, 170, "Days to wait", "teal");
    row(245, waits, i => waits[i] ? "emerald" : "neutral");
    pill(mid, 311, 348, "Stack → " + (stack.join("  ") || "empty"), "brass");
}

function trace({ temperatures: t }) {
    const { show, finish } = playback();
    const stack = [], answer = Array(t.length).fill(0);
    function frame(day, popped = -1) {
        return () => {
            const start = Math.max(0, day - 7);
            return { start, day, popped, temps: t.slice(start, start + 8),
                waits: answer.slice(start, start + 8), stack: stack.slice(-7) };
        };
    }
    for (let i = 0; i < t.length; ++i) {
        while (stack.length && t[i] > t[stack.at(-1)]) {
            const j = stack.pop();
            answer[j] = i - j;
            show("POP", "Day " + j + " waits " + (i - j) + " days for " + t[i] + "°.", frame(i, j));
        }
        stack.push(i);
        show("PUSH", "Day " + i + " joins the waiting stack.", frame(i));
    }
    return finish(answer, "Unresolved days keep a wait of zero.", frame(-1));
}

export default {
    id: 739, title, stageOnly: true,
    subtitle: "Keep unresolved days on a stack until a strictly warmer day arrives.",
    fields: [
        {"key":"temperatures","type":"array","label":"Daily temperatures","placeholder":"73,74,75,71,69,72,76,73"}
    ],
    presets: [
        {"name":"Changing forecast","input":{"temperatures":[73,74,75,71,69,72,76,73]}},
        {"name":"Equal days","input":{"temperatures":[70,70,71]}},
        {"name":"Cooling","input":{"temperatures":[95,89,80,60]}}
    ],
    randomInput() {
        return { temperatures: Array.from({ length: 8 }, () => 60 + roll(26)) };
    },
    code: `class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& t) {
        int n = t.size();
        stack<int> sta;
        vector<int> ret(n);

        for (int i = 0; i < n; ++i)
        {
            while (sta.size() && t[i] > t[sta.top()])
            {
                ret[sta.top()] = i - sta.top();
                sta.pop();
            }

            sta.push(i);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
