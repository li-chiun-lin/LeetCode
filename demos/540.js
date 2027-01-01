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
    if (compact) drawAtelierHeader(svg, {width:420, title:"540 · Parity partner", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "540. Single Element in a Sorted Array", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 540,
    title: "540. Single Element in a Sorted Array — Parity partner",
    subtitle: "Compare mid with its XOR partner to halve the search in $O(\\log n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Sorted values","type":"array","placeholder":"1,1,2,3,3,4,4"}
    ],
    presets: [
        {"name":"Interior","input":{"nums":[1,1,2,3,3,4,4]}},
        {"name":"One value","input":{"nums":[9]}},
        {"name":"Last singleton","input":{"nums":[2,2,7]}}
    ],
    randomInput() {
        const a=[1,1,3,3,5,5]; const i=roll(4); a.splice(i*2,0,i*2); return {nums:a};
    },
    code: `class Solution {
public:
    int singleNonDuplicate(vector<int>& nums) {
        if (nums.size() == 1)
            return nums[0];
\x20\x20\x20\x20\x20\x20\x20\x20
        int l = 0;\x20
        int r = nums.size() - 1;
        int m = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (l <= r)
        {
            m = l + (r - l) / 2;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (nums[m ^ 1] == nums[m])
                l = m + 1;
            else
                r = m - 1;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return nums[l];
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
        ints(nums,0,999,13);
        const freq=new Map();
        for(const [i,x] of nums.entries()){
            check(!i||nums[i-1]<=x,"Sort the input first.");
            freq.set(x,(freq.get(x)??0)+1);
        }
        const counts=[...freq.values()];
        check(counts.filter(x=>x===1).length===1 && counts.every(x=>x<=2),"Use one singleton and pairs for every other value.");
        let l=0,r=nums.length-1;
        if(nums.length>1)while(l<=r){
            const m=l+Math.floor((r-l)/2),p=m^1;
            const same=p<nums.length && nums[p]===nums[m];
            show(p>=nums.length?"BOUNDARY":"COMPARE",p>=nums.length?"The note reads past the end here. Treat the missing partner as unequal.":same?"Partners match. Move left bound to mid + 1.":"Mismatch. Move right bound to mid − 1.",
                [["Index",nums.map((_,i)=>i),m,[p]],["Values",nums,m,[p]],["l · mid · r",[l,m,r]]]);
            if(same)l=m+1;
            else r=m-1;
        }
        show("COMPLETE","Return nums["+l+"] = "+nums[l]+".",[["Values",nums,l]]);
        return finish(nums[l]);
    }
};
