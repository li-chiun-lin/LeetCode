import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, TONES, PALETTE, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, paint, complete = false) {
        if (!complete && steps.length >= 100) {
            truncated = true;
            return;
        }
        steps.push({ title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920, mid = width / 2;
                const svg = createAtelierCanvas(width, 450, note);
                drawAtelierHeader(svg, { width, title: mobile ? "594 · Neighbors" : "594. Longest Harmonious Subsequence",
                    badgeText: title, badgeTone: complete ? "emerald" : "brass" });
                drawCard(svg, 16, 72, width - 32, 302);
                const pill = (x, y, w, value, tone = "neutral", h = 32) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
                const shape = (tag, attrs) => svg.appendChild(svgEl(tag, attrs));
                paint({ svg, mobile, width, mid, pill, shape });
                pill(mid, 410, width - 32, note, complete ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, paint) {
        show("COMPLETE", note, paint, true);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {
        show, finish,
        get full() {
            if (steps.length >= 100) truncated = true;
            return truncated;
        }
    };
}

export default {
    id: 594,
    title: "594. Longest Harmonious Subsequence",
    subtitle: "Count occurrences in key order. Only neighboring keys exactly one apart can combine.",
    stageOnly: true,
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"1,3,2,2,5,2,3,7"}
    ],
    presets: [
        {"name":"Repeated keys","input":{"nums":[1,3,2,2,5,2,3,7]}},
        {"name":"Constant","input":{"nums":[4,4,4]}},
        {"name":"Negative","input":{"nums":[-2,-1,-1,0,3]}},
        {"name":"Gaps","input":{"nums":[1,3,5]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 12 }, () => roll(8) - 3) };
    },
    code: `class Solution {
public:
    int findLHS(vector<int>& nums) {
        // Step 1: Build a frequency map for each number in the input array
        map<int, int> frequencyMap;
        for (int num : nums) {
            ++frequencyMap[num];
        }

        int maxLength = 0;

        // Step 2: Iterate through the frequency map to find adjacent number pairs
        for (auto it = frequencyMap.begin(); next(it) != frequencyMap.end(); ++it) {
            auto nextIt = next(it); // iterator to the next element

            // Check if current number and next number differ by exactly 1
            if (nextIt->first == it->first + 1) {
                int combinedLength = it->second + nextIt->second;
                maxLength = max(maxLength, combinedLength);
            }
        }

        return maxLength;
    }
};`.split("\n"),
    trace(input) {
        const player = playback();
        const { nums } = input;
        if (!Array.isArray(nums) || !nums.every(Number.isInteger)) throw Error("Enter integers.");
        const frequencyMap = new Map();
        const sorted = () => [...frequencyMap.keys()].sort((a,b) => a - b);
        let maxLength = 0, best = [];
        function scene(keys, active) {
            const entries = keys.map(k => [k, frequencyMap.get(k)]);
            const high = maxLength;
            return ({ mid, width, mobile, pill, shape }) => {
                const size = mobile ? 5 : 11;
                const index = keys.indexOf(active[0]);
                const start = Math.max(0, Math.min(keys.length - size, index - Math.floor(size / 2)));
                const visible = entries.slice(start, start + size);
                const peak = Math.max(1, ...visible.map(([,v]) => v));
                const pitch = Math.min(92, (width - 54) / visible.length);
                pill(mid, 105, 235, "maxLength = " + high, "emerald");
                visible.forEach(([k,v], i) => {
                    const x = mid + pitch * (i - (visible.length - 1) / 2), h = 137 * v / peak;
                    const tone = active.includes(k) ? "brass" : "indigo";
                    shape("rect", { x: x - 20, y: 307 - h, width: 40, height: h, rx: 5, fill: TONES[tone].border });
                    pill(x, 286 - h, 56, v, tone);
                    pill(x, 337, pitch - 3, k, tone);
                });
            };
        }
        player.show("START", "Build the ordered frequency map.", scene([], []));
        for (const num of nums) {
            frequencyMap.set(num, (frequencyMap.get(num) ?? 0) + 1);
            if (!player.full) player.show("COUNT", "Increment the count for " + num + ".", scene(sorted(), [num]));
        }
        const keys = sorted();
        for (let i = 1; i < keys.length; i++) {
            const a = keys[i-1], b = keys[i];
            let note = "Skip a gap of " + (b - a) + ".";
            if (b === a + 1) {
                const combinedLength = frequencyMap.get(a) + frequencyMap.get(b);
                if (combinedLength > maxLength) best = [a,b];
                maxLength = Math.max(maxLength, combinedLength);
                note = "Together these keys contribute " + combinedLength + ".";
            }
            if (!player.full) player.show("PAIR", note, scene(keys, [a,b]));
        }
        return player.finish(maxLength, "Return the longest length of " + maxLength + ".", scene(keys, best));
    }
};
