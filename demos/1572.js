import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1572. Matrix Diagonal Sum";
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
    const n = mat.length;
    if (!n || mat.some(r => r.length !== n || !r.every(Number.isInteger))) throw Error("Enter a square integer matrix.");
    let sum = 0, i = 0;
    const rows = () => [
        ...mat.map((r, x) => ["Row " + x, r, r.map((_, y) =>
            x > i || (y !== x && y !== n - x - 1) ? "neutral" :
            x < i ? "emerald" : y === x ? "brass" : "teal")]),
        ["Sum", [sum], ["emerald"]]
    ];
    for (; i < n; ++i) {
        const j = n - i - 1;
        sum += mat[i][i];
        if (i === j) {
            show("CENTER", "Add " + mat[i][i] + " once where the diagonals meet.", rows);
            continue;
        }
        sum += mat[i][j];
        show("DIAGONALS", "Add " + mat[i][i] + " + " + mat[i][j] + " from row " + i + ".", rows);
    }
    return show("COMPLETE", "Diagonal sum = " + sum, rows, sum);
}

export default {
    id: 1572, title, stageOnly: true,
    subtitle: "Add the two diagonal entries in each row, counting the center once.",
    fields: [
        {"key":"mat","type":"text","label":"Square matrix (JSON)","placeholder":"[[1,2,3],[4,5,6],[7,8,9]]"}
    ],
    presets: [
        {"name":"Shared center","input":{"mat":"[[1,2,3],[4,5,6],[7,8,9]]"}},
        {"name":"Even sides","input":{"mat":"[[2,4],[5,1]]"}},
        {"name":"One cell","input":{"mat":"[[8]]"}}
    ],
    randomInput() {
        const length = 3 + roll(3);
        return { mat: JSON.stringify(Array.from({ length }, () => Array.from({ length }, () => 1 + roll(9)))) };
    },
    code: `class Solution {
public:
    int diagonalSum(vector<vector<int>>& mat) {
        int n = mat.size();
        int sum = 0;

        for (int i = 0; i < n; ++i)
        {
            sum += mat[i][i];

            if (i == n - i - 1)
                continue;

            sum += mat[i][n - i - 1];
        }

        return sum;
    }
};`.split("\n"),
    trace
};
