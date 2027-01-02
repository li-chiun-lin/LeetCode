import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1576. Replace All question marks to Avoid Consecutive Repeating Characters";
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
        const snapshot = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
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
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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
    const show = playback();
    if (!/^[a-z?]{2,}$/.test(s) || /([a-z])\1/.test(s)) throw Error("Use at least two characters without repeated adjacent letters.");
    const a = [...s];
    let i = 0, tried = [];
    const rows = () => [
        ["Input", [...s]], ["Current", a, a.map((c, j) => j === i ? "brass" :
            i < a.length && Math.abs(i - j) === 1 ? "teal" : c !== s[j] ? "emerald" : "neutral")],
        ["Tried", tried, tried.map(c => c === a[i] ? "emerald" : "crimson")]
    ];
    for (; i < a.length; ++i) {
        tried = [];
        if (a[i] !== "?") {
            show("KEEP", "Keep the given letter at index " + i + ".", rows);
            continue;
        }
        for (const c of "abcdefghijklmnopqrstuvwxyz") {
            tried.push(c);
            if (c === a[i - 1] || c === a[i + 1]) {
                show("SKIP", c + " matches a neighbor.", rows);
                continue;
            }
            a[i] = c;
            show("REPLACE", "Choose " + c + " at index " + i + ".", rows);
            break;
        }
    }
    tried = [];
    return show("COMPLETE", "Result = " + a.join(""), rows, a.join(""));
}

export default {
    id: 1576, title, stageOnly: true,
    subtitle: "Try letters in alphabetical order and skip any that match a neighbor.",
    fields: [
        {"key":"s","type":"text","label":"Letters and question marks","placeholder":"?a?b?"}
    ],
    presets: [
        {"name":"Both ends","input":{"s":"?a?b?"}},
        {"name":"All unknown","input":{"s":"??????"}},
        {"name":"Two letters","input":{"s":"a?"}},
        {"name":"No changes","input":{"s":"abc"}}
    ],
    randomInput() {
        const s = [];
        for (let i = 0; i < 7; ++i) {
            const c = "abc??"[roll(5)];
            s.push(c === s[i - 1] ? "?" : c);
        }
        return { s: s.join("") };
    },
    code: `class Solution {
public:
    string modifyString(string s) {
        int n = s.size();
        int n1 = n - 1;

        if (s[0] == '?')
        {
            for (char i = 'a'; i <= 'z'; ++i)
            {
                if (i == s[1])
                    continue;

                s[0] = i;
                break;
            }
        }

        for (int i = 1; i < n1; ++i)
        {
            if (s[i] == '?')
            {
                for (char c = 'a'; c <= 'z'; ++c)
                {
                    if (c == s[i - 1] || c == s[i + 1])
                        continue;

                    s[i] = c;
                    break;
                }
            }
        }

        if (s[n1] == '?')
        {
            for (char c = 'a'; c <= 'z'; ++c)
            {
                if (c == s[n1 - 1])
                    continue;

                s[n1] = c;
                break;
            }
        }

        return s;
    }
};`.split("\n"),
    trace
};
