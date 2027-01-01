import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1277. Count Square Submatrices with All Ones";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, paint, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 470;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                paint(pill, width, svg);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 42);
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

function readGrid(value) {
    const a = typeof value === "string" ? JSON.parse(value) : structuredClone(value);
    if (!Array.isArray(a) || !a[0]?.length || !a.every(row => Array.isArray(row) &&
        row.length === a[0].length && row.every(v => v === 0 || v === 1)))
        throw Error("Enter a nonempty rectangular binary matrix.");
    return a;
}

function windowOf(a, r, c) {
    const top = Math.max(0, Math.min(r - 3, a.length - 7));
    const left = Math.max(0, Math.min(c - 4, a[0].length - 9));
    const rows = a.slice(top, top + 7).map(row => row.slice(left, left + 9));
    return (pill, width, color) => {
        const pitch = Math.min(46, 250 / rows.length, (width - 64) / rows[0].length);
        rows.forEach((row, i) => row.forEach((v, j) => {
            const x = width / 2 + (j - (row.length - 1) / 2) * pitch;
            const y = 201 + (i - (rows.length - 1) / 2) * pitch;
            pill(x, y, pitch - 3, v, color(i + top, j + left, v), pitch - 3);
        }));
    };
}

function trace({ matrix }) {
    const a = readGrid(matrix), show = playback();
    let total = 0;
    function frame(i, j, sum, done = false) {
        const draw = windowOf(a, i, j), side = a[i][j];
        return (pill, width) => {
            draw(pill, width, (r, c, v) => {
                if (done) return v ? "teal" : "neutral";
                if (r === i && c === j) return "brass";
                if (side && i && j && [i, i - 1].includes(r) && [j, j - 1].includes(c)) return "indigo";
                if (r <= i && r > i - side && c <= j && c > j - side) return "emerald";
                return v && (r < i || r === i && c < j) ? "teal" : "neutral";
            });
            pill(111, 33, 176, a.length + " × " + a[0].length, "indigo", 28);
            pill(width * .28, 359, width * .4, done ? "All cells" : "Sizes · " + side, "brass");
            pill(width * .72, 359, width * .4, "Total · " + sum, "emerald");
        };
    }
    for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < a[i].length; j++) {
            const extend = a[i][j] && i && j;
            const prev = extend ? [a[i - 1][j - 1], a[i - 1][j], a[i][j - 1]] : [];
            if (extend) a[i][j] += Math.min(...prev);
            total += a[i][j];
            if (i * a[0].length + j <= 100) {
                const rule = extend ? "1 + min(" + prev + ") = " : "add ";
                show("CELL", "(" + i + "," + j + ") · " + rule + a[i][j], frame(i, j, total));
            }
        }
    }
    return show("COMPLETE", total + " all-one squares", frame(a.length - 1, a[0].length - 1, total, true), total);
}

export default {
    id: 1277, title, stageOnly: true,
    subtitle: "Each cell counts the sizes of all-one squares ending there.",
    fields: [
        {"key":"matrix","type":"text","label":"Binary matrix (JSON)","placeholder":"[[0,1,1,1],[1,1,1,1],[0,1,1,1]]"}
    ],
    presets: [
        {"name":"Nested squares","input":{"matrix":"[[0,1,1,1],[1,1,1,1],[0,1,1,1]]"}},
        {"name":"Solid block","input":{"matrix":"[[1,1,1],[1,1,1],[1,1,1]]"}},
        {"name":"Gap","input":{"matrix":"[[1,1],[1,0]]"}}
    ],
    randomInput() {
        return { matrix: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => +!!roll(4)))) };
    },
    code: `class Solution {
public:
    int countSquares(vector<vector<int>>& matrix) {
        int ans = 0;

        for (int i = 0; i < size(matrix); ++i)
            for (int j = 0; j < size(matrix[i]); ans += matrix[i][j ++])
                if (matrix[i][j] && i && j)
                    matrix[i][j] += min(min(matrix[i - 1][j - 1], matrix[i - 1][j]), matrix[i][j - 1]);

        return ans;
    }
};`.split("\n"),
    trace
};
