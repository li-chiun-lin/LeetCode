import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1178. Number of Valid Words for Each Puzzle";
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


const bit = c => 1 << (c.charCodeAt(0) - 97);
const mask = word => [...word].reduce((m, c) => m | bit(c), 0);

function trace({ words, puzzles }) {
    const show = playback(), hist = new Map(), result = [];
    for (const word of typeof words === "string" ? JSON.parse(words) : words) {
        const key = mask(word);
        hist.set(key, (hist.get(key) || 0) + 1);
        show("INDEX", "Repeated letters share one bit.", () => [
            ["Word", [word]], ["Letters", [...new Set(word)].sort()], ["Frequency", [hist.get(key)], ["teal"]]
        ]);
    }
    for (const puzzle of typeof puzzles === "string" ? JSON.parse(puzzles) : puzzles) {
        if (!/^[a-z]{7}$/.test(puzzle) || new Set(puzzle).size !== 7) throw Error("Use seven distinct lowercase letters.");
        const pb = mask(puzzle), first = bit(puzzle[0]);
        let count = 0;
        for (let sub = pb; sub; sub = (sub - 1) & pb) {
            if (!(sub & first)) continue;
            const freq = hist.get(sub) || 0;
            count += freq;
            if (freq || sub === pb) show("SUBSET", "Add " + freq + " words with this exact mask.", () => [
                ["Puzzle", [...puzzle], [...puzzle].map((c,i) => !i ? "brass" : sub & bit(c) ? "teal" : "neutral")],
                ["Subset", [...puzzle].filter(c => bit(c) & sub), ["brass"]],
                ["Total", [count], ["emerald"]]
            ]);
        }
        result.push(count);
        show("TALLY", "Checked all subsets containing " + puzzle[0] + ".", () => [["Puzzle", [puzzle]], ["Matches", [count], ["teal"]]]);
    }
    return show("COMPLETE", result.length + " puzzles counted.", () => [[result.length > 10 ? "Last 10" : "Matches", result.slice(-10)]], result);
}

export default {
    id: 1178, title, stageOnly: true,
    subtitle: "Count equal letter masks, then enumerate puzzle subsets containing the required letter.",
    fields: [
        { key: "words", type: "text", label: "Words (JSON)", placeholder: "[\"aaaa\",\"asas\",\"able\",\"ability\",\"actt\",\"actor\",\"access\"]" },
        { key: "puzzles", type: "text", label: "Puzzles (JSON)", placeholder: "[\"aboveyz\",\"abslute\",\"absoryz\",\"actresz\",\"gaswxyz\"]" }
    ],
    presets: [
        { name: "Required letters", input: { words: "[\"aaaa\",\"asas\",\"able\",\"ability\",\"actt\",\"actor\",\"access\"]", puzzles: "[\"aboveyz\",\"abslute\",\"absoryz\",\"actresz\",\"gaswxyz\"]" } },
        { name: "Same mask", input: { words: "[\"tea\",\"eat\",\"ate\",\"eel\"]", puzzles: "[\"teabcdf\",\"leatxyz\"]" } },
        { name: "No match", input: { words: "[\"cat\",\"dog\"]", puzzles: "[\"zabcdef\"]" } }
    ],
    randomInput() {
        return { words: JSON.stringify(Array.from({ length: 8 }, () =>
            Array.from({ length: 4 }, () => "abcdefgh"[roll(8)]).join(""))), puzzles: '["abcdefg","hgfedcb"]' };
    },
    code: `class Solution {
public:
    int tobit(string &w)
    {
        int bit = 0;
        for (char c : w)
            bit |= 1 << (c - 'a');

        return bit;
    }

    vector<int> findNumOfValidWords(vector<string>& words, vector<string>& puzzles) {
        vector<int> ret(puzzles.size());
        map<int, int> hist;

        for (string &w : words)
            ++ hist[tobit(w)];

        for (int i = 0; i < puzzles.size(); ++i)
        {
            int pb = tobit(puzzles[i]);
            int sub = pb;
            int cnt = 0;
            int fst = 1 << (puzzles[i][0] - 'a');

            while (sub)
            {
                if (sub & fst)
                    cnt += hist[sub];

                sub = (sub - 1) & pb;
            }

            ret[i] = cnt;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
