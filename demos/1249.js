import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1249. Minimum Remove to Make Valid Parentheses";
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
                const indexSize = Math.max(45, ...rows[0][1].map(v => String(v).length * 10 + 22));
                const bands = rows.map(([label, cells, tones = []], band) => {
                    const size = band < 3 ? indexSize : Math.max(45, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ s }) {
    if (!/^[a-z()]*$/.test(s)) throw Error("Use lowercase letters and parentheses.");
    const show = playback(), valid = Array(s.length).fill(false), stack = [];
    let output = "";
    function build(i, rebuilding = false) {
        const start = Math.max(0, Math.min(i - 5, s.length - 12));
        const chars = [...s.slice(start, start + 12)];
        const colors = chars.map((_, j) => {
            const p = start + j;
            return p === i ? "brass" : valid[p] ? "teal" : !rebuilding && p > i ? "neutral"
                : !rebuilding && stack.includes(p) ? "indigo" : "crimson";
        });
        return [
            ["Index", chars.map((_, j) => start + j), colors],
            ["Input", chars, colors],
            ["Valid", chars.map((_, j) => +valid[start + j]), colors],
            ["Stack", stack.slice(-6)],
            ["Output", [output.length > 22 ? "…" + output.slice(-21) : output || "∅"], ["emerald"]]
        ];
    }
    for (let i = 0; i < s.length; i++) {
        let note;
        if (s[i] === "(") {
            stack.push(i);
            note = "Save opening index " + i + ".";
        } else if (s[i] !== ")") {
            valid[i] = true;
            note = "Keep the letter at " + i + ".";
        } else if (stack.length) {
            const left = stack.pop();
            valid[left] = valid[i] = true;
            note = "Match indices " + left + " and " + i + ".";
        } else note = "Skip the unmatched closing parenthesis.";
        show("SCAN", note, () => build(i));
    }
    for (let i = 0; i < s.length; i++) {
        if (valid[i]) output += s[i];
        show("REBUILD", (valid[i] ? "Keep" : "Drop") + " position " + i + ".", () => build(i, true));
    }
    return show("COMPLETE", "Removed " + (s.length - output.length) + " parentheses.", () => build(s.length), output);
}

export default {
    id: 1249, title, stageOnly: true,
    subtitle: "Keep letters immediately and mark both parentheses when a pair closes.",
    fields: [
        {"key":"s","type":"text","label":"String","placeholder":"lee(t(c)o)de)"}
    ],
    presets: [
        {"name":"Extra close","input":{"s":"lee(t(c)o)de)"}},
        {"name":"Nested","input":{"s":"(a(b(c)d)"}},
        {"name":"No pairs","input":{"s":"))(("}}
    ],
    randomInput() {
        return { s: Array.from({ length: 12 }, () => "((ab))"[roll(6)]).join("") };
    },
    code: `class Solution {
public:
    string minRemoveToMakeValid(string s) {
        int n = s.size();
        vector<bool> valid(n);
        stack<int> sta;

        for (int i = 0; i < n; ++i)
        {
            if (s[i] == '(')
                sta.push(i);
            else if (s[i] == ')')
            {
                if (! sta.empty())
                {
                    // we find a pair of \`()\`
                    valid[i] = true;
                    valid[sta.top()] = true;
                    sta.pop();
                }
            }
            else // other char
                valid[i] = true;
        }

        string ret = "";

        for (int i = 0; i < n; ++i)
            if (valid[i])
                ret += s[i];

        return ret;
    }
};`.split("\n"),
    trace
};
