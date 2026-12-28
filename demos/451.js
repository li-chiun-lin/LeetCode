import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment, createAtelierCanvas } from "../site/atelier_svg.js";

function renderSvg({heap,groups,freq,phase,note}) {
    const svg=createAtelierCanvas(920,465,note);
    drawAtelierHeader(svg,{title:"451. Sort Characters By Frequency",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,22,72,540,316);
    drawCard(svg,581,72,315,316);
    drawPill(svg,292,102,310,26,"Max-heap   /   count then character",TONES.indigo);
    drawPill(svg,738,102,262,26,"Output groups",TONES.teal);
    const coords=heap.map((c,i)=>{
        const level=Math.floor(Math.log2(i+1));
        return [37+510*(i+1.5-2**level)/2**level,155+90*level];
    });
    heap.forEach((c,i)=>{
        const [x,y]=coords[i];
        drawPill(svg,x,y,103,43,c+" x "+freq[c],i?TONES.teal:TONES.brass);
    });
    groups.forEach((c,i)=>drawPill(svg,738,144+35*i,274,28,c.repeat(freq[c]),TONES.emerald));
    if(!heap.length)drawPill(svg,292,228,215,38,"Heap empty",TONES.neutral);
    for(let i=1;i<heap.length;i++){
        const [x,y]=coords[i],[a,b]=coords[(i-1)>>1];
        drawArrowSegment(svg,[a,b+23],[x,y-23],P.indigo);
    }
    drawPill(svg,460,424,852,42,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 451,
    title: "451. Sort Characters By Frequency \u2014 Frequency heap",
    subtitle: "Pop frequency groups from a max-heap in $O(n)$ time for a fixed alphabet and $O(n)$ output space.",
    stageOnly: true,
    fields: [{ "key": "s", "label": "s", "type": "text", "placeholder": "tree" }],
    presets: [{ "name": "Example 1", "input": { "s": "tree" } },
        { "name": "Example 2", "input": { "s": "cccaaa" } },
        { "name": "Example 3", "input": { "s": "Aabb" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { s: "aAb3" + word(10) };
    },
    code: [
        "class Solution {",
        "public:",
        "    string frequencySort(string s) {",
        "        map<char, int> freq;",
        "",
        "        // Count first so each distinct character needs only one heap entry.",
        "        for (char c : s)",
        "            ++ freq[c];",
        "",
        "        priority_queue<pair<int, char>> pq;",
        "",
        "        for (auto &p : freq)",
        "            pq.push({p.second, p.first});",
        "",
        "        string result = \"\";",
        "",
        "        while (pq.size())",
        "        {",
        "            result += string(pq.top().first, pq.top().second);",
        "            pq.pop();",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({s}) {
        if(typeof s!=="string"||!/^[a-zA-Z0-9]{1,30}$/.test(s)||new Set(s).size>7)
            throw Error("s needs 1 to 30 letters or digits and at most 7 distinct characters.");
        const freq={},heap=[],groups=[],steps=[];
        for(const c of s)freq[c]=(freq[c]||0)+1;
        const greater=(a,b)=>freq[a]>freq[b]||(freq[a]===freq[b]&&a>b);
        function frame(phase,note) {
            const snap={phase,note,freq,heap:heap.slice(),groups:groups.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(const c of Object.keys(freq).sort()) {
            let i=heap.length;
            while(i&&greater(c,heap[(i-1)>>1])) {
                heap[i]=heap[(i-1)>>1];
                i=(i-1)>>1;
            }
            heap[i]=c;
            frame("PUSH","Insert "+c+" with frequency "+freq[c]+". Larger characters win ties.");
        }
        let result="";
        while(heap.length) {
            const c=heap[0],last=heap.pop();
            groups.push(c);
            result+=c.repeat(freq[c]);
            if(heap.length) {
                let i=0;
                while(2*i+1<heap.length) {
                    let child=2*i+1;
                    if(child+1<heap.length&&greater(heap[child+1],heap[child]))child++;
                    if(!greater(heap[child],last))break;
                    heap[i]=heap[child];
                    i=child;
                }
                heap[i]=last;
            }
            frame("POP","Append "+freq[c]+" copies of "+c+" and restore the heap.");
        }
        frame("COMPLETE","Return "+result+".");
        steps.at(-1).result=result;
        return steps;
    }
};
