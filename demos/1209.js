import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1209. Remove All Adjacent Duplicates in String II";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = [], size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22))]) => {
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

export function trace({ s, k }) {
    if (!Number.isInteger(k) || k < 2) throw Error("Choose an integer k of at least 2.");
    const show = playback(), stack = [];
    let ret = "", i = 0;
    function rows() {
        const runs = stack.slice(-8);
        return [
            ["Unread", [...s.slice(i, i + 10)], ["brass"]],
            ["Stack", runs.map(([c, count]) => c + "×" + count), runs.map((_, j) => j === runs.length - 1 ? "teal" : "neutral")],
            ["Remove at", [k], ["crimson"]],
            ["Buffer", [ret.length > 32 ? "…" + ret.slice(-32) : ret || "∅"], ["emerald"]]
        ];
    }
    for (const c of s) {
        i++;
        const top = stack.at(-1);
        if (!top || top[0] !== c) {
            stack.push([c, 1]);
            show("PUSH", "Begin a run of " + c, rows);
        } else if (++top[1] === k) {
            stack.pop();
            show("REMOVE", "Remove " + k + " adjacent copies of " + c, rows);
        } else show("INCREMENT", "Extend the run of " + c + " to " + top[1], rows);
    }
    while (stack.length) {
        const [c, count] = stack.pop();
        ret += c.repeat(count);
        show("UNWIND", "Append " + count + " × " + c + " from the stack.", rows);
    }
    ret = [...ret].reverse().join("");
    return show("COMPLETE", "Reverse the buffer · length " + ret.length, rows, ret);
}

export default {
    id: 1209, title, stageOnly: true,
    subtitle: "Count adjacent letters on a stack. Pop complete runs and reverse the reconstructed string.",
    fields: [
        {"key":"s","type":"text","label":"Letters","placeholder":"deeedbbcccbdaa"},
        {"key":"k","type":"number","label":"Run length","placeholder":"3"}
    ],
    presets: [
        {"name":"Cascade","input":{"s":"deeedbbcccbdaa","k":3}},
        {"name":"Empty result","input":{"s":"abba","k":2}},
        {"name":"No removals","input":{"s":"abcd","k":2}}
    ],
    randomInput() {
        return { s: Array.from({ length: 12 }, () => "abc"[roll(3)]).join(""), k: 2 + roll(3) };
    },
    code: `class Solution {
public:
    string removeDuplicates(string s, int k) {
        string ret = "";
        stack<pair<char, int>> sta;

        for (char c : s)
        {
            if (sta.empty() || c != sta.top().first)
                sta.push({c, 1});
            else if ((sta.top().second += 1) == k)
                    sta.pop();
        }

        while (sta.size())
        {
            ret += string(sta.top().second, sta.top().first);
            sta.pop();
        }

        reverse(ret.begin(), ret.end());

        return ret;
    }
};`.split("\n"),
    trace
};
