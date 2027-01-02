import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1458. Max Dot Product of Two Subsequences";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ nums1, nums2 }) {
    const n = nums1.length, m = nums2.length, min = -2147483648;
    if (!n || !m) throw Error("Both subsequences must be nonempty.");
    const show = playback("Subsequence DP");
    const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(min));
    let row = 0, col = 0, pair = 0, carry = 0;
    function build() {
        const start = Math.max(0, col - 5), top = Math.max(0, row - 5);
        const cols = nums2.slice(start, start + 6);
        const rows = [["nums2", cols, cols.map((_, j) => j + start === col ? "brass" : "indigo")]];
        nums1.slice(top, top + 6).forEach((x, i) => {
            const r = top + i;
            rows.push(["× " + x, cols.map((_, j) => {
                const value = dp[r + 1][start + j + 1];
                return value === min ? "·" : value;
            }), cols.map((_, j) => {
                const c = start + j;
                if (r === row && c === col) return "emerald";
                if (r === row - 1 && c === col - 1) return "teal";
                return (r === row && c === col - 1) || (r === row - 1 && c === col) ? "brass" : "neutral";
            })]);
        });
        const skip = x => x === min ? "−∞" : x;
        rows.push(["Pair", [pair + " + " + carry + " = " + (pair + carry)], "teal"],
            ["Up / left", [skip(dp[row][col + 1]), skip(dp[row + 1][col])], "brass"]);
        return rows;
    }
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            row = i;
            col = j;
            pair = nums1[i] * nums2[j];
            carry = Math.max(dp[i][j], 0);
            const best = Math.max(pair + carry, dp[i][j + 1], dp[i + 1][j]);
            dp[i + 1][j + 1] = best;
            show(best === pair + carry ? carry ? "EXTEND" : "START" : "SKIP",
                "Best for lengths " + (i + 1) + " and " + (j + 1) + " = " + best, build);
        }
    }
    return show("COMPLETE", "Maximum nonempty product = " + dp[n][m], build, dp[n][m]);
}

export default {
    id: 1458, title, stageOnly: true,
    subtitle: "Pair the current values or skip one. Only a positive diagonal improves a new pair.",
    fields: [
        {"key":"nums1","type":"array","label":"Row values","placeholder":"2,1,-2,5"},
        {"key":"nums2","type":"array","label":"Column values","placeholder":"3,0,-6"}
    ],
    presets: [
        {"name":"Mixed signs","input":{"nums1":[2,1,-2,5],"nums2":[3,0,-6]}},
        {"name":"All negative products","input":{"nums1":[-1,-1],"nums2":[1,1]}},
        {"name":"Restart","input":{"nums1":[-3,4],"nums2":[2,5]}}
    ],
    randomInput() {
        const list = () => Array.from({ length: 4 }, () => roll(13) - 6);
        return { nums1: list(), nums2: list() };
    },
    code: `class Solution {
public:
    int maxDotProduct(vector<int>& nums1, vector<int>& nums2) {
        int n = nums1.size();
        int m = nums2.size();
        vector<vector<int>> dp(n + 1, vector<int>(m + 1, INT_MIN));

        for (int i = 0; i < n; ++i)
            for (int j = 0; j < m; ++j)
                dp[i + 1][j + 1] = max(
                    nums1[i] * nums2[j] + max(dp[i][j], 0),
                    max(dp[i][j + 1], dp[i + 1][j]));

        return dp[n][m];
    }
};`.split("\n"),
    trace
};
