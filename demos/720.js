import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, drawArrowSegment } from "../site/atelier_svg.js";

const title = "720. Longest Word in Dictionary";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ svg, mid, width, pill }, { word, depth, best, failed, inserting }) {
    pill(mid, 103, width - 70, word || "Root", "indigo");
    const start = Math.max(0, Math.min(depth - 5, word.length - 7));
    const letters = [...word.slice(start, start + 7)];
    const pitch = Math.min(88, (width - 54) / letters.length);
    letters.forEach((c, i) => {
        const x = mid + (i - (letters.length - 1) / 2) * pitch;
        const n = start + i + 1;
        const tone = n > depth ? "neutral" : failed && n === depth ? "crimson" : inserting ? "brass" : "teal";
        if (i) drawArrowSegment(svg, [x - pitch / 2 - 7, 177], [x - pitch / 2 + 7, 177], TONES[tone].border);
        pill(x, 177, pitch - 18, c, tone, 36);
    });
    pill(mid, 242, width - 72, "Prefix  " + word.slice(0, depth), failed ? "crimson" : "brass");
    pill(mid, 301, width - 72, "Best  " + JSON.stringify(best), "emerald");
}

function trace({ words }) {
    if (typeof words === "string") words = words.trim().startsWith("[") ? JSON.parse(words) : words.split(",").map(s => s.trim());
    if (!Array.isArray(words) || words.some(w => typeof w !== "string" || !/^[a-z]{1,30}$/.test(w)))
        throw Error("Use lowercase English words of 1–30 letters.");
    const show = playback();
    const node = () => ({ next: Array(26), eow: false });
    const root = node();
    let best = "";
    for (const word of words) {
        let p = root;
        for (const c of word) {
            const i = c.charCodeAt(0) - 97;
            p.next[i] ??= node();
            p = p.next[i];
        }
        p.eow = true;
        show("INSERT", "Mark the last node as a word ending.", () => ({ word, depth: word.length, best, inserting: true }));
    }
    for (const word of words) {
        let p = root, depth = 0, failed = false;
        const snapshot = () => ({ word, depth, best, failed });
        for (const c of word) {
            ++depth;
            p = p.next[c.charCodeAt(0) - 97];
            failed = !p?.eow;
            show(failed ? "STOP" : "FOLLOW", failed ? "This prefix is missing from the dictionary." : "This prefix is a word.", snapshot);
            if (failed) break;
        }
        if (!failed && (word.length > best.length || (word.length === best.length && word < best))) {
            const tie = word.length === best.length;
            best = word;
            show("UPDATE", tie ? "Same length · earlier alphabetically." : "A longer chain of prefixes.", snapshot);
        }
    }
    return show("COMPLETE", best ? "Every prefix of the winner is a word." : "No valid chain · return an empty string.",
        () => ({ word: best, depth: best.length, best }), best);
}

export default {
    id: 720, title, stageOnly: true,
    subtitle: "Insert every word into a trie, then require each prefix to end at a word.",
    fields: [
        {"key":"words","label":"Words (JSON or comma-separated)","type":"text","placeholder":"w,wo,wor,worl,world"}
    ],
    presets: [
        {"name":"Build world","input":{"words":"w,wo,wor,worl,world"}},
        {"name":"Alphabetical tie","input":{"words":"[\"a\",\"ap\",\"app\",\"appl\",\"apply\",\"apple\"]"}},
        {"name":"Missing prefix","input":{"words":"car,cart,cat"}}
    ],
    randomInput() {
        const c = "abc"[roll(3)];
        return { words: [c, c + "a", c + "at", c + "an", c + "ow"].join(",") };
    },
    code: `class Solution {
    struct trie
    {
        bool eow;
        struct trie* next[26];
    };

    void insert(trie* obj, string& w)
    {
        for (char c : w)
        {
            int i = c - 'a';

            if (! obj->next[i])
                obj->next[i] = new trie();

            obj = obj->next[i];
        }

        obj->eow = true;
    }

    bool query(trie* obj, string& w)
    {
        for (char c : w)
        {
            int i = c - 'a';

            if (! obj->next[i] || ! obj->next[i]->eow)
                return false;

            obj = obj->next[i];
        }

        return true;
    }

public:
    string longestWord(vector<string>& words) {
        trie* obj = new trie();

        for (auto& w : words)
            insert(obj, w);

        string ret = "";

        for (auto& w : words)
            if (query(obj, w))
                if (w.size() > ret.size() || (w.size() == ret.size() && w < ret))
                    ret = w;

        return ret;
    }
};`.split("\n"),
    trace
};
