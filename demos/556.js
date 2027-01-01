import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function ints(a, lo, hi, max = 10) {
    check(Array.isArray(a) && a.length && a.length <= max && [...a].every(x => Number.isInteger(x) && x >= lo && x <= hi), "Use 1 to "+max+" integers from "+lo+" to "+hi+".");
}
const roll = n => Math.floor(Math.random()*n);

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
    if (compact) drawAtelierHeader(svg, {width:420, title:"556 · Permutation", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "556. Next Greater Element III", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 556,
    title: "556. Next Greater Element III — Next permutation",
    subtitle: "Advance the digits once and check the signed 32-bit limit during reconstruction. $O(d)$ time.",
    stageOnly: true,
    fields: [
        {"key":"n","label":"Positive 32-bit integer","type":"number","placeholder":"12443322"}
    ],
    presets: [
        {"name":"Suffix reversal","input":{"n":12443322}},
        {"name":"Descending","input":{"n":321}},
        {"name":"Overflow","input":{"n":2147483647}}
    ],
    randomInput() {
        return {n:100+roll(99900)};
    },
    code: `class Solution {
public:
    int nextGreaterElement(int n) {
        vector<int> digit;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (n)
        {
            digit.push_back(n % 10);
            n /= 10;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        reverse(begin(digit), end(digit));
\x20\x20\x20\x20\x20\x20\x20\x20
        if (! next_permutation(begin(digit), end(digit)))
            return -1;
\x20\x20\x20\x20\x20\x20\x20\x20
        long long m = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int d : digit)
        {
            m = m * 10 + d;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (m > INT_MAX)
                return -1;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return m;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {n} = input, steps = [];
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
        ints([n],1,2147483647);
        const digit=[];
        let m=0;
        function frame(phase,note,i,j){
            show(phase,note,[["Digits",digit,i,[j]],["Value",[m]]]);
        }
        for(let x=n;x;x=Math.floor(x/10)){
            digit.push(x%10);
            frame("EXTRACT","Take the last digit of "+x+".",digit.length-1);
        }
        digit.reverse();
        frame("ORDER","Restore the original order before next_permutation.");
        let i=digit.length-2;
        while(i>=0 && digit[i]>=digit[i+1])i--;
        if(i<0){
            digit.reverse();
            frame("COMPLETE","No ascent. next_permutation wraps and returns false. Return −1.");
            return finish(-1);
        }
        let j=digit.length-1;
        while(digit[j]<=digit[i])j--;
        frame("PIVOT","Swap the last ascent with the rightmost larger digit.",i,j);
        [digit[i],digit[j]]=[digit[j],digit[i]];
        digit.splice(i+1,Infinity,...digit.slice(i+1).reverse());
        frame("SUFFIX","Reverse the suffix to minimize the increase.",i);
        for(const [p,d] of digit.entries()){
            m=m*10+d;
            if(m>2147483647){frame("COMPLETE","The value exceeds INT_MAX. Return −1.",p);return finish(-1);}
            frame("BUILD","Multiply by ten and append "+d+".",p);
        }
        frame("COMPLETE","Return "+m+".");
        return finish(m);
    }
};
