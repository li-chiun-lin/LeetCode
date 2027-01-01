import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "842. Split Array into Fibonacci Sequence";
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
        const { rows } = structuredClone(build());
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
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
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

function trace({ num }) {
    if (!/^\d{1,200}$/.test(num)) throw Error("Enter 1 to 200 digits.");
    const show = playback(), tokens = [];
    const build = (i, value) => () => ({ rows: [
        ["Cut", tokens.slice(-4), tokens.slice(-4).map(() => "teal")],
        ["Token", [value], ["brass"]],
        ["Unread", [...num.slice(i, i + 8)]],
        ["Target", [tokens.length < 2 ? "any" : tokens.at(-1) + tokens.at(-2)], ["indigo"]]
    ] });
    function dfs(i, v) {
        if (i === num.length) return v === 0 && tokens.length > 2;
        const d = Number(num[i]), next = v * 10 + d;
        if (next > 2147483647) {
            show("OVERFLOW", "This token exceeds INT_MAX.", build(i + 1, next));
            return false;
        }
        const free = tokens.length < 2, sum = tokens.at(-1) + tokens.at(-2);
        if ((d || v) && (free || next < sum)) {
            show("APPEND", "Keep the token open for another digit.", build(i + 1, next));
            if (dfs(i + 1, next)) return true;
        }
        if (free || next === sum) {
            tokens.push(next);
            show("CUT", "Commit " + next + " and start a new token.", build(i + 1, "–"));
            if (dfs(i + 1, 0)) return true;
            tokens.pop();
            show("UNDO", "No valid suffix follows this cut.", build(i + 1, next));
        }
        return false;
    }
    const found = dfs(0, 0);
    return show("COMPLETE", found ? tokens.length + " terms · " + (tokens.length > 4 ? "last four shown" : "all digits used") : "No split · return []",
        build(num.length, "–"), tokens);
}

export default {
    id: 842, title, stageOnly: true,
    subtitle: "Extend a token before trying a cut. Backtrack when the sum or integer limit fails.",
    fields: [
        {"key":"num","label":"Digits","type":"text","placeholder":"112"}
    ],
    presets: [
        {"name":"Three terms","input":{"num":"112"}},
        {"name":"Zero prefix","input":{"num":"011235"}},
        {"name":"Dead end","input":{"num":"1234"}},
        {"name":"Longer split","input":{"num":"123456579"}}
    ],
    randomInput() {
        const a = roll(10), b = roll(10);
        return { num: [a, b, a+b, a+2*b, 2*a+3*b].join("") };
    },
    code: `class Solution {
    bool dfs(string& num, int i, int v, vector<int>& tok)
    {
        // the ending case
        if (i == size(num))
        {
            return v == 0 && tok.size() > 2;
        }
        else
        {
            int d = num[i] - '0';
            long long vv = (long long)v * 10 + d;

            // if it overflow, then it's an dead end.
            if (vv > INT_MAX)
                return false;

            // take special care for leading zero
            if (d != 0 || v != 0)
            {
                // case : append
                if (tok.size() < 2 || vv < (long long)tok[tok.size() - 1] + tok[tok.size() - 2])
                    if (dfs(num, i + 1, vv, tok))
                        return true;
            }

            // case : cut
            if (tok.size() < 2 || vv == (long long)tok[tok.size() - 1] + tok[tok.size() - 2])
            {
                tok.push_back(vv);
                if (dfs(num, i + 1, 0, tok))
                    return true;
                tok.pop_back();
            }

            return false;
        }
    }
public:
    vector<int> splitIntoFibonacci(string num) {
        vector<int> tok;

        dfs(num, 0, 0, tok);

        return tok;
    }
};`.split("\n"),
    trace
};
