import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "748. Shortest Completing Word";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                function row(y, values, tone, h = 36) {
                    const pitch = Math.min(106, (width - 52) / values.length);
                    values.forEach((v, i) => pill(mid + (i - (values.length - 1) / 2) * pitch,
                        y, pitch - 4, v, tone(i), h));
                }
                draw({ mid, pill, row }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ mid, pill, row }, { need, matched, word, best, counts }) {
    pill(mid, 102, 280, counts ? "Required occurrences" : "Sorted plate letters", "indigo");
    row(155, need, i => matched[i] ? "emerald" : "crimson");
    pill(mid, 220, 310, "Word  " + word, "brass");
    pill(mid, 296, 310, "Best  " + (best || "—"), "teal");
}

function histogram(text) {
    const map = new Map();
    for (const c of text) if (/[a-zA-Z]/.test(c)) map.set(c, (map.get(c) ?? 0) + 1);
    return map;
}

function trace({ licensePlate, words }, counts) {
    const { show, finish } = playback();
    const plate = licensePlate.toLowerCase();
    const required = counts ? histogram(plate) : null;
    const need = counts ? [...required].flatMap(([c, n]) => Array(n).fill(c)) :
        [...plate].sort().filter(c => /[a-z]/.test(c));
    let best = counts ? licensePlate.repeat(2) : " ".repeat(2 * plate.length);
    let word = "", matched = [], found = false;
    const snapshot = () => ({ need, matched, counts, word, best: found ? best : "" });
    for (word of words) {
        let valid;
        if (counts) {
            const have = histogram(word);
            valid = true;
            for (const [c, n] of required) if (n > (have.get(c) ?? 0)) valid = false;
            matched = need.map(c => {
                const n = have.get(c) ?? 0;
                have.set(c, n - 1);
                return n > 0;
            });
        } else {
            const sorted = [...word.toLowerCase()].sort();
            let i = 0, j = 0;
            while (i < need.length && j < sorted.length) {
                if (need[i] === sorted[j]) ++i;
                ++j;
            }
            valid = i === need.length;
            matched = need.map((_, k) => k < i);
        }
        const shorter = valid && word.length < best.length;
        if (shorter) {
            best = word;
            found = true;
        }
        show(shorter ? "REPLACE" : "KEEP", !valid ? "Missing required letters." :
            shorter ? "Save the shorter match." : "No length improvement.", snapshot);
    }
    return finish(best, found ? "Return " + best : "Return the initial string.", snapshot);
}

export default {
    id: 748, title, stageOnly: true,
    subtitle: "Match repeated plate letters and keep the first strictly shortest match.",
    fields: [
        {"key":"licensePlate","type":"text","label":"License plate","placeholder":"1s3 PSt"},
        {"key":"words","type":"array","label":"Candidate words","placeholder":"step,steps,stripe,stepple"}
    ],
    presets: [
        {"name":"Repeated S","input":{"licensePlate":"1s3 PSt","words":["step","steps","stripe","stepple"]}},
        {"name":"First tie","input":{"licensePlate":"1s3 456","words":["looks","pest","stew","show"]}},
        {"name":"Two As","input":{"licensePlate":"A 9a","words":["a","area","aa"]}}
    ],
    randomInput() {
        const c = "abc"[roll(3)];
        return { licensePlate: c.toUpperCase() + roll(10) + " b", words: ["ax", c + "boat", "b" + c, c + "b"] };
    },
    approaches: [{
        name: "C++ · Sorted scan",
        subtitle: "Sort lowercase letters and advance two pointers.",
        code: `class Solution {
public:
    string shortestCompletingWord(string licensePlate, vector<string>& words) {
        int s = licensePlate.size();

        for (char &c : licensePlate)
            if (isalpha(c))
                c = tolower(c);

        sort(licensePlate.begin(), licensePlate.end());

        int idx = 0;

        while (! isalpha(licensePlate[idx]))
            ++ idx;

        int idx2 = idx;

        while (isalpha(licensePlate[idx2]))
            ++ idx2;

        string ret(s * 2, ' ');

        for (string &ww : words)
        {
            string w = ww;
            for (char &c : w)
                if (isalpha(c))
                    c = tolower(c);

            sort(w.begin(), w.end());

            int i = idx;
            int j = 0;
            int ss = w.size();

            while (i < idx2 && j < ss)
            {
                if (licensePlate[i] == w[j])
                    ++ i;

                ++ j;
            }

            if (i == idx2 && ss < ret.size())
                ret = ww;
        }

        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · Frequency maps",
        subtitle: "Compare each required count with the word’s frequency map.",
        code: `class Solution {
public:
    string shortestCompletingWord(string licensePlate, vector<string>& words) {
        map<char, int> hit;

        for (char c : licensePlate)
            if (isalpha(c))
                ++ hit[tolower(c)];

        string ret = licensePlate + licensePlate;

        for (string& w : words)
        {
            map<char, int> hit2;

            for (char c : w)
                if (isalpha(c))
                    ++ hit2[c];

            bool valid = true;
            for (auto& h : hit)
                if (h.second > hit2[h.first])
                    valid = false;

            if (valid && w.size() < ret.size())
                ret = w;
        }

        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
