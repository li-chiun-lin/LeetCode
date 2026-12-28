export default {
    id: 504, title: "504. Base 7 — Repeated division",
    subtitle: "Prepend remainders from division by seven in $O(d^2)$ time and $O(d)$ space for $d$ digits.",
    fields: [{key:"num",label:"Decimal integer",type:"number",placeholder:"100"}],
    presets: [{name:"Three digits",input:{num:100}},{name:"Negative multiple",input:{num:-7}},{name:"Zero",input:{num:0}}],
    randomInput() {return {num:(Math.random()<.5?-1:1)*(343+Math.floor(Math.random()*5000))};},
    code: `class Solution {
public:
    string convertToBase7(int num) {
        if (num == 0)
            return "0";

        bool negative = num < 0;

        if (negative)
            num *= -1;

        string digits = "";

        // Remainders arrive from least to most significant.
        while (num)
        {
            digits = to_string(num % 7) + digits;
            num /= 7;
        }

        if (negative)
            return "-" + digits;

        return digits;
    }
};`.split("\n"),
    trace({num}) {
        if(!Number.isInteger(num)||Math.abs(num)>1e7)throw Error("num must be an integer from -10000000 to 10000000.");
        const negative=num<0,steps=[],rows=[];
        let digits="";
        function show(title,note) {
            steps.push({title,note,vars:{num,negative,digits},views:[
                {type:"grid",label:"Division history",colHeaders:["Dividend","Quotient","Remainder"],rows:rows.slice()},
                {type:"array",label:"Base 7 digits",items:[...digits].map((value,i)=>({value,state:i?"found":"active"}))}
            ]});
        }
        if(num===0)digits="0";
        if(negative)num*=-1;
        while(num) {
            const digit=num%7;
            rows.push([num,Math.floor(num/7),digit]);
            digits=digit+digits;
            show("Prepend "+digit,num+" = 7 * "+Math.floor(num/7)+" + "+digit+". Keep the quotient for the next division.");
            num=Math.floor(num/7);
        }
        const result=(negative?"-":"")+digits;
        show("Return "+result,negative?"Restore the minus sign.":digits==="0"?"Zero is represented directly.":"The quotient reached zero.");
        steps.at(-1).result=result;
        return steps;
    }
};
