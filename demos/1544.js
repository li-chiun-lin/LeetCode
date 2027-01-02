import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1544. Make The String Great";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ s }) {
    const show = playback();
    if (/[^a-zA-Z]/.test(s)) throw Error("Use English letters.");
    const stack = [], ret = [];
    let index = -1;
    const build = () => [
        ["Input", [...s], [...s].map((_, i) => i === index ? "brass" : "neutral")],
        ["Stack", stack, stack.map((_, i) => i === stack.length - 1 ? "teal" : "neutral")],
        ["Output", ret, ret.map(() => "emerald")]
    ];
    for (const c of s) {
        index++;
        if (stack.length && Math.abs(c.charCodeAt(0) - stack.at(-1).charCodeAt(0)) === 32) {
            show("CANCEL", stack.pop() + " and " + c + " differ by 32. Remove both.", build);
        } else {
            stack.push(c);
            show("PUSH", "Keep " + c + " on top of the stack.", build);
        }
    }
    index = -1;
    while (stack.length) {
        ret.push(stack.pop());
        show("POP", "Read the stack from top to bottom.", build);
    }
    ret.reverse();
    return show("REVERSE", ret.length ? "Reverse to restore the original order." : "All pairs cancel. Return an empty string.", build, ret.join(""));
}

export default {
    id: 1544, title, stageOnly: true,
    subtitle: "Cancel opposite cases at the stack top, then reverse the popped letters.",
    fields: [
        {"key":"s","type":"text","label":"English letters","placeholder":"leEeetcode"}
    ],
    presets: [
        {"name":"One pair","input":{"s":"leEeetcode"}},
        {"name":"Cascade","input":{"s":"abBAcC"}},
        {"name":"Same case","input":{"s":"aa"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 9 }, () => "aAbBcC"[roll(6)]).join("") };
    },
    code: `class Solution {
public:
    string makeGood(string s) {
        int diff = abs('a' - 'A');
        string ret = "";
        stack<char> sta;

        for (int i = 0; i < s.size(); ++i)
        {
            if (sta.size() && abs(s[i] - sta.top()) == diff)
                sta.pop();
            else
                sta.push(s[i]);
        }

        while(sta.size())
        {
            ret += sta.top();
            sta.pop();
        }

        reverse(begin(ret), end(ret));

        return ret;
    }
};`.split("\n"),
    trace
};
