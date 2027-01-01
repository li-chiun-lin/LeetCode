import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "960. Delete Columns to Make Sorted III";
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
                const left = width === 420 ? 112 : 170;
                const space = width - left - 26;
                let bottom = 76;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 14 + String(v).length * 9));
                    const count = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += Math.ceil(cells.length / count) * 44 + 8;
                    return { label, cells, colors, count, top };
                });
                const svg = createAtelierCanvas(width, bottom + 72, note);
                const tone = done ? result === false ? "crimson" : "emerald" : "brass";
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: tone });
                drawCard(svg, 16, 64, width - 32, bottom - 62);
                const pill = (x, y, w, value, color = "neutral") =>
                    drawPill(svg, x, y, w, 32, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, count, top } of bands) {
                    pill((left + 22) / 2, top + 20, left - 30, label, "indigo");
                    const pitch = space / count;
                    cells.forEach((v, i) => pill(left + (i % count + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / count), pitch - 4, v, colors[i]));
                }
                drawPill(svg, width / 2, bottom + 36, width - 32, 42, note,
                    { ...TONES[done ? tone : "teal"], fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace(input) {
    const strs = typeof input.strs === "string" ? JSON.parse(input.strs) : input.strs;
    if (!Array.isArray(strs) || !strs.length || strs.some(s => typeof s !== "string" || !s.length || s.length !== strs[0].length))
        throw Error("Enter equal-length strings.");
    const n = strs[0].length, show = playback();
    const dp = Array(n).fill(1);
    let start = n - 1, next = -1, conflict = -1;
    const build = () => {
        const cols = Array.from({ length: n }, (_, i) => i);
        if (n > 7) {
            const from = Math.max(start + 1, next - 2);
            cols.splice(0, n, start, ...cols.slice(from, from + 6));
        }
        const colors = cols.map(k => k === start ? "brass" : k === next ? "teal" : "neutral");
        const first = Math.max(0, Math.min(conflict - 2, strs.length - 6));
        return [
            ["Column", cols, colors],
            ...strs.slice(first, first + 6).map((s, i) => ["Row " + (first + i), cols.map(k => s[k]),
                first + i === conflict ? colors.map(c => c === "neutral" ? c : "crimson") : colors]),
            ["Length", cols.map(k => dp[k]), colors]
        ];
    };
    show("INITIALIZE", "Each column alone gives a chain of length one.", build);
    for (let i = n - 2; i >= 0; --i) {
        start = i;
        for (let j = i + 1; j < n; ++j) {
            next = j;
            conflict = strs.findIndex(s => s[i] > s[j]);
            if (conflict < 0) {
                dp[i] = Math.max(dp[i], dp[j] + 1);
                show("EXTEND", "Via column " + j + ", best at " + i + " is now " + dp[i] + ".", build);
            } else {
                show("SKIP", "Row " + conflict + " decreases from " + i + " to " + j + ".", build);
            }
        }
    }
    const best = Math.max(...dp);
    start = dp.indexOf(best);
    next = conflict = -1;
    return show("RETURN " + (n - best), "Keep " + best + " of " + n + " columns.", build, n - best);
}

export default {
    id: 960, title, stageOnly: true,
    subtitle: "Extend a column chain only if every row stays nondecreasing.",
    fields: [
        {"key":"strs","type":"text","label":"Equal-length rows (JSON)","placeholder":"[\"babca\",\"bbazb\"]"}
    ],
    presets: [
        {"name":"Shared chain","input":{"strs":"[\"babca\",\"bbazb\"]"}},
        {"name":"Descending","input":{"strs":"[\"edcba\"]"}},
        {"name":"Sorted","input":{"strs":"[\"ghi\",\"def\",\"abc\"]"}}
    ],
    randomInput() {
        const rows = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => "abcd"[roll(4)]).join(""));
        return { strs: JSON.stringify(rows) };
    },
    code: String.raw`class Solution {
public:
    int minDeletionSize(vector<string>& strs) {
        int n = strs[0].size();
        vector<int> dp(n, 1);

        for (int i = n - 2; i >= 0; --i)
        {
            for (int j = i + 1; j < n; ++j)
            {
                bool flag = true;

                for (string& s : strs)
                    if (s[i] > s[j])
                    {
                        flag = false;
                        break;
                    }

                if (flag)
                    dp[i] = max(dp[i], dp[j] + 1);
            }
        }

        int k = 0;

        for (int x : dp)
            k = max(k, x);

        return n - k;
    }
};`.split("\n"),
    trace
};
