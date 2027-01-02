import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1408. String Matching in an Array";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ words }) {
    const show = playback(), found = new Set();
    let i = -1, j = -1, pos = -1;
    const build = () => [
        ["Words", words, words.map((_, k) => k === i ? "brass" : k === j ? "teal" : "neutral")],
        ["Needle", [...(words[i] || "")]],
        ["Search", [...(words[j] || "")], [...(words[j] || "")].map((_, k) =>
            pos >= 0 && k >= pos && k < pos + words[i].length ? "emerald" : "neutral")],
        ["Set", [...found].sort(), [...found].map(() => "emerald")]
    ];
    show("START", "Compare only different words.", build);
    for (i = 0; i < words.length; i++) {
        for (j = 0; j < words.length; j++) {
            if (words[i] === words[j]) continue;
            pos = words[j].indexOf(words[i]);
            if (pos >= 0) {
                found.add(words[i]);
                show("MATCH", "Found at index " + pos + ". Advance the needle.", build);
                break;
            }
            show("MISS", "Try the next word.", build);
        }
    }
    j = -1;
    return show("COMPLETE", found.size + " distinct matches in sorted order.", build, [...found].sort());
}

export default {
    id: 1408, title, stageOnly: true,
    subtitle: "Search each word inside the other words and collect unique matches in sorted order.",
    fields: [
        {"key":"words","type":"array","label":"Words separated by commas","placeholder":"mass,as,hero,superhero"}
    ],
    presets: [
        {"name":"Nested words","input":{"words":["mass","as","hero","superhero"]}},
        {"name":"Sorted output","input":{"words":["zz","ab","zzab"]}},
        {"name":"No match","input":{"words":["blue","green","bu"]}}
    ],
    randomInput() {
        const root = ["rain", "star", "moon"][roll(3)];
        return { words: [root, root.slice(1), root + "light", "light", "sky"] };
    },
    code: `class Solution {
public:
    vector<string> stringMatching(vector<string>& words) {
        set<string> result; // Use set to ensure unique elements

        for (const auto& outerWord : words) {
            for (const auto& innerWord : words) {
                // Skip if the words are identical
                if (outerWord == innerWord) {
                    continue;
                }

                // Check if \`outerWord\` is a substring of \`innerWord\`
                if (innerWord.find(outerWord) != string::npos) {
                    result.insert(outerWord); // Add to the set
                    break; // No need to check further for this \`outerWord\`
                }
            }
        }

        // Convert set to vector for the return type
        return vector<string>(result.begin(), result.end());
    }
};`.split("\n"),
    trace
};
