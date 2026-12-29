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

function paint({ nums, target, left, right, mid, first, last, bound, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(86, 802 / (nums.length + 1));
    const x = i => 460 + (i - nums.length / 2) * dx;
    drawCard(svg, 32, 58, 856, 188);
    [...nums, "end"].forEach((v, i) => {
        const inRange = i >= first && i <= last;
        const tone = inRange ? "emerald" : i === mid ? "brass" :
            !done && i >= left && i <= right ? "indigo" : "neutral";
        tile(x(i), 143, dx - 6, 45, v, tone, i === nums.length ? 12 : 18);
        label(x(i), 181, i, dx, P.textMuted, 12);
        if (mid === i) pill(x(i), 89, 46, bound || "mid");
        if (!done && (left <= right && (left === i || right === i))) pill(x(i), 219, 44,
            left === right ? "L=R" : left === i ? "L" : "R", "indigo");
    });
    if (first >= 0 && last > first && done) arc(x(first), 119, x(last), 119, -86, P.emerald);
    metrics(289, [["target", target, "brass"], ["first", first, "emerald"], ["last", last, "emerald"]]);
}

function range(input, useBounds) {
    const { nums, target } = validateRangeInput(input);
    const steps = [];
    let first = -1, last = -1;
    function emit(title, note, left, right, mid, badge, bound = "") {
        const done = badge === "RETURN";
        steps.push(frame(title, note, { left, right, mid, target, firstPos: first, lastPos: last },
            { height: 425, nums, target, left, right, mid, first, last, bound, done }, badge, done ? "emerald" : "brass"));
    }
    if (useBounds) {
        // Expose the two independent half-open STL searches. R marks the last included slot.
        function locate(upper) {
            let lo = 0, hi = nums.length;
            const name = upper ? "upper_bound" : "lower_bound";
            while (lo < hi) {
                const mid = lo + Math.floor((hi - lo) / 2);
                const advance = upper ? nums[mid] <= target : nums[mid] < target;
                emit(`${name} in [${lo}, ${hi})`, advance ? `Discard indices through ${mid}.` :
                    `Keep ${mid} as a possible boundary and search before it.`, lo, hi - 1, mid, "BISECT");
                if (advance) lo = mid + 1;
                else hi = mid;
            }
            emit(`${name} stops at ${lo}`, upper ? "First value strictly above the target, or end." :
                "First value at least as large as the target, or end.", lo, hi - 1, lo, "BOUND", upper ? "ub" : "lb");
            return lo;
        }
        const lower = locate(false), upper = locate(true);
        if (lower !== nums.length && nums[lower] === target) first = lower;
        if (upper !== nums.length) {
            if (upper > 0 && nums[upper - 1] === target) last = upper - 1;
        } else if (nums.length && nums.at(-1) === target) last = nums.length - 1;
    } else {
        let left = 0, right = nums.length - 1;
        while (left <= right) {
            if (left === right) {
                if (nums[left] === target) first = last = left;
                emit("Test the last slot", first < 0 ? "The value differs." : "Both boundaries coincide.", left, right, left, "SINGLE");
                break;
            }
            const mid = left + Math.floor((right - left) / 2);
            if (target !== nums[mid]) {
                emit(`Probe slot ${mid}`, target < nums[mid] ? "Discard the midpoint and all larger indices." :
                    "Discard the midpoint and all smaller indices.", left, right, mid, "BISECT");
                if (target < nums[mid]) right = mid - 1;
                else left = mid + 1;
                continue;
            }
            first = last = mid;
            while (first >= left && nums[first] === target) {
                emit(`Match at ${first}`, "Probe one slot farther left within the search interval.", left, right, first, "EXPAND", "first");
                --first;
            }
            ++first;
            while (last <= right && nums[last] === target) {
                emit(`Match at ${last}`, "Probe one slot farther right within the search interval.", left, right, last, "EXPAND", "last");
                ++last;
            }
            --last;
            break;
        }
    }
    emit(`Return [${first}, ${last}]`, first < 0 ? "The target is absent." : "Green marks the inclusive range of equal values.", 0, nums.length - 1, -1, "RETURN");
    Object.assign(steps.at(-1), { result: [first, last], computationComplete: true, playbackTruncated: false });
    return steps;
}

function validateRangeInput(input) {
    const nums = input?.nums;
    const target = input?.target;
    if (!Array.isArray(nums) || nums.length > 14 || !nums.every((x) => Number.isInteger(x))) {
        throw new Error("nums must contain 0 to 14 integers.");
    }
    for (let i = 1; i < nums.length; i += 1) {
        if (nums[i] < nums[i - 1]) {
            throw new Error("nums must be sorted in non-decreasing order.");
        }
    }
    if (!Number.isInteger(target)) {
        throw new Error("target must be an integer.");
    }
    return { nums, target };
}

const approach1 = {
    stageOnly: true,
    name: "Approach 1: Binary Search + Linear Expansion",
    subtitle:
        "Binary-searches for any index with `nums[mid] == target`, then expands `firstPos` left and `lastPos` right.",
    code: [
        "int left = 0, right = nums.size() - 1, mid = 0;",
        "int firstPos = -1, lastPos = -1;",
        "while (left <= right) {",
        "    if (left == right) {",
        "        if (target == nums[left]) firstPos = lastPos = left;",
        "        break;",
        "    }",
        "    mid = (right - left) / 2 + left;",
        "    if (target < nums[mid]) right = mid - 1;",
        "    else if (target > nums[mid]) left = mid + 1;",
        "    else {",
        "        firstPos = mid; lastPos = mid;",
        "        while (firstPos >= left && nums[firstPos] == target) --firstPos;",
        "        ++firstPos;",
        "        while (lastPos <= right && nums[lastPos] == target) ++lastPos;",
        "        --lastPos;",
        "        break;",
        "    }",
        "}",
        "return {firstPos, lastPos};",
    ],
    trace(input) {
        return range(input, false);
    },
};

const approach2 = {
    stageOnly: true,
    name: "Approach 2: lower_bound and upper_bound",
    subtitle:
        "Runs two binary searches: `lowerIt` (first $\\ge$ `target`) for `firstPos` and `upperIt` (first $>$ `target`) to locate `lastPos` in $O(\\log n)$.",
    code: [
        "auto lowerIt = lower_bound(begin(nums), end(nums), target);",
        "auto upperIt = upper_bound(begin(nums), end(nums), target);",
        "int firstPos = -1, lastPos = -1;",
        "if (lowerIt != end(nums) && *lowerIt == target)",
        "    firstPos = lowerIt - begin(nums);",
        "if (upperIt != end(nums)) {",
        "    int upperIdx = upperIt - begin(nums);",
        "    if (upperIdx > 0 && nums[upperIdx - 1] == target)",
        "        lastPos = upperIdx - 1;",
        "} else if (nums.size() && nums.back() == target) {",
        "    lastPos = nums.size() - 1;",
        "}",
        "return {firstPos, lastPos};",
    ],
    trace(input) {
        return range(input, true);
    },
};

export default {
    stageOnly: true,
    id: 34,
    title: "34. Find First and Last Position of Element in Sorted Array",
    presets: [
        { name: "Example 1", input: { nums: [5, 7, 7, 8, 8, 10], target: 8 } },
        { name: "Missing Target", input: { nums: [5, 7, 7, 8, 8, 10], target: 6 } },
        { name: "All Duplicates", input: { nums: [2, 2, 2, 2], target: 2 } },
        { name: "Empty Array", input: { nums: [], target: 0 } },
    ],
    fields: [
        { key: "nums", label: "nums (sorted integers)", type: "array", placeholder: "5, 7, 7, 8, 8, 10" },
        { key: "target", label: "target", type: "number", placeholder: "8" },
    ],
    approaches: [approach1, approach2],
};
