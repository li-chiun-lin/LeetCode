import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1255. Maximum Score Words Formed by Letters";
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
                    const size = Math.max(45, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ words, letters, score }) {
    const list = JSON.parse(words), bag = JSON.parse(letters);
    if (!Array.isArray(list) || list.length > 14 || !list.every(w => typeof w === "string" && /^[a-z]{1,15}$/.test(w))
        || !Array.isArray(bag) || !bag.every(c => typeof c === "string" && /^[a-z]$/.test(c))
        || score.length !== 26 || !score.every(x => Number.isInteger(x) && x >= 0))
        throw Error("Use up to 14 lowercase words, individual letters and 26 scores.");
    const show = playback(), hist = Array(26).fill(0), chosen = [];
    const alphabet = [...new Set(bag)].sort();
    const index = c => c.charCodeAt(0) - 97;
    function count(h, word) {
        let mask = 0;
        for (const c of word) {
            h[index(c)]++;
            mask |= 1 << index(c);
        }
        return mask;
    }
    let signature = count(hist, bag.join("")), best = 0, winner = [];
    const build = (i, acc, selection = chosen) => [
        ["Words", list, list.map((_, j) => selection.includes(j) ? "teal" : j === i ? "brass" : "neutral")],
        ["Left", alphabet.map(c => c + "×" + hist[index(c)]), alphabet.map(c => hist[index(c)] ? "indigo" : "crimson")],
        ["Score", [acc, "Best " + best], ["teal", "emerald"]]
    ];
    function dfs(i, acc) {
        if (i === list.length) {
            if (acc > best) {
                best = acc;
                winner = chosen.slice();
            }
            show("LEAF", "Compare " + acc + " with the best score.", () => build(i, acc));
            return;
        }
        const word = list[i];
        show("SKIP", "Explore without " + word + ".", () => build(i, acc));
        dfs(i + 1, acc);
        const h = Array(26).fill(0), mask = count(h, word);
        let points = 0;
        for (const c of word) points += score[index(c)];
        if ((mask & signature) !== mask || h.some((v, j) => v > hist[j])) {
            show("PRUNE", "Insufficient letters for " + word + ".", () => build(i, acc));
            return;
        }
        // The source toggles every zero count. The count check rejects any extra mask bits.
        for (let j = 0; j < 26; j++) {
            hist[j] -= h[j];
            if (!hist[j]) signature ^= 1 << j;
        }
        chosen.push(i);
        show("TAKE", word + " adds " + points + " points.", () => build(i, acc + points));
        dfs(i + 1, acc + points);
        chosen.pop();
        for (let j = 0; j < 26; j++) {
            hist[j] += h[j];
            if (hist[j]) signature |= 1 << j;
        }
        show("RESTORE", "Return the letters of " + word + ".", () => build(i, acc));
    }
    dfs(0, 0);
    return show("COMPLETE", "Best selection in teal · " + best + " points.", () => [
        build(-1, best, winner)[0], ["Best", [best], ["emerald"]]
    ], best);
}

export default {
    id: 1255, title, stageOnly: true,
    subtitle: "Explore skips first, check the letter mask and counts, then restore the inventory after each take.",
    fields: [
        {"key":"words","type":"text","label":"Words (JSON)","placeholder":"[\"dog\",\"cat\",\"dad\",\"good\"]"},
        {"key":"letters","type":"text","label":"Letters (JSON)","placeholder":"[\"a\",\"a\",\"c\",\"d\",\"d\",\"d\",\"g\",\"o\",\"o\"]"},
        {"key":"score","type":"array","label":"Scores from a to z","placeholder":"1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1"}
    ],
    presets: [
        {"name":"Shared letters","input":{"words":"[\"dog\",\"cat\",\"dad\",\"good\"]","letters":"[\"a\",\"a\",\"c\",\"d\",\"d\",\"d\",\"g\",\"o\",\"o\"]","score":[1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1]}},
        {"name":"Repeated letters","input":{"words":"[\"aa\",\"ab\",\"bb\"]","letters":"[\"a\",\"a\",\"b\",\"b\"]","score":[1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1]}},
        {"name":"Missing letter","input":{"words":"[\"zoo\",\"fox\"]","letters":"[\"o\",\"o\",\"o\"]","score":[1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1]}}
    ],
    randomInput() {
        const letters = n => Array.from({ length: n }, () => "abcde"[roll(5)]);
        return {
            words: JSON.stringify(Array.from({ length: 4 }, () => letters(2 + roll(3)).join(""))),
            letters: JSON.stringify(letters(10)),
            score: Array.from({ length: 26 }, () => roll(11))
        };
    },
    code: `class Solution {
    int signature = 0;
    vector<int> hist;

    // compute the count of char and the \`signatue\`
    int count(vector<int>& h, string& w)
    {
        int s = 0;

        for (char c : w)
        {
            ++ h[c - 'a'];
            s |= 1 << (c - 'a');
        }

        return s;
    }

    // compute the score of w
    int cal(string& w, vector<int>& score)
    {
        int s = 0;

        for (char c : w)
            s += score[c - 'a'];

        return s;
    }

    void dfs(vector<string>& words, vector<int>& score, int i, int acc, int& ret)
    {
        if (i == words.size())
        {
            ret = max(ret, acc);
            return ;
        }

        // case 1: don't take
        dfs(words, score, i + 1, acc, ret);

        // compute some data
        vector<int> h(26);
        int s = count(h, words[i]);
        int sc = cal(words[i], score);

        // can not take
        if ((s & signature) != s)
            return ;

        for (int j = 0; j < 26; ++j)
            if (h[j] > hist[j])
                return ;

        // case 2: take
        for (int j = 0; j < 26; ++j)
            if ((hist[j] -= h[j]) == 0)
                signature ^= (1 << j);

        dfs(words, score, i + 1, acc + sc, ret);

        // backtrack
        for (int j = 0; j < 26; ++j)
            if (hist[j] += h[j])
                signature |= (1 << j);
    }
public:
    int maxScoreWords(vector<string>& words, vector<char>& letters, vector<int>& score) {
        // compute the count of letters and the \`signature\`
        hist = vector<int>(26);
        // I try to avoid duplicate code by turning vector<char> into string.
        string str(begin(letters), end(letters));
        signature = count(hist, str);

        int ret = 0;

        dfs(words, score, 0, 0, ret);

        return ret;
    }
};`.split("\n"),
    trace
};
