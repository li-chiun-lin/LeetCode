import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, svgEl, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({nums,index,stack,result,phase,note,pass,next}) {
    const svg=createAtelierCanvas(920,632,note);
    drawAtelierHeader(svg,{title:"503. Next Greater Element II",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const point=(i,r)=>{
        const angle=2*Math.PI*i/nums.length-Math.PI/2;
        return [262+r*Math.cos(angle),284+r*Math.sin(angle)];
    };
    svg.appendChild(svgEl("circle",{cx:262,cy:284,r:143,stroke:P.borderStrong,fill:"none","stroke-width":3}));
    nums.forEach((v,i)=>{
        drawPill(svg,...point(i,143),83,36,v,i===index?TONES.brass:i===next?TONES.emerald:TONES.indigo);
        drawPill(svg,...point(i,207),32,22,i,TONES.neutral);
    });
    drawPill(svg,697,95,370,30,"Candidate stack    index / value",TONES.indigo);
    stack.slice().reverse().forEach((j,k)=>drawPill(svg,696,134+30*k,230,26,(k?"":"Top    ")+j+" / "+nums[j],k?TONES.neutral:TONES.teal));
    drawPill(svg,694,394,362,32,pass,TONES.indigo);
    const dx=Math.min(97,840/nums.length);
    result.forEach((v,i)=>drawPill(svg,460+(i-(nums.length-1)/2)*dx,533,dx-4,36,v,i===index?TONES.brass:v===-1?TONES.neutral:TONES.emerald));
    drawPill(svg,460,587,850,40,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    if(next>=0&&index!==next) {
        const [a,b]=point(index,143),[x,y]=point(next,143);
        const t=Math.min(.4,1/Math.max(Math.abs(x-a)/43,Math.abs(y-b)/20));
        drawArrowSegment(svg,[a+t*(x-a),b+t*(y-b)],[x-t*(x-a),y-t*(y-b)],P.emerald);
    }
    if(index>=0)drawArrowSegment(svg,point(index,73),point(index,96),P.brass);
    return svg;
}

export default {
    id: 503, title: "503. Next Greater Element II — Circular stack",
    subtitle: "Scan the ring backward twice with a decreasing stack in $O(n)$ time and space.",
    stageOnly: true,
    fields: [{key:"nums",label:"Circular array",type:"array",placeholder:"1,2,1"}],
    presets: [{name:"Wrap to the front",input:{nums:[1,2,1]}},{name:"Strict comparison",input:{nums:[4,4,4]}},{name:"Descending ring",input:{nums:[7,5,3,1]}}],
    randomInput() {return {nums:Array.from({length:7},()=>Math.floor(Math.random()*15)-4)};},
    code: `class Solution {
public:
    vector<int> nextGreaterElements(vector<int>& nums) {
        int n = nums.size();
        vector<int> result(n, -1);
        stack<int> candidates;

        // The extra pass supplies neighbors across the circular boundary.
        for (int i = 2 * n - 1; i >= 0; --i)
        {
            int index = i % n;
            while (candidates.size() && nums[candidates.top()] <= nums[index])
                candidates.pop();

            if (candidates.size())
                result[index] = nums[candidates.top()];

            candidates.push(index);
        }

        return result;
    }
};`.split("\n"),
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>8||nums.some(v=>!Number.isInteger(v)||Math.abs(v)>1e9))
            throw Error("nums needs 1 to 8 integers between -1000000000 and 1000000000.");
        const n=nums.length,stack=[],steps=[],result=Array(n).fill(-1);
        function show(i,phase,note,next=-1) {
            const pass=i>=n?"First pass    build candidates":i>=0?"Second pass    resolve wraparound":"Result in original index order";
            const snap={nums,index:i%n,phase,note,next,pass,result:[...result],stack:[...stack]};
            steps.push({title:phase+" / "+pass,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=2*n-1;i>=0;--i) {
            const index=i%n;
            while(stack.length&&nums[stack.at(-1)]<=nums[index]) {
                show(i,"POP",nums[stack.at(-1)]+" <= "+nums[index]+". Remove index "+stack.at(-1)+".");
                stack.pop();
            }
            const next=stack.at(-1);
            if(stack.length)result[index]=nums[next];
            show(i,"READ","i = "+i+", index = "+index+". "+(stack.length?"Next greater value = "+nums[next]+".":"No greater candidate yet."),next);
            stack.push(index);
            show(i,"PUSH","Push index "+index+". Its value is "+nums[index]+".",next);
        }
        show(-1,"COMPLETE","Return ["+result.join(", ")+"] after two passes.");
        steps.at(-1).result=result;
        return steps;
    }
};
