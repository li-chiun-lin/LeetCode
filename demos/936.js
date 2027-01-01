import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "936. Stamping The Sequence";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 64, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ stamp, target }) {
    const m = stamp.length, n = target.length;
    if (!/^[a-z]+$/.test(stamp) || !/^[a-z]+$/.test(target) || m > n || n > 1000)
        throw Error("Use lowercase letters with 1 ≤ stamp length ≤ target length ≤ 1000.");
    const show = playback(), moves = [], mask = "*".repeat(m);
    let total = 0, turn = -1;
    function build(pos, pattern, answer) {
        const start = Math.max(0, pos - 4);
        const clip = s => (start ? "…" : "") + s.slice(start, start + 30) + (s.length > start + 30 ? "…" : "");
        const rows = [["Target", [clip(target)], ["teal"]]];
        if (pattern) rows.push(["At " + pos, [pattern.slice(0, 30) + (m > 30 ? "…" : "")], ["brass"]]);
        rows.push(["Erased", [total + " / " + n]],
            answer ? ["Forward", answer.slice(0, 5), answer.slice(0, 5).map(() => "emerald")]
                : ["Reverse", moves.slice(-5)]);
        return { rows };
    }
    show("START", "Search for the full stamp first.", () => build(0, stamp));
    while (turn) {
        turn = 0;
        for (let size = m; size > 0; size--) {
            for (let i = 0; i <= m - size; i++) {
                const pattern = mask.slice(0, i) + stamp.slice(i, i + size) + mask.slice(i + size);
                let pos = target.indexOf(pattern);
                while (pos !== -1) {
                    moves.push(pos);
                    turn += size;
                    total += size;
                    target = target.slice(0, pos) + mask + target.slice(pos + m);
                    show("ERASE", "Erase " + size + " letters starting at offset " + i + " in the stamp.",
                        () => build(pos, pattern));
                    pos = target.indexOf(pattern);
                }
            }
        }
        show("PASS", turn + " letters erased this pass.", () => build(0));
    }
    moves.reverse();
    const result = total === n ? moves : [];
    return show("COMPLETE", result.length ? "Reverse the erasures · " + result.length + " moves." : "Letters remain. Return [].",
        () => build(0, null, result), result);
}

export default {
    id: 936, title, stageOnly: true,
    subtitle: "Erase exact masked matches in descending fragment length, then reverse the moves.",
    fields: [
        {"key":"stamp","type":"text","label":"Stamp","placeholder":"abc"},
        {"key":"target","type":"text","label":"Target","placeholder":"ababc"}
    ],
    presets: [
        {"name":"Overlap","input":{"stamp":"abc","target":"ababc"}},
        {"name":"Multiple passes","input":{"stamp":"abca","target":"aabcaca"}},
        {"name":"Blocked","input":{"stamp":"ab","target":"aba"}}
    ],
    randomInput() {
        const stamp = roll(2) ? "abc" : "cab";
        return { stamp, target: stamp.slice(0, 1 + roll(2)) + stamp.repeat(1 + roll(2)) };
    },
    code: `class Solution {
public:
    vector<int> movesToStamp(string stamp, string target) {
        vector<int> res;
        auto total_stamp = 0, turn_stamp = -1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (turn_stamp)\x20
        {
            turn_stamp = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int sz = stamp.size(); sz > 0; --sz)\x20
            {
                for (auto i = 0; i <= stamp.size() - sz; ++i)\x20
                {
                    auto new_stamp = string(i, '*') + stamp.substr(i, sz) + string(stamp.size() - sz - i, '*');
                    auto pos = target.find(new_stamp);
                    while (pos != string::npos)\x20
                    {
                        res.push_back(pos);
                        turn_stamp += sz;
                        fill(begin(target) + pos, begin(target) + pos + stamp.size(), '*');
                        pos = target.find(new_stamp);
                    }
                }
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            total_stamp += turn_stamp;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        reverse(begin(res), end(res));
        return total_stamp == target.size() ? res : vector<int>();
    }
};`.split("\n"),
    trace
};
