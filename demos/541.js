import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function ints(a, lo, hi, max = 10) {
    check(Array.isArray(a) && a.length && a.length <= max && [...a].every(x => Number.isInteger(x) && x >= lo && x <= hi), "Use 1 to "+max+" integers from "+lo+" to "+hi+".");
}
const roll = n => Math.floor(Math.random()*n);
const letters = n => Array.from({length:n}, () => "abc"[Math.floor(Math.random()*3)]).join("");

function renderSvg({phase, note, rows, detail}) {
    const compact = globalThis.matchMedia?.("(max-width: 640px)").matches;
    const lines = note.match(/.{1,39}(?:\s|$)|\S+/g) ?? [note];
    const top = 76;
    const layout = rows.map(([,data]) => {
        const longest = Math.max(1, ...[...data].map(v => String(v).length));
        const columns = Math.max(1, Math.floor(396 / Math.max(33, 22 + 11*longest)));
        return {columns, height: 40 + 43*Math.max(1, Math.ceil(data.length/columns))};
    });
    const footer = top + layout.reduce((sum, r) => sum+r.height, 0);
    const svg = createAtelierCanvas(compact?420:920, compact?footer+lines.length*23+30:430, note);
    if (compact) drawAtelierHeader(svg, {width:420, title:"541 · Block reversal", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "541. Reverse String II", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    if (compact) {
        let y = top;
        rows.forEach(([label, data, focus, marked=[]], r) => {
            const {columns, height} = layout[r];
            drawPill(svg,210,y+15,204,29,label,{...TONES.indigo,fontSize:16});
            [...data].forEach((v,i) => {
                const count = Math.min(columns, data.length - Math.floor(i/columns)*columns);
                const pitch = Math.min(216,396/count);
                const x = 210 + (i%columns - (count-1)/2)*pitch;
                const tone = i===focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
                drawPill(svg,x,y+55+43*Math.floor(i/columns),pitch-3,34,v,{...tone,fontSize:17});
            });
            y += height;
        });
        lines.forEach((line,i) => svg.appendChild(svgEl("text", {
            x:210, y:footer+22+23*i, "text-anchor":"middle", "font-size":16,
            "font-family":"Segoe UI, sans-serif", fill:TONES.teal.fg
        },line.trim())));
        return svg;
    }
    const space = (430 - top - 78) / rows.length;
    rows.forEach(([label, data, focus, marked = []], r) => {
        const cells = [...data], y = top + (r + 0.5)*space;
        const pitch = Math.min(700 / Math.max(1,cells.length), cells.length===1?265:150);
        drawPill(svg, 105, y, 158, 36, label, {...TONES.indigo, fontSize:16});
        cells.forEach((value, i) => {
            const x = 548 + (i - (cells.length-1)/2)*pitch;
            const tone = i === focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
            drawPill(svg, x, y, pitch-6, 38, String(value), {...tone, fontSize:19});
            if (i === focus) drawArrowSegment(svg, [x,y-37], [x,y-22], tone.border);
        });
    });
    drawPill(svg, 460, 390, 866, 48, note, {...(phase === "COMPLETE" ? TONES.emerald : TONES.teal), fontSize:17});
    return svg;
}

export default {
    id: 541,
    title: "541. Reverse String II — Alternating blocks",
    subtitle: "Reverse k letters every 2k positions and handle the tail in $O(n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"s","label":"Lowercase letters","type":"text","placeholder":"abcdefg"},
        {"key":"k","label":"Block size","type":"number","placeholder":"2"}
    ],
    presets: [
        {"name":"Alternating","input":{"s":"abcdefg","k":2}},
        {"name":"Short tail","input":{"s":"ab","k":4}},
        {"name":"Exact tail","input":{"s":"abcdefghi","k":3}}
    ],
    randomInput() {
        return {s:letters(12),k:2+roll(4)};
    },
    code: `class Solution {
public:
    string reverseStr(string s, int k) {
        int i = 0;
        int n = s.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i + k < n)
        {
            reverse(s.begin() + i, s.begin() + i + k);
            i += 2 * k;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (i < n)
            reverse(s.begin() + i, s.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {s,k} = input, steps = [];
        function show(phase, note, rows, detail) {
            const snap = structuredClone({phase, note, rows, detail});
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(renderSvg(snap));
                    // The player attaches the frameless wrapper after render returns.
                    if (globalThis.matchMedia?.("(max-width: 640px)").matches)
                        queueMicrotask(() => {
                            if (host.parentElement) host.parentElement.style.minWidth = "0";
                        });
                }
            }]});
        }
        function finish(result) {
            steps.at(-1).result = result;
            return steps;
        }
        check(typeof s==="string" && /^[a-z]{1,16}$/.test(s),"Use 1–16 lowercase letters.");
        ints([k],1,16);
        const a=[...s];
        let i=0;
        function reverse(end){
            const part=a.slice(i,end),marked=part.map((_,j)=>i+j);
            show("SELECT","Reverse positions "+i+" through "+(end-1)+".",[["Before",a,i,marked],["Block",part]]);
            a.splice(i,part.length,...part.reverse());
            show("REVERSE","The next block of up to "+k+" letters stays in place.",[["After",a,end-1,marked],["Block",part]]);
        }
        while(i+k<a.length){reverse(i+k);i+=2*k;}
        if(i<a.length)reverse(a.length);
        show("COMPLETE","Return "+a.join("")+".",[["Original",s],["Result",a]]);
        return finish(a.join(""));
    }
};
