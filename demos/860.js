import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "860. Lemonade Change";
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
                const svg = createAtelierCanvas(width, 370, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, 232);
                const pill = (x, y, w, text, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                pill(117, 33, 198, state.metric, "indigo", 28);
                plot(svg, width, state, pill);
                drawPill(svg, width / 2, 332, width - 32, 42, note, { ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { till, active, due, bill }, pill) {
    pill(width * 0.28, 98, width * 0.38, "Paid $" + bill, "indigo");
    pill(width * 0.72, 98, width * 0.38, "Due $" + due, due ? "crimson" : "teal");
    const pitch = (width - 48) / 3;
    till.forEach(([v, count], i) => {
        const x = 24 + (i + 0.5) * pitch;
        const tone = v === active ? "brass" : count ? "teal" : "neutral";
        for (let j = Math.min(6, count) - 1; j >= 0; --j)
            drawCard(svg, x - 46, 187 - j * 9, 92, 42, TONES[tone].border, 1.4, TONES[tone].fill, 6);
        pill(x, 208, 68, "$" + v, tone, 26);
        pill(x, 263, pitch - 16, "× " + count, tone, 28);
    });
}

function trace({ bills }) {
    const show = playback(), change = Array(21).fill(0), values = [20, 10, 5];
    let i = 0, due = 0, active = 0;
    const build = () => ({ metric: "Customer " + Math.min(i + 1, bills.length),
        bill: bills[i] ?? bills.at(-1) ?? 0, active, due, till: values.map(v => [v, change[v]]) });
    for (; i < bills.length; ++i) {
        active = bills[i];
        if (!values.includes(active)) throw Error("Use only 5, 10 and 20.");
        ++change[active];
        due = active - 5;
        show("DEPOSIT", "Keep $5 for the lemonade. Return $" + due + ".", build);
        for (const v of values) {
            if (!due) break;
            while (due >= v && change[v]) {
                --change[v];
                due -= v;
                active = v;
                show("GIVE CHANGE", "Hand back $" + v + " · still due $" + due, build);
            }
        }
        if (due) return show("SHORTFALL", "Cannot return the remaining $" + due + " · false", build, false);
    }
    active = 0;
    return show("COMPLETE", "All customers received correct change · true", build, true);
}

export default {
    id: 860, title, stageOnly: true,
    subtitle: "Deposit each bill, then give change using the largest available denominations first.",
    fields: [
        { key: "bills", type: "array", label: "Customer bills" }
    ],
    presets: [
        { name: "Mixed change", input: {"bills":[5,5,5,10,20]} },
        { name: "Short by five", input: {"bills":[5,5,10,10,20]} },
        { name: "Three fives", input: {"bills":[5,5,5,20]} },
        { name: "Empty till", input: {"bills":[10]} }
    ],
    randomInput() {
        return { bills: [5, 5, ...Array.from({ length: 6 }, () => [5, 5, 10, 20][roll(4)])] };
    },
    code: `class Solution {
public:
    bool lemonadeChange(vector<int>& bills) {
        vector<int> change(21);
        vector<int> b = {20, 10, 5};
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < bills.size(); ++i)
        {
            ++ change[bills[i]];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            int diff = bills[i] - 5;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = 0; j < b.size() && diff; ++j)
            {
                int idx = b[j];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                while (diff >= idx && change[idx])
                {
                    -- change[idx];
                    diff -= idx;
                }
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (diff)
                return false;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
    trace
};
