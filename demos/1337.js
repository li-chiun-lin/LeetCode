import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1337. The K Weakest Rows in a Matrix";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 66;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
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

function trace({ mat, k }) {
    const a = typeof mat === "string" ? JSON.parse(mat) : mat;
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) &&
        row.length === a[0].length && row.every((v, i) => v === 0 || (v === 1 && (!i || row[i - 1])))))
        throw Error("Use equal rows with ones before zeros.");
    if (!Number.isInteger(k) || k < 1 || k > a.length) throw Error("Check the number of rows to select.");
    const show = playback(), val = [], ret = [];
    let active = 0, c = 0;
    function build() {
        const start = Math.max(0, Math.min(active - 2, a.length - 6));
        const pairs = active < 0 ? val.slice(0, 6) : val.slice(start, start + 6);
        return { caption: "Weakest " + k + " rows", rows: [
            ...a.slice(start, start + 6).map((row, i) => {
                const r = start + i;
                const offset = active === r ? Math.max(0, c - 7) : 0;
                const cells = row.slice(offset, offset + 8);
                return ["Row " + r, cells, cells.map((v, j) => r === active && j + offset === c ? "brass" :
                    v ? (r === active && j + offset < c ? "teal" : "indigo") : "neutral")];
            }),
            ["Count, ID", pairs.map(p => p.join(",")), pairs.map((_, i) => active < 0 && i < k ? "emerald" : "teal")],
            ["Selected", ret.slice(0, 8), "emerald"]
        ] };
    }
    for (let r = 0; r < a.length; r++) {
        active = r;
        c = 0;
        while (c < a[0].length && a[r][c] === 1) {
            c++;
            show("SCAN", "Row " + r + " · " + c + " leading soldiers so far.", build);
        }
        val.push([c, r]);
        show("STORE", "Record (" + c + ", " + r + ") at the first zero or row end.", build);
    }
    val.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    active = -1;
    show("SORT", "Fewer soldiers first. Smaller row IDs break ties.", build);
    for (let i = 0; i < k; i++) ret.push(val[i][1]);
    return show("COMPLETE", "Take the first " + k + " row IDs." + (k > 8 ? " Showing 8." : ""), build, ret);
}

export default {
    id: 1337, title, stageOnly: true,
    subtitle: "Count leading soldiers and sort by count, then row index.",
    fields: [
        { key: "mat", type: "text", label: "Binary matrix (JSON)" },
        { key: "k", type: "number", label: "Rows to select" }
    ],
    presets: [
        { name: "Mixed rows", input: { mat: "[[1,1,0,0],[1,1,1,1],[1,0,0,0],[1,1,0,0]]", k: 3 } },
        { name: "Tie", input: { mat: "[[1,0],[1,0],[1,1]]", k: 1 } },
        { name: "All rows", input: { mat: "[[1,1],[0,0]]", k: 2 } }
    ],
    randomInput() {
        const mat = Array.from({ length: 5 }, () => {
            const count = roll(7);
            return Array.from({ length: 6 }, (_, i) => Number(i < count));
        });
        return { mat: JSON.stringify(mat), k: 1 + roll(5) };
    },
    trace,
    code: `class Solution {
public:
    vector<int> kWeakestRows(vector<vector<int>>& mat, int k) {
        int m = mat.size();
        int n = mat[0].size();
        vector<int> ret(k);
        vector<pair<int, int>> val(m);

        for (int r = 0; r < m; ++r)
        {
            int c = 0;

            while (c < n && mat[r][c] == 1)
                ++ c;

            val[r] = {c, r};
        }

        sort(begin(val), end(val));

        for (int i = 0; i < k; ++i)
            ret[i] = val[i].second;

        return ret;
    }
};`.split("\n")
};
