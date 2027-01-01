import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "712. Minimum ASCII Delete Sum for Two Strings";
const roll = n => Math.floor(Math.random() * n);

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function draw({ width, mid, pill }, { rows, cols, cells, row, col }) {
    const pitch = Math.min(86, (width - 52) / (cols.length + 1));
    const left = mid - cols.length * pitch / 2;
    const top = 212 - rows.length * 17;
    pill(left, top, pitch - 4, "dp", "indigo", 28);
    cols.forEach((ch, j) => pill(left + (j + 1) * pitch, top, pitch - 4, ch, "indigo", 28));
    rows.forEach((ch, i) => {
        const y = top + (i + 1) * 34;
        pill(left, y, pitch - 4, ch, "indigo", 28);
        cells[i].forEach(([value, tone], j) => {
            pill(left + (j + 1) * pitch, y, pitch - 4, value, tone, 29);
        });
    });
    pill(108, 33, 172, "dp[" + row + "][" + col + "]", "indigo", 28);
}

function trace({ s1, s2 }) {
    const n = s1.length, m = s2.length;
    const dp = Array.from({ length: n + 1 }, () => Array(m + 1));
    dp[0][0] = 0;
    let row = 0, col = 0;
    const show = playback(() => {
        const start = Math.max(0, row - 6), left = Math.max(0, col - 5);
        const rows = Array.from({ length: Math.min(n + 1, 7) }, (_, i) => s1[start + i - 1] ?? "∅");
        const cols = Array.from({ length: Math.min(m + 1, 6) }, (_, j) => s2[left + j - 1] ?? "∅");
        const match = row && col && s1[row - 1] === s2[col - 1];
        const cells = rows.map((_, i) => cols.map((_, j) => {
            const di = row - start - i, dj = col - left - j;
            const source = match ? di === 1 && dj === 1 :
                (di === 1 && dj === 0) || (di === 0 && dj === 1);
            return [dp[start + i][left + j] ?? "·", !di && !dj ? "brass" : source ? "teal" : "neutral"];
        }));
        return { rows, cols, cells, row, col };
    });
    show("ORIGIN", "Two empty prefixes cost zero.");
    for (let i = 1; i <= n; ++i) {
        row = i;
        dp[i][0] = dp[i - 1][0] + s1.charCodeAt(i - 1);
        show("FIRST COLUMN", "Delete " + s1[i - 1] + " from s1 → " + dp[i][0]);
    }
    row = 0;
    for (let j = 1; j <= m; ++j) {
        col = j;
        dp[0][j] = dp[0][j - 1] + s2.charCodeAt(j - 1);
        show("FIRST ROW", "Delete " + s2[j - 1] + " from s2 → " + dp[0][j]);
    }
    for (let i = 1; i <= n; ++i) {
        for (let j = 1; j <= m; ++j) {
            row = i;
            col = j;
            if (s1[i - 1] === s2[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1];
                show("KEEP", "Keep " + s1[i - 1] + " · copy diagonal " + dp[i][j]);
            } else {
                const up = dp[i - 1][j] + s1.charCodeAt(i - 1);
                const left = dp[i][j - 1] + s2.charCodeAt(j - 1);
                dp[i][j] = Math.min(up, left);
                show("DELETE", "min(" + up + ", " + left + ") = " + dp[i][j]);
            }
        }
    }
    row = n;
    col = m;
    return show("COMPLETE", "Minimum deletion cost " + dp[n][m], dp[n][m]);
}

export default {
    id: 712, title, stageOnly: true,
    subtitle: "Initialize the empty prefixes, then keep equal characters or choose the cheaper ASCII deletion.",
    fields: [
        {"key":"s1","type":"text","label":"First string","placeholder":"sea"},
        {"key":"s2","type":"text","label":"Second string","placeholder":"eat"}
    ],
    presets: [
        {"name":"Shared suffix and prefix","input":{"s1":"sea","s2":"eat"}},
        {"name":"Repeated letters","input":{"s1":"delete","s2":"leet"}},
        {"name":"Equal strings","input":{"s1":"cat","s2":"cat"}}
    ],
    randomInput() {
        const word = () => Array.from({ length: 5 }, () => "abcd"[roll(4)]).join("");
        return { s1: word(), s2: word() };
    },
    code: `class Solution {
public:
    int minimumDeleteSum(string s1, string s2) {
        int n1 = s1.size();
        int n2 = s2.size();
        vector<vector<int>> dp(n1 + 1, vector<int>(n2 + 1));
\x20\x20\x20\x20\x20\x20\x20\x20
        // necessary
        for (int i = 0; i < n1; ++i)
            dp[i + 1][0] = dp[i][0] + s1[i];
\x20\x20\x20\x20\x20\x20\x20\x20
        // necessary
        for (int j = 0; j < n2; ++j)
            dp[0][j + 1] = dp[0][j] + s2[j];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n1; ++i)
            for (int j = 0; j < n2; ++j)
            {
                if (s1[i] == s2[j])
                    dp[i + 1][j + 1] = dp[i][j];
                else
                    dp[i + 1][j + 1] = min(dp[i][j + 1] + s1[i], dp[i + 1][j] + s2[j]);
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dp[n1][n2];
    }
};`.split("\n"),
    trace
};
