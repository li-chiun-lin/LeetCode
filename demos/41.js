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

function paint({ nums, i, dest, answer }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(96, 732 / nums.length);
    const x = j => 506 + (j - (nums.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 250);
    label(85, 141, "nums", 76, P.textMuted, 14);
    label(85, 236, "home", 76, P.indigo, 14);
    nums.forEach((v, j) => {
        const good = j + 1 === v;
        const tone = j === i && answer ? "crimson" : j === i ? "brass" : good ? "emerald" : "neutral";
        tile(x(j), 141, dx - 6, 45, v, tone);
        label(x(j), 184, j, dx, P.textMuted, 12);
        tile(x(j), 236, dx - 6, 42, j + 1, answer === j + 1 ? "crimson" : good ? "emerald" : "indigo");
        if (i === j) pill(x(j), 283, 48, "i");
    });
    if (dest >= 0) arc(x(i), 115, x(dest), 115, -83);
    metrics(351, [["index", i < 0 ? "–" : i, "brass"], ["in place", nums.filter((v, j) => j + 1 === v).length, "emerald"],
        ["first missing", answer ?? "?", "indigo"]]);
}

export default {
    stageOnly: true,
    id: 41,
    title: "41. First Missing Positive",
    subtitle:
        "Places every integer $v \\in [1, n]$ into index $v - 1$ via in-place swaps, then scans for the first slot where `nums[i] != i + 1`.",
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 0] } },
        { name: "Example 2", input: { nums: [3, 4, -1, 1] } },
        { name: "Example 3", input: { nums: [7, 8, 9, 11, 12] } },
        { name: "Complete 1..n", input: { nums: [1, 2, 3] } },
    ],
    fields: [
        { key: "nums", label: "nums (1 to 12 integers)", type: "array", placeholder: "3, 4, -1, 1" },
    ],
    code: [
        "int firstMissingPositive(vector<int>& nums) {",
        "    int n = nums.size();",
        "    for (int i = 0; i < n; ++i)",
        "        while (nums[i] > 0 && nums[i] <= n && nums[i] != nums[nums[i] - 1])",
        "            swap(nums[i], nums[nums[i] - 1]);",
        "    for (int i = 0; i < n; ++i)",
        "        if (nums[i] != i + 1) return i + 1;",
        "    return n + 1;",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 12 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 1 to 12 integers.");
        }

        const nums = [...raw];
        const n = nums.length;
        const steps = [];
        function emit(i, dest, title, note, badge, answer = null) {
            steps.push(frame(title, note, { i, dest, nums: nums.join(", "), answer: answer ?? "?" },
                { height: 487, nums: [...nums], i, dest, answer }, badge, answer ? "emerald" : "brass"));
        }
        emit(-1, -1, "Assign each positive value a home", `Only values from 1 through ${n} have a slot. Green means a correct placement.`, "START");
        for (let i = 0; i < n; ++i) {
            while (nums[i] > 0 && nums[i] <= n && nums[i] !== nums[nums[i] - 1]) {
                const dest = nums[i] - 1;
                [nums[i], nums[dest]] = [nums[dest], nums[i]];
                emit(i, dest, `Swap slots ${i} and ${dest}`, `Placed ${dest + 1} at its home. Recheck the replacement at ${i}.`, "SWAP");
            }
            emit(i, -1, `Finish slot ${i}`, nums[i] === i + 1 ? "This value is home." :
                nums[i] > 0 && nums[i] <= n ? "The destination already holds this value. Avoid a duplicate swap." :
                    "This value falls outside the range of possible homes.", "PLACE");
        }
        for (let i = 0; i < n; ++i) {
            if (nums[i] !== i + 1) {
                emit(i, -1, `Return ${i + 1}`, "The first mismatch identifies the smallest missing positive integer.", "RETURN", i + 1);
                Object.assign(steps.at(-1), { result: i + 1, computationComplete: true, playbackTruncated: false });
                return steps;
            }
            emit(i, -1, `Confirm ${i + 1}`, "This slot matches its expected value. Continue checking in order.", "SCAN");
        }
        emit(-1, -1, `Return ${n + 1}`, "Every slot matches. The next positive integer is missing.", "RETURN", n + 1);
        Object.assign(steps.at(-1), { result: n + 1, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
