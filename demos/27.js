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

function paint({ nums, left, tail, from, kept, val, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(86, 820 / Math.max(1, nums.length));
    const x = i => 460 + dx * (i - (nums.length - 1) / 2);
    drawCard(svg, 32, 59, 856, 172);
    if (!nums.length) label(460, 143, "∅   Empty array", 400, P.textMuted);
    nums.forEach((v, i) => {
        const tone = i < kept ? "emerald" : done || i > tail ? "neutral" : v === val ? "crimson" : "indigo";
        tile(x(i), 136, dx - 6, 46, v, tone);
        label(x(i), 174, i, 38, P.textMuted, 12);
        if (!done && left === i) pill(x(i), 204, 48, "left");
        if (!done && tail === i && from < 0) pill(x(i), 88, 48, "tail", "teal");
    });
    if (from >= 0) {
        arc(x(from), 111, x(left), 111, -86);
        pill(x(from), 204, 48, "src", "teal");
    }
    metrics(274, [["remove", val, "crimson"], ["kept prefix", `[0, ${kept})`, "emerald"], ["tail", tail, "indigo"]]);
}

export default {
    stageOnly: true,
    id: 27,
    title: "27. Remove Element",
    subtitle:
        "Scans `left` forward and fills any `nums[left] == val` slot by swapping in the next non-`val` element from `tail`.",
    presets: [
        { name: "Example 1", input: { nums: [3, 2, 2, 3], val: 3 } },
        { name: "Example 2", input: { nums: [0, 1, 2, 2, 3, 0, 4, 2], val: 2 } },
        { name: "All Removed", input: { nums: [4, 4, 4], val: 4 } },
        { name: "None Removed", input: { nums: [1, 2, 3], val: 5 } },
    ],
    fields: [
        { key: "nums", label: "nums (integers)", type: "array", placeholder: "0, 1, 2, 2, 3, 0, 4, 2" },
        { key: "val", label: "val (to remove)", type: "number", placeholder: "2" },
    ],
    code: [
        "int removeElement(int* nums, int numsSize, int val) {",
        "    int left, tail;",
        "    for (left = 0, tail = numsSize - 1; left <= tail; ++left) {",
        "        if (nums[left] == val) {",
        "            while (left < tail && nums[tail] == val)",
        "                --tail;",
        "            if (tail <= left)",
        "                return left;",
        "            nums[left] = nums[tail--];",
        "        }",
        "    }",
        "    return left;",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        const val = input?.val;
        if (!Array.isArray(raw) || raw.length > 16 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 0 to 16 integers.");
        }
        if (!Number.isInteger(val)) {
            throw new Error("val must be an integer.");
        }

        const nums = [...raw];
        const steps = [];
        let left = 0, tail = nums.length - 1;
        function emit(title, note, badge, kept = left, from = -1) {
            const done = badge === "RETURN";
            const vars = { left, tail, val, kept: nums.slice(0, kept).join(", "), k: kept };
            steps.push(frame(title, note, vars, { height: 410, nums: [...nums], left, tail, from, kept, val, done },
                badge, done ? "emerald" : "brass"));
        }
        emit("Set the active interval", "Green marks the retained prefix. Red marks values to remove.", "SCAN");
        for (; left <= tail; ++left) {
            if (nums[left] === val) {
                while (left < tail && nums[tail] === val) {
                    emit(`Discard index ${tail}`, "The tail also equals the removal value. Move it one slot left.", "SKIP");
                    --tail;
                }
                if (tail <= left) {
                    emit(`Return ${left}`, "No replacement remains. Ignore all slots outside the green prefix.", "RETURN");
                    Object.assign(steps.at(-1), { result: { k: left, nums: nums.slice(0, left) }, computationComplete: true, playbackTruncated: false });
                    return steps;
                }
                const from = tail;
                nums[left] = nums[tail--];
                emit(`Copy slot ${from} into ${left}`, "The old tail leaves the interval. The copied value extends the prefix.", "COPY", left + 1, from);
            } else {
                emit(`Keep slot ${left}`, "This value differs from the removal value. Advance left.", "KEEP", left + 1);
            }
        }
        emit(`Return ${left}`, "The pointers crossed. Only the first k entries count.", "RETURN");
        Object.assign(steps.at(-1), { result: { k: left, nums: nums.slice(0, left) }, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
