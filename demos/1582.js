import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1582. Special Positions in a Binary Matrix";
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
        const snapshot = structuredClone(build());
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

function trace({ mat }) {
    const show = playback();
    if (typeof mat === "string") mat = JSON.parse(mat);
    const n = mat[0]?.length;
    if (!n || mat.some(r => r.length !== n || !r.every(x => x === 0 || x === 1)))
        throw Error("Enter a rectangular binary matrix.");
    const row = mat.map(() => []), col = Array.from({ length: n }, () => []), special = new Set();
    let active = -1;
    const rows = () => [
        ...mat.map((r, i) => ["Row " + i, r, r.map((x, j) =>
            x && special.has(i) ? "emerald" : i === active ? "brass" : x && row[i].includes(j) ? "teal" : "neutral")]),
        ["Col sum", col.map(c => c.length)], ["Row sum", row.map(r => r.length)],
        ["Special", [special.size], ["emerald"]]
    ];
    for (let i = 0; i < mat.length; ++i) {
        active = i;
        for (let j = 0; j < n; ++j) {
            if (mat[i][j]) {
                row[i].push(j);
                col[j].push(i);
            }
        }
        show("INDEX", "Recorded " + row[i].length + " ones in row " + i + ".", rows);
    }
    row.forEach((r, i) => {
        active = i;
        const hit = r.length === 1 && col[r[0]].length === 1;
        if (hit) special.add(i);
        show("CHECK", hit ? "Only one in row " + i + " and column " + r[0] + "." :
            r.length === 1 ? "Another row shares column " + r[0] + "." : "Row " + i + " contains " + r.length + " ones.", rows);
    });
    active = -1;
    return show("COMPLETE", "Special positions = " + special.size, rows, special.size);
}

export default {
    id: 1582, title, stageOnly: true,
    subtitle: "Record where each one occurs and test whether it is alone in both directions.",
    fields: [
        {"key":"mat","type":"text","label":"Binary matrix (JSON)","placeholder":"[[1,0,0],[0,0,1],[1,0,0]]"}
    ],
    presets: [
        {"name":"Shared column","input":{"mat":"[[1,0,0],[0,0,1],[1,0,0]]"}},
        {"name":"Rectangular","input":{"mat":"[[0,1,0,0],[1,0,0,0]]"}},
        {"name":"Empty rows","input":{"mat":"[[0,0],[0,0]]"}},
        {"name":"Multiple ones","input":{"mat":"[[1,1,0],[0,0,1]]"}}
    ],
    randomInput() {
        return { mat: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => +!roll(4)))) };
    },
    code: `class Solution {
public:
    int numSpecial(vector<vector<int>>& mat) {
        int m = mat.size();
        int n = mat[0].size();

        vector<vector<int>> row(m);
        vector<vector<int>> col(n);

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (mat[i][j])
                {
                    row[i].push_back(j);
                    col[j].push_back(i);
                }

        int cnt = 0;

        for (int i = 0; i < m; ++i)
            if (row[i].size() == 1 && col[row[i][0]].size() == 1)
                ++ cnt;

        return cnt;
    }
};`.split("\n"),
    trace
};
