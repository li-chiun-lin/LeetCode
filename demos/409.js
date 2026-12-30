import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawPill, svgEl } from "../site/atelier_svg.js";

function renderSvg({letters,hist,half,center,current,phase,note}) {
    const svg=createAtelierCanvas(920,420,note);
    drawAtelierHeader(svg,{title:"409. Longest Palindrome",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"indigo"});
    drawCard(svg,30,77,860,139);
    const pitch=Math.min(78,820/letters.length);
    letters.forEach((c,i)=>{
        const x=460+(i-(letters.length-1)/2)*pitch;
        drawPill(svg,x,107,pitch-5,26,c+" x "+hist[c],c===current?TONES.brass:TONES.neutral);
        for(let j=0;j<hist[c];j++) svg.appendChild(svgEl("circle",{
            cx:x+(j%2?7:-7),cy:194-Math.floor(j/2)*5.6,r:2.5,
            fill:j===hist[c]-1&&hist[c]%2?P.brass:P.tealBright}));
    });
    const w=Math.min(35,820/(2*half.length+1));
    drawCard(svg,30,230,860,108);
    drawPill(svg,460,254,320,24,"Mirror pairs around one optional center",TONES.neutral);
    drawPill(svg,460,301,w-2,29,center||"-",TONES.brass);
    [...half].forEach((c,i)=>{
        for(const sign of [-1,1]) drawPill(svg,460+sign*w*(i+1),301,w-2,29,c,c===current?TONES.indigo:TONES.teal);
    });
    drawPill(svg,460,379,850,41,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    stageOnly: true,
    id: 409,
    title: "409. Longest Palindrome \u2014 Character pairs",
    subtitle: "Mirror letter pairs and reserve one odd center in $O(n)$ time and $O(1)$ auxiliary space for a fixed alphabet.",
    fields: [{ "key": "s", "label": "s", "type": "text", "placeholder": "abccccdd" }],
    presets: [{ "name": "Example 1", "input": { "s": "abccccdd" } },
        { "name": "Example 2", "input": { "s": "a" } },
        { "name": "Example 3", "input": { "s": "Aa" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { s: "abc" + word(10) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int longestPalindrome(string s) {",
        "        map<char, int> hist;",
        "",
        "        // Uppercase and lowercase letters have separate counts.",
        "        for (char c : s)",
        "            ++ hist[c];",
        "",
        "        int result = 0;",
        "        bool hasCenter = false;",
        "",
        "        for (auto h : hist)",
        "        {",
        "            result += h.second / 2 * 2;",
        "",
        "            if (h.second % 2)",
        "                hasCenter = true;",
        "        }",
        "",
        "        return result + hasCenter;",
        "    }",
        "};"
    ],
    trace({s}) {
        if (typeof s!=="string" || !/^[A-Za-z]{1,24}$/.test(s) || new Set(s).size>12)
            throw Error("Use 1 to 24 English letters with up to 12 distinct characters. Case matters.");
        const hist={},steps=[];
        for(const c of s) hist[c]=(hist[c]||0)+1;
        const letters=Object.keys(hist).sort();
        let half="",center="",result=0;
        function record(phase,note,current) {
            const snap={phase,note,current,letters,hist,half,center};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        record("HISTOGRAM","Teal dots form pairs. Gold dots are unpaired letters.");
        for(const c of letters) {
            const pairs=Math.floor(hist[c]/2);
            result+=2*pairs;
            half+=c.repeat(pairs);
            if(hist[c]%2 && !center)center=c;
            record("MIRROR",c+" contributes "+pairs+" pairs. Only one unpaired letter fits in the center.",c);
        }
        record("COMPLETE","Maximum length = "+result+" + "+Number(!!center)+" = "+(result+Number(!!center)));
        steps.at(-1).result=result+Number(!!center);
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
