import {
    createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment,
    TONES, FONT_MONO
} from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, state, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 180) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(state);
        const step = {title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, {width, title: "680. Valid Palindrome II", badgeText: title,
                    badgeTone: done ? "emerald" : "brass"});
                const pill = (x, y, w, value, tone = "neutral", h = 34, size = 16) =>
                    drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: size});
                const bottom = paint(snapshot, width, pill, svg);
                const lines = note.match(mobile ? /.{1,36}(?:\s|$)|\S+/g : /.{1,84}(?:\s|$)|\S+/g) || [];
                lines.forEach((line, i) => pill(width/2, bottom + 24 + i*36, width-36,
                    line.trim(), done ? "emerald" : "teal", 32, 15));
                svg.setAttribute("viewBox", "0 0 " + width + " " + (bottom + 26 + lines.length*36));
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

function paint({s, l, r, skip}, w, pill, svg) {
    const count = Math.min(s.length, w === 420 ? 10 : 20);
    const pitch = Math.min(62, (w-32)/Math.max(1,count));
    const start = Math.max(0, Math.min(l-1, s.length-count));
    for (let j = 0; j < count; j++) {
        // Keep both ends visible for long intervals.
        const i = j < count/2 ? start+j : Math.max(start+count, r+1)-count+j;
        const x = w/2 + (j-(count-1)/2)*pitch;
        const active = i === l || i === r;
        pill(x, 164, pitch-4, s[i], i === skip ? "crimson" : active ? "brass" :
            i < l || i > r ? "teal" : "neutral", 44, 20);
        pill(x, 213, pitch-4, i, "neutral", 26, 13);
        if (active) {
            pill(x, 92, pitch-3, i === l && i === r ? "L/R" : i === l ? "L" : "R", "brass");
            drawArrowSegment(svg, [x,111], [x,139], TONES.brass.border);
        }
    }
    pill(w/2, 272, 300, skip < 0 ? "Deletion available" : "Omitted index " + skip, "indigo");
    return 308;
}

export default {
    id: 680,
    title: "680. Valid Palindrome II",
    subtitle: "Compare both ends and branch once at the first mismatch.",
    stageOnly: true,
    fields: [
        {"key":"s","label":"s","type":"text","placeholder":"abca"}
    ],
    presets: [
        {"name":"Skip left","input":{"s":"abca"}},
        {"name":"Retry right","input":{"s":"abccbab"}},
        {"name":"Already mirrored","input":{"s":"racecar"}},
        {"name":"Two mismatches","input":{"s":"abc"}}
    ],
    randomInput() {
        return {s: Array.from({length: 5+roll(6)}, () => "abc"[roll(3)]).join("")};
    },
    code: `class Solution {
public:
    bool rec(string &s, int l, int r, bool flag)
    {
        if (l >= r)
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (s[l] == s[r])
            return rec(s, l + 1, r - 1, flag);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (flag)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        flag = true;
\x20\x20\x20\x20\x20\x20\x20\x20
        bool ret = rec(s, l + 1, r, flag);
        if (ret)
            return true;
        return rec(s, l, r - 1, flag);
\x20\x20\x20\x20\x20\x20\x20\x20
    }
\x20\x20\x20\x20
    bool validPalindrome(string s) {
        return rec(s, 0, s.size() - 1, false);
    }
};`.split("\n"),
    trace({s}) {
        check(typeof s === "string", "Enter a string.");
        const show = playback();
        let l = 0, r = s.length-1, skip = -1;
        function scan() {
            while (l < r && s[l] === s[r]) {
                show("MATCH", "Equal ends. Move both pointers inward.", {s,l,r,skip});
                l++;
                r--;
            }
            if (l < r) show("MISMATCH", skip < 0 ? "Try removing the left character first." :
                "This branch has already spent its deletion.", {s,l,r,skip});
            return l >= r;
        }
        let ok = scan();
        if (!ok) {
            const left = l, right = r;
            skip = l++;
            show("SKIP LEFT", "Check the remaining interval.", {s,l,r,skip});
            ok = scan();
            if (!ok) {
                l = left;
                r = right-1;
                skip = right;
                show("SKIP RIGHT", "Restore the left end and omit the right.", {s,l,r,skip});
                ok = scan();
            }
        }
        return show("COMPLETE", ok ? "The pointers met or crossed." : "Neither deletion works.",
            {s,l,r,skip}, ok);
    }
};
