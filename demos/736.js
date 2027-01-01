import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "736. Parse Lisp Expression";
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

function trace({ expression }) {
    const tokens = expression.match(/[()]|[^()\s]+/g) ?? [];
    const show = playback(), vars = new Map();
    let i = 0;
    const short = s => s.length > 32 ? s.slice(0, 31) + "…" : s;
    const frame = (depth, term, value) => () => [
        ["Depth", [depth]], ["Term", [short(term)], ["brass"]],
        ["Value", [value], ["teal"]],
        ["Bindings", [short([...vars].filter(([, stack]) => stack.length)
            .map(([key, stack]) => key + "=" + stack.join("→")).join("  ")) || "∅"], ["indigo"]],
        ["Unread", [short(tokens.slice(i, i + 10).join(" ")) || "∅"]]
    ];
    function evaluate(depth) {
        const type = tokens[i++];
        let value = 0;
        if (!type) throw Error("Missing expression.");
        if (type === "(") {
            const op = tokens[i++];
            if (op === "add" || op === "mult") {
                const [, a] = evaluate(depth + 1);
                const [, b] = evaluate(depth + 1);
                if (tokens[i++] !== ")") throw Error("Expected closing parenthesis.");
                value = (op === "add" ? a + b : a * b) | 0;
                show("EVALUATE", "Combine both operands.", frame(depth, a + (op === "add" ? " + " : " × ") + b, value));
            } else if (op === "let") {
                const locals = [];
                while (true) {
                    const [key, current] = evaluate(depth + 1);
                    const [next, v] = evaluate(depth + 1);
                    value = current;
                    if (next === ")") break;
                    if (!vars.has(key)) throw Error("Expected a variable name.");
                    vars.get(key).push(v);
                    locals.push(key);
                    show("BIND", "Push a local value for this variable.", frame(depth, key, v));
                }
                for (const key of locals) vars.get(key).pop();
                show("LEAVE", "Pop local bindings and return the last value.", frame(depth, op, value));
            } else throw Error("Use add, mult or let.");
        } else if (/^[a-z][a-z0-9]*$/.test(type)) {
            if (!vars.has(type)) vars.set(type, []);
            value = vars.get(type).at(-1) ?? 0;
            if (vars.get(type).length) show("LOOKUP", "Read the innermost binding.", frame(depth, type, value));
        } else if (type !== ")") {
            if (!/^-?\d+$/.test(type)) throw Error("Expected an integer.");
            value = Number(type) | 0;
            show("LITERAL", "Read an integer.", frame(depth, type, value));
        }
        return [type, value];
    }
    const [, result] = evaluate(0);
    if (i !== tokens.length) throw Error("Unexpected trailing tokens.");
    return show("COMPLETE", "Expression value = " + result, frame(0, expression, result), result);
}

export default {
    id: 736, title, stageOnly: true,
    subtitle: "Evaluate tokens recursively and keep a stack of bindings for each variable.",
    fields: [
        {"key":"expression","type":"text","label":"Expression","placeholder":"(let x 2 (mult x (let x 3 y 4 (add x y))))"}
    ],
    presets: [
        {"name":"Shadowing","input":{"expression":"(let x 2 (mult x (let x 3 y 4 (add x y))))"}},
        {"name":"Rebind","input":{"expression":"(let x 3 x 2 x)"}},
        {"name":"Negative","input":{"expression":"(add -5 (mult 2 4))"}}
    ],
    randomInput() {
        return { expression: "(let x " + roll(8) + " (add (let x " + roll(9) + " x) (mult x 3)))" };
    },
    code: `class Solution {
    pair<string, int> eval(stringstream& ss, unordered_map<string, vector<int>>& var)
    {
        string type;
        ss >> type;
        int ret = 0;

        // require recursive evaluation.
        if (type == "(")
        {
            string op;
            ss >> op;

            if (op == "add" || op == "mult")
            {
                auto op1 = eval(ss, var);
                auto op2 = eval(ss, var);

                string right_parentheses;
                ss >> right_parentheses;

                ret = op == "add" ? op1.second + op2.second : op1.second * op2.second;
            }
            // let expression
            else
            {
                vector<string> local_var;

                while (true)
                {
                    auto k = eval(ss, var);
                    auto v = eval(ss, var);

                    // keep overwrite till the last \`expr' term.
                    ret = k.second;

                    if (v.first == ")")
                        break;

                    var[k.first].push_back(v.second);
                    local_var.push_back(k.first);
                }

                // remove local variables before leaving this evaluation iteration.
                for (auto x : local_var)
                    var[x].pop_back();
            }
        }
        else if (type == ")")
        {
        }
        // an assigned variable
        else if (isalpha(type[0]))
        {
            if (var[type].size())
                ret = var[type].back();
        }
        // a integer value
        else
        {
            ret = stoi(type);
        }

        return {type, ret};
    }

public:
    int evaluate(string expression) {
        string e = "";

        // so that it can be correctly splited by stringstream
        for (char c : expression)
        {
            if (c == '(' || c == ')')
            {
                e.push_back(' ');
                e.push_back(c);
                e.push_back(' ');
            }
            else
                e.push_back(c);
        }

        stringstream ss(e);
        unordered_map<string, vector<int>> var;

        return eval(ss, var).second;
    }
};`.split("\n"),
    trace
};
