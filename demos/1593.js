import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1593. Split a String Into the Max Number of Unique Substrings";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        const bands = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 120 : 168, space = width - left - 26;
                let top = 78;
                const layout = bands.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["–"];
                    const size = Math.max(34, ...cells.map(v => String(v).length * 10 + 20));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 58);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, colors, cols, y } of layout) {
                    pill((left + 20) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, v, colors[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ s }) {
    if (!/^[a-z]{1,16}$/.test(s)) throw Error("Use 1 to 16 lowercase letters.");
    const show = playback(), used = new Set();
    let best = [], frames = 0;
    const rows = (i, len = 0) => [
        ["String", [...s], [...s].map((_, k) => k < i ? "teal" : k < i + len ? "brass" : "neutral")],
        ["Chosen", [...used]],
        ["Best", best, best.map(() => "emerald")],
        ["Maximum", [best.length], ["emerald"]]
    ];
    function dfs(i) {
        if (i === s.length) {
            if (used.size > best.length) best = [...used];
            if (frames++ < 90) show("LEAF", "Complete split into " + used.size + " pieces.", rows(i));
            return;
        }
        for (let len = 1; i + len <= s.length; len++) {
            const part = s.slice(i, i + len);
            if (used.has(part)) {
                if (frames++ < 90) show("SKIP", part + " is already in use.", rows(i, len));
                continue;
            }
            used.add(part);
            if (frames++ < 90) show("CHOOSE", "Take " + part + " from index " + i + ".", rows(i, len));
            dfs(i + len);
            used.delete(part);
            if (frames++ < 90) show("UNDO", "Release " + part + " for other branches.", rows(i, len));
        }
    }
    dfs(0);
    const steps = show("COMPLETE", "Maximum unique pieces = " + best.length, rows(0), best.length);
    if (frames > 90) steps.at(-1).playbackTruncated = true;
    return steps;
}

export default {
    id: 1593, title, stageOnly: true,
    subtitle: "Try shorter pieces first. Undo each choice when returning from recursion.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase string","placeholder":"abab"}
    ],
    presets: [
        {"name":"Repeated pair","input":{"s":"abab"}},
        {"name":"Same letter","input":{"s":"aaaa"}},
        {"name":"Distinct","input":{"s":"abcd"}},
        {"name":"Single piece","input":{"s":"aa"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 5 }, () => "abc"[roll(3)]).join("") };
    },
    code: `class Solution {
    void dfs(string &s, int i, set<string> &ss, int &ret)
    {
        if (i == s.size())
        {
            ret = max(ret, (int)ss.size());
            return ;
        }

        for (int j = 1; i + j <= s.size(); ++j)
        {
            string t = s.substr(i, j);

            if (ss.count(t) == 0)
            {
                // I don't quite like this repeating insert() and erase().
                ss.insert(t);
                dfs(s, i + j, ss, ret);
                ss.erase(t);
            }
        }
    }
public:
    int maxUniqueSplit(string s) {
        int ret = 0;
        set<string> ss;

        dfs(s, 0, ss, ret);

        return ret;
    }
};`.split("\n"),
    trace
};
