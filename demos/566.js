import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill } from "../site/atelier_svg.js";

const title = "566. Reshape the Matrix";
const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;

    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const {rows, height = 0} = snapshot;
                const bottom = 72 + height + rows.length * 49;
                const svg = createAtelierCanvas(w, bottom + 72, note);
                drawAtelierHeader(svg, {width: w, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 116, 33, 190, 28, "Row-major copy", {...TONES.indigo, fontSize: 14});
                rows.forEach(([label, cells, focus, marks = []], r) => {
                    const y = 96 + height + r * 49;
                    const left = mobile ? 110 : 184;
                    drawPill(svg, left / 2, y, left - 16, 34, label, {...TONES.indigo, fontSize: mobile ? 14 : 16});
                    const pitch = (w - left - 12) / Math.max(1, cells.length);
                    cells.forEach((value, i) => {
                        const tone = i === focus ? TONES.brass : marks.includes(i) ? TONES.teal : TONES.neutral;
                        drawPill(svg, left + (i + .5) * pitch, y, pitch - 4, 36, String(value),
                            {...tone, fontSize: mobile ? 15 : 18});
                    });
                });
                drawPill(svg, w / 2, bottom + 32, w - 32, 44, note,
                    {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function trace({mat, r, c}) {
    if (typeof mat === "string") {
        mat = mat.trim();
        mat = mat.startsWith("[") ? JSON.parse(mat) : mat ? mat.split(/[;/]/).map(row =>
            row.trim().split(/\s*,\s*|\s+/).map(x => x ? Number(x) : NaN)) : [];
    }
    check(Array.isArray(mat) && mat.every(row => Array.isArray(row) &&
        row.length === mat[0].length && row.every(Number.isInteger)), "Enter rectangular rows of integers.");
    check([r,c].every(x => Number.isInteger(x) && x > 0), "Use positive dimensions.");
    const show = playback(), m = mat.length, n = mat[0]?.length ?? 0;
    function grid(label, data, index = -1) {
        const width = data[0]?.length || 1;
        const y = Math.floor(index / width), x = index % width;
        const top = Math.max(0, Math.min(y - 3, data.length - 7));
        const left = Math.max(0, Math.min(x - 3, width - 7));
        return data.slice(top, top + 7).map((row, k) =>
            [label + (top+k), row.slice(left, left+7), top+k === y ? x-left : -1]);
    }
    if (m*n !== r*c)
        return show("COMPLETE", "Cell counts differ. Keep the original.", () => ({rows: grid("Input ", mat)}), mat);
    const out = Array.from({length: r}, () => Array(c).fill("·"));
    let s = 0;
    for (let i = 0; i < r; i++) {
        for (let j = 0; j < c; j++, s++) {
            const a = Math.floor(s/n), b = s%n;
            out[i][j] = mat[a][b];
            show("COPY", "s = " + s + "    (" + a + "," + b + ") → (" + i + "," + j + ")",
                () => ({rows: [...grid("Input ", mat, s), ...grid("Output ", out, s)]}));
        }
    }
    return show("COMPLETE", "Copied " + s + " cells into " + r + " × " + c + ".",
        () => ({rows: [...grid("Input ", mat), ...grid("Output ", out)]}), out);
}

export default {
    id: 566, title, stageOnly: true,
    subtitle: "Use one flat offset to read the source while filling each output row.",
    fields: [
        {"key":"mat","label":"Matrix · JSON or rows with ; or /","type":"text","placeholder":"[[1,2],[3,4]]"},
        {"key":"r","label":"r","type":"number","placeholder":"1"},
        {"key":"c","label":"c","type":"number","placeholder":"4"}
    ],
    presets: [
        {"name":"Wide","input":{"mat":"[[1,2],[3,4]]","r":1,"c":4}},
        {"name":"Tall","input":{"mat":"1,2,3;4,5,6","r":3,"c":2}},
        {"name":"Mismatch","input":{"mat":"1,2/3,4","r":2,"c":4}},
        {"name":"Singleton","input":{"mat":"[[0]]","r":1,"c":1}}
    ],
    randomInput() {
        const mat = Array.from({length: 2}, () => Array.from({length: 3}, () => roll(19)-9));
        return {mat: JSON.stringify(mat), r: 3, c: 2};
    },
    code: `class Solution {
public:
    vector<vector<int>> matrixReshape(vector<vector<int>>& mat, int r, int c) {
        int m = mat.size();
        int n = mat[0].size();
\x20\x20\x20\x20\x20\x20\x20\x20
        if (r * c != m * n)
            return mat;
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<vector<int>> ret(r, vector<int>(c));
        int s = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < r; ++i)
            for (int j = 0; j < c; ++j, ++s)
                ret[i][j] = mat[s / n][s % n];
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace: trace
};
