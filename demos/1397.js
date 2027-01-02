import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1397. Find All Good Strings";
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
                const left = width === 420 ? 120 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ n, s1, s2, evil }) {
    if (s1.length !== n || s2.length !== n || !evil || !/^[a-z]+$/.test(s1 + s2 + evil))
        throw Error("Use two n-letter bounds and a nonempty lowercase pattern.");
    const show = playback(), lps = Array(evil.length).fill(0), dp = new Map();
    const pattern = () => [
        ["Avoid", [...evil], [...evil].map(() => "brass")],
        ["LPS", lps]
    ];
    for (let i = 1, j = 0; i < evil.length; i++) {
        while (j && evil[i] !== evil[j]) j = lps[j - 1];
        if (evil[i] === evil[j]) lps[i] = ++j;
        show("KMP", "Prefix ending at " + i + " has border " + j + ".", pattern);
    }
    function dfs(i, match, lb, rb) {
        if (match === evil.length) return 0;
        if (i === n) return 1;
        const key = [i, match, lb, rb].join(",");
        if (dp.get(key)) return dp.get(key);
        const left = lb ? s1.charCodeAt(i) : 97;
        const right = rb ? s2.charCodeAt(i) : 122;
        let ans = 0;
        // Adjacent letters reaching the same child share one playback frame.
        const runs = [];
        for (let code = left; code <= right; code++) {
            const c = String.fromCharCode(code);
            let j = match;
            while (j && evil[j] !== c) j = lps[j - 1];
            if (evil[j] === c) j++;
            const low = lb && code === left, high = rb && code === right;
            const ways = dfs(i + 1, j, low, high);
            ans = (ans + ways) % 1000000007;
            const prev = runs.at(-1);
            if (prev && prev.j === j && prev.low === low && prev.high === high) {
                prev.end = c;
                prev.size++;
                prev.total = ans;
            } else runs.push({ c, end: c, size: 1, j, low, high, ways, total: ans });
        }
        for (const run of runs) {
            const rejected = run.j === evil.length;
            show(rejected ? "REJECT" : "COUNT", rejected ? "Forbidden pattern completed." :
                run.size + " letters × " + run.ways + " suffixes each", () => [
                ...pattern(),
                ["Bounds", [lb ? s1 : "free", rb ? s2 : "free"]],
                ["Index", [i]],
                ["Letters", [run.size === 1 ? run.c : run.c + "–" + run.end], ["teal"]],
                ["Matched", [match + " → " + run.j], [rejected ? "brass" : "teal"]],
                ["Subtotal", [run.total], ["emerald"]]
            ]);
        }
        dp.set(key, ans);
        return ans;
    }
    const result = dfs(0, 0, true, true);
    return show("COMPLETE", "Good strings = " + result, () => [
        ...pattern(), ["Bounds", [s1, s2]], ["States", [dp.size]], ["Good", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1397, title, stageOnly: true,
    subtitle: "Use KMP to reject forbidden matches and memoize suffix counts within both bounds.",
    fields: [
        {"key":"n","type":"number","label":"Length","placeholder":"2"},
        {"key":"s1","type":"text","label":"Lower bound","placeholder":"aa"},
        {"key":"s2","type":"text","label":"Upper bound","placeholder":"da"},
        {"key":"evil","type":"text","label":"Forbidden string","placeholder":"b"}
    ],
    presets: [
        {"name":"Skip a letter","input":{"n":2,"s1":"aa","s2":"da","evil":"b"}},
        {"name":"Overlapping prefix","input":{"n":3,"s1":"aaa","s2":"abb","evil":"aba"}},
        {"name":"All forbidden","input":{"n":2,"s1":"ba","s2":"bz","evil":"b"}}
    ],
    randomInput() {
        const letter = () => "abcd"[roll(4)];
        return { n: 2, s1: "a" + letter(), s2: "d" + letter(), evil: letter() + letter() };
    },
    code: `class Solution {
public:
    int findGoodStrings(int n, string s1, string s2, string evil) {
        int m = size(evil);
        int mod = 1e9 + 7;
        vector<vector<vector<vector<int>>>> dp(n,
            vector<vector<vector<int>>>(m + 1,
            vector<vector<int>>(2,
            vector<int>(2))));
        vector<int> lps(m);

        for (int i = 1, j = 0; i < m; ++i)
        {
            while (j > 0 && evil[i] != evil[j])
                j = lps[j - 1];

            if (evil[i] == evil[j])
                lps[i] = ++ j;
        }

        function<int(int, int, bool, bool)> dfs = [&](int i, int match, bool lb, bool rb)
        {
            if (match == m)
                return 0;

            if (i == n)
                return 1;

            if (dp[i][match][lb][rb])
                return dp[i][match][lb][rb];

            char left = lb ? s1[i] : 'a';
            char right = rb ? s2[i] : 'z';
            long long ans = 0;

            for (char c = left; c <= right; ++c)
            {
                int j = match;

                while (j > 0 && evil[j] != c)
                    j = lps[j - 1];

                if (evil[j] == c)
                    ++ j;

                ans = (ans + dfs(i + 1, j, lb && c == left, rb && c == right)) % mod;
            }

            return dp[i][match][lb][rb] = ans;
        };

        return dfs(0, 0, true, true);
    }
};`.split("\n"),
    trace
};
