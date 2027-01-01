import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "740. Delete and Earn";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                function row(y, values, tone, h = 36) {
                    const pitch = Math.min(106, (width - 52) / values.length);
                    values.forEach((v, i) => pill(mid + (i - (values.length - 1) / 2) * pitch,
                        y, pitch - 4, v, tone(i), h));
                }
                draw({ mid, pill, row }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ mid, pill, row }, { groups, best, expression }) {
    pill(mid, 103, 224, "Value × count", "indigo");
    row(155, groups, i => i === groups.length - 1 ? "brass" : "neutral");
    row(211, best, () => "teal");
    pill(mid, 258, 210, "Best through group", "teal");
    pill(mid, 310, 330, expression, "brass");
}

function trace({ nums }) {
    const { show, finish } = playback();
    const hist = new Map();
    for (const x of nums) hist.set(x, (hist.get(x) ?? 0) + 1);
    let pre = -1, dp0 = 0, dp1 = 0, dp2 = 0, expression = "";
    const groups = [], best = [];
    const snapshot = () => ({ groups: groups.slice(-4), best: best.slice(-4), expression });
    for (const [x, count] of [...hist].sort(([a], [b]) => a - b)) {
        const val = x * count, gap = x > pre + 1;
        dp2 = gap ? dp1 + val : Math.max(dp0 + val, dp1);
        expression = (gap ? dp1 + " + " + val : "max(" + dp0 + " + " + val + ", " + dp1 + ")") + " = " + dp2;
        groups.push(x + "×" + count);
        best.push(dp2);
        show(gap ? "ADD GROUP" : "TAKE OR SKIP", gap ? "No conflict with the previous group." : "Taking " + x + " excludes " + pre + ".", snapshot);
        dp0 = dp1;
        dp1 = dp2;
        pre = x;
    }
    return finish(dp2, "Maximum points = " + dp2, snapshot);
}

export default {
    id: 740, title, stageOnly: true,
    subtitle: "Group equal numbers, then compare taking each group with skipping it.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"2,2,3,3,3,4"}
    ],
    presets: [
        {"name":"Adjacent groups","input":{"nums":[2,2,3,3,3,4]}},
        {"name":"Gap","input":{"nums":[1,1,4,5,5]}},
        {"name":"Single group","input":{"nums":[7,7,7]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 9 }, () => 1 + roll(8)) };
    },
    code: `class Solution {
public:
    int deleteAndEarn(vector<int>& nums) {
        map<int, int> hist;

        for (int x : nums)
            ++ hist[x];

        int pre = -1;
        int val = 0;
        int dp0 = 0;
        int dp1 = 0;
        int dp2 = dp1;

        for (auto& h : hist)
        {
            val = h.first * h.second;

            if (h.first > pre + 1)
                dp2 = dp1 + val;
            else
                dp2 = max(dp0 + val, dp1);

            dp0 = dp1;
            dp1 = dp2;
            pre = h.first;
        }

        return dp2;
    }
};`.split("\n"),
    trace
};
