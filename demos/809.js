import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "809. Expressive Words";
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
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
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

function runs(s) {
    const groups = [];
    let length = 1;
    for (let i = 1; i < s.length; i++) {
        if (s[i] === s[i - 1]) length++;
        else {
            groups.push([s[i - 1], length]);
            length = 1;
        }
    }
    groups.push([s.at(-1), length]);
    return groups;
}

function trace(input) {
    const words = JSON.parse(input.words);
    if (!Array.isArray(words) || !words.every(w => typeof w === "string" && /^[a-z]+$/.test(w)))
        throw Error("Use a JSON list of lowercase words.");
    if (!/^[a-z]+$/.test(input.s)) throw Error("Enter a lowercase target.");
    const show = playback(), target = runs(input.s);
    let count = 0, query = [], word = "", i = 0, valid = true;
    function rows() {
        const start = Math.max(0, Math.min(i - 2, Math.max(target.length, query.length) - 5));
        const band = groups => groups.slice(start, start + 5).map(([c, n]) => c + "×" + n);
        const colors = band(target).map((_, j) => j + start === i ? (valid ? "brass" : "crimson") :
            j + start < i ? "teal" : "neutral");
        return [
            ["Word", [word], ["indigo"]],
            ["Target", band(target), colors],
            ["Query", band(query), colors],
            ["Matches", [count], ["emerald"]]
        ];
    }
    for (word of words) {
        query = runs(word);
        i = 0;
        valid = query.length === target.length;
        if (!valid) {
            show("REJECT", "Different numbers of character groups.", rows);
            continue;
        }
        for (; i < target.length && valid; i++) {
            const [c, n] = target[i], [letter, length] = query[i];
            valid = c === letter && (n < 3 ? length === n : length <= n);
            show(valid ? "COMPARE" : "REJECT", c !== letter ? "Letters differ." :
                n < 3 ? "Short target runs require an exact length." : "The query run cannot exceed the target.", rows);
        }
        if (valid) {
            count++;
            show("ACCEPT", "Every group matches or can stretch.", rows);
        }
    }
    return show("COMPLETE", "Stretchy words · " + count, rows, count);
}

export default {
    id: 809, title, stageOnly: true,
    subtitle: "Compare character runs. Only target runs of at least three can accept shorter groups.",
    fields: [
        { key: "s", type: "text", label: "Target string", placeholder: "heeellooo" },
        { key: "words", type: "text", label: "Query words (JSON)", placeholder: "[\"hello\",\"hi\",\"helo\"]" }
    ],
    presets: [
        { name: "Greetings", input: {"s":"heeellooo","words":"[\"hello\",\"hi\",\"helo\"]"} },
        { name: "Long runs", input: {"s":"zzzzzyyyyy","words":"[\"zzyy\",\"zy\",\"zyy\"]"} },
        { name: "Exact pairs", input: {"s":"aabb","words":"[\"ab\",\"aabb\",\"aab\",\"aacc\"]"} }
    ],
    randomInput() {
        const word = () => "a".repeat(1 + roll(4)) + "b".repeat(1 + roll(4));
        return { s: word(), words: JSON.stringify(Array.from({ length: 4 }, word)) };
    },
    code: `class Solution {
    vector<pair<char, int>> run_length(string& s)
    {
        vector<pair<char, int>> rl;
\x20\x20\x20\x20\x20\x20\x20\x20
        int len = 1;
        for (int i = 1; i < s.size(); ++i)
        {
            // same char, increase counter.
            if (s[i - 1] == s[i])
                ++ len;
            // different char, record and reset the counter
            else
            {
                rl.push_back({s[i - 1], len});
                len = 1;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // the last group
        rl.push_back({s.back(), len});
\x20\x20\x20\x20\x20\x20\x20\x20
        return rl;
    }
\x20\x20\x20\x20
public:
    int expressiveWords(string s, vector<string>& words) {
        int ret = 0;
        vector<pair<char, int>> rl_s = run_length(s);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (string& w : words)
        {
            vector<pair<char, int>> rl_w = run_length(w);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // should at least have same number of char groups
            if (rl_w.size() != rl_s.size())
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            bool valid = true;
            // for each char group,\x20
            for (int i = 0; i < rl_s.size() && valid; ++i)
            {
                // if the char are different, invalid
                if (rl_w[i].first != rl_s[i].first)
                    valid = false;
                else
                {
                    // if`.split("\n"),
    trace
};
