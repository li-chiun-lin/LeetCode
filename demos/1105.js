import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1105. Filling Bookcase Shelves";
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
        const [scene, ...rows] = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 206;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(38, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, scene);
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

function plot(svg, width, { books, shelfWidth, scale }) {
    const unit = (width - 72) / shelfWidth;
    let x = 36;
    books.forEach(([t, h], i) => {
        const tone = i % 2 ? TONES.indigo : TONES.teal;
        const height = 104 * h / scale;
        svg.appendChild(svgEl("rect", { x, y: 188 - height, width: unit * t * 0.97,
            height, rx: 3, fill: tone.fill, stroke: tone.border }));
        x += unit * t;
    });
    drawCard(svg, 36, 188, width - 72, 4, TONES.brass.border, 1, TONES.brass.border);
}

export function trace({ books, shelfWidth }) {
    const a = JSON.parse(books), show = playback();
    if (!Number.isInteger(shelfWidth) || shelfWidth < 1 || shelfWidth > 1000 || !Array.isArray(a) ||
        !a.length || a.some(b => !Array.isArray(b) || b.length !== 2 ||
            !b.every(v => Number.isInteger(v) && v > 0 && v <= 1000) || b[0] > shelfWidth))
        throw Error("Each book needs positive dimensions and must fit the shelf.");
    const dp = a.map(() => new Int32Array(shelfWidth + 1));
    const scale = a.reduce((m, b) => Math.max(m, b[1]), 1);
    function dfs(i, w, h, start) {
        const rows = () => [
            { books: a.slice(start, i), shelfWidth, scale },
            ["Shelf", ["width " + w + "/" + shelfWidth, "height " + h], ["teal", "indigo"]],
            ["Next", [i === a.length ? "end" : "#" + i + " · " + a[i].join(" × ")], ["brass"]]
        ];
        if (i === a.length) {
            show("BASE CASE", "Charge the last shelf height of " + h + ".", rows);
            return h;
        }
        if (dp[i][w]) {
            show("CACHE HIT", "Reuse dp[" + i + "][" + w + "] = " + dp[i][w], rows);
            return dp[i][w];
        }
        const [thickness, height] = a[i];
        let same = Infinity;
        if (w + thickness <= shelfWidth) {
            show("EXTEND", "Try adding book " + i + " to this shelf.", rows);
            same = dfs(i + 1, w + thickness, Math.max(h, height), start);
        }
        show("NEW SHELF", "Add " + h + " and start a shelf with book " + i + ".", rows);
        const next = h + dfs(i + 1, thickness, height, i);
        dp[i][w] = Math.min(same, next);
        show("MEMOIZE", "dp[" + i + "][" + w + "] = " + dp[i][w], () => [
            ...rows(), ["Choices", ["same " + (same === Infinity ? "×" : same), "new " + next],
                [same <= next ? "emerald" : "neutral", next <= same ? "emerald" : "neutral"]]
        ]);
        return dp[i][w];
    }
    const result = dfs(0, 0, 0, 0);
    const shelves = [];
    let w = 0, h = 0, start = 0;
    for (let i = 0; i < a.length; ++i) {
        const [t, height] = a[i], high = Math.max(h, height);
        if (w + t > shelfWidth || (dp[i + 1]?.[w + t] ?? high) !== dp[i][w]) {
            shelves.push([start, i, h]);
            start = i;
            w = h = 0;
        }
        w += t;
        h = Math.max(h, height);
    }
    shelves.push([start, a.length, h]);
    return show("COMPLETE", "Minimum height " + result + " · " + shelves.length + " shelves", () => [
        { books: a.slice(0, shelves[0][1]), shelfWidth, scale },
        ["First row", [shelves[0][1] + " books"], ["teal"]],
        ["Heights", shelves.slice(0, 10).map(s => s[2])],
        ["Total", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1105, title, stageOnly: true,
    subtitle: "Compare extending the current shelf with paying its height and starting a new one. Cache by index and used width.",
    fields: [
        {"key":"books","type":"text","label":"Books as [thickness,height] pairs (JSON)","placeholder":"[[1,1],[2,3],[2,3],[1,1]]"},
        {"key":"shelfWidth","type":"number","label":"Shelf width","placeholder":"4"}
    ],
    presets: [
        {"name":"Early break","input":{"books":"[[1,1],[2,3],[2,3],[1,1]]","shelfWidth":4}},
        {"name":"One shelf","input":{"books":"[[1,3],[2,4],[3,2]]","shelfWidth":6}},
        {"name":"Separate","input":{"books":"[[2,5],[2,2]]","shelfWidth":2}}
    ],
    randomInput() {
        const shelfWidth = 3 + roll(5);
        const books = Array.from({ length: 5 }, () => [1 + roll(shelfWidth), 1 + roll(7)]);
        return { books: JSON.stringify(books), shelfWidth };
    },
    code: `class Solution {
    int dfs(vector<vector<int>>& books, int shelfWidth, int i, int w, int h, vector<vector<int>>& dp)
    {
        int n = books.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        if (i >= n)
            return h;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (dp[i][w])
            return dp[i][w];
\x20\x20\x20\x20\x20\x20\x20\x20
        int same_row = INT_MAX;
        int next_row = INT_MAX;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (books[i][0] + w <= shelfWidth)
            same_row = dfs(books, shelfWidth, i + 1, books[i][0] + w, max(books[i][1], h), dp);
\x20\x20\x20\x20\x20\x20\x20\x20
        next_row = h + dfs(books, shelfWidth, i + 1, books[i][0], books[i][1], dp);
\x20\x20\x20\x20\x20\x20\x20\x20
        return dp[i][w] = min(same_row, next_row);
    }
\x20\x20\x20\x20
public:
    int minHeightShelves(vector<vector<int>>& books, int shelfWidth) {
        int n = books.size();
        vector<vector<int>> dp(n, vector<int>(shelfWidth + 1));
\x20\x20\x20\x20\x20\x20\x20\x20
        return dfs(books, shelfWidth, 0, 0, 0, dp);
    }
};`.split("\n"),
    trace
};
