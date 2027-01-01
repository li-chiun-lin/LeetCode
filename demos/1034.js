import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1034. Coloring A Border";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, metric, build, result) {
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
                const svg = createAtelierCanvas(width, 354, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 114, 33, 190, 28, metric, { ...TONES.indigo, fontFamily: FONT_MONO, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, 222);
                plot(svg, width, state);
                drawPill(svg, width / 2, 318, width - 32, 40, note, { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function plot(svg, width, { cells, row, col, painted }) {
    const p = Math.min(48, 196 / cells.length, (width - 56) / cells[0].length);
    cells.forEach((line,i) => line.forEach((v,j) => {
        const x = width / 2 + (j - line.length / 2) * p, y = 173 + (i - cells.length / 2) * p;
        const tone = v === -1 ? TONES.brass : v === -2 ? TONES.teal : painted[i][j] ? TONES.emerald : TONES.neutral;
        drawCard(svg, x, y, p*.93, p*.93, i === row && j === col ? "#fff" : tone.border, 1.5, tone.fill, p*.15);
        if (p >= 16) svg.appendChild(svgEl("text", { x: x+p*.46, y: y+p*.59, fill: tone.fg,
            "text-anchor": "middle", "font-size": p*.34 }, v));
    }));
}

function trace({ grid, row, col, color }) {
    const cells = JSON.parse(grid), show = playback();
    if (!Array.isArray(cells) || !cells.every(r => Array.isArray(r) && r.length === cells[0].length &&
        r.every(v => Number.isInteger(v) && v > 0)) || !cells[row]?.[col]) throw Error("Check the grid and starting cell.");
    const painted = cells.map(r => r.map(() => false)), orig = cells[row][col];
    const queue = [[row,col]], d = [0,1,0,-1,0];
    const build = () => ({ cells, row, col, painted });
    cells[row][col] = -1;
    for (let head = 0; head < queue.length; head++) {
        [row,col] = queue[head];
        for (let k = 0; k < 4; k++) {
            const r = row + d[k], c = col + d[k+1];
            if (cells[r]?.[c] === orig) {
                cells[r][c] = -1;
                queue.push([r,c]);
            }
        }
        show("FLOOD", "Mark matching neighbors −1 as they enter the queue.", "Queued " + (queue.length-head-1), build);
    }
    for (row = 0; row < cells.length; row++) {
        for (col = 0; col < cells[row].length; col++) {
            if (cells[row][col] >= 0) continue;
            let count = 0;
            for (let k = 0; k < 4; k++) if (cells[row+d[k]]?.[col+d[k+1]] < 0) count++;
            if (count === 4) cells[row][col] = -2;
            show("CLASSIFY", count === 4 ? "Interior · protect with −2." : "Border · keep −1.", count + " neighbors", build);
        }
    }
    let total = 0;
    for (row = 0; row < cells.length; row++) {
        for (col = 0; col < cells[row].length; col++) {
            if (cells[row][col] === -1) {
                cells[row][col] = color;
                painted[row][col] = true;
                total++;
            } else if (cells[row][col] === -2) cells[row][col] = orig;
        }
    }
    return show("COMPLETE", "Paint the border and restore interior cells.", total + " border cells", build, cells);
}

export default {
    id: 1034, title, stageOnly: true,
    subtitle: "Flood the component, protect its interior, then paint the border.",
    fields: [
        {"key":"grid","type":"text","label":"Grid (JSON)","placeholder":"[[1,1,1],[1,1,1],[1,1,1]]"},
        {"key":"row","type":"number","label":"row","placeholder":"1"},
        {"key":"col","type":"number","label":"col","placeholder":"1"},
        {"key":"color","type":"number","label":"color","placeholder":"3"}
    ],
    presets: [
        {"name":"Protected center","input":{"grid":"[[1,1,1],[1,1,1],[1,1,1]]","row":1,"col":1,"color":3}},
        {"name":"Corner","input":{"grid":"[[1,1],[1,2]]","row":0,"col":0,"color":3}},
        {"name":"Separate islands","input":{"grid":"[[2,1,2],[2,1,2]]","row":1,"col":0,"color":4}}
    ],
    randomInput() {
        const grid = Array.from({ length: 4 }, () => Array.from({ length: 6 }, () => 1 + roll(2)));
        return { grid: JSON.stringify(grid), row: roll(4), col: roll(6), color: 3 };
    },
    code: `class Solution {
public:
    vector<vector<int>> colorBorder(vector<vector<int>>& grid, int row, int col, int color) {
        int m = grid.size();
        int n = grid[0].size();
        int d[] = {0, 1, 0, -1, 0};

        // first pass
        // use BFS to mark all the cell of the connected component.
        queue<pair<int, int>> que;
        que.push({row, col});
        int orig_color = grid[row][col];
        grid[row][col] = -1;

        while (que.size())
        {
            auto u = que.front();
            que.pop();

            for (int k = 0; k < 4; ++k)
            {
                int r = u.first + d[k];
                int c = u.second + d[k + 1];

                if (0 <= r && r < m && 0 <= c && c < n && grid[r][c] == orig_color)
                {
                    que.push({r, c});
                    grid[r][c] = -1;
                }
            }
        }

        // second pass
        // for all the marked cell, find out non-border cells.
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
            {
                // only focus on marked cells
                if (grid[i][j] >= 0)
                    continue;

                int cnt = 0;

                for (int k = 0; k < 4; ++k)
                {
                    int r = i + d[k];
                    int c = j + d[k + 1];

                    if (0 <= r && r < m && 0 <= c && c < n && grid[r][c] < 0)
                        ++ cnt;
                }

                // if the 4 adjacent cells are all marked, then
                // this is a non-boarder cell
                if (cnt == 4)
                    grid[i][j] = -2;
            }


        // third pass
        // perform the actual coloring
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
            {
                // boarder cell
                if (grid[i][j] == -1)
                    grid[i][j] = color;
                // non-boarder cell
                else if (grid[i][j] == -2)
                    grid[i][j] = orig_color;
            }

        return grid;
    }
};`.split("\n"),
    trace
};
