import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment} from "../site/atelier_svg.js";

const keyboard=["qwertyuiop","asdfghjkl","zxcvbnm"];

function renderSvg({word,i,idx,phase,note,result}) {
    const svg=createAtelierCanvas(920,513,note);
    drawAtelierHeader(svg,{title:"500. Keyboard Row",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const letter=word[i].toLowerCase(),pitch=Math.min(52,798/word.length);
    const mismatch=!keyboard[idx-1].includes(letter);
    const x=k=>460+(k-(word.length-1)/2)*pitch;
    [...word].forEach((c,k)=>drawPill(svg,x(k),109,pitch-3,34,c,k===i?mismatch?TONES.crimson:TONES.brass:k<i?TONES.teal:TONES.neutral));
    keyboard.forEach((row,r)=>{
        const selected=r+1===idx;
        drawPill(svg,88,184+55*r,90,30,"Row "+(r+1),selected?TONES.teal:TONES.neutral);
        [...row].forEach((key,j)=>{
            const tone=key===letter?selected?TONES.brass:TONES.crimson:selected?TONES.teal:TONES.neutral;
            drawPill(svg,195+66*j+28*r,184+55*r,59,44,key.toUpperCase(),{...tone,fontSize:16});
        });
    });
    drawPill(svg,460,347,368,26,"Accepted words in original case",TONES.indigo);
    result.forEach((w,k)=>drawPill(svg,140+k%4*213,382+36*Math.floor(k/4),202,30,w,TONES.emerald));
    drawArrowSegment(svg,[x(i),154],[x(i),129],P.brass);
    drawPill(svg,460,471,855,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 500,
    title: "500. Keyboard Row \u2014 Keyboard row lookup",
    subtitle: "Check each word against its first keyboard row in $O(L)$ total time and $O(1)$ extra space.",
    stageOnly: true,
    fields: [{ "key": "words", "label": "words", "type": "text", "placeholder": "Hello,Alaska,Dad,Peace" }],
    presets: [{ "name": "Example 1", "input": { "words": "Hello,Alaska,Dad,Peace" } },
        { "name": "Example 2", "input": { "words": "omk" } },
        { "name": "Example 3", "input": { "words": "adsdf,sfd" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const row=keyboard[r(3)];
        const same=Array.from({length:5},()=>row[r(row.length)]).join("");
        return {words:[same,"Dad","Type","mix"+row[r(row.length)]].join(",")};
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<string> findWords(vector<string>& words) {",
        "        string row1 = \"qwertyuiop\";",
        "        string row2 = \"asdfghjkl\";",
        "        string row3 = \"zxcvbnm\";",
        "",
        "        vector<int> hist(26);",
        "",
        "        // Store row numbers by alphabet index for constant-time lookups.",
        "        for (char c : row1)",
        "            hist[c - 'a'] = 1;",
        "",
        "        for (char c : row2)",
        "            hist[c - 'a'] = 2;",
        "",
        "        for (char c : row3)",
        "            hist[c - 'a'] = 3;",
        "",
        "        vector<string> result;",
        "",
        "        for (const string &w : words)",
        "        {",
        "            int idx = hist[tolower(w[0]) - 'a'];",
        "            bool valid = true;",
        "",
        "            for (int i = 1; i < w.size() && valid; ++i)",
        "                valid = hist[tolower(w[i]) - 'a'] == idx;",
        "",
        "            if (valid)",
        "                result.push_back(w);",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({words}) {
        const list=typeof words==="string"?words.split(",").map(w=>w.trim()):[];
        if(!list.length||list.length>8||list.some(w=>!/^[A-Za-z]{1,16}$/.test(w)))
            throw Error("Enter 1 to 8 comma-separated words with 1 to 16 English letters each.");
        const hist=Array(26),steps=[],result=[];
        keyboard.forEach((row,r)=>{for(const c of row)hist[c.charCodeAt(0)-97]=r+1;});
        const rowOf=c=>hist[c.toLowerCase().charCodeAt(0)-97];
        let last;
        function show(word,i,idx,phase,note) {
            last={word,i,idx,phase,note,result:[...result]};
            const snap=last;
            steps.push({title:phase+" "+word,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(const w of list) {
            const idx=rowOf(w[0]);
            let valid=true;
            show(w,0,idx,"SELECT",w[0]+" sets the required row to "+idx+".");
            for(let i=1;i<w.length&&valid;i++) {
                const row=rowOf(w[i]);
                valid=row===idx;
                show(w,i,idx,valid?"MATCH":"MISMATCH",w[i]+" belongs to row "+row+(valid?". Keep scanning.":". Stop and reject "+w+"."));
            }
            if(valid) {
                result.push(w);
                show(w,w.length-1,idx,"ACCEPT","All letters use row "+idx+". Keep "+w+" with its original case.");
            }
        }
        show(last.word,last.i,last.idx,"COMPLETE","Return "+result.length+" words typed on one row.");
        steps.at(-1).result=result;
        return steps;
    }
};
