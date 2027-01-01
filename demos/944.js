import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "944. Delete Columns to Make Sorted";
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
                const left = width === 420 ? 110 : 168;
                const height = 154 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 99 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ strs }) {
    const a = JSON.parse(strs);
    if (!Array.isArray(a) || !a.length || !a.every(s => typeof s === "string" && s.length && s.length === a[0].length))
        throw Error("Enter nonempty strings of equal length.");
    const show = playback(), n = a[0].length, deleted = new Set();
    let row = 0, col = 0;
    function build() {
        const x = Math.max(0, Math.min(col - 3, n - 7));
        const y = Math.max(0, Math.min(row - 3, a.length - 6));
        const cols = Array.from({ length: Math.min(n, 7) }, (_, i) => x + i);
        return [
            ["Column", cols, cols.map(j => j === col ? "brass" : "neutral")],
            ...a.slice(y, y + 6).map((s, i) => ["Row " + (y + i), cols.map(j => s[j]),
                cols.map(j => deleted.has(j) ? "crimson" : j < col ? "teal" :
                    j === col && [row, row - 1].includes(y + i) ? "brass" : "neutral")]),
            ["Deleted", [deleted.size], ["crimson"]]
        ];
    }
    show("START", "Compare adjacent rows in each column.", build);
    for (; col < n; col++) {
        for (row = 1; row < a.length; row++) {
            const u = a[row - 1][col], v = a[row][col];
            if (u > v) {
                deleted.add(col);
                show("DELETE", u + " > " + v + " · skip the rest of this column.", build);
                break;
            }
            show("COMPARE", u + " ≤ " + v + " · still sorted.", build);
        }
    }
    return show("COMPLETE", "Columns to delete · " + deleted.size, build, deleted.size);
}

export default {
    id: 944, title, stageOnly: true,
    subtitle: "Scan each column downward and stop at its first inversion.",
    fields: [
        {"key":"strs","type":"text","label":"Equal-length strings (JSON)","placeholder":"[\"cba\",\"daf\",\"ghi\"]"}
    ],
    presets: [
        {"name":"Mixed","input":{"strs":"[\"cba\",\"daf\",\"ghi\"]"}},
        {"name":"Sorted","input":{"strs":"[\"a\",\"b\"]"}},
        {"name":"Descending","input":{"strs":"[\"zyx\",\"wvu\",\"tsr\"]"}}
    ],
    randomInput() {
        return { strs: JSON.stringify(Array.from({ length: 4 }, () =>
            Array.from({ length: 5 }, () => "abcdef"[roll(6)]).join(""))) };
    },
    code: `class Solution {
public:
    int minDeletionSize(vector<string>& strs) {
        int m = strs.size();
        int n = strs[0].size();
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int j = 0; j < n; ++j)
            for (int i = 1; i < m; ++i)
            {
                if (strs[i - 1][j] > strs[i][j])
                {
                    ++ cnt;
                    break;
                }
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
    trace
};
