import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1078. Occurrences After Bigram";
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

export function trace({ text, first, second }) {
    const show = playback(), words = text.match(/\S+/g) ?? [], result = [];
    const output = () => [result.length > 6 ? "Last six" : "Matches", result.slice(-6), result.slice(-6).map(() => "emerald")];
    show("SPLIT", `Read ${words.length} words separated by whitespace.`, () => [
        ["Find", [first, second], ["brass", "brass"]], ["Words", words.slice(0, 10)]
    ]);
    for (let i = 0; i < words.length - 2; ++i) {
        const match = words[i] === first && words[i + 1] === second;
        if (match) result.push(words[i + 2]);
        show(match ? "COLLECT" : "SLIDE", match ? `Take the word at index ${i + 2}.` : `No matching pair at index ${i}.`, () => [
            ["Find", [first, second], ["brass", "brass"]],
            ["At " + i, words.slice(i, i + 3), [words[i] === first ? "teal" : "crimson",
                words[i + 1] === second ? "teal" : "crimson", match ? "emerald" : "neutral"]],
            output()
        ]);
    }
    return show("COMPLETE", `Collected ${result.length} words in text order.`, () => [output()], result);
}

export default {
    id: 1078, title, stageOnly: true,
    subtitle: "Split the text into words. Slide by one word so overlapping pairs are checked.",
    fields: [
        {"key":"text","type":"text","label":"Text","placeholder":"alice is a good girl she is a good student"},
        {"key":"first","type":"text","label":"First word","placeholder":"a"},
        {"key":"second","type":"text","label":"Second word","placeholder":"good"}
    ],
    presets: [
        {"name":"Two matches","input":{"text":"alice is a good girl she is a good student","first":"a","second":"good"}},
        {"name":"Overlap","input":{"text":"we we we win","first":"we","second":"we"}},
        {"name":"Pair at end","input":{"text":"look for the sun","first":"the","second":"sun"}}
    ],
    randomInput() {
        const words = Array.from({ length: 10 }, () => ["we", "can", "go", "now"][roll(4)]);
        const i = roll(8);
        return { text: words.join(" "), first: words[i], second: words[i + 1] };
    },
    code: `class Solution {
public:
    vector<string> findOcurrences(string text, string first, string second) {
        vector<string> ret;
        vector<string> ts;
        stringstream ss(text);
        string tok;

        while (ss >> tok)
            ts.push_back(tok);

        for (int i = 0; i < ts.size() - 2; ++i)
            if (ts[i] == first && ts[i + 1] == second)
                ret.push_back(ts[i + 2]);

        return ret;
    }
};`.split("\n"),
    trace
};
