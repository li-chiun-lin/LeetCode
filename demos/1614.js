import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1614. Maximum Nesting Depth of the Parentheses";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1614 Nesting depth" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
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

function trace({ s }) {
    const show = playback(), chars = [...s], history = [];
    let depth = 0, peak = 0, pos = -1;
    const build = () => [
        ["Input", chars, chars.map((_, i) => i === pos ? "brass" : i < pos ? "teal" : "neutral")],
        ["Depth", chars.map((_, i) => history[i] ?? "-"), history.map(d => d === peak && d ? "emerald" : "neutral")],
        ["Open", Array(depth).fill("("), Array(depth).fill("teal")],
        ["Peak", [peak], ["emerald"]]
    ];
    for (const c of chars) {
        pos++;
        if (c === "(") peak = Math.max(peak, ++depth);
        else if (c === ")") depth--;
        if (depth < 0) throw Error("Unmatched closing parenthesis.");
        history.push(depth);
        show(c === "(" ? "OPEN" : c === ")" ? "CLOSE" : "SKIP", "After character " + (pos + 1) + ", depth = " + depth, build);
    }
    if (depth) throw Error("Missing closing parenthesis.");
    return show("COMPLETE", "Maximum depth = " + peak, build, peak);
}

export default {
    id: 1614, title, stageOnly: true,
    subtitle: "Track open parentheses and update the peak on each opening bracket.",
    fields: [
        {"key":"s","type":"text","label":"Expression","placeholder":"(1+(2*3)+((8)/4))+1"}
    ],
    presets: [
        {"name":"Nested","input":{"s":"(1+(2*3)+((8)/4))+1"}},
        {"name":"Adjacent","input":{"s":"(a)(b)"}},
        {"name":"Empty","input":{"s":""}}
    ],
    randomInput() {
        const d = 1 + roll(5);
        return { s: "(".repeat(d) + roll(10) + ")".repeat(d) + "+(2)" };
    },
    code: `class Solution {
public:
    int maxDepth(string s) {
        int dep = 0;
        int m = 0;

        for (int i = 0; i < s.size(); ++i)
        {
            if (s[i] == '(')
                m = max(m, ++ dep);
            else if (s[i] == ')')
                -- dep;
        }

        return m;
    }
};`.split("\n"),
    trace
};
