import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1455. Check If a Word Occurs As a Prefix of Any Word in a Sentence";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ sentence, searchWord }) {
    const show = playback("Prefix scan"), words = sentence.split(" ");
    let word = 1, pos = 0, matched = true;
    const full = () => matched && pos === searchWord.length;
    const build = () => [
        ["Words", words.slice(Math.max(0, word - 3), word + 2),
            words.map((_, i) => i === word - 1 ? "brass" : "neutral").slice(Math.max(0, word - 3), word + 2)],
        ["Word " + word, [...words[word - 1]], [...words[word - 1]].map((_, i) =>
            i >= pos ? "neutral" : !matched && i === pos - 1 ? "crimson" : "teal")],
        ["Prefix", [...searchWord], [...searchWord].map((_, i) => i < pos ? "indigo" : "neutral")],
        ["Checked", [pos, matched ? "still matches" : "mismatch"], ["brass", matched ? "teal" : "crimson"]]
    ];
    for (const c of sentence) {
        if (c === " ") {
            if (full()) return show("FOUND", "First matching word is #" + word, build, word);
            word++;
            pos = 0;
            matched = true;
            show("RESET", "Start word #" + word, build);
        } else if (matched && pos < searchWord.length) {
            matched = c === searchWord[pos++];
            show(matched ? "MATCH" : "SKIP", matched ? "Matched letter " + pos : "Skip the rest of this word.", build);
        }
    }
    return show("COMPLETE", full() ? "Last word matches at #" + word : "No matching prefix. Return −1.", build, full() ? word : -1);
}

export default {
    id: 1455, title, stageOnly: true,
    subtitle: "Compare leading letters and check for a full match at each word boundary.",
    fields: [
        {"key":"sentence","type":"text","label":"Sentence","placeholder":"i love eating burger"},
        {"key":"searchWord","type":"text","label":"Prefix","placeholder":"burg"}
    ],
    presets: [
        {"name":"First match","input":{"sentence":"i love eating burger","searchWord":"burg"}},
        {"name":"Two matches","input":{"sentence":"a blue bloom","searchWord":"bl"}},
        {"name":"Inside a word","input":{"sentence":"hello world","searchWord":"ell"}}
    ],
    randomInput() {
        const words = ["rain", "sun", "sand", "sea", "sky"];
        return { sentence: Array.from({ length: 4 }, () => words[roll(5)]).join(" "), searchWord: words[roll(5)].slice(0, 2) };
    },
    code: `class Solution {
public:
    int isPrefixOfWord(string sentence, string searchWord) {
        bool isPrefixMatched = true; // Tracks if the prefix matches the searchWord
        int charIndex = 0;           // Tracks position in searchWord
        int wordIndex = 1;           // Tracks the word index in the sentence

        // Loop through the sentence to process each character
        for (int i = 0; i < sentence.size(); ++i) {
            if (sentence[i] == ' ') {
                // If we matched the full searchWord as a prefix, return the current wordIndex
                if (isPrefixMatched && charIndex == searchWord.size()) {
                    return wordIndex;
                }
                // Move to the next word
                ++wordIndex;
                charIndex = 0; // Reset charIndex for the next word
                isPrefixMatched = true; // Reset the prefix match flag
            }
            else if (isPrefixMatched && charIndex < searchWord.size()) {
                // Check if the current character matches the searchWord character
                isPrefixMatched = sentence[i] == searchWord[charIndex];
                ++charIndex; // Move to the next character in searchWord
            }
        }

        // Final check for the last word in the sentence
        return (isPrefixMatched && charIndex == searchWord.size()) ? wordIndex : -1;
    }
};`.split("\n"),
    trace
};
