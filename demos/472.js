import {TONES, PALETTE as P, svgEl, drawPill, drawCard, drawAtelierHeader, createAtelierCanvas, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({nodes,ends,prefix,word,parts,found,phase,note}) {
    const svg=createAtelierCanvas(920,625,note);
    drawAtelierHeader(svg,{title:"472. Concatenated Words",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,20,72,550,477);
    const positions=new Map(),depth=Math.max(1,...nodes.map(s=>s.length));
    for(let d=0;d<=depth;d++) {
        const layer=nodes.filter(s=>s.length===d).sort();
        layer.forEach((s,i)=>{
            const cx=295+(i-(layer.length-1)/2)*Math.min(104,520/layer.length),cy=108+d*382/depth;
            positions.set(s,[cx,cy]);
            const tone=s===prefix?TONES.brass:ends.includes(s)?TONES.emerald:TONES.indigo;
            svg.appendChild(svgEl("circle",{cx,cy,r:15,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
            svg.appendChild(svgEl("text",{x:cx,y:cy+5,fill:tone.fg,"text-anchor":"middle"},s.slice(-1)||"*"));
        });
    }
    drawPill(svg,295,527,385,26,"Green border = word end",TONES.emerald);
    drawPill(svg,743,103,288,35,word||"Dictionary",TONES.brass);
    drawPill(svg,743,152,288,32,"Recursive splits",TONES.indigo);
    parts.forEach((p,k)=>drawPill(svg,743,191+k*27,198,24,p,TONES.teal));
    drawPill(svg,743,415,288,30,"Concatenated words",TONES.emerald);
    found.forEach((s,i)=>drawPill(svg,665+i%2*155,452+Math.floor(i/2)*28,145,25,s,TONES.emerald));
    drawPill(svg,460,584,850,38,note,phase==="COMPLETE"?TONES.emerald:TONES.teal);
    for(const [s,[x,y]] of positions)if(s) {
        const [a,b]=positions.get(s.slice(0,-1)),scale=16/Math.hypot(x-a,y-b);
        drawArrowSegment(svg,[a+(x-a)*scale,b+(y-b)*scale],[x-(x-a)*scale,y-(y-b)*scale],prefix.startsWith(s)?P.brass:P.indigo);
    }
    return svg;
}

export default {
    id: 472,
    title: "472. Concatenated Words \u2014 Trie segmentation",
    subtitle: "Restart at the trie root for each possible suffix using $O(nL2^L)$ time and $O(nL)$ space.",
    stageOnly: true,
    fields: [{ "key": "words", "label": "words", "type": "text", "placeholder": "cat,cats,dog,catsdog" }],
    presets: [{ "name": "Example 1", "input": { "words": "cat,cats,dog,catsdog" } },
        { "name": "Example 2", "input": { "words": "a,aa,aaa" } },
        { "name": "Example 3", "input": { "words": "cat,dog" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { words: "a,b,c,ab," + word(4) + "," + word(6) };
    },
    code: [
        "class Solution {",
        "    struct trie",
        "    {",
        "        bool eow;",
        "        struct trie* next[26];",
        "    };",
        "",
        "    void insert(trie* obj, string& w)",
        "    {",
        "        // Reuse existing prefix nodes and mark only the final node as a word end.",
        "        for (char c : w)",
        "        {",
        "            int i = c - 'a';",
        "",
        "            if (! obj->next[i])",
        "                obj->next[i] = new trie();",
        "",
        "            obj = obj->next[i];",
        "        }",
        "",
        "        obj->eow = true;",
        "    }",
        "",
        "    int query(trie* o, string& w, int idx)",
        "    {",
        "        int n = w.size();",
        "        trie* obj = o;",
        "",
        "        while (idx < n)",
        "        {",
        "            int i = w[idx] - 'a';",
        "",
        "            if (! obj->next[i])",
        "                return -1;",
        "",
        "            obj = obj->next[i];",
        "            ++ idx;",
        "",
        "            if (obj->eow)",
        "            {",
        "                int r = query(o, w, idx);",
        "",
        "                if (r != -1)",
        "                    return r + 1;",
        "            }",
        "        }",
        "",
        "        return obj->eow ? 1 : -1;",
        "    }",
        "",
        "public:",
        "    vector<string> findAllConcatenatedWordsInADict(vector<string>& words) {",
        "        trie* obj = new trie();",
        "",
        "        for (auto& w : words)",
        "            insert(obj, w);",
        "",
        "        vector<string> result;",
        "",
        "        for (auto& w : words)",
        "            if (query(obj, w, 0) > 1)",
        "                result.push_back(w);",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({words}) {
        const list=typeof words==="string"?words.split(",").map(w=>w.trim()):[];
        if(!list.length||list.length>8||list.some(w=>!/^[a-z]{1,8}$/.test(w)))
            throw Error("Enter 1 to 8 comma-separated lowercase words of 1 to 8 letters each.");
        if(new Set(list).size!==list.length)throw Error("Remove duplicate entries from words.");
        const nodes=new Set([""]),ends=new Set(),found=[],steps=[];
        function show(phase,word,prefix,parts,note) {
            if(steps.length>=170&&phase==="QUERY")return;
            const snap={phase,word,prefix,parts,note,nodes:[...nodes],ends:[...ends],found:[...found]};
            steps.push({title:phase+" "+word,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(const w of list) {
            for(let i=1;i<=w.length;i++)nodes.add(w.slice(0,i));
            ends.add(w);
            show("INSERT",w,w,[],"Mark the end of "+w+". Shared prefixes reuse the same nodes.");
        }
        function query(w,start,parts) {
            let prefix="";
            for(let idx=start;idx<w.length;) {
                prefix+=w[idx++];
                if(!nodes.has(prefix)) {
                    show("QUERY",w,prefix.slice(0,-1),parts,"Missing edge for "+prefix+". Return -1 and try a longer component.");
                    return -1;
                }
                show("QUERY",w,prefix,parts,ends.has(prefix)?"Word end at "+prefix+". Restart at index "+idx+".":"Follow prefix "+prefix+".");
                if(ends.has(prefix)) {
                    const r=query(w,idx,[...parts,prefix]);
                    if(r!==-1)return r+1;
                }
            }
            return ends.has(prefix)?1:-1;
        }
        for(const w of list) {
            const count=query(w,0,[]);
            if(count>1)found.push(w);
            show("CHECK",w,w,[],w+" has "+count+(count>1?" parts. Include it.":" part. Skip it."));
        }
        show("COMPLETE","","",[],"Return "+found.length+" concatenated words.");
        steps.at(-1).result=found;
        return steps;
    }
};
