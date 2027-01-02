import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1391. Check if There is a Valid Path in a Grid";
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
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ grid }) {
    if (typeof grid === "string") grid = JSON.parse(grid);
    if (!Array.isArray(grid) || !grid.length || grid.some(row => !Array.isArray(row) ||
        !row.length || row.length !== grid[0].length || row.some(x => !Number.isInteger(x) || x < 1 || x > 6)))
        throw Error("Enter a rectangular grid of street types 1 through 6.");
    const show = playback(), m = grid.length, n = grid[0].length;
    const next = [{}, { R:"R", L:"L" }, { D:"D", U:"U" }, { R:"D", U:"L" },
        { U:"R", L:"D" }, { D:"L", R:"U" }, { D:"R", L:"U" }];
    const delta = { R:[0,1], L:[0,-1], D:[1,0], U:[-1,0] };
    const roads = ["", "━", "┃", "┓", "┏", "┛", "┗"];
    const visited = new Set();
    let i, j, start, incoming, exit;
    function build() {
        return [
            ...grid.map((row, r) => ["Row " + r, row.map(x => roads[x] + " " + x),
                row.map((_, c) => i === r && j === c ? "brass" : visited.has(r*n+c) ? "teal"
                    : r === m-1 && c === n-1 ? "indigo" : "neutral")]),
            ["Start", [start]],
            ["Last move", [incoming, "→", exit || "blocked"], ["teal", "neutral", "brass"]]
        ];
    }
    for (start of "RLDU") {
        visited.clear();
        i = j = 0;
        let d = start;
        while (i >= 0 && j >= 0 && i < m && j < n) {
            incoming = d;
            exit = next[grid[i][j]][d];
            if (!exit) {
                show("BLOCKED", "This tile rejects the incoming move.", build);
                break;
            }
            visited.add(i*n+j);
            if (i === m-1 && j === n-1)
                return show("ARRIVED", "Valid entry at the goal. Return true.", build, true);
            show("FOLLOW", "Street " + grid[i][j] + " sends us " + exit + ".", build);
            d = exit;
            i += delta[d][0];
            j += delta[d][1];
            if (!i && !j) {
                show("LOOP", "Back at the start. End this walk.", build);
                break;
            }
            if (i < 0 || j < 0 || i >= m || j >= n)
                show("OUTSIDE", "This move leaves the grid.", build);
        }
    }
    return show("COMPLETE", "All four walks failed. Return false.", build, false);
}

export default {
    id: 1391, title, stageOnly: true,
    subtitle: "Try four initial directions and follow each street’s entry and exit rules.",
    fields: [
        {"key":"grid","type":"text","label":"Street grid (JSON)","placeholder":"[[2,4,3],[6,5,2]]"}
    ],
    presets: [
        {"name":"Winding path","input":{"grid":"[[2,4,3],[6,5,2]]"}},
        {"name":"Blocked","input":{"grid":"[[1,2,1],[1,2,1]]"}},
        {"name":"Loop","input":{"grid":"[[4,3,1],[6,5,1]]"}},
        {"name":"Single tile","input":{"grid":"[[5]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 2 }, () =>
            Array.from({ length: 3 }, () => 1 + roll(6)))) };
    },
    code: `class Solution {
#define R 1
#define L 2
#define D 3
#define U 4
public:
    bool hasValidPath(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();

        vector<int> di = {0, 0, 0, 1, -1};
        vector<int> dj = {0, 1, -1, 0, 0};

        vector<map<int, int>> next =
        {
            {},                 // dummy
            {{R, R}, {L, L}},   // street 1
            {{D, D}, {U, U}},   // street 2
            {{R, D}, {U, L}},   // street 3
            {{U, R}, {L, D}},   // street 4
            {{D, L}, {R, U}},   // street 5
            {{D, R}, {L, U}}    // street 6
        };

        for (int init = R; init <= U; ++init)
        {
            int i = 0;
            int j = 0;
            int d = init;
            int s = 0;

            while (0 <= i && 0 <= j && i < m && j < n)
            {
                s = grid[i][j];
                d = next[s][d];

                if (d == 0)
                    break;

                if (i == m - 1 && j == n - 1)
                    return true;

                i += di[d];
                j += dj[d];

                if (i == 0 && j == 0)
                    break;
            }
        }

        return false;
    }
};`.split("\n"),
    trace
};
