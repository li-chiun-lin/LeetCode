import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES, drawArrowSegment } from "../site/atelier_svg.js";

const title = "1220. Count Vowels Permutation";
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
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 348;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

const next = { x: "aeiou", a: "e", e: "ai", i: "aeou", o: "iu", u: "a" };

function plot(svg, width, pill, { i, n, c, terms, total }) {
    const mid = width / 2, pitch = (width - 28) / 5;
    pill(102, 33, 176, "Depth " + i + "/" + n, "indigo");
    pill(mid, 89, 150, c === "x" ? "Start" : "After " + c, "brass");
    [...next.x].forEach((v, j) => {
        const x = mid + (j - 2) * pitch;
        const allowed = next[c].includes(v);
        if (allowed) drawArrowSegment(svg, [mid, 107], [x, 146], TONES.teal.border);
        pill(x, 166, 52, v, allowed ? "teal" : "neutral");
        pill(x, 208, pitch - 4, terms[v] ?? "–", allowed ? "indigo" : "neutral");
    });
    pill(mid, 258, 260, "Sum mod M = " + total, "teal");
}

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 20000) throw Error("Use a length from 1 to 20000.");
    const show = playback(), dp = Array.from({ length: n }, () => ({}));
    // Each frame resumes at its next child after the recursive call returns.
    const stack = [{ i: 0, c: "x", sum: 0, child: 0 }];
    while (stack.length) {
        const frame = stack.at(-1);
        const { i, c, child } = frame;
        const v = next[c][child];
        if (v) {
            const count = i + 1 === n ? 1 : dp[i + 1][v];
            if (count === undefined) {
                stack.push({ i: i + 1, c: v, sum: 0, child: 0 });
            } else {
                frame.sum += count;
                frame.child++;
            }
            continue;
        }
        const total = dp[i][c] = frame.sum % 1000000007;
        const build = () => ({ i, n, c, total, terms: Object.fromEntries(
            [...next[c]].map(v => [v, i + 1 === n ? 1 : dp[i + 1][v]])) });
        if (!i) return show("COMPLETE", "Valid strings modulo 10⁹ + 7 · " + total, build, total);
        show("MEMOIZE", "Save the suffix count after " + c + " at depth " + i, build);
        stack.pop();
    }
}

export default {
    id: 1220, title, stageOnly: true,
    subtitle: "Memoize the suffix count for each position and preceding vowel.",
    fields: [
        {"key":"n","type":"number","label":"String length","placeholder":"1"}
    ],
    presets: [
        {"name":"Single vowel","input":{"n":1}},
        {"name":"Pairs","input":{"n":2}},
        {"name":"Five letters","input":{"n":5}}
    ],
    randomInput() {
        return { n: 1 + roll(12) };
    },
    code: `class Solution {
    int mod = 1e9 + 7;

    long long dfs(int n, int i, char c, vector<vector<int>>& dp)
    {
        if (i == n)
            return 1;

        if (dp[i][c - 'a'] != -1)
            return dp[i][c - 'a'];

        long long r = 0;
        int ii = i + 1;

        if (c == 'a')
        {
            r = dfs(n, ii, 'e', dp);
        }
        else if (c == 'e')
        {
            r = dfs(n, ii, 'a', dp)
              + dfs(n, ii, 'i', dp);
        }
        else if (c == 'i')
        {
            r = dfs(n, ii, 'a', dp)
              + dfs(n, ii, 'e', dp)
              + dfs(n, ii, 'o', dp)
              + dfs(n, ii, 'u', dp);
        }
        else if (c == 'o')
        {
            r = dfs(n, ii, 'i', dp)
              + dfs(n, ii, 'u', dp);
        }
        else if (c == 'u')
        {
            r = dfs(n, ii, 'a', dp);
        }
        else    // the default case
        {
            r = dfs(n, ii, 'a', dp)
              + dfs(n, ii, 'e', dp)
              + dfs(n, ii, 'i', dp)
              + dfs(n, ii, 'o', dp)
              + dfs(n, ii, 'u', dp);
        }

        return dp[i][c - 'a'] = r % mod;
    }
public:
    int countVowelPermutation(int n) {
        vector<vector<int>> dp(n, vector<int>(26, -1));

        // set 'x' so that it will fall into the default/else case in dfs().
        return dfs(n, 0, 'x', dp);
    }
};`.split("\n"),
    trace
};
