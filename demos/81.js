import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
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

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ nums, left, right, mid, target, found }, { svg, label, tile, pill, metrics }) {
    const dx = Math.min(90, 805 / nums.length);
    const x = j => 460 + (j - (nums.length - 1) / 2) * dx;
    const ranks = [...new Set(nums)].sort((a, b) => a - b);
    drawCard(svg, 32, 58, 856, 256);
    nums.forEach((v, j) => {
        const tone = j === mid ? found ? "emerald" : "brass" : j >= left && j <= right ? "indigo" : "neutral";
        const h = 12 + 75 * ranks.indexOf(v) / Math.max(1, ranks.length - 1);
        drawCard(svg, x(j) - dx * 0.32, 169 - h, dx * 0.64, h, TONES[tone].border, 1, TONES[tone].glow, 4);
        tile(x(j), 198, dx - 6, 41, v, tone);
        label(x(j), 236, j, dx, P.textMuted, 12);
        if (j === mid) pill(x(j), 264, 46, "mid");
        if (left <= right && (j === left || j === right)) pill(x(j), 294, 45, left === right ? "L=R" : j === left ? "L" : "R", "teal");
    });
    metrics(357, [["target", target, "brass"], ["left", left], ["mid", mid < 0 ? "–" : mid, "indigo"], ["right", right]]);
}

export default {
    stageOnly: true,
    id: 81,
    title: "81. Search in Rotated Sorted Array II",
    subtitle:
        "Binary searches rotated `nums` for `target`, shrinking `left` and `right` when duplicates mask the sorted half.",
    presets: [
        { name: "Example 1 (Found)", input: { nums: [2, 5, 6, 0, 0, 1, 2], target: 0 } },
        { name: "Example 2 (Missing)", input: { nums: [2, 5, 6, 0, 0, 1, 2], target: 3 } },
        { name: "All Duplicates", input: { nums: [1, 1, 1, 1, 2, 1, 1], target: 2 } },
    ],
    fields: [
        { key: "nums", label: "nums (rotated sorted ints, 1 to 16)", type: "array", placeholder: "2, 5, 6, 0, 0, 1, 2" },
        { key: "target", label: "target", type: "number", placeholder: "0" },
    ],
    code: [
        "bool search(vector<int>& nums, int target) {",
        "    int left = 0, right = nums.size() - 1, mid = 0;",
        "    while (left <= right) {",
        "        mid = (left + right) / 2;",
        "        if (nums[mid] == target) return true;",
        "        else if (nums[left] == nums[mid] && nums[mid] == nums[right]) {",
        "            ++left; --right;",
        "        } else if (nums[mid] > nums[right]) {",
        "            if (nums[left] <= target && target < nums[mid]) right = mid - 1;",
        "            else left = mid + 1;",
        "        } else if (nums[mid] < nums[left]) {",
        "            if (nums[mid] < target && target <= nums[right]) left = mid + 1;",
        "            else right = mid - 1;",
        "        } else {",
        "            if (target < nums[mid]) right = mid - 1;",
        "            else left = mid + 1;",
        "        }",
        "    }",
        "    return false;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        const target = input?.target;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 16 || !nums.every((v) => Number.isInteger(v))) {
            throw new Error("nums must contain 1 to 16 integers.");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const steps = [];
        let left = 0, right = nums.length - 1;
        function emit(mid, title, note, result = null) {
            const vars = { left, right, mid, target, result: result ?? "pending" };
            steps.push(frame(title, note, vars, { height: 493, ...vars, nums, found: result === true },
                result === null ? "BISECT" : "RETURN", result === null ? "brass" : result ? "emerald" : "crimson"));
        }
        while (left <= right) {
            const mid = Math.floor((left + right) / 2);
            if (nums[mid] === target) {
                emit(mid, `Return true at index ${mid}`, "The midpoint matches the target.", true);
                Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated: false });
                return steps;
            }
            if (nums[left] === nums[mid] && nums[mid] === nums[right]) {
                emit(mid, "Trim both endpoints", "Both endpoints equal the rejected midpoint. Neither can be the target.");
                ++left;
                --right;
                continue;
            }
            let goLeft, title;
            if (nums[mid] > nums[right]) {
                goLeft = nums[left] <= target && target < nums[mid];
                title = "The left half is sorted";
            } else if (nums[mid] < nums[left]) {
                goLeft = !(nums[mid] < target && target <= nums[right]);
                title = "The right half is sorted";
            } else {
                goLeft = target < nums[mid];
                title = "Compare against the midpoint";
            }
            emit(mid, title, goLeft ? `Move right to ${mid - 1}.` : `Move left to ${mid + 1}.`);
            if (goLeft) right = mid - 1;
            else left = mid + 1;
        }
        emit(-1, "Return false", "The search interval is empty.", false);
        Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
