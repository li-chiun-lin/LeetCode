import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1021. Remove Outermost Parentheses";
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
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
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

function trace({ s }) {
    const show = playback(), stack = [];
    let depth = 0, output = "", token = "", i = 0;
    const build = () => {
        const start = Math.max(0, i - 9);
        const chars = [...s.slice(start, start + 14)];
        return { rows: [
            ["Input", chars, chars.map((_, k) => start + k === i ? "brass" : start + k < i ? "teal" : "neutral")],
            ["Depth", [depth], ["brass"]],
            ["Stack", stack.slice(-14)],
            ["Interior", [token.slice(-28) || "∅"], ["teal"]],
            ["Output", [output.length > 30 ? "…" + output.slice(-29) : output || "∅"], ["emerald"]]
        ] };
    };
    for (; i < s.length; i++) {
        token = "";
        if (s[i] === "(") {
            stack.push("(");
            depth++;
            show("OPEN", "Push the opening parenthesis.", build);
        } else if (s[i] !== ")" || !depth) {
            throw Error("Enter balanced parentheses.");
        } else if (--depth) {
            stack.push(")");
            show("CLOSE", "Keep this closing parenthesis inside the primitive.", build);
        } else {
            const popped = [];
            while (stack.length > 1) popped.push(stack.pop());
            stack.pop();
            token = popped.reverse().join("");
            output += token;
            show("UNWRAP", "Discard the outer pair and reverse the popped interior.", build);
        }
    }
    if (depth) throw Error("Enter balanced parentheses.");
    return show("COMPLETE", output.length + " characters remain.", build, output);
}

export default {
    id: 1021, title, stageOnly: true,
    subtitle: "Keep a primitive on the stack until its depth returns to zero.",
    fields: [
        {"key":"s","type":"text","label":"Valid parentheses","placeholder":"(()())(())"}
    ],
    presets: [
        {"name":"Two primitives","input":{"s":"(()())(())"}},
        {"name":"Empty interiors","input":{"s":"()()"}},
        {"name":"Nested","input":{"s":"((())())"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 2 + roll(3) }, () => "(" + "()".repeat(roll(4)) + ")").join("") };
    },
    code: `class Solution {
public:
    string removeOuterParentheses(string s) {
        stack<char> sta;
        string ret = "";
        int cnt = 0;

        for (char c : s)
        {
            if (c == '(')
            {
                sta.push(c);
                ++ cnt;
            }
            else
            {
                if (-- cnt)
                {
                    sta.push(c);
                }
                else
                {
                    string tok = "";
                    while (sta.size() > 1)
                    {
                        tok += sta.top();
                        sta.pop();
                    }

                    sta.pop();
                    reverse(tok.begin(), tok.end());
                    ret += tok;
                }
            }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
