import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "890. Find and Replace Pattern";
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

function trace({ words, pattern }) {
    const list = typeof words === "string" ? JSON.parse(words) : words;
    if (!/^[a-z]+$/.test(pattern) || !Array.isArray(list) ||
        !list.every(w => typeof w === "string" && w.length === pattern.length && /^[a-z]+$/.test(w)))
        throw Error("Use lowercase words of the same length as the pattern.");
    const show = playback(), result = [];
    for (const word of list) {
        const p2w = Array(26).fill(-1), w2p = Array(26).fill(-1);
        let match = true;
        for (let i = 0; i < pattern.length && match; i++) {
            const p = pattern.charCodeAt(i) - 97, w = word.charCodeAt(i) - 97;
            const fresh = p2w[p] === -1 && w2p[w] === -1;
            if (fresh) {
                p2w[p] = w;
                w2p[w] = p;
            } else if (p2w[p] !== w || w2p[w] !== p) match = false;
            const phase = !match ? "REJECT" : fresh ? "BIND" : "REUSE";
            show(phase, match ? "Both directions agree at index " + i + "." : "A letter already has a different partner.", () => {
                const letter = index => index < 0 ? "∅" : String.fromCharCode(97 + index);
                const tone = match ? "teal" : "crimson";
                return { rows: [
                    ["Pattern", [pattern, pattern[i]], ["neutral", "brass"]],
                    ["Candidate", [word, word[i]], ["neutral", tone]],
                    ["Forward", [pattern[i] + " → " + letter(p2w[p])], [tone]],
                    ["Reverse", [word[i] + " → " + letter(w2p[w])], [tone]],
                    ["Kept", [result.join(" · ") || "∅"], ["emerald"]]
                ] };
            });
        }
        if (match) {
            result.push(word);
            show("ACCEPT", "Every letter pair agrees.", () => ({ rows: [
                ["Pattern", [pattern]], ["Match", [word], ["teal"]], ["Kept", [result.join(" · ")], ["emerald"]]
            ] }));
        }
    }
    return show("COMPLETE", "Matching words · " + result.length, () => ({ rows: [
        ["Pattern", [pattern]], ["Matches", [result.join(" · ") || "∅"], ["emerald"]]
    ] }), result);
}

export default {
    id: 890, title, stageOnly: true,
    subtitle: "Check both directions of a fresh letter mapping for every candidate.",
    fields: [
        { key: "words", type: "text", label: "Words (JSON)", placeholder: "[\"abc\",\"deq\",\"mee\",\"aqq\",\"dkd\",\"ccc\"]" },
        { key: "pattern", type: "text", label: "Pattern", placeholder: "abb" }
    ],
    presets: [
        { name: "Repeated suffix", input: {"words":"[\"abc\",\"deq\",\"mee\",\"aqq\",\"dkd\",\"ccc\"]","pattern":"abb"} },
        { name: "Reverse conflict", input: {"words":"[\"aa\",\"ab\",\"cc\",\"xy\"]","pattern":"ab"} },
        { name: "Mirror", input: {"words":"[\"pop\",\"dad\",\"add\",\"non\"]","pattern":"aba"} }
    ],
    randomInput() {
        const word = () => Array.from({ length: 4 }, () => "abc"[roll(3)]).join("");
        const pattern = word();
        return { words: JSON.stringify([word(), pattern, word(), word()]), pattern };
    },
    code: `class Solution {
public:
    vector<string> findAndReplacePattern(vector<string>& words, string pattern) {
        vector<string> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto w : words)
        {
            vector<int> p2w(26, -1);
            vector<int> w2p(26, -1);
            bool match = true;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < pattern.length() && match; ++i)
            {
                int idxp = pattern[i] - 'a';
                int idxw = w[i] - 'a';
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (p2w[idxp] == -1 && w2p[idxw] == -1)
                {
                    p2w[idxp] = idxw;
                    w2p[idxw] = idxp;
                }
                else if (p2w[idxp] != idxw || w2p[idxw] != idxp)
                    match = false;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (match)
                ret.push_back(w);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
