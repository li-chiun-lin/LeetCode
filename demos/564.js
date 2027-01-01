import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill } from "../site/atelier_svg.js";

const title = "564. Find the Closest Palindrome";
const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;

    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const {rows, height = 0} = snapshot;
                const bottom = 72 + height + rows.length * 49;
                const svg = createAtelierCanvas(w, bottom + 72, note);
                drawAtelierHeader(svg, {width: w, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 116, 33, 190, 28, "Prefix mirrors", {...TONES.indigo, fontSize: 14});
                rows.forEach(([label, cells, focus, marks = []], r) => {
                    const y = 96 + height + r * 49;
                    const left = mobile ? 110 : 184;
                    drawPill(svg, left / 2, y, left - 16, 34, label, {...TONES.indigo, fontSize: mobile ? 14 : 16});
                    const pitch = (w - left - 12) / Math.max(1, cells.length);
                    cells.forEach((value, i) => {
                        const tone = i === focus ? TONES.brass : marks.includes(i) ? TONES.teal : TONES.neutral;
                        drawPill(svg, left + (i + .5) * pitch, y, pitch - 4, 36, String(value),
                            {...tone, fontSize: mobile ? 15 : 18});
                    });
                });
                drawPill(svg, w / 2, bottom + 32, w - 32, 44, note,
                    {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function trace({n}) {
    n = String(n).trim();
    check(/^[1-9][0-9]{0,17}$/.test(n), "Enter a positive number of up to 18 digits.");
    const show = playback();
    const val = BigInt(n);
    if (n.length === 1)
        return show("COMPLETE", "Subtract one from the single digit.", () => ({
            rows: [["Input", [n]], ["Nearest", [val - 1n], 0]]
        }), String(val - 1n));

    const left = BigInt(n.slice(0, Math.ceil(n.length / 2)));
    const p = 10n ** BigInt(n.length - 1);
    const candidates = new Set([p * 10n - 1n, p * 10n + 1n, p - 1n, p + 1n]);
    let best = 0n, gap = 2147483647n;
    const ordered = () => [...candidates].sort((a, b) => Number(a - b));
    const table = active => ({rows: [
        ["Input", [n]], ["Left half", [left]],
        ...ordered().map(c => [c === val ? "Skip" : c === best ? "Best" : "Candidate",
            [c], c === active ? 0 : -1, c === best ? [0] : []])
    ]});
    show("SEED", "Check both sides of each power of ten.", () => table());
    for (let j = -1n; j <= 1n; j++) {
        let mirror = left + j;
        let tail = n.length % 2 ? mirror / 10n : mirror;
        while (tail) {
            mirror = mirror * 10n + tail % 10n;
            tail /= 10n;
        }
        candidates.add(mirror);
        show("MIRROR", "Reflect prefix " + (left + j) + ".", () => table(mirror));
    }
    for (const c of ordered()) {
        if (c === val) continue;
        const d = c > val ? c - val : val - c;
        if (d < gap) {
            gap = d;
            best = c;
        }
        show("COMPARE", "Distance " + d + " · best gap " + gap, () => table(c));
    }
    return show("COMPLETE", "Closest value = " + best, () => table(), String(best));
}

export default {
    id: 564, title, stageOnly: true,
    subtitle: "Mirror three neighboring prefixes and compare the ordered candidates.",
    fields: [
        {"key":"n","label":"n","type":"number","placeholder":"12345"}
    ],
    presets: [
        {"name":"Odd length","input":{"n":"12345"}},
        {"name":"Tie","input":{"n":"1000"}},
        {"name":"All nines","input":{"n":"999"}},
        {"name":"Single digit","input":{"n":"1"}}
    ],
    randomInput() {
        return {n: String(1 + roll(999999))};
    },
    code: `class Solution {
public:
    string nearestPalindromic(string n) {
        int len = n.size();

        if (len == 1)
        {
            -- n[0];
            return n;
        }

        int half = (len + 1) / 2;
        long long left = 0;

        for (int i = 0; i < half; ++i)
            left = left * 10 + n[i] - '0';

        long long p = pow(10, len - 1);

        set<long long> candidate = {
            p * 10 - 1, // 999...999, with one more digit
            p * 10 + 1, // 100...001, with one more digit
            p - 1,      // 999...999, with one less digit
            p + 1,      // 100...001, with one less digit
        };

        // plus 1, minus 1, or stay the same for the middle digit,\x20
        // and append the reverse right part.
        for (int j = -1; j <= 1; ++j)
        {
            long long ll = left + j;
            long long l2 = ll;

            if (len % 2)
                l2 /= 10;

            while (l2)
            {
                ll = ll * 10 + (l2 % 10);
                l2 /= 10;
            }

            candidate.insert(ll);
        }

        long long val = stoll(n);
        long long dif = INT_MAX;
        long long cc = 0;

        for (auto c : candidate)
        {
            if (c == val)
                continue;

            long long d = abs(val - c);

            if (dif > d)
            {
                dif = d;
                cc = c;
            }
        }

        return to_string(cc);
\x20\x20\x20\x20\x20\x20\x20\x20
    }
};`.split("\n"),
    trace: trace
};
