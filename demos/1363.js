import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1363. Largest Multiple of Three";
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
        const [metric, ...rows] = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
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
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ digits }) {
    if (!digits.every(x => Number.isInteger(x) && x >= 0 && x <= 9))
        throw Error("Use digits from zero to nine.");
    const show = playback(), cnt = Array(10).fill(0);
    const mod = [[], [1, 4, 7, 2, 5, 8], [2, 5, 8, 1, 4, 7]];
    let sum = 0, focus, ans = "", order = [];
    const build = () => {
        const keys = cnt.map((_, i) => 9 - i);
        return ["Sum " + sum + " % 3 = " + sum % 3,
            ["Digit", keys, keys.map(d => d === focus ? "brass" : "neutral")],
            ["Count", keys.map(d => cnt[d]), keys.map(d => cnt[d] ? "teal" : "neutral")],
            ["Priority", order, order.map(d => d === focus ? "crimson" : "neutral")],
            ["Output", [ans.length > 27 ? ans.slice(0, 12) + "…" + ans.slice(-12) : JSON.stringify(ans)], ["emerald"]]
        ];
    };
    for (const d of digits) {
        cnt[d]++;
        sum += d;
        focus = d;
        show("COUNT", "Add digit " + d + " to the histogram.", build);
    }
    while (sum % 3) {
        order = mod[sum % 3];
        for (const x of order) {
            if (!cnt[x]) continue;
            cnt[x]--;
            sum -= x;
            focus = x;
            show("REMOVE", "Discard " + x + " and recheck the remainder.", build);
            break;
        }
    }
    order = [];
    for (let d = 9; d >= 0; d--) {
        ans += String(d).repeat(cnt[d]);
        focus = d;
        if (cnt[d]) show("APPEND", "Append " + cnt[d] + " copies of " + d + ".", build);
    }
    focus = null;
    if (ans[0] === "0") ans = "0";
    return show("COMPLETE", ans ? "Largest multiple · " + ans.length + " digits" : "No digits remain · return an empty string.", build, ans);
}

export default {
    id: 1363, title, stageOnly: true,
    subtitle: "Repair the digit sum with the smallest eligible digits, then read the counts from nine to zero.",
    fields: [
        {key: "digits", type: "array", label: "Digits"}
    ],
    presets: [
        {name: "Remove one", input: {digits: [8,1,9]}},
        {name: "Remove two", input: {digits: [8,8,3,0]}},
        {name: "Zeros", input: {digits: [0,0,0]}},
        {name: "Empty answer", input: {digits: [1]}}
    ],
    randomInput() {
        return { digits: Array.from({ length: 8 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    string largestMultipleOfThree(vector<int>& digits) {
        vector<vector<int>> mod =
        {
            {},
            {1, 4, 7, 2, 5, 8},
            {2, 5, 8, 1, 4, 7}
        };
        int sum = 0;
        vector<int> cnt(10);

        for (auto d : digits)
        {
            ++ cnt[d];
            sum += d;
        }

        while (sum % 3 != 0)
        {
            for (auto x : mod[sum % 3])
                if (cnt[x])
                {
                    -- cnt[x];
                    sum -= x;
                    break;
                }
        }

        string ans = "";

        for (int d = 9; d >= 0; --d)
            ans += string(cnt[d], '0' + d);

        return ans.size() && ans[0] == '0' ? "0" : ans;
    }
};`.split("\n"),
    trace
};
