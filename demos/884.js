import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "884. Uncommon Words from Two Sentences";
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
                const top = 64;
                const height = top + 92 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 132);
                const left = width === 420 ? 122 : 184;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 36 + r * 54;
                    drawPill(svg, (left + 22) / 2, y, left - 34, 30, label, TONES.indigo);
                    const pitch = (width - left - 26) / Math.max(1, cells.length);
                    (cells.length ? cells : ["∅"]).forEach((v, i) => {
                        const limit = Math.floor((pitch - 22) / 5.2);
                        const text = String(v);
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 5, 36,
                            text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                            { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                    });
                });
                drawPill(svg, width / 2, height - 35, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ s1, s2 }) {
    const show = playback(), maps = [new Map(), new Map()], result = [];
    function build(word, source) {
        return { rows: [
            ["Word", [word], ["brass"]],
            ...maps.map((map, i) => ["Sentence " + (i + 1), [map.get(word) ?? 0], [source === i ? "teal" : "neutral"]]),
            ["Kept", [result.join(" · ") || "∅"], ["emerald"]]
        ] };
    }
    for (const [i, sentence] of [s1, s2].entries()) {
        for (const word of sentence.match(/\S+/g) ?? []) {
            maps[i].set(word, (maps[i].get(word) ?? 0) + 1);
            show("COUNT", "Increment the count in sentence " + (i + 1) + ".", () => build(word, i));
        }
    }
    for (const [i, map] of maps.entries()) {
        const other = maps[1 - i];
        for (const word of [...map.keys()].sort()) {
            if (map.get(word) === 1 && !other.has(word)) other.set(word, 0);
            const keep = map.get(word) === 1 && other.get(word) === 0;
            if (keep) result.push(word);
            show(keep ? "KEEP" : "SKIP", keep ? "One occurrence here and none in the other sentence." :
                "The counts fail the one-and-zero test.", () => build(word, i));
        }
    }
    return show("COMPLETE", "Uncommon words · " + result.length, () => ({ rows: maps.map((map, i) =>
        ["Sentence " + (i + 1), [result.filter(w => map.get(w)).join(" · ") || "∅"], ["emerald"]]) }), result);
}

export default {
    id: 884, title, stageOnly: true,
    subtitle: "Count each sentence separately and scan the two maps in lexical order.",
    fields: [
        { key: "s1", type: "text", label: "First sentence", placeholder: "this apple is sweet" },
        { key: "s2", type: "text", label: "Second sentence", placeholder: "this apple is sour" }
    ],
    presets: [
        { name: "Shared phrase", input: {"s1":"this apple is sweet","s2":"this apple is sour"} },
        { name: "Repeated", input: {"s1":"apple apple","s2":"banana"} },
        { name: "Two passes", input: {"s1":"red plum green","s2":"green blue aqua"} }
    ],
    randomInput() {
        const words = ["lime", "fig", "plum", "pear", "kiwi", "melon"];
        const sentence = () => Array.from({ length: 4 }, () => words[roll(words.length)]).join(" ");
        return { s1: sentence(), s2: sentence() };
    },
    code: `class Solution {
public:
    vector<string> uncommonFromSentences(string s1, string s2) {
        stringstream ss1(s1);
        stringstream ss2(s2);
        string tok = "";
\x20\x20\x20\x20\x20\x20\x20\x20
        map<string, int> h1;
        map<string, int> h2;
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<string> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ss1 >> tok)
            ++ h1[tok];
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ss2 >> tok)
            ++ h2[tok];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &h : h1)
            if (h.second == 1 && h2[h.first] == 0)
                ret.push_back(h.first);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &h : h2)
            if (h.second == 1 && h1[h.first] == 0)
                ret.push_back(h.first);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
