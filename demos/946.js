import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "946. Validate Stack Sequences";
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
                const left = width === 420 ? 110 : 168;
                const height = 154 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 99 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ pushed, popped }) {
    const show = playback(), stack = [], n = pushed.length;
    if (popped.length !== n) throw Error("Enter two sequences of equal length.");
    let i = 0, j = 0;
    const build = () => [
        ["Push →", pushed.slice(i, i + 6), ["brass"]],
        ["Need →", popped.slice(j, j + 6), ["teal"]],
        ["Top →", stack.slice(-6).reverse(), ["indigo"]],
        ["Matched", [j + " / " + n], ["emerald"]]
    ];
    show("START", "The first cell shows the next value.", build);
    while (i < n && j < n) {
        if (pushed[i] === popped[j]) {
            i++;
            j++;
            show("DIRECT", "Push and immediately pop " + popped[j - 1] + ".", build);
        } else if (stack.length && stack.at(-1) === popped[j]) {
            const value = stack.pop();
            j++;
            show("POP", "Pop " + value + " from the stack.", build);
        } else {
            stack.push(pushed[i++]);
            show("PUSH", "Save " + stack.at(-1) + " for later.", build);
        }
    }
    while (j < n) {
        if (popped[j] !== stack.at(-1))
            return show("BLOCKED", "False · need " + popped[j] + " but top is " + stack.at(-1) + ".", build, false);
        const value = stack.pop();
        j++;
        show("DRAIN", "Pop " + value + " from the remaining stack.", build);
    }
    return show("COMPLETE", "Both sequences consumed · true", build, i === n && j === n);
}

export default {
    id: 946, title, stageOnly: true,
    subtitle: "Match the next push directly before checking the stack top.",
    fields: [
        {"key":"pushed","type":"array","label":"Push order","placeholder":"1,2,3,4,5"},
        {"key":"popped","type":"array","label":"Pop order","placeholder":"4,5,3,2,1"}
    ],
    presets: [
        {"name":"Valid","input":{"pushed":[1,2,3,4,5],"popped":[4,5,3,2,1]}},
        {"name":"Blocked","input":{"pushed":[1,2,3,4,5],"popped":[4,3,5,1,2]}},
        {"name":"Direct","input":{"pushed":[1,2,3],"popped":[1,2,3]}}
    ],
    randomInput() {
        const pushed = [1, 2, 3, 4, 5, 6], pool = [...pushed];
        return { pushed, popped: pushed.map(() => pool.splice(roll(pool.length), 1)[0]) };
    },
    code: `class Solution {
public:
    bool validateStackSequences(vector<int>& pushed, vector<int>& popped) {
        stack<int> sta;
        int n = pushed.size();
        int i = 0;
        int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < n && j < n)
        {
            if (pushed[i] == popped[j])
            {
                ++ j;
                ++ i;
            }
            else
            {
                if (sta.size() && popped[j] == sta.top())
                {
                    sta.pop();
                    ++ j;
                }
                else
                {
                    sta.push(pushed[i]);
                    ++ i;
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (j < n)
        {
            if (popped[j] != sta.top())
                return false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ j;
            sta.pop();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (i != n || j != n)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
    trace
};
