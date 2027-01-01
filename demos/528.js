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
    if (compact) drawAtelierHeader(svg, {width:420, title:"528 · Tickets", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "528. Random Pick with Weight", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 528,
    title: "528. Random Pick with Weight — Weighted tickets",
    subtitle: "Build prefix totals in $O(n)$, then locate a replayed draw in $O(\\log n)$.",
    stageOnly: true,
    fields: [
        {"key":"w","label":"Weights","type":"array","placeholder":"1,3,2"},
        {"key":"draw","label":"Raw rand() value","type":"number","placeholder":"3"}
    ],
    presets: [
        {"name":"Boundary","input":{"w":[1,3,2],"draw":3}},
        {"name":"Wrap","input":{"w":[2,1],"draw":6}},
        {"name":"One bucket","input":{"w":[5],"draw":4}}
    ],
    randomInput() {
        return {w:Array.from({length:5},()=>1+roll(8)),draw:roll(100)};
    },
    code: `class Solution {
    vector<int> accu;
public:
    Solution(vector<int>& w) {
        int n = w.size();
        accu = vector<int>(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        accu[0] = w[0];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < n; ++i)
            accu[i] = accu[i - 1] + w[i];
    }
\x20\x20\x20\x20
    int pickIndex() {
        int i = (rand() % accu.back()) + 1;
        return lower_bound(begin(accu), end(accu), i) - begin(accu);
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {w,draw} = input, steps = [];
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
        ints(w,1,99);ints([draw],0,2147483647);
        const accu=[];
        for(const [i,x] of w.entries()){
            accu.push((accu.at(-1)??0)+x);
            show("PREFIX","Index "+i+" owns tickets "+(accu[i]-x+1)+" to "+accu[i]+".",[["Weight",w,i],["Upper limit",accu,i]]);
        }
        const ticket=draw%accu.at(-1)+1;
        let lo=0,hi=w.length;
        while(lo<hi){
            const mid=(lo+hi)>>1;
            show("LOWER BOUND",draw+" mod "+accu.at(-1)+" + 1 = "+ticket+". "+(accu[mid]<ticket?"Discard through mid.":"Keep mid as a possible answer."),
                [["Weight",w],["Upper limit",accu,mid],["lo · mid · end",[lo,mid,hi]]]);
            if(accu[mid]<ticket)lo=mid+1;
            else hi=mid;
        }
        show("COMPLETE","Ticket "+ticket+" belongs to index "+lo+".",[["Weight",w,lo],["Upper limit",accu,lo]]);
        return finish(lo);
    }
};
