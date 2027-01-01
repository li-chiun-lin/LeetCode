import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1002. Find Common Characters";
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

function trace({ words }) {
    const list = JSON.parse(words);
    if (!Array.isArray(list) || !list.length || !list.every(w => typeof w === "string" && /^[a-z]+$/.test(w)))
        throw Error("Enter a JSON array of lowercase words.");
    const show = playback(), result = [], hist = list.map(() => Array(26).fill(0));
    const letter = i => String.fromCharCode(97 + i);
    const output = () => [result.length > 12 ? "Last 12" : "Shared", result.slice(-12), Array(12).fill("emerald")];
    list.forEach((word, j) => {
        for (const ch of word) hist[j][ch.charCodeAt(0) - 97]++;
        show("COUNT", "Count each occurrence in word " + (j + 1) + ".", () => [
            ["Word", [word]],
            ["Counts", hist[j].flatMap((v, i) => v ? [letter(i) + " × " + v] : []), Array(26).fill("brass")]
        ]);
    });
    for (let i = 0; i < 26; i++) {
        const counts = hist.map(row => row[i]);
        let m = Infinity;
        for (const v of counts) m = Math.min(m, v);
        if (!counts.some(Boolean)) continue;
        const min = m;
        while (--m >= 0) result.push(letter(i));
        show("MINIMUM", "Every word contains at least " + min + " copies of “" + letter(i) + "”.", () => [
            ["Letter", [letter(i)], ["brass"]],
            [counts.length > 10 ? "First 10" : "Counts", counts.slice(0, 10), counts.map(v => v === min ? "teal" : "neutral")],
            ["Minimum", [min], ["teal"]], output()
        ]);
    }
    return show("COMPLETE", "Shared letters including repeats · " + result.length, () => [output()], result);
}

export default {
    id: 1002, title, stageOnly: true,
    subtitle: "Build a histogram for each word and keep the minimum count of each letter.",
    fields: [
        { key: "words", type: "text", label: "Lowercase words (JSON)", placeholder: "[\"bella\",\"label\",\"roller\"]" }
    ],
    presets: [
        { name: "Repeated letters", input: { words: "[\"bella\",\"label\",\"roller\"]" } },
        { name: "Intersection", input: { words: "[\"cool\",\"lock\",\"cook\"]" } },
        { name: "Disjoint", input: { words: "[\"ab\",\"cd\"]" } }
    ],
    randomInput() {
        const word = () => Array.from({ length: 6 }, () => "abcd"[roll(4)]).join("");
        return { words: JSON.stringify([word(), word(), word()]) };
    },
    code: `class Solution {
public:
    vector<string> commonChars(vector<string>& words) {
        vector<vector<int>> hist(words.size(), vector<int>(26));
        vector<string> ret;

        for (int i = 0; i < words.size(); ++i)
            for (int j = 0; j < words[i].size(); ++j)
                ++ hist[i][words[i][j] - 'a'];

        for (int i = 0; i < 26; ++i)
        {
            int m = INT_MAX;
            for (int j = 0; j < hist.size(); ++j)
                m = min(m, hist[j][i]);

            while (-- m >= 0)
                ret.push_back(string(1, 'a' + i));
        }

        return ret;
    }
};`.split("\n"),
    trace
};
