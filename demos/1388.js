import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1388. Pizza With 3n Slices";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ slices }) {
    const show = playback(), m = slices.length, n = m / 3;
    if (!m || m % 3) throw Error("Use a positive multiple of three slices.");
    const totals = [];
    function calc(l) {
        const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
        for (let i = 2; i <= m; i++) {
            const index = i - 1 - l;
            for (let j = 1; j <= n; j++) {
                const skip = dp[i - 1][j], take = dp[i - 2][j - 1] + slices[index];
                dp[i][j] = Math.max(skip, take);
                const band = (label, r, active) => [label, dp[r].map((v, c) => r === i && c > j ? "·" : v),
                    dp[r].map((_, c) => c === active ? r === i ? "emerald" : "brass" : "neutral")];
                show(l ? "OMIT LAST" : "OMIT FIRST", "max(skip " + skip + ", take " + take + ") = " + dp[i][j],
                    [["Slices", slices, slices.map((_, c) => c === index ? "brass" :
                        c === (l ? m - 1 : 0) ? "crimson" : "neutral")],
                        ["Picks", dp[i].map((_, c) => c)], band("i − 2", i - 2, j - 1),
                        band("i − 1", i - 1, j), band("i = " + i, i, j)]);
            }
        }
        totals.push(dp[m][n]);
        return dp[m][n];
    }
    const result = Math.max(calc(0), calc(1));
    return show("COMPLETE", "Best total for " + n + " picks = " + result,
        [["Slices", slices], ["Omit first", [totals[0]]], ["Omit last", [totals[1]]],
            ["Best", [result], ["emerald"]]], result);
}

export default {
    id: 1388, title, stageOnly: true,
    subtitle: "Break the circle by excluding one endpoint at a time. Compare skipping a slice with taking it and skipping its neighbor.",
    fields: [
        {"key":"slices","type":"array","label":"Clockwise sizes (multiple of three)","placeholder":"1,2,3,4,5,6"}
    ],
    presets: [
        {"name":"Increasing","input":{"slices":[1,2,3,4,5,6]}},
        {"name":"Heavy ends","input":{"slices":[8,9,8,6,1,1]}},
        {"name":"One pick","input":{"slices":[7,3,5]}}
    ],
    randomInput() {
        return { slices: Array.from({ length: 6 }, () => 1 + roll(12)) };
    },
    code: `class Solution {
public:
    int maxSizeSlices(vector<int>& slices) {
        int m = size(slices);
        int n = m / 3;

        function<int(int)> calc = [&](int l)
        {
            vector<vector<int>> dp(m + 1, vector<int>(n + 1));

            for (int i = 2; i <= m; ++i)
                for (int j = 1; j <= n; ++j)
                    dp[i][j] = max(dp[i - 1][j], dp[i - 2][j - 1] + slices[i - 1 - l]);

            return dp[m][n];
        };

        return max(calc(0), calc(1));
    }
};`.split("\n"),
    trace
};
