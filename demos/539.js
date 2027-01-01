import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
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
    if (compact) drawAtelierHeader(svg, {width:420, title:"539 · Midnight wrap", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "539. Minimum Time Difference", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 539,
    title: "539. Minimum Time Difference — Midnight wrap",
    subtitle: "Sort minutes and repeat the first time one day later. $O(n \\log n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"timePoints","label":"HH:MM separated by commas","type":"text","placeholder":"23:59,00:00"}
    ],
    presets: [
        {"name":"Midnight","input":{"timePoints":"23:59,00:00"}},
        {"name":"Duplicate","input":{"timePoints":"05:00,21:00,05:00"}},
        {"name":"Daytime","input":{"timePoints":"10:35,09:00,10:30"}}
    ],
    randomInput() {
        return {timePoints:[roll(24),roll(24),roll(24)].map(h=>String(h).padStart(2,'0')+':15').join(',')};
    },
    code: `class Solution {
    int to_int(string &time)
    {
        int h = (time[0] - '0') * 10 + time[1] - '0';
        int m = (time[3] - '0') * 10 + time[4] - '0';
\x20\x20\x20\x20\x20\x20\x20\x20
        return h * 60 + m;
    }
\x20\x20\x20\x20
public:
    int findMinDifference(vector<string>& timePoints) {
        int ret = INT_MAX;
        vector<int> t;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& tp : timePoints)
            t.push_back(to_int(tp));
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(t), end(t));
        t.push_back(t[0] + 1440);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < t.size(); ++i)
            ret = min(ret, t[i] - t[i - 1]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {timePoints} = input, steps = [];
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
        check(typeof timePoints==="string" && /^(?:(?:[01]\d|2[0-3]):[0-5]\d,){1,7}(?:[01]\d|2[0-3]):[0-5]\d$/.test(timePoints),"Use 2–8 valid HH:MM times separated by commas.");
        const times=timePoints.split(","), t=times.map(s=>Number(s.slice(0,2))*60+Number(s.slice(3)));
        show("MINUTES","Convert each time to minutes since midnight.",[["Time",times],["Minutes",t]]);
        t.sort((a,b)=>a-b);
        t.push(t[0]+1440);
        let best=2147483647;
        show("WRAP","Append the earliest time plus 1440 minutes.",[["Sorted",t,t.length-1]]);
        for(let i=1;i<t.length;i++){
            const gap=t[i]-t[i-1];
            best=Math.min(best,gap);
            show(i===t.length-1?"COMPLETE":"GAP",t[i]+" − "+t[i-1]+" = "+gap+" minutes. Best = "+best+".",
                [["Sorted",t,i,[i-1]],["Minimum",[best],0]]);
        }
        return finish(best);
    }
};
