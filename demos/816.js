import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "816. Ambiguous Coordinates";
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
                const top = 62;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function parse(digits) {
    if (!digits || (digits.length > 1 && digits.startsWith("0") && digits.endsWith("0"))) return [];
    if (digits.length > 1 && digits.startsWith("0")) return ["0." + digits.slice(1)];
    const forms = [digits];
    if (!digits.endsWith("0")) {
        for (let i = 1; i < digits.length; i++) forms.push(digits.slice(0, i) + "." + digits.slice(i));
    }
    return forms;
}

function trace({ s }) {
    if (!/^\(\d{2,10}\)$/.test(s)) throw Error("Wrap 2 to 10 digits in parentheses.");
    const show = playback(), result = [];
    for (let i = 1; i < s.length - 2; i++) {
        const x = s.slice(1, i + 1), y = s.slice(i + 1, -1);
        const left = parse(x), right = parse(y);
        const rows = () => [
            ["Digits", [x, y], ["brass", "teal"]],
            ["X forms", [left.join("  ") || "∅"], ["brass"]],
            ["Y forms", [right.join("  ") || "∅"], ["teal"]],
            ["Pairs", [result.length], ["emerald"]]
        ];
        show("SPLIT", left.length + " × " + right.length + " valid combinations", rows);
        for (const a of left) {
            for (const b of right) {
                const pair = "(" + a + ", " + b + ")";
                result.push(pair);
                show("PAIR", "Append " + pair, () => [...rows(), ["New pair", [pair], ["emerald"]]]);
            }
        }
    }
    return show("COMPLETE", result.length + " possible coordinates",
        () => [["Input", [s]], ...result.slice(0, 6).map((v, i) => ["Pair " + (i + 1), [v], ["emerald"]])], result);
}

export default {
    id: 816, title, stageOnly: true,
    subtitle: "Split the digits, generate legal decimal forms, then pair every left form with every right form.",
    fields: [
        {"key":"s","type":"text","label":"Digits in parentheses","placeholder":"(123)"}
    ],
    presets: [
        {"name":"Three digits","input":{"s":"(123)"}},
        {"name":"Leading zeros","input":{"s":"(00011)"}},
        {"name":"Trailing zero","input":{"s":"(100)"}}
    ],
    randomInput() {
        const digits = Array.from({ length: 4 }, () => roll(10)).join("");
        return { s: "(" + digits + (1 + roll(9)) + ")" };
    },
    code: `class Solution {
    vector<string> parser(const string& s)
    {
        int n = size(s);
        vector<string> ans;

        if (n == 0 || (n > 1 && s[0] == '0' && s.back() == '0'))
            ;
        else if (n > 1 && s[0] == '0')
            ans.push_back("0." + s.substr(1));
        else if (n == 1 || s.back() == '0')
            ans.push_back(s);
        else
        {
            ans.push_back(s);
            for (int i = 1; i < n; ++i)
                ans.push_back(s.substr(0, i) + "." + s.substr(i));
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ans;
    }

public:
    vector<string> ambiguousCoordinates(string s) {
        int n = size(s);
        vector<string> ans;

        for (int i = 1; i < n - 2; ++i)
        {
            auto r1 = parser(s.substr(1, i));
            auto r2 = parser(s.substr(i + 1, n - 2 - i));

            for (auto& a : r1)
                for (auto& b : r2)
                    ans.push_back("(" + a + ", " + b + ")");
        }

        return ans;
    }
};`.split("\n"),
    trace
};
