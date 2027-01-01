import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1312. Minimum Insertion Steps to Make a String Palindrome";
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
                const left = width === 420 ? 112 : 168;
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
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

export function trace({ s }) {
    const show = playback(), n = s.length;
    const dp = Array.from({length: n}, () => Array(n).fill(-1));
    function visit(i, j, phase, note, costs = [], result) {
        return show(phase, note, () => {
            const chars = [...s.slice(i, j + 1)];
            if (chars.length > 11) chars.splice(5, chars.length - 10, "…");
            return [
                ["Bounds", [i, j], ["brass", "teal"]],
                ["Interval", chars, chars.map((_, k) => !k ? "brass" : k === chars.length - 1 ? "teal" : "neutral")],
                ["Costs", costs, ["brass", "teal"]],
                ["Minimum", [result ?? (i >= j ? 0 : dp[i][j] < 0 ? "?" : dp[i][j])], ["emerald"]]
            ];
        }, result);
    }
    function dfs(i, j) {
        if (i >= j) {
            visit(i, j, "BASE", "At most one letter remains. Cost is zero.");
            return 0;
        }
        if (dp[i][j] !== -1) {
            visit(i, j, "REUSE", "Return the cached interval cost.");
            return dp[i][j];
        }
        if (s[i] === s[j]) {
            visit(i, j, "MATCH", "Matching ends need no insertion. Move inward.");
            return dfs(i + 1, j - 1);
        }
        visit(i, j, "BRANCH", "Try dropping the left end, then the right.");
        const r = dfs(i + 1, j), l = dfs(i, j - 1);
        dp[i][j] = Math.min(r, l) + 1;
        visit(i, j, "CACHE", "1 + min(" + r + ", " + l + ") = " + dp[i][j], [r, l]);
        return dp[i][j];
    }
    const result = dfs(0, n - 1);
    return visit(0, n - 1, "COMPLETE", "Minimum insertions · " + result, [], result);
}

export default {
    id: 1312, title, stageOnly: true,
    subtitle: "Match equal ends for free. For unequal ends, cache one plus the cheaper recursive result.",
    fields: [
        {"key":"s","type":"text","label":"String","placeholder":"mbadm"}
    ],
    presets: [
        {"name":"Two choices","input":{"s":"mbadm"}},
        {"name":"Palindrome","input":{"s":"zzazz"}},
        {"name":"Memo reuse","input":{"s":"leetcode"}}
    ],
    randomInput() {
        return { s: Array.from({length: 7}, () => "abcd"[roll(4)]).join("") };
    },
    code: `class Solution {
    int dfs(string &s, int i, int j, vector<vector<int>>& dp)
    {
        if (i >= j)
            return 0;

        if (dp[i][j] != -1)
            return dp[i][j];

        if (s[i] == s[j])
            return dfs(s, i + 1, j - 1, dp);

        int r = dfs(s, i + 1, j, dp);
        int l = dfs(s, i, j - 1, dp);

        return dp[i][j] = min(r, l) + 1;
    }

public:
    int minInsertions(string s) {
        int n = s.size();
        vector<vector<int>> dp(n, vector<int>(n, -1));

        return dfs(s, 0, s.size() - 1, dp);
    }
};`.split("\n"),
    trace
};
