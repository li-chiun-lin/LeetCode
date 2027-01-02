import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1536. Minimum Swaps to Arrange a Binary Grid";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = []]) => {
                    if (!cells.length) cells = ["–"];
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 23;
                    top += 46 * Math.ceil(cells.length / columns) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 14) / (0.63 * String(value).length));
                    drawPill(svg, x, y, w, h, String(value), { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ grid }) {
    const show = playback();
    if (typeof grid === "string") grid = JSON.parse(grid);
    if (!Array.isArray(grid) || grid.some(row => !Array.isArray(row) || row.length !== grid.length ||
        row.some(x => x !== 0 && x !== 1))) throw Error("Use a square binary matrix.");
    const n = grid.length, right = Array(n).fill(n), rows = grid.slice();
    for (let i = 0; i < n; i++) {
        for (let j = n - 1; j >= 0; j--) {
            if (grid[i][j]) {
                right[i] = n - 1 - j;
                break;
            }
        }
    }
    let ans = 0, i = 0, cur = -1;
    const build = () => [
        ...rows.map((row, r) => ["r" + r + " · " + right[r] + "z", row, row.map((x, j) =>
            j > r && x ? "crimson" : r === cur ? "brass" : r < i ? "emerald" : j > r ? "teal" : "neutral")]),
        ["Swaps", [ans], ["indigo"]]
    ];
    show("SCAN", "z counts trailing zeros. Red marks misplaced ones.", build);
    for (; i < n; i++) {
        const req = n - 1 - i;
        cur = i;
        while (cur < n && right[cur] < req) cur++;
        if (cur === n) return show("IMPOSSIBLE", "No remaining row has " + req + " trailing zeros. Return −1.", build, -1);
        show("SELECT", "Row " + i + " needs at least " + req + " trailing zeros.", build);
        ans += cur - i;
        // Retain the selected row in the fixed prefix for display.
        const zeros = right[cur], selected = rows[cur];
        while (cur > i) {
            right[cur] = right[cur - 1];
            rows[cur] = rows[cur - 1];
            cur--;
        }
        right[i] = zeros;
        rows[i] = selected;
        show("PLACE", "Row " + i + " is fixed. Total swaps = " + ans, build);
    }
    cur = -1;
    return show("VALID", "Minimum adjacent swaps = " + ans, build, ans);
}

export default {
    id: 1536, title, stageOnly: true,
    subtitle: "Find the closest remaining row with enough trailing zeros and lift it by adjacent swaps.",
    fields: [
        {"key":"grid","type":"text","label":"Square binary grid (JSON)","placeholder":"[[0,0,1],[1,1,0],[1,0,0]]"}
    ],
    presets: [
        {"name":"Three swaps","input":{"grid":"[[0,0,1],[1,1,0],[1,0,0]]"}},
        {"name":"Impossible","input":{"grid":"[[0,1],[1,1]]"}},
        {"name":"Zero row","input":{"grid":"[[1,1,1],[0,0,0],[1,1,0]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 4 }, () =>
            Array.from({ length: 4 }, () => Number(roll(3) === 0)))) };
    },
    code: `class Solution {
public:
    int minSwaps(vector<vector<int>>& grid) {
        int n = size(grid);
        int ans = 0;
        vector<int> right(n, n);

        for (int i = 0; i < n; ++i)
        {
            for (int j = n - 1; j >= 0; --j)
                if (grid[i][j])
                {
                    right[i] = n - 1 - j;
                    break;
                }
        }

        for (int i = 0; i < n; ++i)
        {
            int cur = i;
            int req = n - 1 - i;

            while (cur < n && right[cur] < req)
                ++ cur;

            if (cur == n)
                return -1;

            ans += cur - i;

            while (cur > i)
            {
                right[cur] = right[cur - 1];
                -- cur;
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
