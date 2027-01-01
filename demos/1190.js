import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1190. Reverse Substrings Between Each Pair of Parentheses";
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
    const show = playback(), chars = [...s];
    function dfs(l, r, rev) {
        const stack = [];
        const build = focus => {
            const start = Math.max(0, focus-7), part = chars.slice(start, start+16);
            return [
                ["String", part, part.map((_,j) => start+j === focus ? "brass" :
                    start+j >= l && start+j <= r ? "teal" : "neutral")],
                ["Interval", [l, r]], ["Reverse", [rev], [rev ? "brass" : "neutral"]],
                ["Stack", stack.slice(-7)]
            ];
        };
        for (let i = l; i <= r; i++) {
            if (chars[i] === "(") {
                stack.push(i);
                show("PUSH", "Remember opening index " + i + ".", () => build(i));
            } else if (chars[i] === ")") {
                if (!stack.length) throw Error("Balance the parentheses.");
                show("DESCEND", "Visit the interior with the opposite flag.", () => build(i));
                dfs(stack.at(-1)+1, i-1, !rev);
                stack.pop();
            }
        }
        if (stack.length) throw Error("Balance the parentheses.");
        if (rev) {
            for (let i = l, j = r; i < j; i++, j--) [chars[i], chars[j]] = [chars[j], chars[i]];
            show("REVERSE", "Reverse the entire active interval.", () => build(l));
        }
    }
    dfs(0, chars.length-1, false);
    const left = chars.join("").replaceAll("(", "");
    show("ERASE", "Remove opening parentheses.", () => [["Remaining", [...left.slice(0,16)]]]);
    const result = left.replaceAll(")", "");
    return show("COMPLETE", "Remove closing parentheses.", () => [["Result", [result || "∅"], ["emerald"]]], result);
}

export default {
    id: 1190, title, stageOnly: true,
    subtitle: "Scan each interval with a local stack and toggle the reversal flag on descent.",
    fields: [
        { key: "s", type: "text", label: "Balanced expression", placeholder: "(abcd)" }
    ],
    presets: [
        { name: "One pair", input: { s: "(abcd)" } },
        { name: "Nested", input: { s: "(u(love)i)" } },
        { name: "Three levels", input: { s: "(ed(et(oc))el)" } },
        { name: "Neighbors", input: { s: "a(bc)(de)f" } }
    ],
    randomInput() {
        const word = () => Array.from({ length: 3 }, () => "abcdef"[roll(6)]).join("");
        return { s: word() + "(" + word() + "(" + word() + "))" };
    },
    code: `class Solution {
    void dfs(string &str, int s, int e, bool rev)
    {
        stack<int> sta;

        for (int i = s; i <= e; ++i)
        {
            if (str[i] == '(')
                sta.push(i);
            else if (str[i] == ')')
            {
                dfs(str, sta.top() + 1, i - 1, ! rev);
                sta.pop();
            }
        }

        if (rev)
            reverse(begin(str) + s, begin(str) + e + 1);
    }
public:
    string reverseParentheses(string s) {

        dfs(s, 0, s.size() - 1, false);

        s.erase(std::remove(s.begin(), s.end(), '('), s.end());
        s.erase(std::remove(s.begin(), s.end(), ')'), s.end());

        return s;
    }
};`.split("\n"),
    trace
};
