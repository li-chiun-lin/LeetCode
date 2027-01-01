import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "839. Similar String Groups";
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
                const height = 158 + state.rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 34, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 164;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = 102 + r * 58;
                    pill((left + 22) / 2, y, left - 34, label, "indigo");
                    const pitch = (width - left - 26) / (values.length || 1);
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal");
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

function trace({ strs }) {
    const key = word => [...word].sort().join("");
    if (!strs.length || !strs.every(s => typeof s === "string" && s && key(s) === key(strs[0])))
        throw Error("Enter a list of anagrams.");
    const g = strs.map((_, i) => i), show = playback();
    let count = g.length;
    function find(x) {
        if (g[x] !== x) g[x] = find(g[x]);
        return g[x];
    }
    const build = (i, j) => () => {
        const ids = g.slice(0, 4).map((_, p) => p);
        for (const p of [i, j]) if (p != null && !ids.includes(p)) ids.push(p);
        const colors = ids.map(p => p === i ? "brass" : p === j ? "teal" : "neutral");
        return { rows: [
            ["Index", ids, colors],
            ["Word", ids.map(p => strs[p].length > 6 ? strs[p].slice(0, 5) + "…" : strs[p]), colors],
            ["Parent", ids.map(p => g[p]), colors],
            ["Groups", [count], ["emerald"]]
        ] };
    };
    show("START", "Each word begins in its own group.", build());
    for (let i = 0; i < g.length; i++) {
        for (let j = i + 1; j < g.length; j++) {
            let diff = 0;
            for (let p = 0; p < strs[i].length && diff <= 2; p++)
                if (strs[i][p] !== strs[j][p]) diff++;
            if (diff > 2) {
                show("SKIP", "Third mismatch · stop comparing.", build(i, j));
                continue;
            }
            const a = find(i), b = find(j);
            if (a !== b) {
                g[a] = b;
                count--;
            }
            show(a === b ? "CONNECTED" : "MERGE", diff + " mismatches · " +
                (a === b ? "same root" : "link root " + a + " → " + b), build(i, j));
        }
    }
    return show("COMPLETE", "Similar groups · " + count, build(), count);
}

export default {
    id: 839, title, stageOnly: true,
    subtitle: "Stop comparing at the third mismatch. Merge similar anagrams with path compression.",
    fields: [
        { key: "strs", type: "array", label: "Anagrams (comma separated)" }
    ],
    presets: [
        { name: "Chain", input: {"strs":["tars","rats","arts","star"]} },
        { name: "Duplicates", input: {"strs":["abc","abc","bac"]} },
        { name: "Separate", input: {"strs":["abc","bca","cab"]} }
    ],
    randomInput() {
        const words = ["abc", "acb", "bac", "bca", "cab", "cba"];
        return { strs: Array.from({ length: 5 }, () => words[roll(words.length)]) };
    },
    code: `class Solution {
    int find(vector<int>& g, int x)
    {
        if (g[x] != x)
            g[x] = find(g, g[x]);

        return g[x];
    }

    bool join(vector<int>& g, int x, int y)
    {
        int gx = find(g, x);
        int gy = find(g, y);

        if (gx == gy)
            return false;

        g[gx] = gy;
        return true;
    }

    bool check(string& a, string& b)
    {
        int cnt = 0;

        for (int i = 0; i < a.size() && cnt <= 2; ++i)
            if (a[i] != b[i])
                ++ cnt;

        return cnt <= 2;
    }

public:
    int numSimilarGroups(vector<string>& strs) {
        int n = strs.size();
        vector<int> g(n);
        int ret = n;

        iota(begin(g), end(g), 0);

        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
                if (check(strs[i], strs[j]))
                    if (join(g, i, j))
                        -- ret;

        return ret;
    }
};`.split("\n"),
    trace
};
