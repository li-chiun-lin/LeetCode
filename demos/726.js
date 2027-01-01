import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "726. Number of Atoms";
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
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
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

function trace({ formula }) {
    if (!formula || /[^A-Za-z0-9()]/.test(formula)) throw Error("Enter a chemical formula.");
    const show = playback();
    let i = 0;
    function digit() {
        let v = 0;
        while (i < formula.length && /\d/.test(formula[i])) v = v * 10 + Number(formula[i++]);
        return Math.max(v, 1);
    }
    const format = counts => [...counts.keys()].sort().map(k =>
        k + (counts.get(k) > 1 ? counts.get(k) : "")).join("");
    const short = s => s.length > 32 ? s.slice(0, 15) + "…" + s.slice(-15) : s;
    const frame = (counts, depth, term, factor) => () => [
        ["Depth", [depth]], ["Term", [term.length > 18 ? term.slice(0, 17) + "…" : term, "× " + factor], ["brass", "indigo"]],
        ["Counts", [short(format(counts))], ["teal"]],
        ["Unread", [short(formula.slice(i)) || "∅"]]
    ];
    function parse(depth) {
        const counts = new Map();
        const add = (k, v) => counts.set(k, (counts.get(k) ?? 0) + v);
        while (i < formula.length && formula[i] !== ")") {
            if (formula[i] === "(") {
                ++i;
                show("ENTER", "Open a fresh group of counts.", frame(new Map(), depth + 1, "(", 1));
                const group = parse(depth + 1);
                if (formula[i++] !== ")" || !group.size) throw Error("Check parentheses.");
                const factor = digit();
                for (const [k, v] of group) add(k, v * factor);
                show("MERGE", "Scale the group by " + factor + " and add it to its parent.", frame(counts, depth, format(group), factor));
            } else {
                if (!/[A-Z]/.test(formula[i])) throw Error("Start each element with a capital letter.");
                let atom = formula[i++];
                while (i < formula.length && /[a-z]/.test(formula[i])) atom += formula[i++];
                const count = digit();
                add(atom, count);
                show("ATOM", "Add " + count + " to the current element count.", frame(counts, depth, atom, count));
            }
        }
        return counts;
    }
    const counts = parse(0);
    if (i !== formula.length) throw Error("Unexpected closing parenthesis.");
    const result = format(counts);
    return show("COMPLETE", "Sort element names and omit counts of one.", () => [
        ["Formula", [short(formula)]], ["Elements", [counts.size]], ["Result", [short(result)], ["emerald"]]
    ], result);
}

export default {
    id: 726, title, stageOnly: true,
    subtitle: "Recursively count each group and merge its scaled counts into the parent.",
    fields: [
        {"key":"formula","type":"text","label":"Formula","placeholder":"K4(ON(SO3)2)2"}
    ],
    presets: [
        {"name":"Nested groups","input":{"formula":"K4(ON(SO3)2)2"}},
        {"name":"Hydroxide","input":{"formula":"Mg(OH)2"}},
        {"name":"Water","input":{"formula":"H2O"}}
    ],
    randomInput() {
        return { formula: "Ca" + (2 + roll(4)) + "(PO4)" + (2 + roll(5)) };
    },
    code: `class Solution {
    int digit(string& s, int& i)
    {
        int v = 0;

        while (i < s.size() && isdigit(s[i]))
            v = v * 10 + s[i ++] - '0';

        // default to 1
        return max(v, 1);
    }

    void parse(string& s, int& i, map<string, int>& cnt)
    {
        int n = s.size();

        while (i < n && s[i] != ')')
        {
            if (s[i] == '(')
            {
                // next term
                map<string, int> cnt2;
                parse(s, ++i, cnt2);    // skip '('
                int d = digit(s, ++i);  // skip ')'

                // merge
                for (auto& [k, v] : cnt2)
                    cnt[k] += v * d;
            }
            else
            {
                // a new atom name with leading captial letter
                string atom = {s[i ++]};

                // the rest of the atom name
                while (i < n && islower(s[i]))
                    atom.push_back(s[i ++]);

                cnt[atom] += digit(s, i);
            }
        }
    }

public:
    string countOfAtoms(string formula) {
        int i = 0;
        map<string, int> cnt;
        parse(formula, i, cnt);
\x20\x20\x20\x20\x20\x20\x20\x20
        string ret = "";

        for (auto& [a, c] : cnt)
        {
            ret += a;
            if (c > 1)
                ret += to_string(c);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
