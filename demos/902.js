import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "902. Numbers At Most N Given Digit Set";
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
                const left = width === 420 ? 110 : 166;
                const room = width - left - 26;
                let y = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => 22 + String(v).length * 8));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 12;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, y + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, cy, w, h, value, tone = "neutral") =>
                    drawPill(svg, x, cy, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                drawCard(svg, 16, 64, width - 32, y - 64);
                for (const { label, cells, colors, cols, top } of bands) {
                    pill((left + 20) / 2, top + 20, left - 32, 30, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / cols), pitch - 5, 36, v, colors[i]));
                }
                pill(width / 2, y + 36, width - 32, 44, note, done ? "emerald" : "teal");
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

function trace({ digits, n }) {
    const set = Array.isArray(digits) ? digits.map(String) :
        digits.trim().replace(/^\[|\]$/g, "").split(/[,\s]+/).map(s => s.replace(/^"|"$/g, ""));
    if (!set.length || set.some((d, i) => !/^[1-9]$/.test(d) || (i && d <= set[i - 1])))
        throw Error("Enter distinct digits 1–9 in ascending order.");
    if (!Number.isInteger(n) || n < 1 || n > 1e9) throw Error("Enter a bound from 1 to 10⁹.");
    const show = playback(), bound = String(n), m = set.length;
    let total = 0, pos = -1, digit = "", term = "";
    const build = () => [
        ["Bound", [...bound], [...bound].map((_, i) => i === pos ? "brass" : i < pos ? "teal" : "neutral")],
        ["Digits", set, set.map(d => d === digit ? "brass" : "neutral")],
        ["Add", [term], ["teal"]],
        ["Count", [total], ["emerald"]]
    ];
    function add(power) {
        const count = m ** power;
        total += count;
        term = m + "^" + power + " = " + count;
    }
    for (let len = 1; len < bound.length; ++len) {
        add(len);
        show("SHORTER", "Count all numbers of length " + len + ".", build);
    }
    for (pos = 0; pos < bound.length; ++pos) {
        let same = false;
        for (digit of set) {
            term = "0";
            if (digit < bound[pos]) {
                add(bound.length - pos - 1);
                show("SMALLER", digit + " < " + bound[pos] + " · every suffix fits.", build);
            } else if (digit === bound[pos]) {
                same = true;
                show("MATCH", "Keep the matching prefix " + bound.slice(0, pos + 1) + ".", build);
            } else show("LARGER", digit + " exceeds " + bound[pos] + " at this position.", build);
        }
        digit = "";
        term = "0";
        if (!same) return show("COMPLETE", "No match for " + bound[pos] + " · stop at " + total, build, total);
    }
    term = "1";
    ++total;
    return show("COMPLETE", "Include " + n + " itself · total " + total, build, total);
}

export default {
    id: 902, title, stageOnly: true,
    subtitle: "Count shorter numbers first, then match the bound one digit at a time.",
    fields: [
        { key: "digits", type: "text", label: "Allowed digits, comma separated", placeholder: "1,3,5,7" },
        { key: "n", type: "number", label: "Upper bound", placeholder: "100" }
    ],
    presets: [
        { name: "Shorter lengths", input: {"digits":"1,3,5,7","n":100} },
        { name: "Exact match", input: {"digits":"1,2,4","n":214} },
        { name: "Missing prefix", input: {"digits":"3,5,9","n":478} }
    ],
    randomInput() {
        return { digits: [1 + roll(3), 4 + roll(3), 7 + roll(3)].join(","), n: 10 + roll(990) };
    },
    code: `class Solution {
public:
    int atMostNGivenDigitSet(vector<string>& digits, int n) {
        string str = to_string(n);
        int m = size(digits);
        int len = str.size();
        int ans = 0;

        // up to m^(len - 1)
        for (int i = 1; i < len; ++i)
            ans += pow(m, i);

        // from high digit to low digit
        for (int i = 0; i < len; ++i)
        {
            bool same = false;

            for (string& s : digits)
            {
                // if this digit is smaller than the current digit of n,\x20
                // any low digits can be any combination of \`digits'
                if (s[0] < str[i])
                    ans += pow(m, len - i - 1);
                // if this digit is the same as the current digit of n,\x20
                // we better not do anything now,\x20
                // we move to next iteration, i.e. the next lower digit of n
                else if (s[0] == str[i])
                    same = true;
            }

            // if the current digit of n do not belong to \`digits'
            // case close.
            if (! same)
                return ans;
        }

        // if we reach here, it means n can be composed from \`digit'.
        return ans + 1;
    }
};`.split("\n"),
    trace
};
