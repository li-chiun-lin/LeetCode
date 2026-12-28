import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment,
    createAtelierCanvas } from "../site/atelier_svg.js";

function renderSvg({l1,l2,output,phase,note,carry,index}) {
    const svg=createAtelierCanvas(920,449,note),done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"445. Add Two Numbers II",badgeText:phase,badgeTone:done?"emerald":"indigo"});
    drawCard(svg,26,73,868,289);
    const edges=[];
    function chain(label,nodes,y,active) {
        drawPill(svg,109,y,132,27,label,TONES.indigo);
        nodes.forEach((v,j)=>{
            const x=222+j*65;
            drawCard(svg,x-20,y-20,40,40,active===j?P.brass:P.teal,2,P.cardInner,8);
            drawPill(svg,x,y,36,28,v,{fg:active===j?P.brassBright:P.text,fontSize:17,strokeWidth:0});
            if(j)edges.push([[x-44,y],[x-21,y]]);
        });
    }
    chain("l1",l1,119,index);
    chain("l2",l2,184,index);
    chain(done?"Forward sum":"New nodes",output,271,done?-1:index);
    drawPill(svg,460,332,285,30,"Carry = "+carry,TONES.brass);
    for(const [a,b] of edges)drawArrowSegment(svg,a,b,P.teal);
    if(index>=0&&!done)drawArrowSegment(svg,[222+65*index,211],[222+65*index,247],P.brass);
    drawPill(svg,460,405,850,42,note,{...TONES[done?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 445,
    title: "445. Add Two Numbers II \u2014 Reverse and add",
    subtitle: "Reverse both inputs, propagate carries and reverse the sum in $O(m+n)$ time with $O(1)$ auxiliary space.",
    stageOnly: true,
    fields: [{ "key": "l1", "label": "l1", "type": "array", "placeholder": "7, 2, 4, 3" },
        { "key": "l2", "label": "l2", "type": "array", "placeholder": "5, 6, 4" }],
    presets: [{ "name": "Example 1", "input": { "l1": [7, 2, 4, 3], "l2": [5, 6, 4] } },
        { "name": "Example 2", "input": { "l1": [9, 9], "l2": [1] } },
        { "name": "Example 3", "input": { "l1": [0], "l2": [0] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { l1: values(4), l2: values(3) };
    },
    code: [
        "class Solution {",
        "    ListNode* rev(ListNode* q)",
        "    {",
        "        ListNode* p = NULL;",
        "        ListNode* r = NULL;",
        "",
        "        // Save the next node before redirecting the current link.",
        "        while (q)",
        "        {",
        "            r = q->next;",
        "            q->next = p;",
        "            p = q;",
        "            q = r;",
        "        }",
        "",
        "        return p;",
        "    }",
        "",
        "public:",
        "    ListNode* addTwoNumbers(ListNode* l1, ListNode* l2) {",
        "        l1 = rev(l1);",
        "        l2 = rev(l2);",
        "        ListNode* dummy = new ListNode();",
        "        ListNode* tail = dummy;",
        "        int carry = 0;",
        "",
        "        while (l1 && l2)",
        "        {",
        "            carry += l1->val + l2->val;",
        "            tail->next = new ListNode(carry % 10);",
        "            carry /= 10;",
        "",
        "            l1 = l1->next;",
        "            l2 = l2->next;",
        "            tail = tail->next;",
        "        }",
        "",
        "        while (l1)",
        "        {",
        "            carry += l1->val;",
        "            tail->next = new ListNode(carry % 10);",
        "            carry /= 10;",
        "",
        "            l1 = l1->next;",
        "            tail = tail->next;",
        "        }",
        "",
        "        while (l2)",
        "        {",
        "            carry += l2->val;",
        "            tail->next = new ListNode(carry % 10);",
        "            carry /= 10;",
        "",
        "            l2 = l2->next;",
        "            tail = tail->next;",
        "        }",
        "",
        "        while (carry)",
        "        {",
        "            tail->next = new ListNode(carry % 10);",
        "            carry /= 10;",
        "",
        "            tail = tail->next;",
        "        }",
        "",
        "        return rev(dummy->next);",
        "    }",
        "};"
    ],
    trace({l1,l2}) {
        for(const [key,list] of Object.entries({l1,l2}))
            if(!Array.isArray(list)||!list.length||list.length>9||list.some(x=>!Number.isInteger(x)||x<0||x>9)||(list.length>1&&!list[0]))
                throw Error(key+" must contain 1 to 9 digits with no leading zero except [0].");
        const steps=[],output=[];
        let carry=0;
        function frame(phase,note,index=-1) {
            const snap=structuredClone({l1,l2,output,carry,phase,note,index});
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        frame("INPUT","Both heads start at the most significant digit.");
        l1=[...l1].reverse();
        l2=[...l2].reverse();
        frame("REVERSE","Reverse both chains. Units now lead each list.");
        let i=0;
        function append(a,b) {
            const sum=carry+a+b;
            const equation=a+" + "+b+" + "+carry+" = "+sum;
            output.push(sum%10);
            carry=Math.floor(sum/10);
            frame("APPEND",equation+". Append "+sum%10+" and carry "+carry+".",i++);
        }
        while(i<l1.length&&i<l2.length)append(l1[i],l2[i]);
        while(i<l1.length)append(l1[i],0);
        while(i<l2.length)append(0,l2[i]);
        if(carry)append(0,0);
        output.reverse();
        frame("COMPLETE","Reverse the new chain. Return "+output.join(" -> ")+".");
        steps.at(-1).result=output;
        return steps;
    }
};
