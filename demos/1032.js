import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1032. Stream of Characters";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, metric, build, result) {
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
                const svg = createAtelierCanvas(width, 354, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 114, 33, 190, 28, metric, { ...TONES.indigo, fontFamily: FONT_MONO, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, 222);
                plot(svg, width, state);
                drawPill(svg, width / 2, 318, width - 32, 40, note, { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function pill(svg, x, y, w, value, tone = "neutral") {
    drawPill(svg, x, y, w, 32, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 15 });
}

function plot(svg, width, { stream, path, result }) {
    const tail = stream.slice(-8), pitch = Math.min(68, (width - 60) / 8);
    const x = i => width / 2 + (i - (tail.length - 1) / 2) * pitch;
    [...tail].forEach((ch, i) => {
        const hit = result.at(i - tail.length);
        pill(svg, x(i), 106, pitch - 4, ch, i >= tail.length - path.length ? "brass" : "neutral");
        pill(svg, x(i), 246, pitch - 4, hit ? "T" : "F", hit ? "emerald" : "crimson");
    });
    pill(svg, width / 2, 176, width - 80, "Trie   root → " + [...path.slice(0, 9)].join(" → "), "teal");
}

function trace({ words, ops }) {
    const dictionary = JSON.parse(words), show = playback(), result = [];
    if (!Array.isArray(dictionary) || !dictionary.every(w => typeof w === "string" && /^[a-z]+$/.test(w)))
        throw Error("Use a JSON array of lowercase words.");
    const node = () => ({ next: {}, val: false });
    const root = node();
    for (const word of dictionary) {
        let p = root;
        for (let i = word.length - 1; i >= 0; i--) p = (p.next[word[i]] ??= node());
        p.val = true;
    }
    let stream = "", path = "";
    const build = () => ({ stream, path, result });
    for (const op of ops.split(";")) {
        if (!op.trim()) continue;
        const match = /^query\(\s*([a-z])\s*\)$/.exec(op.trim());
        if (!match) throw Error("Use query(a); query(b).");
        stream += match[1];
        path = "";
        let p = root;
        for (let i = stream.length - 1; i >= 0 && !p.val; i--) {
            path += stream[i];
            p = p.next[stream[i]];
            if (!p) break;
        }
        result.push(p?.val ?? false);
        show("QUERY " + match[1], !p ? "Missing trie edge · false" : p.val ? "Terminal word · true" : "Stream exhausted · false",
            "Query " + result.length, build);
    }
    return show("COMPLETE", "T and F mark suffix matches after each query.", result.filter(Boolean).length + " matches", build, result);
}

export default {
    id: 1032, title, stageOnly: true,
    subtitle: "Insert reversed words and walk backward from each new character.",
    fields: [
        {"key":"words","type":"text","label":"Words (JSON)","placeholder":"[\"cd\",\"f\",\"kl\"]"},
        {"key":"ops","type":"text","label":"Queries separated by semicolons","placeholder":"query(a); query(c); query(d); query(f)"}
    ],
    presets: [
        {"name":"Two endings","input":{"words":"[\"cd\",\"f\",\"kl\"]","ops":"query(a); query(c); query(d); query(f)"}},
        {"name":"Shared suffix","input":{"words":"[\"ab\",\"cab\"]","ops":"query(c); query(a); query(b)"}},
        {"name":"Overlap","input":{"words":"[\"aa\"]","ops":"query(a); query(a); query(a)"}}
    ],
    randomInput() {
        return { words: '["ab","bc","aa"]', ops: Array.from({ length: 8 }, () => "query(" + "abc"[roll(3)] + ")").join("; ") };
    },
    code: `class StreamChecker {
    struct trie
    {
        struct trie *next[26];
        bool val;
    };

    void insert(struct trie *obj, string &s)
    {
        for (int i = s.size() - 1; i >= 0; --i)
        {
            int idx = s[i] - 'a';

            if (! obj->next[idx])
                obj->next[idx] = new struct trie();

            obj = obj->next[idx];
        }

        obj->val = true;
    }

    bool query(struct trie *obj, string &s)
    {
        for (int i = s.size() - 1; i >= 0 && ! obj->val; --i)
        {
            int idx = s[i] - 'a';

            if (! obj->next[idx])
                return false;

            obj = obj->next[idx];
        }

        return obj->val;
    }

    struct trie *obj;
    string str;

public:
    StreamChecker(vector<string>& words) {
        obj = new struct trie();
        str = "";

        for (string &w : words)
            insert(obj, w);
    }

    bool query(char letter) {
        str += letter;

        return query(obj, str);
    }
};`.split("\n"),
    trace
};
