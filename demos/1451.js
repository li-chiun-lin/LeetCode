import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1451. Rearrange Words in a Sentence";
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
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ text }) {
    const show = playback();

    const words = text.trim().split(/\s+/);
    if (!words[0]) throw Error("Enter a sentence.");
    const buckets = new Map(), output = [];
    const lengths = () => [...buckets.keys()].sort((a, b) => a - b);
    const build = (index, active) => [
        ["Input", words, words.map((_, i) => i === index ? "brass" : "neutral")],
        ...lengths().map(size => ["Size " + size, buckets.get(size),
            buckets.get(size).map(() => size === active ? "teal" : "neutral")]),
        ["Output", output, output.map(() => "emerald")]
    ];
    words.forEach((word, i) => {
        const token = word[0].toLowerCase() + word.slice(1);
        const size = token.length;
        if (!buckets.has(size)) buckets.set(size, []);
        buckets.get(size).push(token);
        show("GROUP", "Append " + token + " to the length " + size + " group.", () => build(i, size));
    });
    for (const size of lengths()) {
        for (const word of buckets.get(size)) {
            output.push(word);
            show("APPEND", "Read length " + size + " in input order.", () => build(-1, size));
        }
    }
    output[0] = output[0][0].toUpperCase() + output[0].slice(1);
    return show("COMPLETE", "Capitalize the first letter.", () => build(-1), output.join(" "));
}

export default {
    id: 1451, title, stageOnly: true,
    subtitle: "Group words by length, preserving arrival order within each group. Read shortest to longest and capitalize the first letter.",
    fields: [
        {"key":"text","type":"text","label":"Sentence","placeholder":"Leetcode is cool"}
    ],
    presets: [
        {"name":"Mixed lengths","input":{"text":"Leetcode is cool"}},
        {"name":"Stable ties","input":{"text":"Keep calm and code on"}},
        {"name":"Single word","input":{"text":"Hello"}}
    ],
    randomInput() {
        const words = ["a", "red", "fox", "can", "jump", "quite", "high"];
        return { text: "Today " + Array.from({ length: 4 }, () => words[roll(words.length)]).join(" ") };
    },
    code: `class Solution {
public:
    string arrangeWords(string text) {
        stringstream ss(text);
        string tok;
        // Use bucket sort
        map<int, vector<string>> bucket;

        while (ss >> tok)
        {
            tok[0] = tolower(tok[0]);
            bucket[tok.size()].push_back(tok);
        }

        string ret = "";

        for (auto &b : bucket)
            for (auto &s : b.second)
                ret += s + " ";

        while (ret.size() && ret.back() == ' ')
            ret.pop_back();

        ret[0] = toupper(ret[0]);

        return ret;
    }
};`.split("\n"),
    trace
};
