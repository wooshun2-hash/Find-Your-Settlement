// QR Model 2 version 5-L, byte mode, mask 0, one Reed-Solomon block.
export function roomQR(value){
 const data=new TextEncoder().encode(value);
 if(data.length>106)return null;
 const bits=[];
 const append=(n,len)=>{for(let i=len-1;i>=0;i--)bits.push((n>>>i)&1)};
 append(4,4);append(data.length,8);for(const b of data)append(b,8);
 append(0,Math.min(4,864-bits.length));while(bits.length%8)bits.push(0);
 const bytes=[];for(let i=0;i<bits.length;i+=8)bytes.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));
 for(let i=0;bytes.length<108;i++)bytes.push(i%2?0x11:0xec);
 const mul=(a,b)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((b>>>i)&1)*a}return z};
 const divisor=Array(26).fill(0);divisor[25]=1;let root=1;
 for(let i=0;i<26;i++){for(let j=0;j<26;j++){divisor[j]=mul(divisor[j],root);if(j<25)divisor[j]^=divisor[j+1]}root=mul(root,2)}
 const ecc=Array(26).fill(0);for(const b of bytes){const factor=b^ecc.shift();ecc.push(0);for(let j=0;j<26;j++)ecc[j]^=mul(divisor[j],factor)}
 const codewords=[...bytes,...ecc],size=37;
 const modules=Array.from({length:size},()=>Array(size).fill(false));
 const fixed=Array.from({length:size},()=>Array(size).fill(false));
 function set(x,y,dark){if(x>=0&&x<size&&y>=0&&y<size){modules[y][x]=Boolean(dark);fixed[y][x]=true}}
 for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
  const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);
 }
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(30+dx,30+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const format=0x77c4,bit=i=>(format>>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));
 for(let i=9;i<15;i++)set(14-i,8,bit(i));
 for(let i=0;i<8;i++)set(size-1-i,8,bit(i));
 for(let i=8;i<15;i++)set(8,size-15+i,bit(i));
 set(8,size-8,true);
 let index=0;
 for(let right=size-1;right>=1;right-=2){
  if(right===6)right=5;
  for(let vert=0;vert<size;vert++){
   const y=((right+1)&2)===0?size-1-vert:vert;
   for(let j=0;j<2;j++){const x=right-j;if(fixed[y][x])continue;
    const b=index<codewords.length*8?((codewords[index>>>3]>>>(7-(index&7)))&1):0;
    modules[y][x]=Boolean(b^((x+y)%2===0?1:0));index++;
   }
  }
 }
 return modules;
}
export function roomQRPath(value){
 const matrix=roomQR(value);if(!matrix)return null;
 return matrix.flatMap((row,y)=>row.flatMap((dark,x)=>dark?['M'+x+' '+y+'h1v1h-1z']:[])).join('');
}
