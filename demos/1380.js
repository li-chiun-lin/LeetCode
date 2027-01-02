import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1380. Lucky Numbers in a Matrix";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ matrix }) {
    if (typeof matrix === "string") matrix = JSON.parse(matrix);
    if (!matrix[0]?.length || matrix.some(r => r.length !== matrix[0].length)) throw Error("Enter a rectangular matrix.");
    const show = playback(), row = [], col = [], result = [];
    function rows() {
        return [...matrix.map((r, i) => ["Row " + i, r, r.map((_, j) =>
            row[i] === j ? col[j] === i ? "emerald" : "brass" : col[j] === i ? "teal" : "neutral")]),
            ["Min col", row], ["Max row", col], ["Lucky", result, result.map(() => "emerald")]];
    }
    for (let i = 0; i < matrix.length; i++) {
        let t = 0;
        for (let c = 1; c < matrix[i].length; c++) if (matrix[i][c] < matrix[i][t]) t = c;
        row.push(t);
        show("ROW MIN", "Row " + i + " has minimum " + matrix[i][t] + ".", rows());
    }
    for (let j = 0; j < matrix[0].length; j++) {
        let t = 0;
        for (let r = 1; r < matrix.length; r++) if (matrix[r][j] > matrix[t][j]) t = r;
        col.push(t);
        show("COLUMN MAX", "Column " + j + " has maximum " + matrix[t][j] + ".", rows());
    }
    row.forEach((j, i) => {
        const hit = col[j] === i;
        if (hit) result.push(matrix[i][j]);
        show("CHECK", matrix[i][j] + (hit ? " meets both conditions." : " falls below the column maximum."), rows());
    });
    return show("COMPLETE", "Lucky numbers found = " + result.length, rows(), result);
}

export default {
    id: 1380, title, stageOnly: true,
    subtitle: "Mark row minima and column maxima, then test where their indices meet.",
    fields: [
        {"key":"matrix","type":"text","label":"Matrix (JSON)","placeholder":"[[3,7,8],[9,11,13],[15,16,17]]"}
    ],
    presets: [
        {"name":"Intersection","input":{"matrix":"[[3,7,8],[9,11,13],[15,16,17]]"}},
        {"name":"No match","input":{"matrix":"[[1,4],[3,2]]"}},
        {"name":"One column","input":{"matrix":"[[7],[2],[9]]"}}
    ],
    randomInput() {
        const pool = Array.from({ length: 25 }, (_, i) => i + 1);
        return { matrix: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 4 }, () => pool.splice(roll(pool.length), 1)[0]))) };
    },
    code: `class Solution {
public:
    vector<int> luckyNumbers (vector<vector<int>>& matrix) {
        vector<int> ret;
        int m = matrix.size();
        int n = matrix[0].size();
        vector<int> row(m);
        vector<int> col(n);

        for (int i = 0; i < m; ++i)
        {
            int t = 0;
            for (int c = 1; c < n; ++c)
                if (matrix[i][c] < matrix[i][t])
                    t = c;

            row[i] = t;
        }

        for (int j = 0; j < n; ++j)
        {
            int t = 0;
            for (int r = 1; r < m; ++r)
                if (matrix[r][j] > matrix[t][j])
                    t = r;

            col[j] = t;
        }

        for (int i = 0; i < m; ++i)
            if (col[row[i]] == i)
                ret.push_back(matrix[i][row[i]]);

        return ret;
    }
};`.split("\n"),
    trace
};
