import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "792. Number of Matching Subsequences";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 162 + state.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 112 : 176;
                state.forEach(([label, values, colors = []], row) => {
                    const y = 102 + row * 56;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / values.length;
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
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

function trace({ s, words }) {
    const list = typeof words === "string" ? JSON.parse(words) : words;
    if (!Array.isArray(list) || !list.every(w => typeof w === "string")) throw Error("Enter a list of strings.");
    const show = playback(), cache = new Set();
    let count = 0, i = 0, j = 0, word = "";
    function strip(label, str, pos) {
        const start = Math.max(0, Math.min(pos - 3, str.length - 8));
        const chars = [...str.slice(start, start + 8)];
        return [label, chars, chars.map((_, k) => k + start === pos ? "brass" : k + start < pos ? "teal" : "neutral")];
    }
    const frame = () => [
        strip("Source", s, i), strip("Word", word, j),
        ["Pointers", ["i = " + i, "j = " + j], ["brass", "brass"]],
        ["Cached", [cache.size]], ["Matches", [count], ["emerald"]]
    ];
    for (word of list) {
        i = j = 0;
        if (cache.has(word)) {
            count++;
            show("CACHE HIT", "Count this successful word again.", frame);
            continue;
        }
        while (i < s.length && j < word.length) {
            const equal = s[i] === word[j];
            show(equal ? "MATCH" : "SKIP", equal ? "Advance both pointers." : "Advance only the source pointer.", frame);
            if (equal) j++;
            i++;
        }
        if (j === word.length) {
            cache.add(word);
            count++;
            show("SAVE", "Cache the match and increment the count.", frame);
        } else show("MISS", "The source ended before the word.", frame);
    }
    return show("COMPLETE", count + " of " + list.length + " words matched.", frame, count);
}

export default {
    id: 792, title, stageOnly: true,
    subtitle: "Scan each word with two pointers. Only successful matches skip future scans.",
    fields: [
        {"key":"s","type":"text","label":"Source string","placeholder":"abcde"},
        {"key":"words","type":"text","label":"Words (JSON)","placeholder":"[\"a\",\"bb\",\"acd\",\"ace\"]"}
    ],
    presets: [
        {"name":"Mixed","input":{"s":"abcde","words":"[\"a\",\"bb\",\"acd\",\"ace\"]"}},
        {"name":"Cache hit","input":{"s":"aba","words":"[\"aa\",\"aa\",\"ba\"]"}},
        {"name":"Miss twice","input":{"s":"abc","words":"[\"ca\",\"ca\"]"}}
    ],
    randomInput() {
        const word = n => Array.from({ length: n }, () => "abc"[roll(3)]).join("");
        return { s: word(8), words: JSON.stringify([word(2), word(3), word(4)]) };
    },
    code: `class Solution {
    bool cmp(string &s, string &w)
    {
        int i = 0, j = 0;\x20
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < s.length() && j < w.length())
        {
            if (s[i] == w[j])
                ++ j;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ i;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return j == w.length();
    }
\x20\x20\x20\x20
public:
    int numMatchingSubseq(string s, vector<string>& words) {
        int cnt = 0;
        map<string, bool> cache;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (string &w : words)
        {
            if (cache[w])
                ++ cnt;
            else if (cmp(s, w))
            {
                cache[w] = true;
                ++ cnt;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
    trace
};
