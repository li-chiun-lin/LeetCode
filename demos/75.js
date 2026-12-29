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

function paint({ nums, left, current, right, a, b }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(86, 810 / nums.length);
    const x = j => 460 + (j - (nums.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 233);
    nums.forEach((v, j) => {
        tile(x(j), 144, dx - 4, 44, v, ["crimson", "neutral", "indigo"][v]);
        label(x(j), 185, j, dx, P.textMuted, 12);
        const color = j < current || j > right ? P.emerald : P.brass;
        drawCard(svg, x(j) - dx / 2 + 2, 200, dx - 4, 4, color, 0, color);
        if (j === current) pill(x(j), 225, 50, "cur");
        if (j === left || j === right) pill(x(j), 262, dx - 2, left === right ? "LR" : left === j ? "L" : "R", "teal");
    });
    if (a >= 0 && a !== b) arc(x(a), 119, x(b), 119, -90);
    metrics(334, [["left", left], ["current", current, "brass"], ["right", right, "indigo"]]);
}

export default {
    stageOnly: true,
    id: 75,
    title: "75. Sort Colors — Three-Way Partitioning",
    subtitle:
        "Partitions `nums` into `0`s, `1`s, and `2`s in one $O(n)$ pass using `left`, `current`, and `right` pointers.",
    presets: [
        { name: "Example 1", input: { nums: [2, 0, 2, 1, 1, 0] } },
        { name: "Example 2", input: { nums: [2, 0, 1] } },
        { name: "All Twos First", input: { nums: [2, 2, 2, 1, 0, 0] } },
        { name: "Already Sorted", input: { nums: [0, 0, 1, 1, 2, 2] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (0, 1, or 2 separated by commas)",
            type: "array",
            placeholder: "2, 0, 2, 1, 1, 0",
        },
    ],
    code: [
        "int left = 0;",
        "int right = nums.size() - 1;",
        "int current = 0;",
        "",
        "while (current <= right) {",
        "    if (nums[current] == 0) {",
        "        swap(nums[current++], nums[left++]);",
        "    } else if (nums[current] == 2) {",
        "        swap(nums[current], nums[right--]);",
        "    } else {",
        "        ++current;",
        "    }",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length === 0) {
            throw new Error("nums must contain at least 1 element.");
        }
        if (raw.length > 24) {
            throw new Error("Please enter at most 24 elements in nums for clear visualization.");
        }
        if (!raw.every((x) => x === 0 || x === 1 || x === 2)) {
            throw new Error("Every element in nums must be 0, 1, or 2.");
        }

        const nums = [...raw];
        let left = 0;
        let right = nums.length - 1;
        let current = 0;
        const steps = [];
        function emit(title, note, badge, a = -1, b = -1) {
            const vars = { left, current, right, nums: nums.join(", ") };
            steps.push(frame(title, note, vars, { height: 470, nums: [...nums], left, current, right, a, b }, badge,
                badge === "RETURN" ? "emerald" : "brass"));
        }
        emit("Partition the unknown region", "Gold marks unsorted slots. Move zeros left and twos right. Green marks settled slots.", "START");
        while (current <= right) {
            const i = current;
            if (nums[current] === 0) {
                const j = left;
                [nums[i], nums[j]] = [nums[j], nums[i]];
                ++current;
                ++left;
                emit(`Move zero to slot ${j}`, "Advance both left and current. Any displaced one belongs in the middle.", "ZERO", i, j);
            } else if (nums[current] === 2) {
                const j = right;
                [nums[i], nums[j]] = [nums[j], nums[i]];
                --right;
                emit(`Move two to slot ${j}`, "Shrink the right boundary. Leave current in place to inspect the incoming value.", "TWO", i, j);
            } else {
                ++current;
                emit("Keep one in the middle", "Only the current pointer advances.", "ONE");
            }
        }
        emit("Partition complete", "Current passed right. The three color regions are in order.", "RETURN");
        Object.assign(steps.at(-1), { result: nums, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
