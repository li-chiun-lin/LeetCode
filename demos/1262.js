import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1262. Greatest Sum Divisible by Three";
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
                    const size = Math.max(45, ...cells.map(v => String(v).length * 10 + 22));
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ nums }) {
    if (!nums.length || !nums.every(x => Number.isInteger(x) && x > 0)) throw Error("Enter positive integers.");
    const show = playback(), groups = [[], [], []], dropped = [];
    let sum = 0, rem = 0;
    const build = () => [
        ["Base", [sum, "Δ " + (dropped.length ? 0 : rem)], ["teal", "brass"]],
        ...[1, 2].map(r => ["Mod " + r, groups[r].slice(-8), groups[r].slice(-8).map(() => r === 1 ? "indigo" : "teal")]),
        ["Dropped", dropped, dropped.map(() => "crimson")]
    ];
    for (const x of nums) {
        const r = x % 3;
        if (!r) sum += x;
        else {
            groups[r].push(x);
            rem += r === 1 ? 1 : -1;
        }
        show("GROUP", x + (r ? " joins group " + r + ". Δ tracks the count difference." : " adds directly to the base."), build);
    }
    rem %= 3;
    function canBalance(single, pair) {
        if (!single.length && pair.length < 2) return false;
        if (single.length) single.sort((a, b) => b - a);
        if (pair.length >= 2) pair.sort((a, b) => b - a);
        const one = single.at(-1) ?? Infinity;
        const two = pair.length >= 2 ? pair.at(-1) + pair.at(-2) : Infinity;
        show("COMPARE", "Single " + (one === Infinity ? "—" : one) + " · pair " + (two === Infinity ? "—" : two), build);
        if (one < two) dropped.push(single.pop());
        else dropped.push(pair.pop(), pair.pop());
        show("BALANCE", "Remove " + dropped.join(" + ") + " to reach a multiple of three.", build);
        return true;
    }
    if ((rem === 1 || rem === -2) && !canBalance(groups[1], groups[2])
        || (rem === -1 || rem === 2) && !canBalance(groups[2], groups[1]))
        return show("COMPLETE", "Keep only the base · " + sum, build, sum);
    const total = group => group.reduce((a, b) => a + b, 0);
    const result = sum + total(groups[1]) + total(groups[2]);
    return show("COMPLETE", "Base plus remaining groups · " + result, build, result);
}

export default {
    id: 1262, title, stageOnly: true,
    subtitle: "Group numbers by remainder. Balance the sum by dropping one value or the cheapest pair.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"3,6,5,1,8"}
    ],
    presets: [
        {"name":"Drop one","input":{"nums":[3,6,5,1,8]}},
        {"name":"Drop two","input":{"nums":[3,10,2,2,2]}},
        {"name":"Balanced","input":{"nums":[6,4,5]}},
        {"name":"Single","input":{"nums":[4]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => 1 + roll(30)) };
    },
    code: `class Solution {
    bool canBalance(vector<int>& g1, vector<int>& g2)
    {
        if (g1.size() >= 1 && g2.size() >= 2)
        {
            sort(begin(g1), end(g1), greater<int>());
            sort(begin(g2), end(g2), greater<int>());

            int r1 = g1.back();
            int r2 = g2[g2.size() - 1] + g2[g2.size() - 2];

            if (r1 < r2)
            {
                g1.pop_back();
            }
            else
            {
                g2.pop_back();
                g2.pop_back();
            }
        }
        else if (g1.size() >= 1)
        {
            sort(begin(g1), end(g1), greater<int>());
            g1.pop_back();
        }
        else if (g2.size() >= 2)
        {
            sort(begin(g2), end(g2), greater<int>());
            g2.pop_back();
            g2.pop_back();
        }
        else
            return false;

        return true;
    }
public:
    int maxSumDivThree(vector<int>& nums) {
        vector<vector<int>> grp(3);
        int sum = 0;
        int rem = 0;

        for (int x : nums)
        {
            int r = x % 3;

            if (r == 0)
                sum += x;
            else if (r == 1)
            {
                grp[r].push_back(x);
                ++ rem;
            }
            else
            {
                grp[r].push_back(x);
                -- rem;
            }
        }

        rem %= 3;

        if (rem == 1 || rem == -2)
        {
            if (! canBalance(grp[1], grp[2]))
                return sum;
        }
        else if (rem == -1 || rem == 2)
        {
            if (! canBalance(grp[2], grp[1]))
                return sum;
        }

        return sum
            + accumulate(begin(grp[1]), end(grp[1]), 0)
            + accumulate(begin(grp[2]), end(grp[2]), 0);
    }
};`.split("\n"),
    trace
};
