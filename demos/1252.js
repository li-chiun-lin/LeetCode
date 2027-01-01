import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1252. Cells with Odd Values in a Matrix";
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
        const { rows, board } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + 260;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(45, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, board);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function plot(svg, width, board) {
    const cols = board[0].length;
    const pitch = Math.min(54, (width - 56) / cols, 240 / board.length);
    board.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j + 0.5 - cols / 2) * pitch;
        const y = 202 + (i + 0.5 - board.length / 2) * pitch;
        const tone = TONES[color];
        drawCard(svg, x - pitch * .46, y - pitch * .46, pitch * .92, pitch * .92,
            tone.border, Math.min(1.5, pitch / 10), tone.fill, pitch * .15);
        if (pitch >= 14) svg.appendChild(svgEl("text", {
            x, y, fill: tone.fg, "text-anchor": "middle", "dominant-baseline": "central",
            "font-family": FONT_MONO, "font-size": Math.min(20, pitch * .48, pitch * 1.25 / String(value).length)
        }, value));
    }));
}

function trace({ m, n, indices }) {
    const updates = JSON.parse(indices);
    if (![m, n].every(x => Number.isInteger(x) && x >= 1 && x <= 50)
        || !Array.isArray(updates) || !updates.every(p => Array.isArray(p) && p.length === 2
            && p.every((v, i) => Number.isInteger(v) && v >= 0 && v < (i ? n : m))))
        throw Error("Use dimensions 1–50 and valid row, column pairs.");
    const show = playback(), rr = Array(m).fill(0), cc = Array(n).fill(0);
    let count = 0;
    const build = (r, c, scanning = false) => ({
        board: rr.map((a, i) => cc.map((b, j) => {
            const active = scanning ? i === r && j === c : i === r || j === c;
            const checked = scanning && i * n + j <= r * n + c;
            return [a + b, active ? "brass" : checked && (a + b) % 2 ? "teal" : "neutral"];
        })),
        rows: [["Row hits", rr, rr.map((_, i) => i === r ? "brass" : "neutral")],
            ["Col hits", cc, cc.map((_, j) => j === c ? "brass" : "neutral")],
            ["Odd cells", [count], ["teal"]]]
    });
    for (const [r, c] of updates) {
        rr[r]++;
        cc[c]++;
        show("INCREMENT", "Add one to row " + r + " and column " + c + ".", () => build(r, c));
    }
    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            const odd = (rr[i] + cc[j]) % 2;
            if (odd) count++;
            show("PARITY", rr[i] + " + " + cc[j] + (odd ? " is odd." : " is even."), () => build(i, j, true));
        }
    }
    return show("COMPLETE", count + " odd cells in teal.", () => build(m, n, true), count);
}

export default {
    id: 1252, title, stageOnly: true,
    subtitle: "Track row and column counts separately, then test each sum for odd parity.",
    fields: [
        {"key":"m","type":"number","label":"Rows","placeholder":"2"},
        {"key":"n","type":"number","label":"Columns","placeholder":"3"},
        {"key":"indices","type":"text","label":"Updates (JSON)","placeholder":"[[0,1],[1,1]]"}
    ],
    presets: [
        {"name":"Same column","input":{"m":2,"n":3,"indices":"[[0,1],[1,1]]"}},
        {"name":"Repeated","input":{"m":3,"n":3,"indices":"[[1,1],[1,1]]"}},
        {"name":"Cross","input":{"m":4,"n":5,"indices":"[[2,3]]"}}
    ],
    randomInput() {
        const m = 2 + roll(4), n = 2 + roll(5);
        return { m, n, indices: JSON.stringify(Array.from({ length: 4 }, () => [roll(m), roll(n)])) };
    },
    code: `class Solution {
public:
    int oddCells(int m, int n, vector<vector<int>>& indices) {
        vector<int> rr(m);
        vector<int> cc(n);

        for (auto &i : indices)
        {
            ++ rr[i[0]];
            ++ cc[i[1]];
        }

        int cnt = 0;

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if ((rr[i] + cc[j]) % 2)
                    ++ cnt;

        return cnt;
    }
};`.split("\n"),
    trace
};
