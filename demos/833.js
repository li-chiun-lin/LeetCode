import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "833. Find And Replace in String";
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

function trace({ s, indices, sources, targets }) {
    const show = playback(), buckets = Array.from({ length: s.length }, () => []);
    if (indices.length !== sources.length || indices.length !== targets.length ||
        !sources.every(t => typeof t === "string" && t.length) || !targets.every(t => typeof t === "string" && t.length))
        throw Error("Use parallel lists of indices and nonempty words.");
    indices.forEach((p, idx) => {
        if (!Number.isInteger(p) || !buckets[p]) throw Error("Each index must be inside the string.");
        buckets[p].push(idx);
    });
    let ans = "", i = 0;
    const clip = t => t.length > 15 ? t.slice(0, 14) + "…" : t;
    const build = (p, idx, matched) => () => {
        const start = Math.max(0, Math.min(p - 2, s.length - 9));
        const chars = [...s.slice(start, start + 9)];
        const colors = chars.map((_, j) => j + start >= p && j + start < p + (sources[idx]?.length ?? 1)
            ? matched === false ? "crimson" : "brass" : "neutral");
        return { rows: [
            ["Index", chars.map((_, j) => start + j), colors],
            ["Input", chars, colors],
            ["Rule", idx == null ? ["—"] : [clip(sources[idx]), "→ " + clip(targets[idx])], ["indigo", "teal"]],
            ["Output", [ans.length > 30 ? "…" + ans.slice(-29) : ans || "∅"], ["emerald"]]
        ] };
    };
    while (i < s.length) {
        const p = i;
        for (const idx of buckets[i]) {
            const t = sources[idx];
            let j = 0;
            while (j < t.length && i + j < s.length && t[j] === s[i + j]) j++;
            if (j !== t.length) {
                show("SKIP", "Source differs at index " + (i + j), build(p, idx, false));
                continue;
            }
            ans += targets[idx];
            i += t.length;
            show("REPLACE", "Match at " + p + " · advance by " + t.length, build(p, idx, true));
            break;
        }
        if (i === p) {
            ans += s[i++];
            show("COPY", "Keep the original character at " + p, build(p));
        }
    }
    return show("COMPLETE", "Output length · " + ans.length, build(i), ans);
}

export default {
    id: 833, title, stageOnly: true,
    subtitle: "Group changes by starting index and check each source against the original string.",
    fields: [
        { key: "s", type: "string", label: "Original string" },
        { key: "indices", type: "array", label: "Indices" },
        { key: "sources", type: "array", label: "Sources" },
        { key: "targets", type: "array", label: "Targets" }
    ],
    presets: [
        { name: "Two matches", input: {"s":"abcd","indices":[0,2],"sources":["a","cd"],"targets":["eee","ffff"]} },
        { name: "Mismatch", input: {"s":"abcd","indices":[0,2],"sources":["ab","ec"],"targets":["eee","ffff"]} },
        { name: "Reverse order", input: {"s":"sunrise","indices":[3,0],"sources":["rise","sun"],"targets":["set","moon"]} }
    ],
    randomInput() {
        const s = Array.from({ length: 7 }, () => "abc"[roll(3)]).join("");
        return { s, indices: [1, 4], sources: [s.slice(1, 3), roll(2) ? s[4] : "z"], targets: ["x", "yz"] };
    },
    code: `class Solution {
    bool check(string& s, int i, string& target)
    {
        for (int j = 0; j < size(target); ++j)
            if (i + j >= size(s) || target[j] != s[i + j])
                return false;

        return true;
    }

public:
    string findReplaceString(string s, vector<int>& indices, vector<string>& sources, vector<string>& targets) {
        string ans = "";
        int n = size(s);
        int k = size(indices);
        vector<vector<int>> need_check(n);

        for (int i = 0; i < k; ++i)
            need_check[indices[i]].push_back(i);

        auto replace = [&](int& i)
        {
            for (int idx : need_check[i])
            {
                string& t = sources[idx];

                if (check(s, i, t))
                {
                    ans += targets[idx];
                    i += size(t);
                    return true;
                }
            }

            return false;
        };

        for (int i = 0; i < n;)
            if (! replace(i))
                ans.push_back(s[i ++]);

        return ans;
    }
};`.split("\n"),
    trace
};
