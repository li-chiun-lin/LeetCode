import { createAtelierCanvas, drawAtelierHeader, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, stats, paint) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 470, note);
                const tone = phase === "COMPLETE" ? "emerald" : "brass";
                drawAtelierHeader(svg, { width, title: "659. Split Array into Consecutive Subsequences", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Sequence tails", "indigo", 28);
                pill(width / 2, 85, width - 44, stats, "teal", 40);
                paint((y, label, values, color, focus = 0) => {
                    const start = Math.max(0, Math.min(focus - 4, values.length - 9));
                    const cells = values.slice(start, start + 9);
                    const pitch = Math.min(100, (width - 34) / Math.max(1, cells.length));
                    const range = values.length > 9 ? "  [" + start + "…" + (start + 8) + "]" : "";
                    pill(width / 2, y - 36, 240, label + range, "indigo", 26);
                    cells.forEach((v, i) => pill(width / 2 + (i - (cells.length - 1) / 2) * pitch,
                        y, pitch - 4, v, color(start + i)));
                });
                pill(width / 2, 429, width - 36, note, tone, 46);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result) {
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get capped() { return truncated; } };
}

export default {
    id: 659,
    title: "659. Split Array into Consecutive Subsequences",
    subtitle: "Spend unused values to extend a tail first or reserve a new run of three.",
    stageOnly: true,
    fields: [
        {"key":"nums","type":"array","label":"Sorted values","placeholder":"1,2,3,3,4,5"}
    ],
    presets: [
        {"name":"Two runs","input":{"nums":[1,2,3,3,4,5]}},
        {"name":"Stranded four","input":{"nums":[1,2,3,4,4,5]}},
        {"name":"Extend twice","input":{"nums":[1,2,3,3,4,4,5,5]}},
        {"name":"Too short","input":{"nums":[1,2]}}
    ],
    randomInput() {
        const nums = Array.from({ length: 8 }, () => roll(6) + 1).sort((a,b) => a-b);
        return { nums };
    },
    code: `class Solution {
public:
    bool isPossible(vector<int>& nums) {
        map<int, int> hit;
        map<int, int> dp;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : nums)
            ++ hit[x];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : nums)
        {
            if (hit[x] == 0)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            -- hit[x];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // extend existed sequence to include x
            if (dp[x - 1])
            {
                -- dp[x - 1];
                ++ dp[x];
            }
            // look forward for a new sequence start from x
            else if(hit[x + 1] && hit[x + 2])
            {
                -- hit[x + 1];
                -- hit[x + 2];
                ++ dp[x + 2];
            }
            // oops, x is left between some sequences
            else
                return false;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
    trace({ nums }) {
        const player = playback();
        const { show, finish } = player;
        const hit = new Map(), dp = new Map();
        const add = (map, key, d) => map.set(key, (map.get(key) || 0) + d);
        for (const x of nums) add(hit, x, 1);
        const keys = [...hit.keys()];
        function frame(phase, note, x) {
            if (player.capped && phase !== "COMPLETE") return;
            const left = keys.map(v => hit.get(v)), tails = keys.map(v => dp.get(v) || 0);
            const pos = keys.indexOf(x);
            show(phase, note, "Scan " + nums.length + " values in order", row => {
                row(172, "Value", keys, i => i === pos ? "brass" : "neutral", pos);
                row(265, "Unused · hit", left, i => left[i] ? "indigo" : "neutral", pos);
                row(358, "Ending here · dp", tails, i => tails[i] ? "teal" : "neutral", pos);
            });
        }
        frame("COUNT", "Count each available value.");
        for (const x of nums) {
            if (!hit.get(x)) continue;
            add(hit, x, -1);
            if (dp.get(x - 1)) {
                add(dp, x - 1, -1);
                add(dp, x, 1);
                frame("EXTEND", "Move a tail from " + (x - 1) + " to " + x + ".", x);
            } else if (hit.get(x + 1) && hit.get(x + 2)) {
                add(hit, x + 1, -1);
                add(hit, x + 2, -1);
                add(dp, x + 2, 1);
                frame("START", "Reserve " + x + " through " + (x + 2) + ".", x);
            } else {
                frame("COMPLETE", x + " cannot extend or start a run. Return false.", x);
                return finish(false);
            }
        }
        frame("COMPLETE", "All values belong to valid runs. Return true.");
        return finish(true);
    }
};
