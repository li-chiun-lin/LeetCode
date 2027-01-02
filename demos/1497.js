import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1497. Check If Array Pairs Are Divisible by k";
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
        const rows = structuredClone(build());
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ arr, k }) {
    if (arr.length % 2 || !arr.every(Number.isInteger) || !Number.isInteger(k) || k < 1 || k > 100000)
        throw Error("Use an even number of integers and a divisor from 1 to 100000.");
    const show = playback(), rem = Array(k).fill(0);
    let pos = 0, active = [];
    const build = () => {
        const keys = k <= 12 ? [...rem.keys()] : [...new Set([...active, ...rem.keys()])].slice(0, 12);
        const colors = keys.map(x => active.includes(x) ? "brass" : "neutral");
        return [
            ["Input", arr, arr.map((_, i) => i === pos ? "brass" : "neutral")],
            ["Mod " + k, keys, colors], ["Count", keys.map(x => rem[x]), colors]
        ];
    };
    for (; pos < arr.length; pos++) {
        const r = ((arr[pos] % k) + k) % k;
        rem[r]++;
        active = [r];
        show("COUNT", arr[pos] + " maps to remainder " + r + ".", build);
    }
    for (let i = 1; 2 * i < k; i++) {
        active = [i, k - i];
        if (rem[i] !== rem[k - i]) return show("MISMATCH", "Complement counts differ.", build, false);
        show("BALANCE", i + " and " + (k - i) + " have equal counts.", build);
    }
    active = [0];
    if (rem[0] % 2) return show("ODD COUNT", "One multiple has no partner.", build, false);
    if (k % 2 === 0) {
        show("ZERO", "Multiples pair among themselves.", build);
        active = [k / 2];
        return show("HALF", "Remainder " + k / 2 + " needs an even count.", build, rem[k / 2] % 2 === 0);
    }
    return show("COMPLETE", "Every group has enough partners.", build, true);
}

export default {
    id: 1497, title, stageOnly: true,
    subtitle: "Normalize negative remainders, balance complementary groups and check self-pairing groups.",
    fields: [
        {"key":"arr","type":"array","label":"Even-length array","placeholder":"-1,1,-2,2,4,8"},
        {"key":"k","type":"number","label":"Divisor","placeholder":"4"}
    ],
    presets: [
        {"name":"Negative values","input":{"arr":[-1,1,-2,2,4,8],"k":4}},
        {"name":"Unbalanced","input":{"arr":[1,2,2,2],"k":3}},
        {"name":"Odd zero group","input":{"arr":[0,2],"k":4}},
        {"name":"Unit divisor","input":{"arr":[-7,6],"k":1}}
    ],
    randomInput() {
        const k = 2 + roll(6), arr = Array.from({ length: 3 }, () => roll(17) - 8);
        return { arr: arr.concat(arr.map(x => k - x + roll(2))), k };
    },
    code: `class Solution {
public:
    bool canArrange(vector<int>& arr, int k) {
        vector<int> rem(k);

        // this is how we handle those negative elements.
        for (int x : arr)
            ++ rem[((x % k) + k) % k];

        for (int i = 1; i + i < k; ++i)
            if (rem[i] != rem[k - i])
                return false;

        // for those elements that are already divisible by k.
        // they must be paired up with one within the same group.
        // hence the number must be even.
        if (rem[0] % 2)
            return false;

        // if k itself is even,
        // the the group [k / 2] must also be paired up with on within the same group.
        if (k % 2 == 0)
            return rem[k / 2] % 2 == 0;

        return true;
    }
};`.split("\n"),
    trace
};
