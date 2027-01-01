import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function ints(a, lo, hi, max = 10) {
    check(Array.isArray(a) && a.length && a.length <= max && [...a].every(x => Number.isInteger(x) && x >= lo && x <= hi), "Use 1 to "+max+" integers from "+lo+" to "+hi+".");
}
const sorted = map => [...map.keys()].sort((a,b) => a-b);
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
    if (compact) drawAtelierHeader(svg, {width:420, title:"523 · First remainder", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "523. Continuous Subarray Sum", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 523,
    title: "523. Continuous Subarray Sum — First remainder",
    subtitle: "Equal remainders delimit a multiple of k. An ordered map costs $O(n \\log n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Nonnegative values","type":"array","placeholder":"23,2,4,6,7"},
        {"key":"k","label":"Divisor","type":"number","placeholder":"6"}
    ],
    presets: [
        {"name":"Interior match","input":{"nums":[23,2,4,6,7],"k":6}},
        {"name":"Too short","input":{"nums":[0],"k":3}},
        {"name":"Zero pair","input":{"nums":[0,0],"k":7}}
    ],
    randomInput() {
        return {nums:Array.from({length:7},()=>roll(10)),k:2+roll(8)};
    },
    code: `class Solution {
public:
    bool checkSubarraySum(vector<int>& nums, int k) {
        int n = nums.size();
        int accu = 0;
        map<int, int> rem;
\x20\x20\x20\x20\x20\x20\x20\x20
        rem[0] = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            accu += nums[i];
            accu %= k;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (rem.count(accu) == 0)
                rem[accu] = i + 1;
            else if (rem[accu] < i)
                return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {nums,k} = input, steps = [];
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
        ints(nums,0,99); ints([k],1,99);
        const rem=new Map([[0,0]]);
        let accu=0;
        function frame(phase,note,i){
            const keys=sorted(rem),p=keys.indexOf(accu);
            show(phase,note,[["Numbers",nums,i],["Remainder",keys,p],["First prefix",keys.map(x=>rem.get(x)),p]]);
        }
        frame("SEED","The empty prefix has remainder zero.");
        for(const [i,x] of nums.entries()){
            accu=(accu+x)%k;
            if(!rem.has(accu)){
                rem.set(accu,i+1);
                frame("STORE","First remainder "+accu+" modulo "+k+" at prefix length "+(i+1)+".",i);
            }else if(rem.get(accu)<i){
                frame("COMPLETE","Indices "+rem.get(accu)+" through "+i+" sum to a multiple of "+k+". Return true.",i);
                return finish(true);
            }else frame("WAIT","Only one element since the first occurrence. Keep the earlier prefix.",i);
        }
        frame("COMPLETE","No qualifying span of length two or more. Return false.");
        return finish(false);
    }
};
