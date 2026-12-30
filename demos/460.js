import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment,
    createAtelierCanvas } from "../site/atelier_svg.js";

function renderSvg({rows,capacity,size,minFreq,active,phase,note,answers}) {
    const h=364+Math.max(1,rows.length)*70+Math.ceil(answers.length/7)*34;
    const svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"460. LFU Cache",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="EVICT"?"crimson":"teal"});
    drawCard(svg,24,72,872,139+70*Math.max(1,rows.length));
    drawPill(svg,151,104,220,27,"Cache size "+size+" / "+capacity,TONES.indigo);
    drawPill(svg,420,104,212,27,"Front: most recent",TONES.teal);
    drawPill(svg,728,104,240,27,"Back: least recent",TONES.brass);
    const links=[];
    if(!rows.length)drawPill(svg,460,169,234,31,"No cached keys",TONES.neutral);
    rows.forEach(({freq,items},i)=>{
        const y=167+70*i;
        drawPill(svg,113,y,147,30,(freq===minFreq?"min   ":"")+"freq "+freq,freq===minFreq?TONES.brass:TONES.neutral);
        items.forEach(([key,value],j)=>{
            const x=249+114*j;
            const victim=freq===minFreq&&j===items.length-1;
            const tone=key===active?TONES.indigo:victim?TONES.crimson:TONES.teal;
            drawCard(svg,x-46,y-25,92,50,tone.border,1.5,tone.fill,9);
            drawPill(svg,x,y-10,85,20,"key "+key,{...tone,strokeWidth:0});
            drawPill(svg,x,y+11,85,19,"v "+value,{...tone,strokeWidth:0});
            if(j)links.push([[x-67,y],[x-47,y]]);
        });
    });
    for(const [a,b] of links)drawArrowSegment(svg,a,b,P.teal);
    const baseline=217+70*Math.max(1,rows.length);
    drawPill(svg,460,baseline-33,642,25,"Eviction order: smallest frequency, then oldest key",TONES.neutral);
    drawPill(svg,460,baseline+24,254,27,"get results in call order",TONES.indigo);
    answers.forEach((value,i)=>drawPill(svg,100+120*(i%7),baseline+61+34*Math.floor(i/7),110,27,value,
        value===-1?TONES.crimson:TONES.emerald));
    drawPill(svg,460,h-43,855,43,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 460,
    title: "460. LFU Cache \u2014 Frequency and recency",
    subtitle: "Track frequency and recency with ordered maps in $O(\\log(q+1))$ time per call and $O(q)$ space for q calls.",
    stageOnly: true,
    fields: [{ "key": "capacity", "label": "capacity", "type": "number", "placeholder": "2" },
        { "key": "operations", "label": "operations", "type": "text", "placeholder": "1:1 2:2 1 3:3 2 3" }],
    presets: [{ "name": "Example 1", "input": { "capacity": 2, "operations": "1:1 2:2 1 3:3 2 3" } },
        { "name": "Example 2", "input": { "capacity": 1, "operations": "1:2 1:3 1" } },
        { "name": "Example 3", "input": { "capacity": 2, "operations": "1:1 2:2 3:3 1" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { capacity: 2, operations: "1:2 2:3 "+(1+r(2))+" 3:4 2 3 3:8 4:6 1 4" };
    },
    code: [
        "class LFUCache {",
        "    int cap;",
        "    int size;",
        "    int minFreq;",
        "",
        "    map<int, pair<int, int>> the_data_of;",
        "    map<int, list<int>::iterator> the_iter_of;",
        "    map<int, list<int>> the_keys_of;",
        "",
        "public:",
        "    LFUCache(int capacity) {",
        "        cap = capacity;",
        "        size = 0;",
        "        minFreq = 0;",
        "    }",
        "",
        "    int get(int key) {",
        "        auto& freq = the_data_of[key].second;",
        "",
        "        // A lookup can create a zero-frequency entry. It is not a cached value.",
        "        if (freq == 0)",
        "            return -1;",
        "",
        "        the_keys_of[freq].erase(the_iter_of[key]);",
        "        ++ freq;",
        "        the_keys_of[freq].push_front(key);",
        "",
        "        the_iter_of[key] = begin(the_keys_of[freq]);",
        "",
        "        if (the_keys_of[minFreq].empty())",
        "            ++ minFreq;",
        "",
        "        return the_data_of[key].first;",
        "    }",
        "",
        "    void put(int key, int value) {",
        "        if (cap <= 0)",
        "            return ;",
        "",
        "        if (get(key) != -1)",
        "        {",
        "            the_data_of[key].first = value;",
        "            return ;",
        "        }",
        "",
        "        if (size >= cap)",
        "        {",
        "            // Ties go to the least recent key at the back of this frequency list.",
        "            auto& least_freq_used_key = the_keys_of[minFreq].back();",
        "",
        "            the_data_of.erase(least_freq_used_key);",
        "            the_iter_of.erase(least_freq_used_key);",
        "            the_keys_of[minFreq].pop_back();",
        "            -- size;",
        "        }",
        "",
        "        minFreq = 1;",
        "        the_data_of[key] = {value, minFreq};",
        "        the_keys_of[minFreq].push_front(key);",
        "        the_iter_of[key] = begin(the_keys_of[minFreq]);",
        "",
        "        ++ size;",
        "    }",
        "};"
    ],
    trace({capacity,operations}) {
        if(!Number.isInteger(capacity)||capacity<0||capacity>6)throw Error("capacity must be an integer from 0 to 6.");
        if(typeof operations!=="string"||!operations.trim())
            throw Error("Enter key:value to put and key to get, separated by spaces, e.g. 1:9 2:5 1.");
        const calls=operations.trim().split(/\s+/);
        if(calls.length>35)throw Error("Use at most 35 cache operations.");
        const data=new Map(),lists=new Map(),answers=[],result=[],steps=[];
        let minFreq=0,size=0;
        function list(freq) {
            if(!lists.has(freq))lists.set(freq,[]);
            return lists.get(freq);
        }
        function frame(phase,note,active) {
            const rows=[...lists].filter(([,keys])=>keys.length).sort((a,b)=>a[0]-b[0])
                .map(([freq,keys])=>({freq,items:keys.map(key=>[key,data.get(key).value])}));
            const snap={phase,note,active,rows,minFreq,size,capacity,answers:answers.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function get(key) {
            if(!data.has(key))data.set(key,{freq:0});
            const node=data.get(key);
            if(!node.freq)return -1;
            const old=list(node.freq);
            old.splice(old.indexOf(key),1);
            list(++node.freq).unshift(key);
            if(!list(minFreq).length)minFreq++;
            return node.value;
        }
        for(const op of calls) {
            if(!/^\d+(:\d+)?$/.test(op))throw Error("Use unsigned key or key:value operations. Invalid entry: "+op);
            const [key,value]=op.split(":").map(Number);
            if(key>100000||value>1e9)throw Error("Keys must be 0 to 100000 and values 0 to 1000000000.");
            if(value===undefined) {
                const v=get(key);
                answers.push(v);
                result.push(v);
                frame(v===-1?"MISS":"HIT","get("+key+") returns "+v+(v===-1?".":" and promotes this key."),key);
                continue;
            }
            result.push(null);
            if(!capacity){frame("SKIP","Zero capacity. Ignore the insertion.");continue;}
            if(get(key)!==-1) {
                data.get(key).value=value;
                frame("UPDATE","put updates key "+key+" to "+value+" and increases its frequency.",key);
                continue;
            }
            if(size>=capacity) {
                const victim=list(minFreq).at(-1);
                frame("EVICT","Remove key "+victim+" from the back of frequency "+minFreq+".",victim);
                list(minFreq).pop();
                data.delete(victim);
                size--;
            }
            minFreq=1;
            data.set(key,{value,freq:1});
            list(1).unshift(key);
            size++;
            frame("INSERT","Insert key "+key+" at the front of frequency 1.",key);
        }
        frame("COMPLETE","Processed "+calls.length+" calls. The cache holds "+size+" keys.");
        steps.at(-1).result=result;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
