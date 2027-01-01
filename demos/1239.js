import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1239. Maximum Length of a Concatenated String with Unique Characters";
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

function trace({ arr }) {
    const words = typeof arr === "string" ? JSON.parse(arr) : arr;
    if (!words.length || words.length > 16 || !words.every(w => /^[a-z]+$/.test(w))) throw Error("Use 1–16 lowercase words.");
    const show = playback(), data = [];
    let best = 0, answer = "";
    for (const word of words) {
        let bits = 0, dup = false;
        for (const c of word) {
            const bit = 1 << (c.charCodeAt(0)-97);
            if (bits & bit) {
                dup = true;
                break;
            }
            bits |= bit;
        }
        if (!dup) data.push({ bits, word });
        show(dup ? "DISCARD" : "ENCODE", dup ? "A letter repeats within this word." : "Set one bit for each letter.", () => [
            ["Word", [word], [dup ? "crimson" : "brass"]],
            ["Mask", [bits.toString(2).padStart(26,"0")], ["indigo"]],
            ["Usable", data.map(d => d.word)]
        ]);
    }
    function dfs(i, mask, acc, chosen) {
        const build = () => [
            ["Candidate", [data[i]?.word ?? "∅"], ["brass"]],
            ["Chosen", [chosen || "∅"], ["teal"]],
            ["Used bits", [mask.toString(2).padStart(26,"0")], ["indigo"]],
            ["Length", [acc, "Best " + best], ["teal","emerald"]]
        ];
        if (i < 0) {
            if (acc > best) {
                best = acc;
                answer = chosen;
            }
            show("LEAF", "Compare this subsequence with the best.", build);
            return;
        }
        show("SKIP", "Explore without the candidate first.", build);
        dfs(i-1, mask, acc, chosen);
        const { bits, word } = data[i];
        if (bits & mask) {
            show("CONFLICT", "A shared bit blocks the take branch.", build);
            return;
        }
        show("TAKE", "Disjoint masks allow this word.", build);
        dfs(i-1, mask | bits, acc + word.length, word + chosen);
    }
    dfs(data.length-1, 0, 0, "");
    return show("COMPLETE", "Maximum length · " + best, () => [
        ["One choice", [answer || "∅"], ["emerald"]], ["Length", [best], ["teal"]]
    ], best);
}

export default {
    id: 1239, title, stageOnly: true,
    subtitle: "Filter repeated letters, then explore skip and take branches from right to left.",
    fields: [
        {"key":"arr","type":"text","label":"Words (JSON)","placeholder":"[\"un\",\"iq\",\"ue\"]"}
    ],
    presets: [
        {"name":"Overlap","input":{"arr":"[\"un\",\"iq\",\"ue\"]"}},
        {"name":"Longer choice","input":{"arr":"[\"cha\",\"r\",\"act\",\"ers\"]"}},
        {"name":"Internal repeats","input":{"arr":"[\"aa\",\"bb\",\"abc\",\"de\"]"}}
    ],
    randomInput() {
        return { arr: JSON.stringify(Array.from({length: 5}, () =>
            Array.from({length: 1 + roll(3)}, () => "abcdefghi"[roll(9)]).join(""))) };
    },
    code: `class Solution {
    void dfs(vector<pair<int, int>>& data, int i, int mask, int acc, int& ret)
    {
        if (i < 0)
        {
            ret = max(ret, acc);
            return ;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // don't take
        dfs(data, i - 1, mask, acc, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        // can't take
        if (data[i].first & mask)
            return ;
\x20\x20\x20\x20\x20\x20\x20\x20
        // take
        dfs(data, i - 1, mask | data[i].first, acc + data[i].second, ret);
    }
\x20\x20\x20\x20
public:
    int maxLength(vector<string>& arr) {
        int n = arr.size();
        vector<pair<int, int>> data;
\x20\x20\x20\x20\x20\x20\x20\x20
        // pre-process
        for (int i = 0; i < n; ++i)
        {
            int b = 0;
            int dup = false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (char c : arr[i])
            {
                int x = 1 << (c - 'a');
                if (b & x)
                {
                    dup = true;
                    break;
                }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                b |= x;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // skip arr[i] if it already contains duplicated chars.
            if (dup)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            data.push_back({b, arr[i].size()});
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(data, data.size() - 1, 0, 0, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
