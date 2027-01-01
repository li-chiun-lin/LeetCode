import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill } from "../site/atelier_svg.js";

const title = "676. Implement Magic Dictionary";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {buckets, query, word, pos, diff, answers}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    const size = query.length;
    const keys = [...buckets.keys()].sort((a,b) => a-b);
    const offset = Math.max(0, Math.min(keys.indexOf(size)-1, keys.length-3));
    keys.slice(offset, offset+3).forEach((k,i) => {
        pill(mid + (i - 1)*120, 106, 112, k + " → " + buckets.get(k).length, k === size ? "indigo" : "neutral");
    });
    const start = Math.max(0, pos - 9);
    const letters = query.slice(start,start+10);
    const pitch = Math.min(60, (width-48) / Math.max(1,letters.length));
    [...letters].forEach((ch,i) => {
        const x = mid + (i - (letters.length-1)/2)*pitch;
        const k = start+i;
        pill(x, 169, pitch-4, ch, "indigo");
        if (word) pill(x, 221, pitch-4, word[k], k > pos ? "neutral" : ch === word[k] ? "teal" : "crimson");
    });
    pill(mid, 274, 300, word ? "differences = " + diff : "length → bucket size", "brass");
    pill(mid, 322, 352, answers.length ? answers.slice(-5).join(" · ") : "No replies yet", "teal");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 676,
    title,
    subtitle: "Bucket words by length and stop each comparison at the second mismatch.",
    stageOnly: true,
    fields: [
        {"key":"dictionary","label":"Dictionary words","type":"text","placeholder":"hello,leetcode"},
        {"key":"queries","label":"Search words","type":"text","placeholder":"hello,hhllo,hell,leetcoded"}
    ],
    presets: [
        {"name":"Single edit","input":{"dictionary":"hello,leetcode","queries":"hello,hhllo,hell,leetcoded"}},
        {"name":"Neighbor wins","input":{"dictionary":"cat,bat,cats","queries":"cat,cap,cats"}},
        {"name":"Two differences","input":{"dictionary":"abc,abcd","queries":"axz,abxd"}},
        {"name":"Empty dictionary","input":{"dictionary":"","queries":"a"}}
    ],
    randomInput() {
        const word = () => Array.from({length: 4}, () => "abcd"[roll(4)]).join("");
        const a = word(), b = word();
        return {dictionary: [...new Set([a,b,a+"s"])].join(","), queries: [a,a.slice(0,3)+"a",word()].join(",")};
    },
    code: `class MagicDictionary {
    map<int, vector<string>> dict;
public:
    MagicDictionary() {
\x20\x20\x20\x20\x20\x20\x20\x20
    }
\x20\x20\x20\x20
    void buildDict(vector<string> dictionary) {
        for (auto& d : dictionary)
            dict[d.size()].push_back(d);
    }
\x20\x20\x20\x20
    bool search(string searchWord) {
        for (auto& w : dict[searchWord.size()])
        {
            int diff = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < w.size() && diff < 2; ++i)
                if (w[i] != searchWord[i])
                    ++ diff;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (diff == 1)
                return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
};`.split("\n"),
    trace({dictionary, queries}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        function parse(text) {
            const words = text.trim() ? text.split(",").map(s => s.trim()) : [];
            if (!words.every(w => /^[a-z]+$/.test(w))) throw Error("Use lowercase words separated by commas.");
            return words;
        }
        const buckets = new Map(), result = [];
        let query = "", word = "", pos = -1, diff = 0;
        function frame(phase, note) {
            show(phase, note, {buckets, query, word, pos, diff, answers:result.slice(-5)});
        }
        for (const w of parse(dictionary)) {
            if (!buckets.has(w.length)) buckets.set(w.length, []);
            buckets.get(w.length).push(w);
            query = w;
            frame("BUILD", "Store word in bucket " + w.length);
        }
        query = "";
        for (query of parse(queries)) {
            word = "";
            pos = -1;
            let found = false;
            frame("LOOKUP", "Search length " + query.length);
            for (word of buckets.get(query.length) ?? []) {
                diff = 0;
                for (let i = 0; i < word.length && diff < 2; ++i) {
                    pos = i;
                    if (word[i] !== query[i]) ++diff;
                    frame("COMPARE", "Compare character " + (i+1));
                }
                if (diff === 1) {
                    found = true;
                    break;
                }
            }
            result.push(found);
            frame("REPLY", found ? "Exactly one mismatch." : "No one-character neighbor.");
        }
        frame("COMPLETE", result.length + " replies in query order");
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
