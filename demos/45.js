import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, arc, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ nums, dp, i, dest, best, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(93, 742 / nums.length);
    const x = j => 500 + (j - (nums.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 257);
    label(81, 124, "jump", 74, P.textMuted, 14);
    label(81, 228, "dp", 74, P.indigo);
    nums.forEach((v, j) => {
        const inRange = !done && j > i && j - i <= nums[i];
        tile(x(j), 124, dx - 6, 43, v, j === i ? "brass" : inRange ? "indigo" : "neutral");
        label(x(j), 166, j, dx, P.textMuted, 13);
        tile(x(j), 228, dx - 6, 43, j < i ? "·" : dp[j],
            j === i ? done ? "emerald" : "brass" : j === dest ? "indigo" : j > i && dp[j] ? "teal" : "neutral");
        if (i === j) pill(x(j), 81, 46, "i");
    });
    if (dest > i) arc(x(dest), 252, x(i), 252, 90, P.tealBright);
    metrics(358, [["current slot", i, "brass"], ["minimum next", best ?? "–"], ["jumps from 0", done ? dp[0] - 1 : "?", "emerald"]]);
}

export default {
    stageOnly: true,
    id: 45,
    title: "45. Jump Game II",
    subtitle:
        "Fills `dp[i]` from right to left storing `(min jumps from i to n - 1) + 1` (with `0` meaning unreachable) and returns `dp[0] - 1`.",
    presets: [
        { name: "Example 1", input: { nums: [2, 3, 1, 1, 4] } },
        { name: "Example 2", input: { nums: [2, 3, 0, 1, 4] } },
        { name: "Unit Jumps", input: { nums: [1, 2, 1, 1, 1] } },
        { name: "Single Cell", input: { nums: [0] } },
    ],
    fields: [
        { key: "nums", label: "nums (non-negative ints, reachable end)", type: "array", placeholder: "2, 3, 1, 1, 4" },
    ],
    code: [
        "int jump(vector<int>& nums) {",
        "    int n = nums.size();",
        "    vector<int> dp(n);",
        "    dp.back() = 1;",
        "    for (int i = n - 2; i >= 0; --i) {",
        "        int minNext = INT_MAX;",
        "        for (int j = 1; j <= nums[i] && i + j < n; ++j)",
        "            if (dp[i + j]) minNext = min(minNext, dp[i + j]);",
        "        if (minNext != INT_MAX) dp[i] = minNext + 1;",
        "    }",
        "    return dp[0] - 1;",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 12 || !raw.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("nums must contain 1 to 12 non-negative integers.");
        }

        const nums = [...raw];
        const n = nums.length;
        const dp = new Array(n).fill(0);
        dp[n - 1] = 1;
        const steps = [];
        function emit(i, dest, best, title, note, badge) {
            const done = badge === "RETURN";
            steps.push(frame(title, note, { i, dest, minNext: best ?? "∞", dp: dp.join(", "), ...(done ? { jumps: dp[0] - 1 } : {}) },
                { height: 494, nums, dp: [...dp], i, dest, best, done }, badge, done ? "emerald" : "brass"));
        }
        dp[n - 1] = 1;
        emit(n - 1, -1, null, "Seed the last slot with 1", "Store jumps plus one. A zero marks a slot that cannot reach the end.", "BASE");
        for (let i = n - 2; i >= 0; --i) {
            let best = null, via = -1;
            for (let j = 1; j <= nums[i] && i + j < n; ++j) {
                const v = dp[i + j];
                if (v && (best === null || v < best)) {
                    best = v;
                    via = i + j;
                }
                emit(i, i + j, best, `Check landing slot ${i + j}`, v ? `Compare dp[${i + j}] = ${v} with the smallest reachable count.` :
                    "Ignore this zero. A jump here cannot lead to the end.", "PROBE");
            }
            if (best !== null) dp[i] = best + 1;
            emit(i, via, best, `Set dp[${i}] = ${dp[i]}`, best === null ? "No reachable landing slot exists." :
                `Jump to ${via} and add one to its stored count of ${best}.`, "UPDATE");
        }
        if (dp[0] === 0) throw new Error("Last index is not reachable from index 0 with the given nums.");
        emit(0, -1, null, `Return ${dp[0]} − 1 = ${dp[0] - 1}`, "Subtract the base offset to obtain the minimum number of jumps.", "RETURN");
        Object.assign(steps.at(-1), { result: dp[0] - 1, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
