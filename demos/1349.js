import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1349. Maximum Students Taking Exam";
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
        const { rows } = state;
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 328;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, state);
                drawCard(svg, 16, 314, width - 32, top - 56);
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

function plot(svg, width, { cells }) {
    const cols = cells[0].length;
    const pitch = Math.min(52, (width - 40) / cols, 242 / cells.length);
    cells.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j - cols / 2) * pitch;
        const y = 190 + (i - cells.length / 2) * pitch;
        const tone = TONES[color];
        svg.appendChild(svgEl("rect", { x, y, width: pitch * .92, height: pitch * .92,
            rx: pitch * .16, fill: tone.fill, stroke: tone.border }));
        if (pitch >= 16) svg.appendChild(svgEl("text", { x: x + pitch * .46, y: y + pitch * .59,
            "text-anchor": "middle", "font-family": FONT_MONO, "font-size": pitch * Math.min(.46, 1.28 / String(value).length),
            fill: tone.fg }, value));
    }));
}

function trace({ seats }) {
    const a = JSON.parse(seats);
    if (!Array.isArray(a) || !a.length || a.length > 8 || !a[0]?.length || a[0].length > 8 ||
        !a.every(r => Array.isArray(r) && r.length === a[0].length && r.every(v => v === "." || v === "#")))
        throw Error("Use a rectangular seat matrix up to 8 × 8.");
    const show = playback(), m = a.length, n = a[0].length, limit = 1 << n;
    const good = Array(m + 1).fill(0);
    for (let i = 0; i < m; i++)
        for (const seat of a[i]) good[i + 1] = (good[i + 1] << 1) + Number(seat === ".");
    const dp = Array.from({ length: m + 1 }, () => Array(limit).fill(-1));
    const parent = dp.map(row => row.slice());
    dp[0][0] = 0;
    const bits = v => v.toString(2).padStart(n, "0");
    function build(row, mask) {
        return () => {
            const path = Array(m + 1).fill(0);
            path[row] = mask;
            for (let i = row; i > 0; i--) path[i - 1] = parent[i][path[i]];
            const cells = a.map((line, i) => line.map((seat, j) =>
                path[i + 1] & (1 << (n - j - 1)) ? ["●", i + 1 === row ? "brass" : "teal"]
                    : [seat, seat === "#" ? "crimson" : "neutral"]));
            return { cells, rows: [
                ["Row " + row, ["Open " + bits(good[row]), "Sit " + bits(mask)], ["indigo", "brass"]],
                ["Above", [bits(path[row - 1])], ["teal"]],
                ["Total", [dp[row][mask]], ["emerald"]]
            ] };
        };
    }
    for (let row = 1; row <= m; row++) {
        for (let curr = 0; curr < limit; curr++) {
            if ((curr & good[row]) !== curr || (curr & (curr >> 1))) continue;
            const count = bits(curr).split("1").length - 1;
            for (let prev = 0; prev < limit; prev++) {
                if ((curr & (prev >> 1)) || (curr & (prev << 1)) || dp[row - 1][prev] === -1) continue;
                const score = dp[row - 1][prev] + count;
                if (score > dp[row][curr]) {
                    dp[row][curr] = score;
                    parent[row][curr] = prev;
                }
            }
            show("ROW MASK", "Best compatible prefix + " + count + " = " + dp[row][curr], build(row, curr));
        }
    }
    const best = Math.max(...dp[m]);
    return show("COMPLETE", "Maximum students · " + best, build(m, dp[m].indexOf(best)), best);
}

export default {
    id: 1349, title, stageOnly: true,
    subtitle: "Try each legal row mask and keep the best compatible seating above it. Dots mark open seats.",
    fields: [
        {"key":"seats","type":"text","label":"Seat matrix (JSON)","placeholder":"[[\"#\",\".\",\"#\",\"#\",\".\",\"#\"],[\".\",\"#\",\"#\",\"#\",\"#\",\".\"],[\"#\",\".\",\"#\",\"#\",\".\",\"#\"]]"}
    ],
    presets: [
        {"name":"Broken seats","input":{"seats":"[[\"#\",\".\",\"#\",\"#\",\".\",\"#\"],[\".\",\"#\",\"#\",\"#\",\"#\",\".\"],[\"#\",\".\",\"#\",\"#\",\".\",\"#\"]]"}},
        {"name":"Open rows","input":{"seats":"[[\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\"]]"}},
        {"name":"Diagonal","input":{"seats":"[[\".\",\"#\"],[\"#\",\".\"]]"}}
    ],
    randomInput() {
        const cols = 2 + roll(5);
        return { seats: JSON.stringify(Array.from({ length: 2 + roll(4) }, () =>
            Array.from({ length: cols }, () => roll(3) ? "." : "#"))) };
    },
    code: `class Solution {
public:
    int maxStudents(vector<vector<char>>& seats) {
        int m = seats.size();
        int n = seats[0].size();
        int ub = 1 << n;
        vector<int> good(m + 1);

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                good[i + 1] = (good[i + 1] << 1) + (seats[i][j] == '.');

        vector<vector<int>> dp(m + 1, vector<int>(ub, -1));
        dp[0][0] = 0;

        for (int row = 1; row <= m; ++row)
            // for every possible sitting in the current row,
            for (int curr_row_sitting = 0; curr_row_sitting < ub; ++curr_row_sitting)
                // they must all sit on a availiable seat,
                if ((curr_row_sitting & good[row]) == curr_row_sitting &&
                // and none adjecent to each other,
                    ! (curr_row_sitting & (curr_row_sitting >> 1)))
                    // for every possible sitting in the previous row,
                    for (int prev_row_sitting = 0; prev_row_sitting < ub; ++prev_row_sitting)
                        // on one sit on the upper left and upper right in the previous row.
                        if (! (curr_row_sitting & (prev_row_sitting >> 1)) &&
                            ! (curr_row_sitting & (prev_row_sitting << 1)) &&
                            // and the sitting of the previous row must already be valid
                            dp[row - 1][prev_row_sitting] != -1)
                            dp[row][curr_row_sitting] = max(
                                dp[row][curr_row_sitting],
                                dp[row - 1][prev_row_sitting] + __builtin_popcount(curr_row_sitting));

        return *max_element(begin(dp[m]), end(dp[m]));
    }
};`.split("\n"),
    trace
};
