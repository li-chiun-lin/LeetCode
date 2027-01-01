import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "824. Goat Latin";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values.slice() : ["∅"];
            if (cells.length === 1 && String(cells[0]).length > 48) {
                const text = String(cells[0]);
                cells[0] = text.slice(0, 22) + "…" + text.slice(-22);
            }
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function trace({ sentence }) {
    const show = playback(), words = sentence.match(/\S+/g) ?? [];
    let ret = "", idx = 1, stem = "", suffix = "";
    const rows = () => [
        ["Word " + idx, [words[idx - 1]], ["brass"]],
        ["Stem", [stem], ["teal"]], ["Suffix", ["ma", suffix], ["indigo", "brass"]],
        ["Output", [ret.trimEnd() || "∅"], ["emerald"]]
    ];
    for (const word of words) {
        const vowel = /^[aeiou]/i.test(word);
        stem = vowel ? word : word.slice(1) + word[0];
        suffix = "a".repeat(idx);
        show(vowel ? "VOWEL" : "CONSONANT", vowel ? "Keep the word intact." :
            "Move " + word[0] + " to the end.", rows);
        ret += stem + "ma" + suffix + " ";
        show("APPEND", "Attach ma and " + idx + " × a.", rows);
        idx++;
    }
    ret = ret.trimEnd();
    return show("COMPLETE", "Remove the trailing space.", () => [
        ["Input", [sentence]], ["Output", [ret], ["emerald"]]
    ], ret);
}

export default {
    id: 824, title, stageOnly: true,
    subtitle: "Move the initial consonant, append ma, then add one a per word position.",
    fields: [
        {"key":"sentence","type":"text","label":"Sentence","placeholder":"I speak Goat Latin"}
    ],
    presets: [
        {"name":"Mixed initials","input":{"sentence":"I speak Goat Latin"}},
        {"name":"Vowels","input":{"sentence":"An owl Eats"}},
        {"name":"Single letters","input":{"sentence":"a B c"}}
    ],
    randomInput() {
        const words = ["I", "run", "over", "blue", "ice", "and", "snow"];
        return { sentence: Array.from({ length: 4 }, () => words[roll(words.length)]).join(" ") };
    },
    code: `class Solution {
public:
    string toGoatLatin(string sentence) {
        string ret = "";
        stringstream ss(sentence);
        string tok = "";
        int idx = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ss >> tok)
        {
            if (! (tok[0] == 'a' || tok[0] == 'e' ||\x20
                   tok[0] == 'i' || tok[0] == 'o' || tok[0] == 'u' ||
                   tok[0] == 'A' || tok[0] == 'E' ||\x20
                   tok[0] == 'I' || tok[0] == 'O' || tok[0] == 'U'))
                tok = tok.substr(1) + tok[0];
\x20\x20\x20\x20\x20\x20\x20\x20
            ret += tok + "ma" + string(idx, 'a') + " ";
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ idx;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ret.back() == ' ')
            ret.pop_back();
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
