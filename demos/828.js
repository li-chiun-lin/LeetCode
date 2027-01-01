import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "828. Count Unique Characters of All Substrings of a Given String";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values.slice() : ["∅"];
            if (cells.length === 1 && String(cells[0]).length > 48) {
                const text = String(cells[0]);
                cells[0] = text.slice(0, 22) + "…" + text.slice(-22);
            }
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ s }) {
    if (!/^[A-Z]+$/.test(s)) throw Error("Use uppercase English letters.");
    const show = playback(), idx = Array.from({ length: 26 }, () => [-1, -1]);
    let total = 0;
    function contribute(c, i) {
        const [a, b] = idx[c];
        const gain = (i - b) * (b - a);
        total = (total + gain) % 1000000007;
        if (i === s.length && b < 0) return;
        const letter = String.fromCharCode(65 + c);
        show(i === s.length ? "END BOUNDARY" : "READ " + letter,
            b < 0 ? "First occurrence of " + letter + " · store its index." :
                "Count substrings with a single " + letter + " at " + b + ".", () => {
                const start = Math.max(0, i - 7);
                const chars = [...s.slice(start, start + 8)];
                const positions = chars.map((_, j) => start + j);
                const colors = positions.map(p => p === i ? "brass" : p === b ? "teal" : p === a ? "indigo" : "neutral");
                return [
                    ["Index", positions, colors], ["Letters", chars, colors],
                    [letter + " bounds", [a, b, i], ["indigo", "teal", "brass"]],
                    ["Added", [(i - b) + " × " + (b - a) + " = " + gain], ["teal"]],
                    ["Sum", [total], ["emerald"]]
                ];
            });
    }
    for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i) - 65;
        contribute(c, i);
        idx[c] = [idx[c][1], i];
    }
    for (let c = 0; c < 26; c++) contribute(c, s.length);
    return show("COMPLETE", "Sum modulo 1,000,000,007 · " + total, () => [
        ["Letters", [s]], ["Sum", [total], ["emerald"]]
    ], total);
}

export default {
    id: 828, title, stageOnly: true,
    subtitle: "Use the two previous positions to count substrings containing a letter exactly once.",
    fields: [
        {"key":"s","type":"text","label":"Uppercase letters","placeholder":"ABC"}
    ],
    presets: [
        {"name":"Distinct","input":{"s":"ABC"}},
        {"name":"Return","input":{"s":"ABA"}},
        {"name":"Repeated E","input":{"s":"LEETCODE"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => "ABCD"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    int uniqueLetterString(string s) {
        vector<vector<int>> idx(26, vector<int>(2, -1));
        int n = size(s);
        int m = 1e9 + 7;
        long long ans = 0;

        for (int i = 0; i < n; ++i)
        {
            int c = s[i] - 'A';
            ans = (ans + (i - idx[c][1]) * (idx[c][1] - idx[c][0])) % m;
            idx[c][0] = idx[c][1];
            idx[c][1] = i;
        }

        for (int c = 0; c < 26; ++c)
            ans = (ans + (n - idx[c][1]) * (idx[c][1] - idx[c][0])) % m;

        return ans;
    }
};`.split("\n"),
    trace
};
