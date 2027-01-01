import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1096. Brace Expansion II";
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

function cross(left, right) {
    if (!left.size) return new Set(right);
    if (!right.size) return left;
    const product = new Set();
    for (const s of left) for (const t of right) product.add(s + t);
    return product;
}

function trace({ expression }) {
    if (!/^[a-z{},]+$/.test(expression)) throw Error("Use lowercase letters, commas and braces.");
    const show = playback();
    let i = 0;
    function frame(depth, words, operand = new Set()) {
        const start = Math.max(0, Math.min(i - 4, expression.length - 10));
        const tokens = [...expression.slice(start, start + 10)];
        const preview = set => {
            const list = [...set].sort().slice(0, 8);
            if (set.size > 8) list.push("+" + (set.size - 8));
            return list;
        };
        return [
            ["Input", tokens, tokens.map((_, j) => start + j === i ? "brass" : "neutral")],
            ["Depth", [depth], ["indigo"]],
            ["Operand", preview(operand)],
            ["Words", preview(words), Array(8).fill("teal")]
        ];
    }
    function dfs(depth) {
        let ans = new Set();
        while (i < expression.length && expression[i] !== "}") {
            const token = expression[i];
            let operand;
            if (token === "," || token === "{") {
                i++;
                show("RECURSE", token === "," ? "Parse the remaining alternatives." : "Enter a nested group.",
                    () => frame(depth, ans));
                operand = dfs(depth + 1);
                if (token === "{") {
                    if (expression[i] !== "}") throw Error("Missing closing brace.");
                    i++;
                }
            } else {
                const start = i;
                while (i < expression.length && /[a-z]/.test(expression[i])) i++;
                operand = new Set([expression.slice(start, i)]);
            }
            if (token === ",") {
                for (const word of operand) ans.add(word);
                show("UNION", "Merge alternatives and discard duplicates.", () => frame(depth, ans, operand));
            } else {
                const first = !ans.size;
                ans = cross(ans, operand);
                show(first ? "SEED" : "PRODUCT", first ? "Start with the operand." : "Join every prefix with every suffix.",
                    () => frame(depth, ans, operand));
            }
        }
        return ans;
    }
    const words = dfs(0);
    if (i !== expression.length) throw Error("Unexpected closing brace.");
    return show("COMPLETE", words.size + " distinct words in sorted order.", () => frame(0, words), [...words].sort());
}

export default {
    id: 1096, title, stageOnly: true,
    subtitle: "Recurse on commas for union and combine adjacent groups by Cartesian product.",
    fields: [
        { key: "expression", type: "text", label: "Brace expression", placeholder: "{a,b}{c,{d,e}}" }
    ],
    presets: [
        { name: "Product", input: { expression: "{a,b}{c,{d,e}}" } },
        { name: "Duplicates", input: { expression: "{{a,z},a{b,c},{ab,z}}" } },
        { name: "Literal runs", input: { expression: "pre{fix,view}" } }
    ],
    randomInput() {
        const letter = () => "abcdef"[roll(6)];
        return { expression: "{" + letter() + ",x}{a,{" + letter() + ",z}}" };
    },
    code: `class Solution {
    void cross(set<string>& s1, const set<string>& s2)
    {
        if (s1.empty())
        {
            s1 = s2;
        }
        else if (s2.empty())
        {

        }
        else
        {
            auto src = s1;
            s1.clear();

            for (auto& s : src)
                for (auto& t : s2)
                    s1.insert(s + t);
        }
    }

    set<string> dfs(string& str, int &i)
    {
        set<string> ans;

        while (i < str.size())
        {
            if (str[i] == ',')
            {
                auto r = dfs(str, ++i);
                ans.insert(begin(r), end(r));
            }
            else if (str[i] == '{')
            {
                cross(ans, dfs(str, ++i));
                ++ i;
            }
            else if (str[i] == '}')
            {
                break;
            }
            else
            {
                string s = "";

                while (i < size(str) && 'a' <= str[i] && str[i] <= 'z')
                    s.push_back(str[i ++]);

                cross(ans, {s});
            }
        }

        return ans;
    }

public:
    vector<string> braceExpansionII(string expression) {
        int i = 0;
        auto r = dfs(expression, i);
        return vector<string>(begin(r), end(r));
    }
};`.split("\n"),
    trace
};
