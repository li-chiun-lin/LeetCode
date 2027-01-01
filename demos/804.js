import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "804. Unique Morse Code Words";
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
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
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

const code = ".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..".split(" ");

function trace(input) {
    const words = JSON.parse(input.words);
    if (!Array.isArray(words) || !words.every(w => typeof w === "string" && /^[a-z]+$/.test(w)))
        throw Error("Use a JSON list of lowercase words.");
    const show = playback(), hit = new Set();
    let word = "", signal = "", i = -1;
    function rows() {
        const start = Math.max(0, i - 4);
        const letters = [...word.slice(start, start + 5)];
        const colors = letters.map((_, j) => j + start === i ? "brass" : j + start < i ? "teal" : "neutral");
        return [
            ["Letters", letters, colors],
            ["Morse", letters.map(c => code[c.charCodeAt(0) - 97]), colors],
            ["Signal", [signal], ["brass"]],
            ["Distinct", [hit.size], ["emerald"]]
        ];
    }
    for (word of words) {
        signal = "";
        for (i = 0; i < word.length; i++) {
            signal += code[word.charCodeAt(i) - 97];
            show("ENCODE", "Append the signal for " + word[i] + ".", rows);
        }
        i--;
        const before = hit.size;
        hit.add(signal);
        show(hit.size === before ? "DUPLICATE" : "INSERT", word + " · " +
            (hit.size === before ? "signal already present" : "new signal"), rows);
    }
    return show("COMPLETE", "Distinct transmissions · " + hit.size, rows, hit.size);
}

export default {
    id: 804, title, stageOnly: true,
    subtitle: "Join each letter’s signal and insert the complete transmission into a set.",
    fields: [
        { key: "words", type: "text", label: "Words (JSON)", placeholder: "[\"gin\",\"zen\",\"gig\",\"msg\"]" }
    ],
    presets: [
        { name: "Shared signals", input: {"words":"[\"gin\",\"zen\",\"gig\",\"msg\"]"} },
        { name: "Dots", input: {"words":"[\"e\",\"ee\",\"i\",\"s\"]"} },
        { name: "Single word", input: {"words":"[\"code\"]"} }
    ],
    randomInput() {
        const pool = ["gin", "zen", "gig", "msg", "tea", "eat"];
        return { words: JSON.stringify(Array.from({ length: 5 }, () => pool[roll(pool.length)])) };
    },
    code: `class Solution {
    string code[26] = {
        ".-","-...","-.-.","-..",".","..-.","--.","....","..",".---","-.-",".-..","--","-.","---",".--.","--.-",".-.","...","-","..-","...-",".--","-..-","-.--","--.."
    };
\x20\x20\x20\x20
public:
    int uniqueMorseRepresentations(vector<string>& words) {
        unordered_set<string> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (string w : words)
        {
            string co = "";
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (char c : w)
                co += code[c - 'a'];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            hit.insert(co);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return hit.size();
    }
};`.split("\n"),
    trace
};
