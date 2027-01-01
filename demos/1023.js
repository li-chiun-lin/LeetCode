import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1023. Camelcase Matching";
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
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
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

function trace({ queries, pattern }) {
    const words = typeof queries === "string" ? JSON.parse(queries) : queries;
    if (!Array.isArray(words) || !words.every(w => typeof w === "string")) throw Error("Enter an array of strings.");
    const answer = [], show = playback();
    const results = () => ["Answers", answer.slice(-8), answer.slice(-8).map(v => v ? "emerald" : "crimson")];
    function pointer(label, text, index) {
        const start = Math.max(0, index - 7);
        const chars = [...text.slice(start, start + 12)];
        return [label, chars, chars.map((_, i) => start + i < index ? "teal" : start + i === index ? "brass" : "neutral")];
    }
    for (const word of words) {
        let j = 0, k = 0;
        const build = () => ({ rows: [
            pointer("Query", word, j), pointer("Pattern", pattern, k),
            ["Pointers", ["j = " + j, "k = " + k], ["brass", "brass"]], results()
        ] });
        while (j < word.length && k < pattern.length) {
            if (word[j] === pattern[k]) {
                show("MATCH", "Advance both pointers past " + word[j] + ".", build);
                j++;
                k++;
            } else if (/[a-z]/.test(word[j])) {
                show("SKIP", "Skip the inserted lowercase letter " + word[j] + ".", build);
                j++;
            } else break;
        }
        let valid = k === pattern.length;
        while (j < word.length && valid) {
            valid = /[a-z]/.test(word[j]);
            show("SUFFIX", valid ? "Allow this lowercase suffix letter." : "An extra capital blocks the match.", build);
            j++;
        }
        answer.push(valid);
        show(valid ? "ACCEPT" : "REJECT", "Query " + answer.length + " · " + valid, build);
    }
    return show("COMPLETE", answer.filter(Boolean).length + " of " + words.length + " queries match.", () => ({
        rows: [ ["Pattern", [pattern.slice(0, 30)]], results() ]
    }), answer);
}

export default {
    id: 1023, title, stageOnly: true,
    subtitle: "Advance both pointers on a match and skip only lowercase extras.",
    fields: [
        {"key":"queries","type":"text","label":"Queries (JSON)","placeholder":"[\"FooBar\",\"FooBarTest\",\"FootBall\",\"FrameBuffer\"]"},
        {"key":"pattern","type":"text","label":"Pattern","placeholder":"FB"}
    ],
    presets: [
        {"name":"Capitals","input":{"queries":"[\"FooBar\",\"FooBarTest\",\"FootBall\",\"FrameBuffer\"]","pattern":"FB"}},
        {"name":"Mixed case","input":{"queries":"[\"FooBar\",\"FootBall\",\"FrameBuffer\"]","pattern":"FoBa"}},
        {"name":"Suffix","input":{"queries":"[\"Abc\",\"AbC\",\"A\"]","pattern":"Ab"}}
    ],
    randomInput() {
        const words = ["Foo", "Fast", "File", "Bar", "Box", "Book", "Tag"];
        const word = () => words[roll(words.length)];
        return { queries: JSON.stringify(Array.from({ length: 5 }, () => word() + word())), pattern: word()[0] + word()[0] };
    },
    code: `class Solution {
public:
    vector<bool> camelMatch(vector<string>& queries, string pattern) {
        int n = queries.size();
        int m = pattern.size();
        vector<bool> answer(n);

        for (int i = 0; i < n; ++i)
        {
            int j = 0;
            int k = 0;

            while (j < queries[i].size() && k < m)
            {
                if (queries[i][j] == pattern[k])
                {
                    ++ j;
                    ++ k;
                }
                else if (islower(queries[i][j]))
                {
                    ++ j;
                }
                else
                {
                    break;
                }
            }

            if (k < m)
            {
                answer[i] = false;
            }
            else
            {
                bool valid = true;

                while (j < queries[i].size() && valid)
                {
                    valid = islower(queries[i][j]);
                    ++ j;
                }

                answer[i] = valid;
            }
        }

        return answer;

    }
};`.split("\n"),
    trace
};
