import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, drawArrowSegment, PALETTE } from "../site/atelier_svg.js";

const title = "679. 24 Game";
const roll = n => Math.floor(Math.random() * n);

function format(v) {
    if (!Number.isFinite(v)) return "undefined";
    return String(Number(v.toFixed(5)));
}

function paint(phase, note, {values, i, j, expression, value, trials}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    const pitch = Math.min(160, (width-48)/values.length);
    const x = k => mid + (k-(values.length-1)/2)*pitch;
    values.forEach((v,k) => {
        const chosen = k === i || k === j;
        pill(x(k), 113, pitch-6, format(v), chosen ? "brass" : "neutral", 42);
        if (chosen) drawArrowSegment(svg, [x(k),139], [mid+(k===i?-36:36),187], PALETTE.brass);
    });
    pill(mid, 212, width-76, expression || "Select a pair", "indigo", 44);
    pill(mid-86, 299, 158, value == null ? "Target 24" : format(value), "teal");
    pill(mid+86, 299, 158, trials + " leaves");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 679,
    title,
    subtitle: "Reduce pairs in depth-first order and test the final value within 1e-8 of 24.",
    stageOnly: true,
    fields: [
        {"key":"cards","label":"Four cards from 1 to 9","type":"array","placeholder":"4,1,8,7"}
    ],
    presets: [
        {"name":"Mixed operations","input":{"cards":[4,1,8,7]}},
        {"name":"Fraction needed","input":{"cards":[3,3,8,8]}},
        {"name":"No solution","input":{"cards":[1,2,1,2]}},
        {"name":"Repeated cards","input":{"cards":[6,6,6,6]}}
    ],
    randomInput() {
        return {cards: Array.from({length: 4}, () => 1 + roll(9))};
    },
    code: `class Solution {
    bool dfs(vector<double>& val)
    {
        int n = val.size();

        if (n == 1)
            return fabs(val[0] - 24) < 1e-8;

        // select 2 elements from val
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
            {
                vector<double> tmp;

                // put the rest of the elements in the stack
                for (int k = 0; k < n; ++k)
                    if (k != i && k != j)
                        tmp.push_back(val[k]);

                // try every possible operator with the 2 selected elements,\x20
                // put the result at the stack,\x20
                // and then try next dfs iteration.
                tmp.push_back(val[i] + val[j]);
                if (dfs(tmp)) return true;

                tmp.back() = val[i] * val[j];
                if (dfs(tmp)) return true;

                tmp.back() = val[i] - val[j];
                if (dfs(tmp)) return true;

                tmp.back() = val[i] / val[j];
                if (dfs(tmp)) return true;

                tmp.back() = val[j] - val[i];
                if (dfs(tmp)) return true;

                tmp.back() = val[j] / val[i];
                if (dfs(tmp)) return true;
            }

        return false;
    }
public:
    bool judgePoint24(vector<int>& cards) {
        vector<double> val(begin(cards), end(cards));
        return dfs(val);
    }
};`.split("\n"),
    trace({cards}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        if (!Array.isArray(cards) || cards.length !== 4 ||
            !cards.every(v => Number.isInteger(v) && v >= 1 && v <= 9))
            throw Error("Use four integers between 1 and 9.");
        let trials = 0;
        const path = [];
        show("START", "Try each pair in index order.", {values:cards, trials});
        function dfs(values, labels) {
            if (values.length === 1) {
                ++trials;
                return Math.abs(values[0] - 24) < 1e-8;
            }
            for (let i = 0; i < values.length; ++i) {
                for (let j = i+1; j < values.length; ++j) {
                    const keep = (_, k) => k !== i && k !== j;
                    const rest = values.filter(keep), names = labels.filter(keep);
                    const a = values[i], b = values[j], x = labels[i], y = labels[j];
                    for (const [value, expression] of [
                        [a+b, x+"+"+y], [a*b, x+"×"+y], [a-b, x+"−"+y],
                        [a/b, x+"/"+y], [b-a, y+"−"+x], [b/a, y+"/"+x]
                    ]) {
                        const state = {values, i, j, expression, value, trials};
                        if (steps.length < 25) show("TRY", "Reduce to " + (rest.length+1) + " values", state);
                        else truncated = true;
                        path.push(state);
                        if (dfs([...rest,value], [...names,"("+expression+")"])) return true;
                        path.pop();
                    }
                }
            }
            return false;
        }
        const result = dfs(cards, cards.map(String));
        if (result) {
            for (const state of path) show("SOLUTION", "Winning reduction", {...state, trials});
        }
        show("COMPLETE", result ? "Within tolerance of 24." : "All pairs exhausted · false", {
            values: result ? [path.at(-1).value] : cards, trials,
            expression: result ? path.at(-1).expression : "No expression reaches 24",
            value: path.at(-1)?.value
        });
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
