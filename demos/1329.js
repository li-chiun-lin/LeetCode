import { createAtelierCanvas, drawAtelierHeader, drawPill, drawCard, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1329. Sort the Matrix Diagonally";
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
                const { rows } = state;
                const cols = Math.max(1, ...rows.map(([, cells]) => cells.length));
                const pitch = Math.min(76, (width - 112) / cols);
                const height = 156 + rows.length * 50;
                const svg = createAtelierCanvas(width, height, note);
                drawCard(svg, 12, 64, width - 24, height - 134);
                const left = (width - pitch * cols + 76) / 2;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 75 + r * 50 + 22;
                    drawPill(svg, left - 40, y, 70, 28, label, TONES.indigo);
                    cells.forEach((value, c) => {
                        const x = left + pitch * (c + 0.5);
                        drawPill(svg, x, y, pitch - 3, Math.min(38, pitch), value,
                            { ...(TONES[colors[c]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 18 });
                    });
                });
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ mat }) {
    const a = typeof mat === "string" ? JSON.parse(mat) : structuredClone(mat);
    if (!Array.isArray(a) || !a[0]?.length || !a.every(row => Array.isArray(row)
        && row.length === a[0].length && row.every(Number.isInteger))) throw Error("Enter a rectangular integer matrix.");
    const show = playback(), m = a.length, n = a[0].length;
    function build(s, t, buf = []) {
        const x = Math.max(0, Math.min(t, n - 7)), y = Math.max(0, Math.min(s, m - 8));
        const rows = a.slice(y, y + 8).map((row, i) => {
            const cells = row.slice(x, x + 7);
            return ["Row " + (i + y), cells, cells.map((_, j) => s < 0 ? "teal"
                : i + y - s === j + x - t ? "brass" : "neutral")];
        });
        if (buf.length) rows.push(["Buffer", buf.slice(0, 7), buf.map(() => "indigo")]);
        return { caption: "Columns " + x + "–" + Math.min(x + 6, n - 1), rows };
    }
    function travel(s, t) {
        const buf = [];
        for (let i = s, j = t; i < m && j < n; i++, j++) buf.push(a[i][j]);
        show("COLLECT", "Read southeast from (" + s + ", " + t + ").", () => build(s, t, buf));
        buf.sort((x, y) => x - y);
        for (let k = 0; k < buf.length; k++) a[s + k][t + k] = buf[k];
        show("WRITE", "Write back " + buf.length + " values in ascending order.", () => build(s, t, buf));
    }
    for (let s = m - 1; s >= 0; s--) travel(s, 0);
    for (let t = 1; t < n; t++) travel(0, t);
    return show("COMPLETE", (m + n - 1) + " diagonals sorted.", () => build(-1, -1), a);
}

export default {
    id: 1329, title, stageOnly: true,
    subtitle: "Collect, sort and rewrite each diagonal from its upper-left end.",
    fields: [
        {"key":"mat","type":"text","label":"Matrix (JSON)","placeholder":"[[3,3,1,1],[2,2,1,2],[1,1,1,2]]"}
    ],
    presets: [
        {"name":"Rectangle","input":{"mat":"[[3,3,1,1],[2,2,1,2],[1,1,1,2]]"}},
        {"name":"Descending","input":{"mat":"[[9,8,7],[6,5,4],[3,2,1]]"}},
        {"name":"Single row","input":{"mat":"[[4,1,2]]"}}
    ],
    randomInput() {
        return { mat: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => 1 + roll(30)))) };
    },
    code: `class Solution {
    void travel(vector<vector<int>>& mat, int s, int t)
    {
        int m = mat.size();
        int n = mat[0].size();

        vector<int> buf;

        int i = s;
        int j = t;

        while (i < m && j < n)
        {
            buf.push_back(mat[i][j]);
            ++ i;
            ++ j;
        }

        i = s;
        j = t;
        int k = 0;

        sort(begin(buf), end(buf));

        while (i < m && j < n)
        {
            mat[i][j] = buf[k ++];
            ++ i;
            ++ j;
        }
    }

public:
    vector<vector<int>> diagonalSort(vector<vector<int>>& mat) {
        int m = mat.size();
        int n = mat[0].size();

        for (int s = m - 1; s >= 0; --s)
            travel(mat, s, 0);

        for (int s = 1; s < n; ++ s)
            travel(mat, 0, s);

        return mat;
    }
};`.split("\n"),
    trace
};
