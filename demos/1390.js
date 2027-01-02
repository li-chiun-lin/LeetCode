import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1390. Four Divisors";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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
    if (!nums.length || nums.some(x => !Number.isInteger(x) || x < 1 || x > 100000))
        throw Error("Enter integers from 1 to 100000.");
    const show = playback(), limit = Math.max(...nums);
    const count = new Int32Array(limit + 1).fill(1);
    const sums = new Int32Array(limit + 1).fill(1);
    let sum = 0;
    function build(d, pos) {
        const colors = nums.map((x, i) => d ? (x % d === 0 ? "teal" : "neutral")
            : i === pos ? "brass" : count[x] === 4 ? "emerald" : "neutral");
        return [
            ["Numbers", nums, colors],
            ["Divisors", nums.map(x => count[x]), colors],
            ["Sums", nums.map(x => sums[x]), colors],
            ["Total", [sum], ["emerald"]]
        ];
    }
    show("SEED", "Every number has divisor 1.", () => build(1));
    for (let d = 2; d <= limit; d++) {
        for (let j = d; j <= limit; j += d) {
            count[j]++;
            sums[j] += d;
        }
        show("SIEVE", "Add " + d + " to each multiple’s sum.", () => build(d));
    }
    nums.forEach((x, i) => {
        const add = count[x] === 4 ? sums[x] : 0;
        sum += add;
        show(add ? "ADD" : "SKIP", x + " has " + count[x] + " divisors. Add " + add + ".", () => build(0, i));
    });
    return show("COMPLETE", "Four-divisor total = " + sum, () => build(0), sum);
}

export default {
    id: 1390, title, stageOnly: true,
    subtitle: "Add each divisor to its multiples, then sum entries with exactly four divisors.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"21,4,7"}
    ],
    presets: [
        {"name":"Mixed counts","input":{"nums":[21,4,7]}},
        {"name":"Repeated cube","input":{"nums":[8,6,8]}},
        {"name":"No matches","input":{"nums":[1,2,9]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 5 }, () => 1 + roll(30)) };
    },
    code: `class Solution {
public:
    int sumFourDivisors(vector<int>& nums) {
        int limit = *max_element(begin(nums), end(nums));
        // base case, every integer have one divisor, that is: 1.
        vector<pair<int, int>> sieve(limit + 1, {1, 1});

        for (int i = 2; i <= limit; ++i)
            for (int j = i; j <= limit; j += i)
            {
                // add one more divisor.
                sieve[j].first += 1;
                // accumulate the sum of divisors.
                sieve[j].second += i;
            }

        int sum = 0;

        for (int x : nums)
            if (sieve[x].first == 4)
                sum += sieve[x].second;

        return sum;
    }
};`.split("\n"),
    trace
};
