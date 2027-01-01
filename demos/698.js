import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO } from "../site/atelier_svg.js";

const title = "698. Partition to K Equal Sum Subsets";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 98 : 168;
                let y = 74 + 0;
                const bands = state.rows.map(([label, values, colors = [], size = 42]) => {
                    const columns = Math.max(1, Math.floor((width - left - 16) / size));
                    const pitch = Math.min(size * 1.6, (width - left - 16) / Math.min(columns, values.length || 1));
                    const top = y;
                    y += 46 * Math.max(1, Math.ceil(values.length / columns)) + 8;
                    return {label, values, colors, columns, pitch, top};
                });
                const svg = createAtelierCanvas(width, y + 68, note);
                drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 122, 33, 210, 30, "698 · Reachable masks", {...TONES.indigo, fontSize: 15});

                for (const {label, values, colors, columns, pitch, top} of bands) {
                    drawPill(svg, left / 2 + 3, top + 21, left - 14, 32, label, {...TONES.indigo, fontSize: mobile ? 13 : 16});
                    values.forEach((v, i) => {
                        const x = left + (i % columns + 0.5) * pitch;
                        const cy = top + 21 + 46 * Math.floor(i / columns);
                        drawPill(svg, x, cy, pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 26, width - 32, 44, note, {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) Object.assign(step, {result, computationComplete: true, ...(truncated && {playbackTruncated: true})});
        steps.push(step);
        return steps;
    }
    return show;
}


function trace({nums, k}) {
    if (!Array.isArray(nums) || nums.length > 16 || nums.some(x => !Number.isInteger(x) || x <= 0) ||
        !Number.isInteger(k) || k < 1 || k > nums.length) throw Error("Use 1–16 positive integers and a valid bucket count.");
    const show = playback(), values = [...nums];
    const total = values.reduce((a,b) => a+b, 0);
    const target = total / k;
    let mask = 0, used = 0, focus = -1;
    function build() {
        const bits = values.map((_,i) => (mask >> i) & 1);
        const colors = bits.map((b,i) => i === focus ? "brass" : b ? "teal" : "");
        const fill = Array.from({length:k}, (_,i) => Math.max(0, Math.min(target, used - i*target)));
        return {rows: [
            ["Values", values, colors, 52],
            ["Mask " + mask, bits, colors, 52],
            ["Buckets", total % k ? [] : fill.map(x => x + "/" + target), fill.map(x => x === target ? "emerald" : x ? "brass" : ""), 104],
            ["Used", [used + " of " + total], ["indigo"], 142]
        ]};
    }
    if (total % k) return show("COMPLETE", total + " is not divisible by " + k + " · false", build, false);
    const limit = 1 << values.length;
    const dp = new Uint8Array(limit), sums = new Float64Array(limit);
    dp[0] = 1;
    values.sort((a,b) => a-b);
    show("SEED", "Empty mask reachable · target " + target, build);
    for (let set = 0; set < limit; set++) {
        if (!dp[set]) continue;
        for (let i = 0, bit = 1; i < values.length; i++, bit <<= 1) {
            if (set & bit) continue;
            focus = i;
            const room = target - sums[set] % target;
            if (values[i] > room) {
                mask = set;
                used = sums[set];
                show("BREAK", values[i] + " exceeds room " + room + ". Skip larger values.", build);
                break;
            }
            mask = set | bit;
            dp[mask] = 1;
            sums[mask] = used = sums[set] + values[i];
            show("EXTEND", "From mask " + set + " add " + values[i] + " → " + mask, build);
        }
    }
    const result = Boolean(dp[limit-1]);
    focus = -1;
    if (result) {
        mask = limit - 1;
        used = sums[mask];
    }
    return show("COMPLETE", result ? "Full mask reachable · true" : "Full mask unreachable · false", build, result);
}

export default {
    id: 698,
    title,
    subtitle: "Extend reachable subsets in sorted order. The running sum modulo the target tracks the open bucket.",
    stageOnly: true,
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"4,3,2,3,5,2,1"},
        {"key":"k","type":"number","label":"Buckets","placeholder":"4"}
    ],
    presets: [
        {"name":"Four equal sums","input":{"nums":[4,3,2,3,5,2,1],"k":4}},
        {"name":"Blocked","input":{"nums":[2,2,2,2,3,4,5],"k":4}},
        {"name":"Remainder","input":{"nums":[1,2,3,4],"k":3}},
        {"name":"One bucket","input":{"nums":[3,1,2],"k":1}}
    ],
    randomInput() {
        const nums = Array.from({length: 4 + roll(5)}, () => 1 + roll(6));
        return {nums, k: 1 + roll(nums.length)};
    },
    code: `class Solution {
public:
    bool canPartitionKSubsets(vector<int>& nums, int k) {
        int n = nums.size();
        int sum = accumulate(begin(nums), end(nums), 0);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (sum % k)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        sum /= k;
        int limit = 1 << n;
        vector<bool> dp(limit);
        vector<int> sub_sum(limit);
\x20\x20\x20\x20\x20\x20\x20\x20
        dp[0] = true;
        sort(begin(nums), end(nums));
\x20\x20\x20\x20\x20\x20\x20\x20
        // dp[bit_set] == true means the bit set is still acceptable,\x20
        // the final answer is dp[limit - 1], which represents whether the full bit set is acceptable or not.
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int bit_set = 0; bit_set < limit; ++bit_set)
        {
            // if ths current bit set is already known not acceptable,\x20
            if (! dp[bit_set])
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // we try to put one more number inside the current bit set,
            for (int i = 0, bit = 1; i < n; ++i, bit <<= 1)
            {
                if (bit_set & bit)
                    continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                // if extend nums[i] won't exceed sum, we add it.
                if (nums[i] <= sum - (sub_sum[bit_set] % sum))
                {
                    dp[bit_set | bit] = true;
                    sub_sum[bit_set | bit] = nums[i] + sub_sum[bit_set];
                }
                else
                    break;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dp[limit - 1];
    }
};`.split("\n"),
    trace
};
