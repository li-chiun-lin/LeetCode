import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1546. Maximum Number of Non-Overlapping Subarrays With Sum Equals Target";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ nums, target }) {
    const show = playback();
    const dp = new Map([[0, -1]]), ranges = [], tones = nums.map(() => "neutral");
    let sum = 0, j = -1, ans = 0;
    const build = () => [
        ["Numbers", nums, tones],
        ["Prefix", ["sum = " + sum, "seek " + (sum - target)]],
        ["Latest", [...dp].map(([s, i]) => s + "→" + i), [...dp.keys()].map(s => s === sum - target ? "brass" : "neutral")],
        ["Taken", ranges], ["Count", [ans], ["emerald"]]
    ];
    for (let i = 0; i < nums.length; i++) {
        sum += nums[i];
        tones[i] = "brass";
        const prev = dp.get(sum - target);
        if (prev !== undefined && j <= prev) {
            ans++;
            j = i;
            ranges.push("[" + (prev + 1) + "," + i + "]");
            tones.fill(ans % 2 ? "teal" : "emerald", prev + 1, i + 1);
            show("TAKE", "Accept " + ranges.at(-1) + " with sum " + target + ".", build);
        } else {
            show("SKIP", prev === undefined ? "No matching prefix yet." : "The interval overlaps the last choice.", build);
            tones[i] = "neutral";
        }
        dp.set(sum, i);
    }
    return show("COMPLETE", "Disjoint intervals found: " + ans, build, ans);
}

export default {
    id: 1546, title, stageOnly: true,
    subtitle: "Look up the latest matching prefix and accept only disjoint intervals.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"1,1,1,1,1"},
        {"key":"target","type":"number","label":"Target sum","placeholder":"2"}
    ],
    presets: [
        {"name":"Overlap","input":{"nums":[1,1,1,1,1],"target":2}},
        {"name":"Signed","input":{"nums":[-1,3,5,1,4,2,-9],"target":6}},
        {"name":"Zero","input":{"nums":[0,0,1,-1],"target":0}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(7) - 2), target: roll(5) };
    },
    code: `class Solution {
public:
    int maxNonOverlapping(vector<int>& nums, int target) {
        map<int, int> dp;
        dp[0] = -1;
        int n = size(nums);
        int sum = 0, j = -1, ans = 0;

        for (int i = 0; i < n; ++i)
        {
            sum += nums[i];

            if (dp.count(sum - target) && j <= dp[sum - target])
            {
                ++ ans;
                j = i;
            }

            dp[sum] = i;
        }

        return ans;
    }
};`.split("\n"),
    trace
};
