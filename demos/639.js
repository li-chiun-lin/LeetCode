import { createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, snapshot, complete = false) {
        if (!complete && steps.length >= 180) {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                host.appendChild(renderSvg(state, title, note, mobile));
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot, true);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function renderSvg({symbols, dp, offset, i, single, pair}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 403, note);
    drawAtelierHeader(svg, {width: w, title: "639. Decode Ways II", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "Prefix counts", "indigo", 14);
    function row(y, label, values, focus = -1, first = -1, last = first) {
        const left = mobile ? 104 : 166;
        pill(left / 2 + 5, y, left - 16, label, "indigo", mobile ? 13 : 16);
        const count = Math.min(values.length, mobile ? 4 : 8);
        const start = Math.max(0, Math.min(values.length - count, focus - Math.floor(count / 2)));
        const pitch = (w - left - 14) / Math.max(count, 1);
        values.slice(start, start + count).forEach((v, j) => {
            const i = start + j, x = left + (j + .5) * pitch;
            pill(x, y, pitch - 4, v, i === focus ? "brass" : i >= first && i <= last ? "teal" : "neutral");
            if (i === focus) drawArrowSegment(svg, [x, y - 31], [x, y - 19], TONES.brass.border);
        });
    }
    row(96, "Length", dp.map((_, j) => offset + j), i);
    row(151, "Symbol", symbols, i, i-1);
    row(206, "dp", dp, i, i-2, i-1);
    pill(mid, 264, w - 48, single, "teal");
    pill(mid, 311, w - 48, pair, "indigo");
    pill(mid, 367, w - 36, note, "emerald", 16);
    return svg;
}

export default {
    id: 639,
    title: "639. Decode Ways II",
    subtitle: "Combine one-character and two-character cuts modulo 1,000,000,007.",
    stageOnly: true,
    fields: [
        {"key":"s","type":"text","label":"Digits and *","placeholder":"1*2*0"}
    ],
    presets: [
        {"name":"Mixed cuts","input":{"s":"1*2*0"}},
        {"name":"Double wildcard","input":{"s":"**"}},
        {"name":"Leading zero","input":{"s":"0*"}},
        {"name":"Large count","input":{"s":"************"}}
    ],
    randomInput() {
        return {s: Array.from({length: 7}, () => "0123456789****"[roll(14)]).join("")};
    },
    code: `class Solution {
public:
    int numDecodings(string s) {
        if (s[0] == '0')
            return 0;

        int n = s.size();
        int m = 1e9 + 7;
        vector<long long> dp(n + 1);

        dp[0] = 1;
        dp[1] = s[0] == '*' ? 9 : 1;

        for (int i = 2; i <= n; ++i)
        {
            char c1 = s[i - 2];
            char c2 = s[i - 1];

            // cases when we cut at i - 1
            if (c2 == '*')
                // * = 1 2 3 4 5 6 7 8 9
                dp[i] += dp[i - 1] * 9;
            else if (c2 == '0')
                // can not cut here
                ;
            else
                // cut
                dp[i] += dp[i - 1];

            // cases when we cut at i - 2
            if (c1 == '*')
            {
                if (c2 == '*')
                    // case ** : 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25, 26
                    dp[i] += dp[i - 2] * 15;
                else if (c2 <= '6')
                    // case *x : 1x, 2x
                    dp[i] += dp[i - 2] * 2;
                else
                    // case *y : 1y
                    dp[i] += dp[i - 2];
            }
            else if (c1 == '1' || c1 == '2')
            {
                if (c2 == '*')
                {
                    if (c1 == '1')
                        // case 1* : 11, 12, 13, 14, 15, 16, 17, 18, 19
                        dp[i] += dp[i - 2] * 9;
                    else
                        // case 2* : 21, 22, 23, 24, 25, 26
                        dp[i] += dp[i - 2] * 6;
                }
                else if ((c1 - '0') * 10 + (c2 - '0') <= 26)
                    // cut at i - 2
                    dp[i] += dp[i - 2];
            }

            dp[i] %= m;
        }

        return dp[n];
    }
};`.split("\n"),
    trace({s}) {
        const {show, finish} = playback();
        if (!/^[0-9*]*$/.test(s)) throw Error("Use digits and *.");
        const dp = Array(s.length + 1).fill("·");
        let i = 1, single = "No valid first symbol", pair = "No pair yet";
        const snap = () => {
            const offset = Math.max(0, i - 7);
            const cells = dp.slice(offset, i + 4);
            const symbols = cells.map((_, j) => s[offset+j-1] ?? "∅");
            return {symbols, offset, i: i-offset, single, pair, dp: cells};
        };
        if (!s.length || s[0] === "0") return finish(0, "No decoding can start here.", snap);
        dp[0] = 1;
        dp[1] = s[0] === "*" ? 9 : 1;
        single = "First symbol · " + dp[1] + " choices";
        show("SEED", "One way to decode the empty prefix.", snap);
        while (i < s.length) {
            ++i;
            const a = s[i-2], b = s[i-1];
            const one = b === "*" ? 9 : b === "0" ? 0 : 1;
            let two = 0;
            if (a === "*") two = b === "*" ? 15 : b <= "6" ? 2 : 1;
            else if (a === "1" || a === "2")
                two = b === "*" ? (a === "1" ? 9 : 6) : Number(Number(a+b) <= 26);
            single = "Single " + b + " · " + dp[i-1] + " × " + one;
            pair = "Pair " + a + b + " · " + dp[i-2] + " × " + two;
            dp[i] = (dp[i-1] * one + dp[i-2] * two) % 1000000007;
            show("COMBINE", "Prefix " + i + " · " + dp[i] + " ways after reduction.", snap);
        }
        return finish(dp[i], "Decodings modulo 1000000007 · " + dp[i], snap);
    }
};
