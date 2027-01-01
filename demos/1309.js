import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1309. Decrypt String from Alphabet to Integer Mapping";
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
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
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

export function trace({ s }) {
    if (!/^(?:[1-9]|(?:1[0-9]|2[0-6])#)+$/.test(s)) throw Error("Use 1–9 or 10#–26#.");
    const show = playback(), letters = [];
    let i = s.length - 1;
    while (i >= 0) {
        const end = i + 1, pair = s[i] === "#";
        i -= pair ? 3 : 1;
        const token = s.slice(i + 1, end);
        const letter = String.fromCharCode(pair ? 106 + Number(token.slice(0, 2)) - 10 : 97 + Number(token) - 1);
        letters.push(letter);
        show(pair ? "TWO DIGITS" : "ONE DIGIT", token + " maps to " + letter + ". Read leftward.", () => {
            const chars = [...s.slice(Math.max(0, end - 12), end)];
            return [
                ["Source", chars, chars.map((_, k) => k >= chars.length - token.length ? "brass" : "neutral")],
                ["Append", letters.slice(-12), letters.slice(-12).map(() => "teal")]
            ];
        });
    }
    const result = letters.reverse().join("");
    return show("REVERSE", "Reverse the letters to restore reading order.", () => [
        ["Encoded", [s]], ["Decoded", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1309, title, stageOnly: true,
    subtitle: "Read tokens from right to left, then reverse the collected letters.",
    fields: [
        {"key":"s","type":"text","label":"Encoded string","placeholder":"10#11#12"}
    ],
    presets: [
        {"name":"Mixed tokens","input":{"s":"10#11#12"}},
        {"name":"Last letter","input":{"s":"26#"}},
        {"name":"Single digits","input":{"s":"123456"}}
    ],
    randomInput() {
        return { s: Array.from({length: 6}, () => {
            const d = 1 + roll(26);
            return d < 10 ? String(d) : d + "#";
        }).join("") };
    },
    code: `class Solution {
public:
    string freqAlphabets(string s) {
        string ret = "";
        int n = s.size();
        int i = n - 1;

        while (i >= 0)
        {
            if (s[i] == '#')
            {
                ret += (s[i - 2] - '0') * 10 + s[i - 1] - '0' - 10 + 'j';
                i -= 3;
            }
            else
            {
                ret += s[i] - '0' - 1 + 'a';
                -- i;
            }
        }

        reverse(ret.begin(), ret.end());

        return ret;
    }
};`.split("\n"),
    trace
};
