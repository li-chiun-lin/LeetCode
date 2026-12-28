import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawCard, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({hit,initial,key,word,x,result,phase,note}) {
    const svg=createAtelierCanvas(920,455,note);
    drawAtelierHeader(svg,{title:"423. Reconstruct Original Digits from English",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="REMOVE"?"teal":"brass"});
    drawCard(svg,25,72,870,196);
    const letters=Object.keys(initial).sort(),scale=90/Math.max(...Object.values(initial));
    const w=Math.min(70,820/letters.length);
    letters.forEach((c,i)=>{
        const cx=460+w*(i-(letters.length-1)/2),h=hit[c]*scale;
        const color=c===key?P.brass:word.includes(c)?P.indigo:P.teal;
        drawCard(svg,cx-14,208-initial[c]*scale,28,initial[c]*scale,P.borderStrong,1,P.cardInner,4);
        if(h)svg.appendChild(svgEl("rect",{x:cx-12,y:208-h,width:24,height:h,fill:color,rx:3}));
        drawPill(svg,cx,101,38,23,hit[c],c===key?TONES.brass:TONES.neutral);
        drawPill(svg,cx,237,36,24,c,c===key?TONES.brass:TONES.neutral);
    });
    drawCard(svg,25,284,870,85);
    drawPill(svg,157,326,220,34,key?"Key letter   "+key:"All counts cleared",TONES.brass);
    drawPill(svg,427,326,206,34,word?x+" copies of "+word:"Sort digits",TONES.indigo);
    drawPill(svg,724,326,294,34,result||"No digits yet",TONES.emerald);
    drawArrowSegment(svg,[274,326],[318,326],P.indigo);
    drawArrowSegment(svg,[536,326],[572,326],P.teal);
    drawPill(svg,460,411,852,40,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

const names=["zero","one","two","three","four","five","six","seven","eight","nine"];

export default {
    stageOnly: true,
    id: 423,
    title: "423. Reconstruct Original Digits from English \u2014 Letter elimination",
    subtitle: "Eliminate digit names by distinctive letters, then sort the digits in $O(n \\log n)$ time and $O(n)$ space.",
    fields: [{ "key": "s", "label": "s", "type": "text", "placeholder": "owoztneoer" }],
    presets: [{ "name": "Example 1", "input": { "s": "owoztneoer" } },
        { "name": "Example 2", "input": { "s": "fviefuro" } },
        { "name": "Example 3", "input": { "s": "nine" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const chars=[...("fourfive"+Array.from({length:4},()=>names[r(10)]).join(""))];
        for(let i=chars.length-1;i>0;i--){
            const j=r(i+1);
            [chars[i],chars[j]]=[chars[j],chars[i]];
        }
        return {s:chars.join("")};
    },
    code: [
        "class Solution {",
        "public:",
        "    string originalDigits(string s) {",
        "        vector<string> digit = {",
        "            \"zero\", \"one\", \"two\", \"three\", \"four\", \"five\", \"six\", \"seven\", \"eight\", \"nine\"",
        "        };",
        "",
        "        /*",
        "        e: 0 1 3 5 7 8 9",
        "        g: 8",
        "        f: 4 5",
        "        i: 5 6 8 9",
        "        h: 3 8",
        "        o: 0 1 2 4",
        "        n: 1 7 9",
        "        s: 6 7",
        "        r: 0 3 4",
        "        u: 4",
        "        t: 2 3 8",
        "        w: 2",
        "        v: 5 7",
        "        x: 6",
        "        z: 0",
        "        */",
        "",
        "        map<char, int> hit;",
        "",
        "        // Count occurrences before removing whole digit names from the pool.",
        "        for (char c : s)",
        "            ++ hit[c];",
        "",
        "        // Removing four first makes f identify five. The remaining letters work similarly.",
        "        vector<pair<char, int>> order = {",
        "            {'z', 0}, {'x', 6}, {'w', 2}, {'u', 4}, {'g', 8},",
        "            {'f', 5}, {'r', 3}, {'v', 7}, {'i', 9}, {'o', 1}",
        "        };",
        "",
        "        string result = \"\";",
        "",
        "        for (auto& p : order)",
        "        {",
        "            int x = hit[p.first];",
        "",
        "            for (char c : digit[p.second])",
        "                hit[c] -= x;",
        "",
        "            result += string(x, p.second + '0');",
        "        }",
        "",
        "        sort(begin(result), end(result));",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({s}) {
        if(typeof s!=="string"||!/^[a-z]{1,90}$/.test(s))
            throw Error("s needs 1 to 90 lowercase letters from English digit names.");
        const hit={},steps=[];
        for(const c of s)hit[c]=(hit[c]||0)+1;
        const initial={...hit};
        let result="";
        function record(phase,note,key="",word="",x=0) {
            const snap={phase,note,key,word,x,result,initial,hit:{...hit}};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(const [key,d] of [["z",0],["x",6],["w",2],["u",4],["g",8],["f",5],["r",3],["v",7],["i",9],["o",1]]) {
            const x=hit[key]||0, word=names[d];
            record("IDENTIFY","Each remaining "+key+" accounts for one "+word+".",key,word,x);
            if(!x)continue;
            for(const c of word) {
                if(!(hit[c]>=x))throw Error("s cannot form whole digits. Too few copies of "+c+" for "+word+".");
                hit[c]-=x;
            }
            result+=String(d).repeat(x);
            record("REMOVE","Subtract "+x+" copies of "+word+" and append digit "+d+".",key,word,x);
        }
        if(Object.values(hit).some(Boolean))throw Error("s has leftover letters. Use only complete English digit names in any order.");
        result=[...result].sort().join("");
        record("COMPLETE","Return the digits in ascending order: "+result);
        steps.at(-1).result=result;
        return steps;
    }
};
