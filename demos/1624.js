import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1624. Largest Substring Between Two Equal Characters";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ s }, first) {
    if (!/^[a-z]+$/.test(s)) throw Error("Enter lowercase letters.");
    const show = playback(first ? "First occurrence" : "Index lists");
    const hist = Array.from({ length: 26 }, () => []);
    const last = Array(26).fill(-1);
    let best = -1, span = 0, left, right, idx;
    function build() {
        const colors = [...s].map((_, i) => i === left || i === right ? "brass"
            : left < i && i < right ? "teal" : "neutral");
        return [
            ["Index", [...s].map((_, i) => i), colors], ["Letters", [...s], colors],
            [first ? "First" : "Indices", first ? [last[idx]] : hist[idx], "indigo"],
            [first ? "Max span" : "Best gap", [first ? span : best], "emerald"]
        ];
    }
    for (let i = 0; i < s.length; i++) {
        idx = s.charCodeAt(i) - 97;
        left = right = i;
        if (!first) {
            hist[idx].push(i);
            show("STORE", "Append " + i + " to the list for " + s[i] + ".", build);
        } else if (last[idx] === -1) {
            last[idx] = i;
            show("FIRST", "Remember the first " + s[i] + " at " + i + ".", build);
        } else {
            left = last[idx];
            span = Math.max(span, i - left);
            show("SPAN", i + " − " + left + " = " + (i - left), build);
        }
    }
    if (first) best = span - 1;
    else for (const [k, list] of hist.entries()) {
        if (list.length < 2) continue;
        idx = k;
        left = list[0];
        right = list.at(-1);
        best = Math.max(best, right - left - 1);
        show("GAP", right + " − " + left + " − 1 = " + (right - left - 1), build);
    }
    return show("COMPLETE", best < 0 ? "No repeated letter. Return −1." :
        "Longest interior length = " + best, build, best);
}

export default {
    id: 1624, title, stageOnly: true,
    subtitle: "Compare the outermost positions of each letter, or retain only its first index.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase letters","placeholder":"abcbada"}
    ],
    presets: [
        {"name":"Nested pairs","input":{"s":"abcbada"}},
        {"name":"Adjacent","input":{"s":"aa"}},
        {"name":"Distinct","input":{"s":"xyz"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 7 }, () => "abcde"[roll(5)]).join("") };
    },
    approaches: [
        { name: "Index lists", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
public:
    int maxLengthBetweenEqualCharacters(string s) {
        vector<vector<int>> hist(26);

        for (int i = 0; i < s.size(); ++i)
            hist[s[i] - 'a'].push_back(i);

        int m = -1;
        for (int i = 0; i < hist.size(); ++i)
        {
            if (hist[i].size() < 2)
                continue;

            m = max(m, hist[i].back() - hist[i][0] - 1);
        }

        return m;
    }
};`.split("\n") },
        { name: "First index and maximum span", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
public:
    int maxLengthBetweenEqualCharacters(string s) {
        vector<int> last(26, -1);
        int ret = 0;

        for (int i = 0; i < s.size(); ++i)
        {
            int idx = s[i] - 'a';

            if (last[idx] == -1)
                last[idx] = i;
            else
                ret = max(ret, i - last[idx]);
        }

        return ret - 1;
    }
};`.split("\n") }
    ]
};
