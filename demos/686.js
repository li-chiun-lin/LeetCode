import {
    createAtelierCanvas, drawAtelierHeader, drawPill,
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
                drawAtelierHeader(svg, {width, title: "686. Repeated String Match", badgeText: title,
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

function paint({a,b,i,j,length}, w, pill) {
    const count = w === 420 ? 10 : 20;
    const pitch = (w-32)/count;
    const start = Math.max(0,i+j-count+2);
    pill(w/2, 92, 290, "Source · copy number", "indigo");
    for (let p = start; p < start+count; p++) {
        const x = 16+(p-start+0.5)*pitch, k = p-i;
        const tone = k === j ? "brass" : k >= 0 && k < j ? "emerald" : "neutral";
        if (p < length) {
            const copy = Math.floor(p/a.length)+1;
            pill(x,140,pitch-3,copy,copy%2 ? "teal" : "indigo",25,12);
            pill(x,181,pitch-3,a[p%a.length],tone,39,19);
        }
        if (k >= 0 && k < b.length) pill(x,234,pitch-3,b[k],tone,39,19);
    }
    pill(w/2,294,330,"Target · " + j + " / " + b.length + " matched","teal");
    return 330;
}

function append({a,b}) {
    const show = playback();
    let s = "", cnt = 0;
    const state = (i=0,j=0) => ({a,b,i,j,length:s.length});
    if (!a || !b) return show("COMPLETE","Empty input.",state(),b ? -1 : 0);
    while (s.length < b.length) {
        s += a;
        cnt++;
        show("APPEND", "Copy " + cnt + " brings the length to " + s.length + ".",state());
    }
    let i = s.indexOf(b);
    if (i < 0) {
        show("EXTEND","No match yet. Allow one more boundary crossing.",state());
        s += a;
        cnt++;
        i = s.indexOf(b);
    }
    return i < 0 ? show("COMPLETE","No alignment fits.",state(),-1) :
        show("COMPLETE","Match at offset " + i + " using " + cnt + " copies.",state(i,b.length),cnt);
}

function cyclic({a,b}) {
    const show = playback();
    const state = (i=0,j=0) => ({a,b,i,j,length:a.length ? i+b.length : 0});
    if (!a || !b) return show("COMPLETE","Empty input.",state(),b ? -1 : 0);
    for (let i = 0; i < a.length; i++) {
        let j = 0;
        while (j < b.length && a[(i+j)%a.length] === b[j]) {
            if (j <= 180) show("MATCH","Read source index " + ((i+j)%a.length) + " modulo " + a.length + ".",state(i,j));
            j++;
        }
        if (j === b.length) {
            const copies = Math.floor((i+j-1)/a.length)+1;
            return show("COMPLETE","Offset " + i + " spans " + copies + " copies.",state(i,j),copies);
        }
        show("MISMATCH","Reject offset " + i + " at target index " + j + ".",state(i,j));
    }
    return show("COMPLETE","All starting offsets failed.",state(),-1);
}

export default {
    id: 686,
    title: "686. Repeated String Match",
    subtitle: "Compare materializing copies with scanning cyclic offsets.",
    stageOnly: true,
    fields: [
        {"key":"a","label":"a","type":"text","placeholder":"abcd"},
        {"key":"b","label":"b","type":"text","placeholder":"cdabcdab"}
    ],
    presets: [
        {"name":"Cross both seams","input":{"a":"abcd","b":"cdabcdab"}},
        {"name":"Exact copies","input":{"a":"ab","b":"abab"}},
        {"name":"Missing letter","input":{"a":"abc","b":"ac"}},
        {"name":"Single character","input":{"a":"a","b":"aa"}}
    ],
    randomInput() {
        const a = Array.from({length: 2+roll(4)}, () => "abc"[roll(3)]).join("");
        return {a, b: a.repeat(4).slice(roll(a.length), 2*a.length+roll(a.length)) + (roll(4) ? "" : "z")};
    },
    approaches: [{
        name: "Append and search",
        subtitle: "Search the shortest sufficient string and one extra copy.",
        code: `class Solution {
public:
    int repeatedStringMatch(string a, string b) {
        string s = "";
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (s.size() < b.size())
        {
            s += a;
            ++ cnt;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (s.find(b) != string::npos)
            return cnt;
\x20\x20\x20\x20\x20\x20\x20\x20
        s += a;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (s.find(b) != string::npos)
            return cnt + 1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
};`.split("\n"),
        trace: append
    }, {
        name: "Cyclic scan",
        subtitle: "Test each starting offset using modular indexing.",
        code: `class Solution {
public:
    int repeatedStringMatch(string a, string b) {
        for (int i = 0; i < a.size(); ++i)
        {
            int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (j < b.size() && a[(i + j) % a.size()] == b[j])
                ++ j;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (j == b.size())
                return (i + j - 1) / a.size() + 1;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
};`.split("\n"),
        trace: cyclic
    }]
};
