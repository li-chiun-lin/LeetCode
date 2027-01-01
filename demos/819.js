import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "819. Most Common Word";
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
                const top = 62;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ paragraph, banned }) {
    const ban = new Set(typeof banned === "string" ? JSON.parse(banned) : banned);
    const tokens = paragraph.replace(/[^a-zA-Z]/g, " ").match(/\S+/g) ?? [];
    const hist = new Map(), show = playback();
    let best = "", max = 0, focus = "";
    function rows() {
        const keys = [...hist.keys()].sort();
        const start = Math.max(0, keys.indexOf(focus) - 3);
        const words = keys.slice(start, start + 4);
        return [
            ["Word", [focus || "–"], [ban.has(focus) ? "crimson" : "brass"]],
            ["Allowed", words, words.map(w => w === focus ? "brass" : "neutral")],
            ["Counts", words.map(w => hist.get(w)), words.map(() => "teal")],
            ["Leader", [best || "–", max], ["emerald", "emerald"]]
        ];
    }
    show("TOKENIZE", tokens.length + " words separated by nonletters.",
        () => [["Tokens", [tokens.slice(0, 8).join(" · ")]], ["Banned", [...ban].slice(0, 4)]]);
    for (const token of tokens) {
        focus = token.toLowerCase();
        if (ban.has(focus)) show("SKIP", "This word is banned.", rows);
        else {
            hist.set(focus, (hist.get(focus) ?? 0) + 1);
            show("COUNT", "Increment the lowercase word count.", rows);
        }
    }
    for (focus of [...hist.keys()].sort()) {
        if (max < hist.get(focus)) {
            max = hist.get(focus);
            best = focus;
        }
        show("COMPARE", "Only a strictly higher count changes the leader.", rows);
    }
    focus = best;
    return show("COMPLETE", "Highest allowed count · " + max, rows, best);
}

export default {
    id: 819, title, stageOnly: true,
    subtitle: "Replace punctuation with spaces, lowercase each token and scan the allowed counts in lexical order.",
    fields: [
        {"key":"paragraph","type":"text","label":"Paragraph","placeholder":"Bob hit a ball, the hit BALL flew far after it was hit."},
        {"key":"banned","type":"text","label":"Banned words (JSON)","placeholder":"[\"hit\"]"}
    ],
    presets: [
        {"name":"Ball game","input":{"paragraph":"Bob hit a ball, the hit BALL flew far after it was hit.","banned":"[\"hit\"]"}},
        {"name":"Mixed case","input":{"paragraph":"Red! blue, RED.","banned":"[]"}},
        {"name":"Skip the leader","input":{"paragraph":"Tea tea tea, milk milk.","banned":"[\"tea\"]"}}
    ],
    randomInput() {
        const word = ["sun", "moon", "star"][roll(3)];
        return { paragraph: word + " and sky, " + word + " and " + word + "!", banned: '["and"]' };
    },
    code: `class Solution {
public:
    void to_lower(string &s)
    {
        for (char &c : s)
            c = tolower(c);
    }
\x20\x20\x20\x20
    string mostCommonWord(string paragraph, vector<string>& banned) {
        map<string, int> hist;
        map<string, bool> ban;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (string &s : banned)
            ban[s] = true;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char &c : paragraph)
            if (! isalpha(c))
                c = ' ';
\x20\x20\x20\x20\x20\x20\x20\x20
        stringstream ss(paragraph);
        string tok = "";
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ss >> tok)
        {
            to_lower(tok);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (! ban[tok])
                ++ hist[tok];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int m = 0;
        string str = "";
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &p : hist)
        {
            if (m < p.second)
            {
                m = p.second;
                str = p.first;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return str;
    }
};`.split("\n"),
    trace
};
