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
                drawAtelierHeader(svg, { width, title: mobile ? "600 · Bit scan" : "600. Non-negative Integers without Consecutive Ones",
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
    return { show, finish, get full() { return steps.length >= 100; } };
}

export default {
    id: 600,
    title: "600. Non-negative Integers without Consecutive Ones",
    subtitle: "Build Fibonacci counts for free suffixes. Scan bits from high to low and stop at consecutive ones.",
    stageOnly: true,
    fields: [
        {"key":"n","type":"number","label":"Upper bound","placeholder":"21"}
    ],
    presets: [
        {"name":"Alternating","input":{"n":21}},
        {"name":"Early stop","input":{"n":27}},
        {"name":"Smallest","input":{"n":1}},
        {"name":"High bit","input":{"n":1000000000}}
    ],
    randomInput() {
        return { n: 1 + roll(1023) };
    },
    code: `class Solution {
public:
    int findIntegers(int n) {
        vector<int> dp(32);

        dp[0] = 1;
        dp[1] = 2;

        for (int i = 2; i < dp.size(); ++i)
            dp[i] = dp[i - 1] + dp[i - 2];

        int ret = 0;
        int prv = 0;

        for (int i = 30; i >= 0; --i)
        {
            if (n & (1 << i))
            {
                ret += dp[i];

                if (prv)
                    return ret;

                prv = 1;
            }
            else
                prv = 0;
        }

        return ret + 1;
    }
};`.split("\n"),
    trace(input) {
        const player = playback();
        const { n } = input;
        if (!Number.isInteger(n) || n < 1 || n > 1000000000) throw Error("Use an integer from 1 to 10⁹.");
        const dp = Array(32).fill(0);
        const bits = n.toString(2).padStart(31,"0");
        let ret = 0, prv = 0;
        function scene(index, building = false, stop = false, total = ret) {
            const previous = prv;
            return ({ mid, width, pill }) => {
                const pitch = (width - 48) / 16;
                [...bits].forEach((bit, k) => {
                    const pos = 30 - k;
                    const tone = building ? "neutral" : stop && (pos === index || pos === index+1) ? "crimson" :
                        pos === index ? "brass" : pos > index ? "teal" : "neutral";
                    pill(mid + ((k+1)%16 - 7.5)*pitch, k < 15 ? 108 : 148, pitch-2, bit, tone);
                });
                pill(mid, 203, 295, building ? "Build suffix counts" : "i = " + index + "    prv = " + previous, "indigo");
                for (let d = -2; d <= 0; d++) {
                    const k = index + d;
                    if (k < 0) continue;
                    pill(mid + (d+1)*(width-48)/3, 261, (width-48)/3-6, "dp[" + k + "]=" + dp[k], d ? "neutral" : "brass");
                }
                pill(mid, 332, 248, "Count = " + total, "emerald");
            };
        }
        dp[0] = 1;
        dp[1] = 2;
        player.show("BASE", "Empty suffix → 1. One free bit → 2.", scene(1,true));
        for (let i = 2; i < dp.length; i++) {
            dp[i] = dp[i-1] + dp[i-2];
            player.show("BUILD", dp[i-1] + " + " + dp[i-2] + " = " + dp[i], scene(i,true));
        }
        for (let i = 30; i >= 0; i--) {
            if (n & (1 << i)) {
                ret += dp[i];
                player.show("ADD", "Choose 0 here. Add " + dp[i] + " suffixes.", scene(i));
                if (prv) return player.finish(ret, "Consecutive ones. Return " + ret + ".", scene(i,false,true));
                prv = 1;
            } else {
                prv = 0;
                player.show("ZERO", "A zero clears the previous-one flag.", scene(i));
            }
        }
        return player.finish(ret+1, "Include n itself. Return " + (ret+1) + ".", scene(0,false,false,ret+1));
    }
};
