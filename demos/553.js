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
    if (compact) drawAtelierHeader(svg, {width:420, title:"553 · Division", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "553. Optimal Division", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 553,
    title: "553. Optimal Division — Group the denominator",
    subtitle: "Minimize the denominator by dividing it by every remaining factor. Linear output time.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Positive factors","type":"array","placeholder":"1000,100,10,2"}
    ],
    presets: [
        {"name":"Long chain","input":{"nums":[1000,100,10,2]}},
        {"name":"One factor","input":{"nums":[5]}},
        {"name":"Two factors","input":{"nums":[3,2]}}
    ],
    randomInput() {
        return {nums:Array.from({length:3+roll(4)},()=>2+roll(12))};
    },
    code: `class Solution {
public:
    string optimalDivision(vector<int>& nums) {
        string ret = to_string(nums[0]);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (nums.size() == 1)
            return ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (nums.size() == 2)
            return ret += "/" + to_string(nums[1]);
\x20\x20\x20\x20\x20\x20\x20\x20
        ret += "/(" + to_string(nums[1]);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 2; i < nums.size(); ++i)
            ret += "/" + to_string(nums[i]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret += ")";
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {nums} = input, steps = [];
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
        ints(nums,2,1000,8);
        let ret=String(nums[0]);
        function frame(phase,note,i){
            show(phase,note,[["Factors",nums,i],["Expression",ret.split("/").map((x,j)=>j?"/"+x:x)]]);
        }
        frame("START","Begin with the numerator.",0);
        if(nums.length===2)ret+="/"+nums[1];
        else if(nums.length>2){
            ret+="/("+nums[1];
            frame("OPEN","Start the denominator with the second value.",1);
            for(let i=2;i<nums.length;i++){
                ret+="/"+nums[i];
                frame("DIVIDE","Each remaining factor reduces the denominator.",i);
            }
            ret+=")";
        }
        frame("COMPLETE","Return "+ret+".",nums.length-1);
        return finish(ret);
    }
};
