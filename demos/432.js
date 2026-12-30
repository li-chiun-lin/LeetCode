import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment } from "../site/atelier_svg.js";

function renderSvg({buckets,answers,key,phase,note}) {
    const depth=Math.max(1,...buckets.map(b=>b.keys.length));
    const h=330+depth*35+Math.max(1,Math.ceil(answers.length/6))*34;
    const svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"432. All O`one Data Structure",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="QUERY"?"indigo":"brass"});
    const pitch=Math.min(176,864/Math.max(1,buckets.length)),w=pitch-30;
    const center=i=>460+pitch*(i-(buckets.length-1)/2);
    if(!buckets.length)drawPill(svg,460,159,300,34,"Empty bucket list",TONES.neutral);
    buckets.forEach(({count,keys},i)=>{
        const x=center(i);
        drawCard(svg,x-w/2,123,w,65+35*keys.length,keys.includes(key)?P.brass:P.borderStrong);
        drawPill(svg,x,150,w-12,27,"count "+count,TONES.teal);
        keys.forEach((v,j)=>drawPill(svg,x,191+35*j,w-12,26,v,key===v?TONES.brass:TONES.neutral));
        if(!i||i===buckets.length-1)drawPill(svg,x,94,w-8,26,buckets.length===1?"MIN / MAX":i?"MAX":"MIN",TONES.indigo);
    });
    for(let i=1;i<buckets.length;i++) {
        const left=center(i-1)+w/2,right=center(i)-w/2;
        drawArrowSegment(svg,[left,144],[right,144],P.teal);
        drawArrowSegment(svg,[right,157],[left,157],P.textMuted);
    }
    const y=217+depth*35;
    drawPill(svg,460,y,300,26,"Query results in call order",TONES.neutral);
    answers.forEach((a,i)=>drawPill(svg,110+140*(i%6),y+36+34*Math.floor(i/6),132,28,a||'""',TONES.teal));
    drawPill(svg,460,h-46,850,44,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    stageOnly: true,
    id: 432,
    title: "432. All O`one Data Structure \u2014 Ordered frequency buckets",
    subtitle: "Maintain ordered count buckets with $O(\\log n)$ updates, $O(1)$ extreme queries and $O(n)$ space.",
    fields: [{ "key": "operations", "label": "operations", "type": "text", "placeholder": "+hello +hello +world max min" }],
    presets: [{ "name": "Example 1", "input": { "operations": "+hello +hello +world max min" } },
        { "name": "Example 2", "input": { "operations": "+a -a min" } },
        { "name": "Example 3", "input": { "operations": "+b +a +b -b max" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { operations: "+a +b " + "+a ".repeat(1 + r(5)) + "max min -a min" };
    },
    code: [
        "class AllOne {",
        "    list<pair<int, set<string>>> buckets;",
        "    map<string, list<pair<int, set<string>>>::iterator> locations;",
        "",
        "public:",
        "    AllOne() {",
        "",
        "    }",
        "",
        "    void inc(string key) {",
        "        // A temporary zero bucket lets a new key follow the usual increment path.",
        "        if (locations.count(key) == 0)",
        "            locations[key] = buckets.insert(begin(buckets), {0, {key}});",
        "",
        "        auto ptr = locations[key];",
        "        auto nxt = next(ptr);",
        "",
        "        if (nxt == end(buckets) || nxt->first > ptr->first + 1)",
        "            nxt = buckets.insert(nxt, {ptr->first + 1, {}});",
        "",
        "        nxt->second.insert(key);",
        "        locations[key] = nxt;",
        "",
        "        ptr->second.erase(key);",
        "        if (ptr->second.empty())",
        "            buckets.erase(ptr);",
        "    }",
        "",
        "    void dec(string key) {",
        "        auto ptr = locations[key];",
        "        auto prv = ptr == begin(buckets) ? buckets.end() : prev(ptr);",
        "",
        "        locations.erase(key);",
        "",
        "        if (ptr->first > 1)",
        "        {",
        "            if (ptr == begin(buckets) || prv->first < ptr->first - 1)",
        "                prv = buckets.insert(ptr, {ptr->first - 1, {}});",
        "",
        "            prv->second.insert(key);",
        "            locations[key] = prv;",
        "        }",
        "",
        "        ptr->second.erase(key);",
        "        if (ptr->second.empty())",
        "            buckets.erase(ptr);",
        "    }",
        "",
        "    string getMaxKey() {",
        "        return buckets.empty() ? \"\" : *begin(rbegin(buckets)->second);",
        "    }",
        "",
        "    string getMinKey() {",
        "        return buckets.empty() ? \"\" : *begin(begin(buckets)->second);",
        "    }",
        "};"
    ],
    trace({operations}) {
        if(typeof operations!=="string"||!operations.trim())
            throw Error("Enter operations separated by spaces, e.g. +cat +dog -cat max min.");
        const calls=operations.trim().split(/\s+/);
        if(calls.length>30)throw Error("Use at most 30 operations per trace.");
        const buckets=[],locations=new Map(),steps=[],answers=[],result=[];
        function frame(phase,note,key="") {
            const snap={buckets:structuredClone(buckets),answers:answers.slice(),key,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(const op of calls) {
            if(op==="min"||op==="max") {
                const value=(op==="min"?buckets[0]:buckets.at(-1))?.keys[0]||"";
                answers.push(value);
                result.push(value);
                frame("QUERY",op+" returns "+(value||'""')+". Ties use the first key in the ordered set.",value);
                continue;
            }
            if(!/^[+-][a-z]{1,10}$/.test(op))
                throw Error("Use +key, -key, min or max. Keys need 1 to 10 lowercase letters.");
            result.push(null);
            const key=op.slice(1),inc=op[0]==="+";
            if(!locations.has(key)) {
                if(!inc)throw Error("Increment "+key+" before trying to decrement it.");
                if(locations.size>=6)throw Error("Use at most six live keys in the bucket view.");
                const zero={count:0,keys:[key]};
                buckets.unshift(zero);
                locations.set(key,zero);
            }
            const old=locations.get(key),index=buckets.indexOf(old);
            const count=old.count+(inc?1:-1);
            locations.delete(key);
            if(count) {
                let next=buckets[index+(inc?1:-1)];
                if(next?.count!==count) {
                    next={count,keys:[]};
                    buckets.splice(index+Number(inc),0,next);
                }
                next.keys.push(key);
                next.keys.sort();
                locations.set(key,next);
            }
            old.keys.splice(old.keys.indexOf(key),1);
            if(!old.keys.length)buckets.splice(buckets.indexOf(old),1);
            frame(inc?"INCREMENT":"DECREMENT",key+" moves from "+old.count+" to "+count+(count?".":" and leaves the list."),key);
        }
        frame("COMPLETE","Live keys: "+locations.size+". Queries answered: "+answers.length+".");
        steps.at(-1).result=result;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
