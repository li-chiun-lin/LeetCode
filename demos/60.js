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

function paint({ seq, before, pivot, swapIdx, rank, kInit, k, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = 96, x = i => 506 + (i - (seq.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 253);
    label(101, 142, "before", 108, P.textMuted, 14);
    label(101, 228, "seq", 108, P.tealBright);
    seq.forEach((v, i) => {
        const active = i === pivot || i === swapIdx;
        tile(x(i), 142, 76, 44, before[i], active ? "brass" : "neutral");
        tile(x(i), 228, 76, 44, v, done ? "emerald" : i === pivot ? "brass" : pivot >= 0 && i > pivot ? "indigo" : "teal");
        if (i === pivot) pill(x(i), 185, 68, "pivot");
        if (i === swapIdx) pill(x(i), 185, 76, "swap");
    });
    if (pivot >= 0) arc(x(swapIdx), 117, x(pivot), 117, -84);
    drawCard(svg, 64, 277, 792, 9, P.borderStrong, 0, P.cardInner, 4);
    drawCard(svg, 64, 277, Math.max(2, 792 * rank / kInit), 9, P.teal, 0, P.teal, 4);
    metrics(354, [["rank", rank], ["target rank", kInit, "brass"], ["k", k, "indigo"]]);
}

const MAX_TRACE_STEPS = 120;

function factorial(n) {
    let res = 1;
    for (let i = 2; i <= n; i += 1) res *= i;
    return res;
}

function nextPermutation(arr) {
    let pivot = arr.length - 2;
    while (pivot >= 0 && arr[pivot] >= arr[pivot + 1]) pivot -= 1;
    if (pivot < 0) return { changed: false, pivot: -1, swapIdx: -1 };

    let swapIdx = arr.length - 1;
    while (arr[swapIdx] <= arr[pivot]) swapIdx -= 1;
    [arr[pivot], arr[swapIdx]] = [arr[swapIdx], arr[pivot]];

    let left = pivot + 1;
    let right = arr.length - 1;
    while (left < right) {
        [arr[left], arr[right]] = [arr[right], arr[left]];
        left += 1;
        right -= 1;
    }
    return { changed: true, pivot, swapIdx };
}

export default {
    stageOnly: true,
    id: 60,
    title: "60. Permutation Sequence — next_permutation Loop",
    subtitle:
        "Builds `seq = \"12...n\"` and invokes `next_permutation(begin(seq), end(seq))` inside `while (--k)` until reaching the $k$-th sequence.",
    presets: [
        { name: "n = 3, k = 3", input: { n: 3, k: 3 } },
        { name: "n = 4, k = 9", input: { n: 4, k: 9 } },
        { name: "n = 3, k = 1", input: { n: 3, k: 1 } },
        { name: "n = 4, k = 24", input: { n: 4, k: 24 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (1–7)",
            type: "number",
            placeholder: "4",
            min: 1,
            max: 7,
        },
        {
            key: "k",
            label: "k (1 to n!)",
            type: "number",
            placeholder: "9",
            min: 1,
        },
    ],
    code: [
        "string getPermutation(int n, int k) {",
        "    string seq = \"\";",
        "    for (int i = 1; i <= n; ++i)",
        "        seq.push_back(i + '0');",
        "    while (--k)",
        "        next_permutation(begin(seq), end(seq));",
        "    return seq;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        const kInit = input?.k;
        if (!Number.isInteger(n) || n < 1 || n > 7) {
            throw new Error("n must be an integer between 1 and 7.");
        }
        const totalPerms = factorial(n);
        if (!Number.isInteger(kInit) || kInit < 1 || kInit > totalPerms) {
            throw new Error(`k must be an integer between 1 and ${n}! = ${totalPerms}.`);
        }

        const seq = Array.from({ length: n }, (_, i) => String(i + 1));
        const steps = [];
        let playbackTruncated = false;
        let rank = 1, k = kInit;
        function emit(before, pivot, swapIdx, title, note, badge) {
            const done = badge === "RETURN";
            const vars = { rank, k, pivot, swapIdx, seq: seq.join("") };
            steps.push(frame(title, note, vars, { height: 490, seq: [...seq], before, pivot, swapIdx, rank, kInit, k, done },
                badge, done ? "emerald" : "brass"));
        }
        emit([...seq], -1, -1, "Start at rank one", `The ascending string is first among ${totalPerms} permutations.`, "START");
        while (--k) {
            const record = steps.length < MAX_TRACE_STEPS - 1 || k === 1;
            if (!record) playbackTruncated = true;
            const before = record ? [...seq] : null;
            const { pivot, swapIdx } = nextPermutation(seq);
            ++rank;
            if (record) emit(before, pivot, swapIdx, `Advance to rank ${rank}`,
                rank > MAX_TRACE_STEPS ? `Skipped intermediate frames. This is the last of ${rank - 1} next_permutation calls.` :
                    "Swap the pivot with its rightmost larger successor, then reverse the blue suffix.", "NEXT");
        }
        emit([...seq], -1, -1, `Return "${seq.join("")}"`, "The pre-decrement reached zero. The sequence now has the requested rank.", "RETURN");
        Object.assign(steps.at(-1), { result: seq.join(""), computationComplete: true, playbackTruncated });
        return steps;
    },
};
