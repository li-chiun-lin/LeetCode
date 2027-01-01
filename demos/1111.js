import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1111. Maximum Nesting Depth of Two Valid Parentheses Strings";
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

export function trace({ seq }) {
    const show = playback(), stack = [], ret = Array(seq.length).fill(null);
    let i = 0, match = -1;
    const rows = () => {
        const start = Math.max(0, Math.min(i - 6, seq.length - 12));
        const chars = [...seq.slice(start, start + 12)], bits = ret.slice(start, start + 12);
        return [
            ["Sequence", chars, chars.map((_, j) => [i, match].includes(start + j) ? "brass" : "neutral")],
            ["Group", bits.map(v => v ?? "·"), bits.map(v => v === null ? "neutral" : v ? "teal" : "indigo")],
            ["Open at", stack.slice(-8)]
        ];
    };
    for (; i < seq.length; ++i) {
        match = -1;
        if (seq[i] === "(") {
            stack.push(i);
            show("OPEN", "Push index " + i + " · depth " + stack.length, rows);
        } else {
            if (seq[i] !== ")" || !stack.length) throw Error("Enter balanced parentheses.");
            match = stack.at(-1);
            ret[match] = ret[i] = stack.length % 2;
            stack.pop();
            show("PAIR", "Pair " + match + " and " + i + " · depth " + (stack.length + 1) + " → group " + ret[i], rows);
        }
    }
    if (stack.length) throw Error("Missing closing parenthesis.");
    match = -1;
    return show("COMPLETE", "Even depth → 0 · odd depth → 1", rows, ret);
}

export default {
    id: 1111, title, stageOnly: true,
    subtitle: "Match indices with a stack. Assign both ends using depth parity before popping.",
    fields: [
        {"key":"seq","type":"text","label":"Balanced parentheses","placeholder":"(()())"}
    ],
    presets: [
        {"name":"Two branches","input":{"seq":"(()())"}},
        {"name":"Deep nest","input":{"seq":"(((())))"}},
        {"name":"Adjacent","input":{"seq":"()()(())"}}
    ],
    randomInput() {
        let seq = "";
        for (let i = 0; i < 5; ++i) seq = roll(2) ? "(" + seq + ")" : seq + "()";
        return { seq };
    },
    code: `class Solution {
public:
    vector<int> maxDepthAfterSplit(string seq) {
        int n = seq.size();
        stack<int> sta;
        vector<int> ret(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            if (seq[i] == '(')
            {
                sta.push(i);
            }
            else
            {
                ret[sta.top()] = sta.size() % 2;
                ret[i] = sta.size() % 2;
                sta.pop();
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
