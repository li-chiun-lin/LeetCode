import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1044. Longest Duplicate Substring";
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

function trace({ s }) {
    const show = playback(), n = s.length, mod = 1000000007;
    const power = Array(n).fill(1), digit = i => s.charCodeAt(i) - 97;
    for (let i = 1; i < n; i++) power[i] = power[i - 1] * 26 % mod;
    let l = 0, r = n, ans = "";
    function check(len) {
        if (!len) return "";
        const seen = new Map();
        let hash = 0;
        for (let i = 0; i < len; i++) hash = (hash * 26 + digit(i)) % mod;
        for (let i = 0; i + len <= n; i++) {
            if (i) {
                hash = (hash - power[len - 1] * digit(i - 1) % mod + mod) % mod;
                hash = (hash * 26 + digit(i + len - 1)) % mod;
            }
            if (!seen.has(hash)) seen.set(hash, []);
            const starts = seen.get(hash);
            const match = starts.find(j => s.slice(j, j + len) === s.slice(i, i + len));
            show(match === undefined ? "ROLL" : "MATCH", match === undefined ?
                "Store the window starting at " + i + "." : "Equal substrings at " + match + " and " + i + ".", () => {
                const start = Math.max(0, Math.min(i - 2, n - 16));
                const letters = [...s.slice(start, start + 16)];
                return [
                    ["Lengths", [l + " … " + r, "mid " + len], ["indigo", "brass"]],
                    ["String", letters, letters.map((_, t) => t + start >= i && t + start < i + len ? "brass" :
                        t + start >= match && t + start < match + len ? "teal" : "neutral")],
                    ["Window", [s.slice(i, i + len)], ["brass"]],
                    ["Hash", [hash], ["teal"]]
                ];
            });
            if (match !== undefined) return s.slice(match, match + len);
            starts.push(i);
        }
        return "";
    }
    while (l <= r) {
        const mid = Math.floor((l + r) / 2), ret = check(mid);
        if (!ret) r = mid - 1;
        else {
            if (ret.length > ans.length) ans = ret;
            l = mid + 1;
        }
        show("BOUNDS", !mid ? "Length zero returns empty. Stop the search." :
            ret ? "Try longer substrings." : "Discard this length and longer ones.", () => [
            ["Tested", [mid]], ["Bounds", ["l = " + l, "r = " + r]], ["Best", [ans || '""'], ["teal"]]
        ]);
    }
    return show("COMPLETE", ans ? "Longest repeat · " + ans.length + " letters." : "Search returned an empty string.", () => [
        ["String", [s]], ["Repeat", [ans || '""'], ["emerald"]]
    ], ans);
}

export default {
    id: 1044, title, stageOnly: true,
    subtitle: "Binary search the length. Verify matching rolling hashes by comparing the substrings.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase string","placeholder":"banana"}
    ],
    presets: [
        {"name":"Overlap","input":{"s":"banana"}},
        {"name":"No repeat","input":{"s":"abcd"}},
        {"name":"Repeated run","input":{"s":"aaaaa"}},
        {"name":"Two matches","input":{"s":"abcxyzabcxyz"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 6 + roll(11) }, () => "abcd"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    string longestDupSubstring(string s) {
        int n = size(s);
        int m = 1e9 + 7;
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<long long> power(n, 1);

        for (int i = 1; i < n; ++i)
            power[i] = (power[i - 1] * 26) % m;

        function<string(int)> check = [&](int desire)
        {
            if (desire == 0)
                return (string)"";

            map<int, vector<int>> hash;
            long long cur = 0;

            for (int i = 0; i < desire; ++i)
                cur = ((cur * 26) % m + (s[i] - 'a')) % m;

            hash[cur] = {0};

            for (int i = desire; i < n; ++i)
            {
                cur = (cur - power[desire - 1] * (s[i - desire] - 'a') % m + m) % m;
                cur = (cur * 26 + (s[i] - 'a')) % m;

                if (hash.count(cur) == 0)
                    hash[cur] = {i - desire + 1};
                else
                {
                    for (auto it : hash[cur])
                        if (strcmp((s.substr(it, desire)).data(), s.substr(i - desire + 1, desire).data()) == 0)
                            return s.substr(it, desire);

                    hash[cur].push_back(i - desire + 1);
                }
            }

            return (string)"";
        };

        string ans = "";
        int l = 0, r = n, mid = 0;

        while (l <= r)
        {
            mid = l + (r - l) / 2;
            auto ret = check(mid);

            if (ret.empty())
                r = mid - 1;
            else
            {
                if (ans.size() < ret.size())
                    ans = ret;

                l = mid + 1;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ans;
    }
};`.split("\n"),
    trace
};
