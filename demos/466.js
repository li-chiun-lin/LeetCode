import {TONES, PALETTE as P, createAtelierCanvas, drawAtelierHeader, drawArrowSegment, drawPill} from "../site/atelier_svg.js";

function renderSvg({s1,s2,i,j,c1,c2,phase,note}) {
    const svg=createAtelierCanvas(920,398,note);
    drawAtelierHeader(svg,{title:"466. Count The Repetitions",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    function ribbon(s,y,index,label) {
        const pitch=Math.min(54,700/s.length);
        drawPill(svg,89,y,140,34,label,TONES.indigo);
        const x=k=>525+pitch*(k-(s.length-1)/2);
        [...s].forEach((c,k)=>drawPill(svg,x(k),y,pitch-4,38,c,k===index?TONES.brass:k<index?TONES.teal:TONES.neutral));
        return x(index);
    }
    const a=ribbon(s1,123,i,"s1 #"+(c1+1)), b=ribbon(s2,240,j,"c2 = "+c2);
    if(i<s1.length)drawArrowSegment(svg,[a,148],[b,214],s1[i]===s2[j]?P.teal:P.crimson);
    drawPill(svg,460,330,840,44,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 466,
    title: "466. Count The Repetitions \u2014 Repetition scan",
    subtitle: "Carry partial matches across copies and scale a reset cycle in $O(n_1|s_1|)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "s1", "label": "s1", "type": "text", "placeholder": "acb" },
        { "key": "n1", "label": "n1", "type": "number", "placeholder": "4" },
        { "key": "s2", "label": "s2", "type": "text", "placeholder": "ab" },
        { "key": "n2", "label": "n2", "type": "number", "placeholder": "2" }],
    presets: [{ "name": "Example 1", "input": { "s1": "acb", "n1": 4, "s2": "ab", "n2": 2 } },
        { "name": "Example 2", "input": { "s1": "acb", "n1": 1, "s2": "acb", "n2": 1 } },
        { "name": "Example 3", "input": { "s1": "aaa", "n1": 3, "s2": "aa", "n2": 1 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        const s1 = word(6);
        return { s1, s2: s1[4]+s1[1], n1: 3+r(6), n2: 1+r(3) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int getMaxRepetitions(string s1, int n1, string s2, int n2) {",
        "        int j = 0;",
        "        int c2 = 0;",
        "",
        "        // A partial match may continue in the next copy, so do not reset j here.",
        "        for (int c1 = 0; c1 < n1; ++c1)",
        "        {",
        "            for (int i = 0; i < s1.size(); ++i)",
        "            {",
        "                if (s1[i] == s2[j])",
        "                {",
        "                    if (++ j == s2.size())",
        "                    {",
        "                        j = 0;",
        "                        ++ c2;",
        "                    }",
        "                }",
        "            }",
        "",
        "            if (j == 0)",
        "                return n1 * c2 / ((c1 + 1) * n2);",
        "        }",
        "",
        "        return c2 / n2;",
        "    }",
        "};"
    ],
    trace({s1,s2,n1,n2}) {
        for(const [key,s] of Object.entries({s1,s2}))
            if(typeof s!=="string"||!/^[a-z]{1,18}$/.test(s))throw Error(key+" needs 1 to 18 lowercase letters.");
        for(const [key,n] of Object.entries({n1,n2}))
            if(!Number.isInteger(n)||n<1||n>1000000)throw Error(key+" must be an integer from 1 to 1000000.");
        const steps=[];
        let j=0,c2=0;
        function record(c1,i,phase,note) {
            const snap={s1,s2,i,j,c1,c2,phase,note};
            steps.push({title:phase+" - copy "+(c1+1),note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let c1=0;c1<n1;c1++) {
            for(let i=0;i<s1.length;i++) {
                const match=s1[i]===s2[j];
                if(steps.length<179)record(c1,i,match?"MATCH":"SKIP","i = "+i+"   j = "+j+(match?"    Advance the target.":"    Keep the target in place."));
                if(match && ++j===s2.length){j=0; ++c2;}
            }
            if(j===0||c1===n1-1) {
                const result=Math.floor(j===0?n1*c2/((c1+1)*n2):c2/n2);
                const formula=j===0?n1+" * "+c2+" / ("+(c1+1)+" * "+n2+")":c2+" / "+n2;
                record(c1,s1.length,"COMPLETE","Return floor("+formula+") = "+result);
                steps.at(-1).result=result;
                return steps;
            }
        }
    }
};
