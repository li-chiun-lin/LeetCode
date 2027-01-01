import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "770. Basic Calculator IV";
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
        const rows = build();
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

function compare(a, b) {
    if (a.vars.length !== b.vars.length) return b.vars.length - a.vars.length;
    for (let i = 0; i < a.vars.length; i++) {
        if (a.vars[i] !== b.vars[i]) return a.vars[i] < b.vars[i] ? -1 : 1;
    }
    return 0;
}

function merge(a, b, cmp) {
    const out = [];
    let i = 0, j = 0;
    while (i < a.length || j < b.length)
        out.push(j === b.length || (i < a.length && cmp(a[i], b[j]) < 0) ? a[i++] : b[j++]);
    return out;
}

function add(a, b) {
    const out = [];
    for (const term of merge(a, b, compare)) {
        const last = out.at(-1);
        if (!last || compare(last, term)) out.push({ ...term });
        else if (last.val === -term.val) out.pop();
        else last.val = (last.val + term.val) | 0;
    }
    return out;
}

// Keep duplicate products until the next addition combines them.
function multiply(a, b) {
    const out = [];
    for (const x of a) for (const y of b) {
        const vars = merge(x.vars, y.vars, (l, r) => l < r ? -1 : 1);
        out.push({ val: Math.imul(x.val, y.val), vars });
    }
    return out.sort(compare);
}

const format = term => [term.val, ...term.vars].join("*");
const clip = text => text.length > 32 ? text.slice(0, 31) + "…" : text;
const preview = terms => clip(terms.slice(0, 6).map(format).join("  ") + (terms.length > 6 ? " …" : "")) || "∅";

function trace({ expression, evalvars, evalints }) {
    if (evalvars.length !== evalints.length || !evalints.every(Number.isInteger))
        throw Error("Provide one integer for each variable.");
    const values = new Map(evalvars.map((v, i) => [v, evalints[i]]));
    const show = playback(), tokens = expression.match(/[a-z]+|\d+|\S/g) ?? [];
    let head = 0;
    function dfs(depth) {
        let sum = [], left = null, negative = false;
        const rows = () => [
            ["Depth", [depth], ["indigo"]],
            ["Unread", [clip(tokens.slice(head, head + 20).join(" ")) || "∅"]],
            ["Product", [preview(left ?? [])], ["brass"]],
            ["Sum", [preview(sum)], ["teal"]]
        ];
        show("ENTER", "Start a new sum at this depth.", rows);
        while (head < tokens.length && tokens[head] !== ")") {
            const token = tokens[head++];
            if (token === "*") continue;
            if (token === "+" || token === "-") {
                sum = add(sum, left ?? []);
                left = null;
                negative = token === "-";
                show("MERGE", negative ? "Merge terms and negate the next factor." : "Merge terms and start a new product.", rows);
                continue;
            }
            let right;
            if (token === "(") right = dfs(depth + 1);
            else if (/^\d+$/.test(token)) right = [{ val: Number(token), vars: [] }];
            else if (/^[a-z]+$/.test(token)) right = values.has(token)
                ? [{ val: values.get(token), vars: [] }] : [{ val: 1, vars: [token] }];
            else throw Error("Invalid expression token.");
            if (negative) right = right.map(t => ({ ...t, val: -t.val }));
            negative = false;
            const product = left !== null;
            left = product ? multiply(left, right) : right;
            show(product ? "MULTIPLY" : "FACTOR", values.has(token) ? clip(token + " → " + values.get(token)) :
                product ? "Multiply every pair and sort the products." : "Start the signed product.", rows);
        }
        if (left) sum = add(sum, left);
        left = null;
        if (depth && tokens[head++] !== ")") throw Error("Missing closing parenthesis.");
        show("RETURN", "Merge the last product into the sum.", rows);
        return sum;
    }
    const result = dfs(0).filter(t => t.val).map(format);
    if (head !== tokens.length) throw Error("Unexpected closing parenthesis.");
    return show("COMPLETE", result.length + " nonzero terms in degree order.", () =>
        result.length ? result.slice(0, 8).map((term, i) => ["Term " + (i + 1), [clip(term)], ["emerald"]])
            : [["Terms", ["[]"], ["emerald"]]], result);
}

export default {
    id: 770, title, stageOnly: true,
    subtitle: "Evaluate parentheses recursively, multiply factors and merge like terms in degree order.",
    fields: [
        { key: "expression", type: "text", label: "Expression", placeholder: "e + 8 - a + 5" },
        { key: "evalvars", type: "array", label: "Variables", placeholder: "e" },
        { key: "evalints", type: "array", label: "Values", placeholder: "1" }
    ],
    presets: [
        { name: "Substitute", input: {"expression":"e + 8 - a + 5","evalvars":["e"],"evalints":[1]} },
        { name: "Expand", input: {"expression":"(a + b) * (a - b)","evalvars":[],"evalints":[]} },
        { name: "Cancel", input: {"expression":"7 - 7","evalvars":[],"evalints":[]} },
        { name: "Two values", input: {"expression":"e - 8 + temperature - pressure","evalvars":["e","temperature"],"evalints":[1,12]} }
    ],
    randomInput() {
        return { expression: "(a + b) * (a - c) + b", evalvars: ["c"], evalints: [roll(11) - 5] };
    },
    code: `class Term
{
public:
    int val;
    vector<string> vars;

    Term(int v) : val(v) {}
    Term(string v) : val(1), vars(1, move(v)) {}
};

class Exp
{
public:
    vector<Term> terms;
\x20\x20\x20\x20
public:
    static bool cmp(const Term& l, const Term& r)
    {
        return l.vars.size() == r.vars.size()\x20
            ? l.vars < r.vars\x20
            : l.vars.size() > r.vars.size();
    }

    Exp() {};
    Exp(Term t) : terms(1, move(t)) {}

    //vector<Term>::const_iterator begin() const { return terms.begin(); }
    //vector<Term>::const_iterator end() const { return terms.end(); }

    Exp operator - () const
    {
        Exp r(*this);

        for (auto& t : r.terms)
            t.val *= -1;

        return r;
    }

    friend Exp operator + (const Exp& l, const Exp& r)
    {
        Exp ret;
        auto i = l.terms.begin();
        auto j = r.terms.begin();

        while (i != l.terms.end() || j != r.terms.end())
        {
            auto& it = (j == r.terms.end() || i != l.terms.end() && cmp(*i, *j)) ? i : j;

            if (ret.terms.empty() || ret.terms.back().vars != it->vars)
                ret.terms.emplace_back(*it);
            else if (ret.terms.back().val == - it->val)
                ret.terms.pop_back();
            else
                ret.terms.back().val += it->val;

            ++ it;
        }

        return ret;
    }

    friend Exp operator * (const Exp& l, const Exp& r)
    {
        Exp ret;
        ret.terms.reserve(l.terms.size() * r.terms.size());

        for (auto& i : l.terms)
            for (auto& j : r.terms)
            {
                ret.terms.emplace_back(i.val * j.val);
                merge(i.vars.begin(), i.vars.end(), j.vars.begin(), j.vars.end(), back_inserter(ret.terms.back().vars));
            }

        sort(ret.terms.begin(), ret.terms.end(), &cmp);
        return ret;
    }
};

class Solution {
    Exp dfs(string::iterator& head, string::iterator tail, unordered_map<string, int>& evals)
    {
        Exp ret;
        Exp left;
        bool has_left = false;
        bool is_neg = false;

        while (head != tail && *head != ')')
        {
            if (iswspace(*head) || *head == '*')
                ++ head;
            else if (*head == '+' || *head == '-')
            {
                ret = ret + left;
                has_left = false;
                is_neg = *head ++ == '-';
            }
            else
            {
                Exp right;

                if (iswdigit(*head))
                {
                    int v = 0;

                    do
                    {
                        v = v * 10 + *head - '0';
                    } while (iswdigit(*++head));

                    right = Exp(v);
                }
                else if (iswalpha(*head))
                {
                    auto var_end = find_if_not(head, tail, iswalpha);
                    string var({head, var_end});

                    right = evals.count(var)
                        ? Exp(evals[var])
                        : Exp(var);

                    head = var_end;
                }
                else if (*head == '(')
                {
                    right = dfs(++head, tail, evals);
                }

                if (has_left)
                {
                    left = left * (is_neg ? -right : right);
                }
                else
                {
                    left = is_neg ? -right : right;
                    has_left = true;
                }

                is_neg = false;
            }
        }

        if (has_left)
            ret = ret + left;

        if (head != tail)
            ++ head;

        return ret;
    }

public:
    vector<string> basicCalculatorIV(string expression, vector<string>& evalvars, vector<int>& evalints) {
        unordered_map<string, int> evals;
        for (int i = 0; i < evalvars.size(); ++i)
            evals[evalvars[i]] = evalints[i];

        auto it = begin(expression);
        Exp r = dfs(it, end(expression), evals);

        vector<string> ret;

        for (auto& t : r.terms)
        {
            if (t.val)
            {
                ret.emplace_back(to_string(t.val));
                for (auto& v : t.vars)
                    ret.back() += '*' + v;
            }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
