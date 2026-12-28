import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({layout,links,stack,active,phase,note,maxDepth,total}) {
    const h=384+maxDepth*91;
    const svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"430. Flatten a Multilevel Doubly Linked List",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="SPLICE"?"teal":"brass"});
    drawCard(svg,24,75,872,h-234);
    const pitch=Math.min(110,845/Math.max(1,total));
    const point=id=>[460+(layout[id].col-(total-1)/2)*pitch,132+layout[id].row*91];
    if(!total)drawPill(svg,460,125,200,28,"Empty list",TONES.neutral);
    layout.forEach(({value},id)=>{
        const [x,y]=point(id);
        const color=active===id?P.brass:stack.includes(id)?P.indigo:P.teal;
        drawCard(svg,x-25,y-21,50,42,color,2,P.cardInner,8);
        drawPill(svg,x,y,46,25,value,{fg:color,strokeWidth:0});
    });
    for(const [id,to,child] of links) {
        const [x,y]=point(id),[a,b]=point(to);
        if(child) {
            const d="M"+x+" "+(y+22)+" V"+(y+42)+" H"+a;
            svg.appendChild(svgEl("path",{d,stroke:P.indigo,"stroke-width":2,fill:"none","stroke-dasharray":"5 3"}));
            drawArrowSegment(svg,[a,y+42],[a,b-23],P.indigo);
        } else {
            drawArrowSegment(svg,[x+26,y-6],[a-26,b-6],P.teal);
            drawArrowSegment(svg,[a-26,b+6],[x+26,y+6],P.textMuted);
        }
    }
    drawPill(svg,460,h-186,610,24,"Upper arrow: next     Lower arrow: prev     Dashed: child",TONES.neutral);
    drawPill(svg,460,h-113,804,36,"Suspended parents    "+(stack.map(id=>layout[id].value).join("  /  ")||"none"),TONES.indigo);
    drawPill(svg,460,h-51,852,45,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 430,
    title: "430. Flatten a Multilevel Doubly Linked List \u2014 Child splicing",
    subtitle: "Recursively splice children before saved successors in $O(n^2)$ worst-case time and $O(n)$ stack space.",
    stageOnly: true,
    fields: [{ "key": "head", "label": "head", "type": "text", "placeholder": "[1,2,[4,5,[6]],3]" }],
    presets: [{ "name": "Example 1", "input": { "head": "[1,2,[4,5,[6]],3]" } },
        { "name": "Example 2", "input": { "head": "[1,2]" } },
        { "name": "Example 3", "input": { "head": "[1,[2]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { head: JSON.stringify([1, 2, [3, 4, [5 + r(10)]], 16]) };
    },
    code: [
        "class Solution {",
        "public:",
        "    Node* flatten(Node* head) {",
        "        if (head == NULL)",
        "            return NULL;",
        "",
        "        Node *ptr = head;",
        "",
        "        while (ptr)",
        "        {",
        "            if (ptr->child)",
        "            {",
        "                Node *child = flatten(ptr->child);",
        "                Node *tail = child;",
        "",
        "                ptr->child = NULL;",
        "",
        "                if (ptr->next)",
        "                {",
        "                    while (tail && tail->next)",
        "                        tail = tail->next;",
        "",
        "                    // Save the successor so traversal resumes after the flattened child.",
        "                    Node *nextNode = ptr->next;",
        "",
        "                    tail->next = nextNode;",
        "                    nextNode->prev = tail;",
        "",
        "                    ptr->next = child;",
        "                    child->prev = ptr;",
        "",
        "                    ptr = nextNode;",
        "                }",
        "                else",
        "                {",
        "                    ptr->next = child;",
        "                    child->prev = ptr;",
        "",
        "                    ptr = NULL;",
        "                }",
        "            }",
        "            else",
        "                ptr = ptr->next;",
        "        }",
        "",
        "        return head;",
        "    }",
        "};"
    ],
    trace({head}) {
        try {head=JSON.parse(head);}
        catch {throw Error("Use a JSON list with each child after its parent, e.g. [1,2,[3,4],5].");}
        let total=0,maxDepth=0;
        function build(values,depth) {
            if(!Array.isArray(values)||depth>4||(!values.length&&depth))
                throw Error("Use up to five levels. Nested child lists must be nonempty.");
            maxDepth=Math.max(maxDepth,depth);
            let first=null,prev=null;
            for(const value of values) {
                if(Array.isArray(value)) {
                    if(!prev||prev.child)throw Error("A child array must follow a number and each parent takes one child list.");
                    prev.child=build(value,depth+1);
                } else {
                    if(!Number.isInteger(value)||Math.abs(value)>100000||total>=11)
                        throw Error("Use at most 11 nodes with integer values from -100000 to 100000.");
                    const node={id:total++,value,prev,next:null,child:null};
                    if(prev)prev.next=node;
                    else first=node;
                    prev=node;
                }
            }
            return first;
        }
        const root=build(head,0),steps=[],stack=[];
        function frame(phase,note,ptr) {
            const layout=[],links=[];
            function walk(node,row,col) {
                for(;node;node=node.next,col++) {
                    layout[node.id]={value:node.value,row,col};
                    if(node.next)links.push([node.id,node.next.id,false]);
                    if(node.child) {
                        links.push([node.id,node.child.id,true]);
                        col=walk(node.child,row+1,col)-1;
                    }
                }
                return col;
            }
            walk(root,0,0);
            const snap={layout,links,stack:[...stack],active:ptr?.id,phase,note,
                maxDepth:phase==="COMPLETE"?0:maxDepth,total};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function flatten(ptr) {
            while(ptr) {
                frame("VISIT","Inspect the child pointer at "+ptr.value+".",ptr);
                if(!ptr.child){ptr=ptr.next;continue;}
                stack.push(ptr.id);
                const child=ptr.child;
                flatten(child);
                stack.pop();
                let tail=child;
                const nextNode=ptr.next;
                if(nextNode) {
                    while(tail.next) {
                        tail=tail.next;
                        frame("FIND TAIL","Advance to "+tail.value+" before reconnecting "+nextNode.value+".",tail);
                    }
                    tail.next=nextNode;
                    nextNode.prev=tail;
                }
                ptr.child=null;
                ptr.next=child;
                child.prev=ptr;
                frame("SPLICE","Connect "+ptr.value+" to "+child.value+" and restore backward links.",ptr);
                ptr=nextNode;
            }
        }
        flatten(root);
        const result=[];
        for(let p=root;p;p=p.next)result.push(p.value);
        frame("COMPLETE","Return "+(result.length?result.join(" <-> "):"an empty list")+".");
        steps.at(-1).result=result;
        return steps;
    }
};
