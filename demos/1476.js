import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1476. Subrectangle Queries";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ rectangle, ops }) {
    const show = playback();
    const grid = typeof rectangle === "string" ? JSON.parse(rectangle) : structuredClone(rectangle);
    if (!grid.length || !grid[0].length || grid.some(row => row.length !== grid[0].length))
        throw Error("Supply a nonempty rectangular matrix.");
    const result = [];
    let r = -1, c = -1, bottom = -1, right = -1, active = -1;
    const build = () => [
        ["Column", grid[0].map((_, i) => i)],
        ...grid.map((row, i) => ["Row " + i, row, row.map((_, j) =>
            i >= r && i <= bottom && j >= c && j <= right ? i === active ? "brass" : "teal" : "neutral")]),
        ["Returns", result.slice(-8).map(x => x ?? "null")]
    ];
    show("INITIAL", "Copy the starting rectangle.", build);
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        const match = /^(updateSubrectangle|getValue)\s*\((.+)\)$/.exec(raw.trim());
        if (!match) throw Error("Use updateSubrectangle or getValue.");
        const args = match[2].split(",").map(Number), read = match[1] === "getValue";
        if (args.length !== (read ? 2 : 5) || !args.every(Number.isInteger))
            throw Error("Check the integer arguments.");
        [r, c, bottom = r, right = c] = args;
        if (r < 0 || c < 0 || bottom < r || right < c || bottom >= grid.length || right >= grid[0].length)
            throw Error("Coordinates must be ordered and inside the grid.");
        if (read) {
            active = r;
            result.push(grid[r][c]);
            show("READ", "Cell (" + r + ", " + c + ") = " + grid[r][c], build);
        } else {
            for (let i = r; i <= bottom; i++) {
                active = i;
                for (let j = c; j <= right; j++) grid[i][j] = args[4];
                if (i === bottom) result.push(null);
                show("WRITE", "Row " + i + ", columns " + c + "…" + right + " ← " + args[4], build);
            }
        }
    }
    return show("COMPLETE", result.length + " operations processed.", build, result);
}

export default {
    id: 1476, title, stageOnly: true,
    subtitle: "Write every cell inside inclusive bounds, then read the current matrix directly.",
    fields: [
        {"key":"rectangle","type":"text","label":"Rectangle (JSON)","placeholder":"[[1,2,3],[4,5,6],[7,8,9]]"},
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"getValue(0,2);updateSubrectangle(0,1,2,2,5);getValue(0,2);updateSubrectangle(2,0,2,1,8);getValue(2,1)"}
    ],
    presets: [
        {"name":"Overlapping writes","input":{"rectangle":"[[1,2,3],[4,5,6],[7,8,9]]","ops":"getValue(0,2);updateSubrectangle(0,1,2,2,5);getValue(0,2);updateSubrectangle(2,0,2,1,8);getValue(2,1)"}},
        {"name":"Single cell","input":{"rectangle":"[[4]]","ops":"getValue(0,0);updateSubrectangle(0,0,0,0,7);getValue(0,0)"}},
        {"name":"Full grid","input":{"rectangle":"[[1,2],[3,4]]","ops":"updateSubrectangle(0,0,1,1,9);getValue(1,0)"}}
    ],
    randomInput() {
        const grid = Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => 1 + roll(9)));
        return { rectangle: JSON.stringify(grid), ops: "getValue(1,2);updateSubrectangle(" +
            roll(2) + ",1,2,3," + (10 + roll(5)) + ");getValue(1,2);getValue(2,0)" };
    },
    code: `class SubrectangleQueries {
    vector<vector<int>> m;
public:
    SubrectangleQueries(vector<vector<int>>& rectangle) {
        m = rectangle;
    }
    void updateSubrectangle(int row1, int col1, int row2, int col2, int newValue) {
        for (int i = row1; i <= row2; ++i)
            for (int j = col1; j <= col2; ++j)
                m[i][j] = newValue;
    }
    int getValue(int row, int col) {
        return m[row][col];
    }
};`.split("\n"),
    trace
};
