import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "966. Vowel Spellchecker";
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
                const left = width === 420 ? 112 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 22;
                    top += Math.ceil(cells.length / cols) * 46 + 8;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 62);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 35, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, cols, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + Math.floor(i / cols) * 46, pitch - 5, String(v), colors[i]));
                }
                drawPill(svg, width / 2, top + 38, width - 32, 44, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function trace({ wordlist, queries }) {
    const words = JSON.parse(wordlist), asks = JSON.parse(queries);
    if (![words, asks].every(a => Array.isArray(a) && a.every(s => typeof s === "string" && /^[a-z]+$/i.test(s))))
        throw Error("Enter two arrays of English words.");
    const show = playback(), exact = new Set(), lower = new Map(), masks = new Map();
    const result = Array(asks.length).fill("");
    const mask = s => s.toLowerCase().replace(/[aeiou]/g, "_");
    words.forEach((word, i) => {
        exact.add(word);
        const key = word.toLowerCase(), pattern = mask(word);
        if (!lower.has(key)) lower.set(key, i);
        if (!masks.has(pattern)) masks.set(pattern, i);
        show("INDEX", "Keep the first word for each normalized key.", () => ({ rows: [
            ["Exact", [word], ["brass"]],
            ["Lower", [key, words[lower.get(key)]], ["neutral", "teal"]],
            ["Vowels", [pattern, words[masks.get(pattern)]], ["neutral", "indigo"]]
        ] }));
    });
    asks.forEach((word, i) => {
        let level = 3;
        if (exact.has(word)) {
            result[i] = word;
            level = 0;
        } else if (lower.has(word.toLowerCase())) {
            result[i] = words[lower.get(word.toLowerCase())];
            level = 1;
        } else if (masks.has(mask(word))) {
            result[i] = words[masks.get(mask(word))];
            level = 2;
        }
        show(["EXACT", "LOWERCASE", "VOWELS", "MISS"][level], "Query " + (i + 1) + " · stop at the first match.", () => ({ rows: [
            ["Query", [word], ["brass"]],
            ["Keys", [word, word.toLowerCase(), mask(word)].slice(0, level + 1),
                [0, 1, 2].map(j => j === level ? "emerald" : "crimson")],
            ["Return", [result[i] || '""'], [level === 3 ? "crimson" : "teal"]]
        ] }));
    });
    return show("COMPLETE", "Answers in query order · " + asks.length + " queries.", () => ({ rows: [
        [asks.length > 10 ? "First 10" : "Answers", result.slice(0, 10).map(s => s || '""')]
    ] }), result);
}

export default {
    id: 966, title, stageOnly: true,
    subtitle: "Prefer exact spelling, then the earliest lowercase match, then the earliest vowel pattern.",
    fields: [
        {"key":"wordlist","type":"text","label":"Word list (JSON)","placeholder":"[\"KiTe\",\"kite\",\"hare\",\"Hare\"]"},
        {"key":"queries","type":"text","label":"Queries (JSON)","placeholder":"[\"kite\",\"KITE\",\"keti\",\"Hear\",\"Hare\"]"}
    ],
    presets: [
        {"name":"Three priorities","input":{"wordlist":"[\"KiTe\",\"kite\",\"hare\",\"Hare\"]","queries":"[\"kite\",\"KITE\",\"keti\",\"Hear\",\"Hare\"]"}},
        {"name":"First wins","input":{"wordlist":"[\"Bat\",\"bot\"]","queries":"[\"bit\",\"BOT\",\"bat\"]"}},
        {"name":"Missing letters","input":{"wordlist":"[\"yellow\"]","queries":"[\"YellOw\",\"yollow\",\"yell\"]"}}
    ],
    randomInput() {
        const word = ["Cat", "Hat", "Bat"][roll(3)];
        return { wordlist: JSON.stringify([word, word.toLowerCase()]),
            queries: JSON.stringify([word, word.toUpperCase(), word.replace("a", "i"), "dog"]) };
    },
    code: `class Solution {
    bool isVowel(char c)\x20
    {
        return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
    }
\x20\x20\x20\x20
    string toLower(string s)
    {
        for (char& c: s)
            c = tolower(c);
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
\x20\x20\x20\x20
    string devowel(string s)
    {
        s = toLower(s);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char& c : s)
            if (isVowel(c))
                c = '_';
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
\x20\x20\x20\x20
public:
    vector<string> spellchecker(vector<string>& wordlist, vector<string>& queries) {
        int m = queries.size();
        int n = wordlist.size();
        set<string> p1;
        map<string, int> p2;
        map<string, int> p3;
        vector<string> ret(m, "");
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            p1.insert(wordlist[i]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            string s2 = toLower(wordlist[i]);
            if (p2.find(s2) == end(p2))
                p2[s2] = i;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            string s3 = devowel(wordlist[i]);
            if (p3.find(s3) == end(p3))
                p3[s3] = i;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m; ++i)
        {
            if (p1.count(queries[i]))
            {
                ret[i] = queries[i];
                continue;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            string s2 = toLower(queries[i]);
            if (p2.find(s2) != end(p2))
            {
                ret[i] = wordlist[p2[s2]];
                continue;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            string s3 = devowel(queries[i]);
            if (p3.find(s3) != end(p3))
            {
                ret[i] = wordlist[p3[s3]];
                continue;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
