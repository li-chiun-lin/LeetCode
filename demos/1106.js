import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1106. Parsing A Boolean Expression";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(38, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

export function trace({ expression }) {
    const show = playback(), stack = [];
    let i = 0;
    const rows = () => {
        const start = Math.max(0, Math.min(i - 5, expression.length - 12));
        const chars = [...expression.slice(start, start + 12)];
        const tail = stack.slice(-12);
        return [
            ["Input", chars, chars.map((_, j) => start + j === i ? "brass" : "neutral")],
            ["Stack", tail, tail.map(v => v === "t" ? "teal" : v === "f" ? "crimson" : "indigo")]
        ];
    };
    for (; i < expression.length; ++i) {
        const c = expression[i];
        if (c === "," || c === "(") continue;
        if (c !== ")") {
            if (!"tf!&|".includes(c)) throw Error("Invalid expression token.");
            stack.push(c);
            show("PUSH", "Push " + c + " onto the right end.", rows);
            continue;
        }
        let t = 0, f = 0;
        while (stack.at(-1) === "t" || stack.at(-1) === "f") {
            if (stack.pop() === "t") ++t;
            else ++f;
        }
        const op = stack.pop();
        if (!["!", "&", "|"].includes(op) || !t && !f || op === "!" && t + f !== 1)
            throw Error("Check the operator and its operands.");
        const value = (op === "!" ? f : op === "&" ? f === 0 : t) ? "t" : "f";
        stack.push(value);
        show("REDUCE", op + " on " + t + " true and " + f + " false → " + value, rows);
    }
    if (stack.length !== 1 || !["t", "f"].includes(stack[0])) throw Error("Enter one complete expression.");
    const result = stack.at(-1) === "t";
    return show("COMPLETE", "Stack top evaluates to " + result + ".", rows, result);
}

export default {
    id: 1106, title, stageOnly: true,
    subtitle: "Push operators and literals. Each closing parenthesis reduces the top group to one truth value.",
    fields: [
        {"key":"expression","type":"text","label":"Boolean expression","placeholder":"|(&(t,f),!(f))"}
    ],
    presets: [
        {"name":"Nested OR","input":{"expression":"|(&(t,f),!(f))"}},
        {"name":"False operand","input":{"expression":"&(t,|(f,f))"}},
        {"name":"Negation","input":{"expression":"!(t)"}}
    ],
    randomInput() {
        const bit = () => roll(2) ? "t" : "f";
        return { expression: "|(&(" + bit() + "," + bit() + "),!(" + bit() + "))" };
    },
    code: `class Solution {
public:
    bool parseBoolExpr(string expression) {
        stack<char> sta;

        for (char c : expression)
        {
            if (c == ')')
            {
                int t = 0, f = 0;

                while(sta.top() == 't' || sta.top() == 'f')
                {
                    if (sta.top() == 't')
                        ++ t;
                    else if (sta.top() == 'f')
                        ++ f;

                    sta.pop();
                }

                auto op = sta.top();
                sta.pop();

                if (op == '!')
                {
                    sta.push(f ? 't' : 'f');
                }
                else if (op == '&')
                {
                    sta.push(f == 0 ? 't' : 'f');
                }
                else if (op == '|')
                {
                    sta.push(t ? 't' : 'f');
                }
            }
            else if (c != ',' && c != '(')
                sta.push(c);
        }

        return sta.top() == 't';
    }
};`.split("\n"),
    trace
};
