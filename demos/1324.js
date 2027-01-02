import { createAtelierCanvas, drawAtelierHeader, drawPill, drawCard, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1324. Print Words Vertically";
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
                const { rows } = state;
                const cols = Math.max(1, ...rows.map(([, cells]) => cells.length));
                const pitch = Math.min(76, (width - 112) / cols);
                const height = 156 + rows.length * 50;
                const svg = createAtelierCanvas(width, height, note);
                drawCard(svg, 12, 64, width - 24, height - 134);
                const left = (width - pitch * cols + 76) / 2;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 75 + r * 50 + 22;
                    drawPill(svg, left - 40, y, 70, 28, label, TONES.indigo);
                    cells.forEach((value, c) => {
                        const x = left + pitch * (c + 0.5);
                        drawPill(svg, x, y, pitch - 3, Math.min(38, pitch), value,
                            { ...(TONES[colors[c]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 18 });
                    });
                });
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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
    const words = s.match(/\S+/g) ?? [];
    if (!words.length) throw Error("Enter at least one word.");
    const show = playback(), len = Math.max(...words.map(w => w.length));
    const rows = Array.from({ length: len }, () => Array(words.length).fill(" "));
    function build(i, j) {
        const x = Math.max(0, Math.min(i - 3, words.length - 8));
        const y = Math.max(0, Math.min(j - 4, len - 9));
        return { caption: "Columns " + (x + 1) + "–" + Math.min(x + 8, words.length),
            rows: rows.slice(y, y + 9).map((row, k) => {
                const cells = row.slice(x, x + 8);
                return ["Row " + (y + k), cells.map(v => v === " " ? "·" : v),
                    cells.map((v, h) => y + k === j && (i < 0 || x + h === i) ? "brass"
                        : v === " " ? "neutral" : "teal")];
            }) };
    }
    for (let i = 0; i < words.length; i++) {
        for (let j = 0; j < words[i].length; j++) {
            rows[j][i] = words[i][j];
            show("WRITE", "Place " + words[i][j] + " in column " + (i + 1) + ". Dots mark spaces.", () => build(i, j));
        }
    }
    rows.forEach((row, j) => {
        while (row.at(-1) === " ") row.pop();
        show("TRIM", "Remove trailing spaces from row " + j + ".", () => build(-1, j));
    });
    return show("COMPLETE", len + " rows · dots represent retained spaces.", () => build(-1, -1), rows.map(row => row.join("")));
}

export default {
    id: 1324, title, stageOnly: true,
    subtitle: "Fill one column per word and trim spaces only from row ends.",
    fields: [
        {"key":"s","type":"text","label":"Words separated by spaces","placeholder":"HOW ARE YOU"}
    ],
    presets: [
        {"name":"Even columns","input":{"s":"HOW ARE YOU"}},
        {"name":"Interior gaps","input":{"s":"TO BE OR NOT TO BE"}},
        {"name":"Short ending","input":{"s":"CONTEST IS COMING"}}
    ],
    randomInput() {
        const words = ["A", "RED", "FOX", "IN", "THE", "WOODS"];
        return { s: Array.from({ length: 4 }, () => words[roll(words.length)]).join(" ") };
    },
    code: `class Solution {
public:
    vector<string> printVertically(string s) {
        stringstream ss(s);
        string tok;
        vector<string> word;
        size_t len = 0;

        while (ss >> tok)
        {
            word.push_back(tok);
            len = max(len, tok.size());
        }

        vector<string> ret(len, string(word.size(), ' '));

        for (int i = 0; i < word.size(); ++i)
            for (int j = 0; j < word[i].size(); ++j)
                ret[j][i] = word[i][j];

        for (string& s : ret)
            while (s.size() && s.back() == ' ')
                s.pop_back();

        return ret;
    }
};`.split("\n"),
    trace
};
