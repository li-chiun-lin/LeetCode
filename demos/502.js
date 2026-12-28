import {TONES, PALETTE as P, drawPill, drawArrowSegment, createAtelierCanvas, drawAtelierHeader, svgEl} from "../site/atelier_svg.js";

function renderSvg({projects,heap,w,k,index,phase,note,chosen}) {
    const svg=createAtelierCanvas(920,526,note);
    drawAtelierHeader(svg,{title:"502. IPO",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawPill(svg,189,94,320,30,"Sorted projects    capital / profit",TONES.indigo);
    projects.forEach(([cost,gain],i)=>drawPill(svg,189,133+31*i,300,26,cost+"   /   +"+gain,
        i===index?TONES.brass:i<index?TONES.teal:TONES.neutral));
    drawPill(svg,631,94,467,30,"Max heap    w = "+w+"    k = "+k,TONES.indigo);
    const points=heap.map((v,i)=>{
        const level=Math.floor(Math.log2(i+1)),width=2**level;
        const cx=369+524*(i+1.5-width)/width,cy=151+level*75;
        const tone=i?TONES.teal:TONES.brass;
        svg.appendChild(svgEl("circle",{cx,cy,r:25,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:cx,y:cy+4,"text-anchor":"middle",fill:tone.fg,"font-size":12},v));
        return [cx,cy];
    });
    drawPill(svg,460,430,842,32,"Profits taken    ["+chosen.join(", ")+"]",TONES.teal);
    drawPill(svg,460,480,850,38,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    points.forEach(([x,y],i)=>{
        if(!i)return;
        const [a,b]=points[(i-1)>>1],t=26/Math.hypot(x-a,y-b);
        drawArrowSegment(svg,[a+t*(x-a),b+t*(y-b)],[x-t*(x-a),y-t*(y-b)],P.indigo);
    });
    return svg;
}

export default {
    id: 502, title: "502. IPO — Capital barriers",
    subtitle: "Sort by required capital and select maximum profits in $O(n\\log(n+1))$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{key:"k",label:"Project limit",type:"number",placeholder:"2"},{key:"w",label:"Initial capital",type:"number",placeholder:"0"},
        {key:"profits",label:"Profits",type:"array",placeholder:"1,2,3"},{key:"capital",label:"Required capital",type:"array",placeholder:"0,1,1"}],
    presets: [{name:"Unlock projects",input:{k:2,w:0,profits:[1,2,3],capital:[0,1,1]}},
        {name:"Blocked",input:{k:3,w:1,profits:[2,3],capital:[2,7]}},
        {name:"Choose the largest",input:{k:3,w:4,profits:[1,5,4,7,2],capital:[0,3,1,7,12]}}],
    randomInput() {
        return {k:4,w:1,profits:Array.from({length:7},()=>2+Math.floor(Math.random()*9)),capital:[0,1,3,5,8,10,15]};
    },
    code: `class Solution {
public:
    int findMaximizedCapital(int k, int w, vector<int>& profits, vector<int>& capital) {
        int n = profits.size();
        vector<pair<int, int>> projects(n);
        priority_queue<int> available;

        for (int i = 0; i < n; ++i)
            projects[i] = {capital[i], profits[i]};

        sort(begin(projects), end(projects));

        for (int i = 0; i < n && k; ++i)
        {
            // Commit a project only when the next capital requirement blocks us.
            while (w < projects[i].first && k)
            {
                if (available.empty())
                    return w;

                w += available.top();
                available.pop();
                --k;
            }

            available.push(projects[i].second);
        }

        // No more projects need to be unlocked.
        while (available.size() && k)
        {
            w += available.top();
            available.pop();
            --k;
        }

        return w;
    }
};`.split("\n"),
    trace({k,w,profits,capital}) {
        if(!Number.isInteger(k)||k<1||k>100000)throw Error("k must be an integer from 1 to 100000.");
        if(!Number.isInteger(w)||w<0||w>1e9)throw Error("w must be an integer from 0 to 1000000000.");
        if(!Array.isArray(profits)||!profits.length||profits.length>9||profits.some(p=>!Number.isInteger(p)||p<0||p>10000))
            throw Error("profits needs 1 to 9 integers between 0 and 10000.");
        if(!Array.isArray(capital)||capital.length!==profits.length||capital.some(c=>!Number.isInteger(c)||c<0||c>1e9))
            throw Error("capital needs one integer from 0 to 1000000000 per profit.");
        const projects=capital.map((c,i)=>[c,profits[i]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
        const steps=[],heap=[],chosen=[];
        let index=0;
        function show(phase,note) {
            const snap={projects,index,phase,note,w,k,heap:[...heap],chosen:[...chosen]};
            steps.push({title:phase+" with capital "+w,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function take() {
            const gain=heap[0],last=heap.pop();
            if(heap.length) {
                let p=0;
                while(2*p+1<heap.length) {
                    let child=2*p+1;
                    if(heap[child+1]>heap[child])++child;
                    if(heap[child]<=last)break;
                    heap[p]=heap[child];p=child;
                }
                heap[p]=last;
            }
            chosen.push(gain);w+=gain;--k;
            show("SELECT","Take the largest profit "+gain+". Capital becomes "+w+" with "+k+" choices left.");
        }
        show("SORT","Process requirements in ascending order. Start with an empty heap.");
        for(;index<projects.length&&k;++index) {
            const [cost,gain]=projects[index];
            while(w<cost&&k) {
                if(!heap.length) {
                    show("COMPLETE","Capital "+w+" cannot reach "+cost+" and the heap is empty. Return "+w+".");
                    steps.at(-1).result=w;return steps;
                }
                show("BARRIER","Need "+cost+" but have "+w+". Select the heap root.");
                take();
            }
            let p=heap.length;
            while(p&&heap[(p-1)>>1]<gain){heap[p]=heap[(p-1)>>1];p=(p-1)>>1;}
            heap[p]=gain;
            show("PUSH","Push profit "+gain+(k?". No capital is spent.":". No selections remain, so this entry is unused."));
        }
        while(heap.length&&k)take();
        show("COMPLETE","Return final capital "+w+".");
        steps.at(-1).result=w;
        return steps;
    }
};
