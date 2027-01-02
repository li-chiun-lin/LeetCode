import { createAtelierCanvas, drawAtelierHeader, drawPill, drawCard, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1320. Minimum Distance to Type a Word Using Two Fingers";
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
                const { rows } = state;
                const cols = Math.max(1, ...rows.map(([, cells]) => cells.length));
                const pitch = Math.min(76, (width - 112) / cols);
                const height = 156 + rows.length * 50;
                const svg = createAtelierCanvas(width, height, note);
                drawCard(svg, 12, 64, width - 24, height - 134);
                const left = (width - pitch * cols + 76) / 2;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 75 + r * 50 + 22;
                    drawPill(svg, left - 40, y, 70, 28, label, TONES.indigo);
                    cells.forEach((value, c) => {
                        const x = left + pitch * (c + 0.5);
                        drawPill(svg, x, y, pitch - 3, Math.min(38, pitch), value,
                            { ...(TONES[colors[c]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 18 });
                    });
                });
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ word }) {
    if (!/^[A-Z]{2,300}$/.test(word)) throw Error("Use 2 to 300 uppercase letters.");
    const show = playback();
    const dp = Array.from({ length: 27 }, () => Array.from({ length: 27 }, () => Array(word.length).fill(-1)));
    const key = x => x === 26 ? "free" : String.fromCharCode(65 + x);
    const cost = (a, b) => a === 26 ? 0 : Math.abs(Math.floor(a / 6) - Math.floor(b / 6)) + Math.abs(a % 6 - b % 6);
    let rootView;
    function dfs(l, r, i) {
        if (i >= word.length) return 0;
        if (dp[l][r][i] !== -1) return dp[l][r][i];
        const b = word.charCodeAt(i) - 65;
        const left = cost(l, b) + dfs(b, r, i + 1);
        const right = cost(r, b) + dfs(l, b, i + 1);
        const best = Math.min(left, right);
        dp[l][r][i] = best;
        const build = () => {
            const rows = [];
            for (let j = 0; j < 26; j += 6) {
                const ids = Array.from({ length: Math.min(6, 26 - j) }, (_, k) => j + k);
                rows.push(["Row " + j / 6, ids.map(key), ids.map(x => x === b ? "brass"
                    : x === l ? "teal" : x === r ? "indigo" : "neutral")]);
            }
            rows.push(["Finger", ["L", "R"], ["teal", "indigo"]], ["From", [key(l), key(r)]],
                ["Move", [cost(l, b), cost(r, b)]],
                ["Total", [left, right], [left, right].map(v => v === best ? "emerald" : "neutral")]);
            return { caption: "Type " + key(b) + " · index " + i, rows };
        };
        if (i === 0) rootView = build;
        else show("MEMOIZE", "Move plus remaining distance · minimum " + best, build);
        return best;
    }
    const result = dfs(26, 26, 0);
    return show("COMPLETE", "Minimum distance · " + result, rootView, result);
}

export default {
    id: 1320, title, stageOnly: true,
    subtitle: "Memoize the cheaper finger move for each pair of positions and remaining suffix.",
    fields: [
        {"key":"word","type":"text","label":"Uppercase word","placeholder":"CAKE"}
    ],
    presets: [
        {"name":"Free starts","input":{"word":"CAKE"}},
        {"name":"Longer route","input":{"word":"HAPPY"}},
        {"name":"Two keys","input":{"word":"ABBA"}}
    ],
    randomInput() {
        return { word: Array.from({ length: 5 }, () => String.fromCharCode(65 + roll(26))).join("") };
    },
    code: `class Solution {
    int cost(int a, int b)
    {
        return a == 26
            ? 0
            : abs(a / 6 - b / 6) + abs(a % 6 - b % 6);
    }

public:
    int minimumDistance(string word) {
        int n = size(word);
        vector<vector<vector<int>>> dp(27,
            vector<vector<int>>(27,
            vector<int>(n, -1)));

        function<int(int, int, int)> dfs = [&](int l, int r, int i)
        {
            if (i >= n)
                return 0;

            if (dp[l][r][i] != -1)
                return dp[l][r][i];

            auto b = word[i] - 'A';
            return dp[l][r][i] = min(
                cost(l, b) + dfs(b, r, i + 1),
                cost(r, b) + dfs(l, b, i + 1));
        };

        return dfs(26, 26, 0);
    }
};`.split("\n"),
    trace
};
