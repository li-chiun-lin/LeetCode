import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1267. Count Servers that Communicate";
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

function trace({ grid }, lists) {
    const a = readGrid(grid), show = playback();
    const rows = Array.from(a, () => lists ? [] : 0);
    const cols = Array.from(a[0], () => lists ? [] : 0);
    const size = entry => lists ? entry.length : entry;
    const counted = new Set();
    let total = 0, frames = 0;
    function record(phase, note, i, j, result) {
        if (frames++ > 100 && result === undefined) return;
        const draw = windowOf(a, i, j), sum = total;
        const rc = size(rows[i]), cc = size(cols[j]);
        const seen = new Set(counted);
        return show(phase, note, (pill, width) => {
            pill(111, 33, 176, lists ? "Position lists" : "Counters", "indigo", 28);
            draw(pill, width, (r, c, v) => {
                if (seen.has(r * cols.length + c)) return "emerald";
                if (result === undefined && (r === i || c === j)) return v ? "brass" : "indigo";
                return v ? "teal" : "neutral";
            });
            pill(width * .2, 359, width * .26, "R" + i + " · " + rc, "indigo");
            pill(width * .5, 359, width * .26, "C" + j + " · " + cc, "indigo");
            pill(width * .8, 359, width * .26, "Total " + sum, "emerald");
        }, result);
    }
    for (let i = 0; i < rows.length; i++) {
        for (let j = 0; j < cols.length; j++) {
            if (!a[i][j]) continue;
            if (lists) {
                rows[i].push(j);
                cols[j].push(i);
            } else {
                rows[i]++;
                cols[j]++;
            }
            record("INDEX", "Register server (" + i + "," + j + ") on both axes.", i, j);
        }
    }
    if (lists) {
        rows.forEach((row, i) => {
            if (row.length <= 1) return;
            total += row.length;
            for (const j of row) counted.add(i * cols.length + j);
            record("ROW", "Row " + i + " connects " + row.length + " servers.", i, row[0]);
        });
        cols.forEach((col, j) => {
            if (col.length <= 1) return;
            for (const i of col) {
                const single = rows[i].length === 1;
                if (single) {
                    total++;
                    counted.add(i * cols.length + j);
                }
                record("COLUMN", single ? "Add the lone server in row " + i : "Row " + i + " already counted this server.", i, j);
            }
        });
    } else {
        a.forEach((row, i) => row.forEach((v, j) => {
            if (!v) return;
            const shared = rows[i] > 1 || cols[j] > 1;
            if (shared) {
                total++;
                counted.add(i * cols.length + j);
            }
            record("CHECK", "(" + i + "," + j + ") · " + (shared ? "shared axis" : "isolated"), i, j);
        }));
    }
    return record("COMPLETE", total + " communicating servers in green", 0, 0, total);
}

export default {
    id: 1267, title, stageOnly: true,
    subtitle: "Count each connected server once, even when it shares both a row and a column.",
    fields: [
        {"key":"grid","type":"text","label":"Server grid (JSON)","placeholder":"[[1,0],[1,1]]"}
    ],
    presets: [
        {"name":"Shared corner","input":{"grid":"[[1,0],[1,1]]"}},
        {"name":"Isolated","input":{"grid":"[[1,0],[0,1]]"}},
        {"name":"Mixed network","input":{"grid":"[[1,1,0,0],[0,1,0,0],[0,0,1,0]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 6 }, () => roll(2)))) };
    },
    approaches: [
        {
            name: "C++ · Position lists",
            code: `class Solution {
public:
    int countServers(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        vector<vector<int>> row(m), col(n);
        int cnt = 0;

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j])
                {
                    row[i].push_back(j);
                    col[j].push_back(i);
                }

        for (int i = 0; i < m; ++i)
            if (row[i].size() > 1)
                cnt += row[i].size();

        for (int j = 0; j < n; ++j)
            if (col[j].size() > 1)
                for (int r : col[j])
                    if (row[r].size() == 1)
                        ++ cnt;

        return cnt;
    }
};`.split("\n"),
            trace: input => trace(input, true)
        },
        {
            name: "C++ · Row and column counts",
            code: `class Solution
{
public:
    int countServers(vector<vector<int>>& grid)
    {
        int m = grid.size(); // Number of rows
        int n = grid[0].size(); // Number of columns
        vector<int> rowCount(m, 0), colCount(n, 0); // Arrays to count servers in each row and column
        int totalServers = 0; // Counter for servers that can communicate

        // Count the number of servers in each row and column
        for (int i = 0; i < m; ++i)
        {
            for (int j = 0; j < n; ++j)
            {
                if (grid[i][j]) // If there's a server at (i, j)
                {
                    ++rowCount[i];
                    ++colCount[j];
                }
            }
        }

        // Count servers that can communicate
        for (int i = 0; i < m; ++i)
        {
            for (int j = 0; j < n; ++j)
            {
                if (grid[i][j] && (rowCount[i] > 1 || colCount[j] > 1))
                {
                    ++totalServers;
                }
            }
        }

        return totalServers;
    }
};`.split("\n"),
            trace: input => trace(input, false)
        }
    ]
};
