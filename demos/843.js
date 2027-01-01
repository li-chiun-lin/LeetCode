import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "843. Guess the Word";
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
        const { rows } = structuredClone(build());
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
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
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

function trace({ secret, words }) {
    let rem = JSON.parse(words);
    if (!Array.isArray(rem) || !rem.includes(secret) || new Set(rem).size !== rem.length ||
        !rem.every(w => typeof w === "string" && /^[a-z]{6}$/.test(w)))
        throw Error("Use distinct six-letter lowercase words including the secret.");
    const show = playback(), guesses = [];
    const prob = Array.from({ length: 6 }, () => Array(26).fill(0));
    function add(w, d) {
        for (let i = 0; i < 6; ++i) prob[i][w.charCodeAt(i) - 97] += d;
    }
    const counts = w => [...w].map((c, i) => prob[i][c.charCodeAt(0) - 97]);
    const match = (a, b) => [...a].filter((c, i) => c === b[i]).length;
    for (const w of rem) add(w, 1);
    let candidate, score, answer = 0, frequencies;
    const build = () => ({ rows: [
        ["Guess", [...candidate], [...candidate].map((c, i) => c === secret[i] ? "teal" : "brass")],
        ["Votes", frequencies],
        ["Pool " + rem.length, rem.slice(0, 4)],
        ["Calls", guesses.slice(-4), guesses.slice(-4).map(() => "indigo")]
    ] });
    while (answer < 6) {
        score = 0;
        for (const w of rem) {
            const s = counts(w).reduce((a, b) => a + b, 1);
            if (s > score) {
                score = s;
                candidate = w;
            }
        }
        frequencies = counts(candidate);
        guesses.push(candidate);
        answer = match(candidate, secret);
        show("GUESS", "Score " + score + " · " + answer + " matching positions in teal.", build);
        rem = rem.filter(w => {
            if (match(w, candidate) === answer) return true;
            add(w, -1);
            return false;
        });
        show("FILTER", "Keep words with exactly " + answer + " matches to " + candidate + ".", build);
    }
    return show("COMPLETE", secret + " found in " + guesses.length + " calls.", build, guesses);
}

export default {
    id: 843, title, stageOnly: true,
    subtitle: "Score each candidate by positional frequencies. Keep the first maximum and filter by exact matches.",
    fields: [
        {"key":"secret","label":"Secret word","type":"text","placeholder":"acckzz"},
        {"key":"words","label":"Unique words (JSON)","type":"text","placeholder":"[\"ccbazz\",\"eiowzz\",\"abcczz\",\"acckzz\"]"}
    ],
    presets: [
        {"name":"Filter","input":{"secret":"eiowzz","words":"[\"ccbazz\",\"eiowzz\",\"abcczz\",\"acckzz\"]"}},
        {"name":"Tied scores","input":{"secret":"cccccc","words":"[\"aaaaaa\",\"bbbbbb\",\"cccccc\"]"}},
        {"name":"First guess","input":{"secret":"planet","words":"[\"plants\",\"planet\",\"planer\",\"plated\"]"}}
    ],
    randomInput() {
        const words = Array.from({ length: 7 }, (_, i) =>
            String.fromCharCode(97 + i) + Array.from({ length: 5 }, () => "abcd"[roll(4)]).join(""));
        return { secret: words[roll(words.length)], words: JSON.stringify(words) };
    },
    code: `/**
 * // This is the Master's API interface.
 * // You should not implement it, or speculate about its implementation
 * class Master {
 *   public:
 *     int guess(string word);
 * };
 */
class Solution {
    int match(string& w1, string& w2)
    {
        return inner_product(begin(w1), end(w1), begin(w2), 0, plus<>(), equal_to<>());
    }

    string best(list<string>& ws, vector<vector<int>>& prob)
    {
        string ans;
        int ms = 0;

        for (auto& w : ws)
        {
            int s = 1;

            for (int i = 0; i < 6; ++i)
                s += prob[i][w[i] - 'a'];

            if (ms < s)
            {
                ms = s;
                ans = w;
            }
        }

        return ans;
    }

public:
    void findSecretWord(vector<string>& words, Master& master) {
        list<string> rem(begin(words), end(words));
        vector<vector<int>> prob(6, vector<int>(26));

        auto add = [&](string& w, int d = 1)
        {
            for (auto i = 0; i < 6; ++i)
                prob[i][w[i] - 'a'] += d;
        };

        for_each(begin(words), end(words), add);

        int ans = 0;

        while (ans < 6)
        {
            auto candidate = best(rem, prob);
            ans = master.guess(candidate);

            for (auto it = begin(rem); it != end(rem);)
            {
                if (match(*it, candidate) != ans)
                {
                    add(*it, -1);
                    rem.erase(it ++);
                }
                else
                    ++ it;
            }
        }
    }
};`.split("\n"),
    trace
};
