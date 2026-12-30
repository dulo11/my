// Original layered character art. Only validated game enums enter this renderer.
let serial=0;
export function spiritArt(frame,{kind,look,route,stage,sleep,walk,outfit,rare}){
 const id='ys'+(++serial), awake=stage>=4, long=look==='feminine', fox=kind==='fox', dragon=kind==='dragon';
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 300 270');svg.setAttribute('aria-hidden','true');
 svg.style.cssText='display:block;width:100%;height:100%;overflow:visible;pointer-events:none';
 frame.classList.add('yun-portrait');
 const gold='#ffda87',ink='#372643',milk='#fff9ef',gem={guardian:'#ffae79',wanderer:'#63ebe0',dreamer:'#f4a6ee'}[route];
 const fill=k=>'url(#'+id+k+')',hair=fill('hair'),silk=fill('silk'),fur=fill('fur'),iris=fill('iris');
 const path=(d,f,s='none',w=1)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
 const oval=(x,y,a,b,f)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'"/>';
 const group=(art,tr='',cls='')=>'<g transform="'+tr+'" class="'+cls+'">'+art+'</g>';
 const pair=art=>art+group(art,'translate(300 0) scale(-1 1)');
 const star=(x,y,r,c)=>group(path('M0 -1 Q.1 -.12 .72 0 Q.1 .1 0 1 Q-.1 .1 -.72 0 Q-.1 -.12 0 -1',c),'translate('+x+' '+y+') scale('+r+')');
 const grad=(key,...colors)=>'<linearGradient id="'+id+key+'" x2="0" y2="1">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
 const defs='<defs>'+grad('hair','var(--hair-light)','var(--hair)','var(--hair-dark)')+grad('fur',milk,'var(--hair-light)','var(--hair)','var(--hair-dark)')+grad('silk','var(--cloth)','var(--hair-dark)',ink)+grad('iris',ink,'var(--eye)',gem)+'</defs>';
 let back='',body='',head='',front='';
 if(awake){
  back+='<circle cx="150" cy="119" r="97" fill="none" stroke="#ffdf9366" stroke-width="1.4"/><circle cx="150" cy="119" r="92" fill="none" stroke="#fff2c8aa" stroke-dasharray="1 7" stroke-width="2"/>';
  for(let i=0;i<12;i++)back+=group(star(150,22,i%3?4:9,gold),'rotate('+30*i+' 150 119)');
 }
 if(fox||kind==='cat'||kind==='dog'){
  const n=fox?(awake?9:3):1;
  for(let i=0;i<n;i++){
   const angle=n===1?64:(i-(n-1)/2)*(awake?25:55);
   const plume=kind==='cat'?path('M149 201 C244 250 275 116 232 129 C210 135 232 165 239 148 C243 194 197 214 149 190Z',hair,ink):
    path('M150 204 C95 163 124 125 143 101 Q163 76 150 54 C209 95 164 141 183 150 L174 148 Q180 179 150 204Z',fur,'var(--hair-dark)',1.6)+path('M150 54 Q184 79 174 118 L164 102 L160 119 L151 105 L134 119 Q164 80 150 54',milk)+path('M139 135 Q123 163 149 190 Q133 161 139 135','#ffffff44');
   back+=group('<g class="ys-tail" style="animation-delay:-'+(i*.57)+'s">'+plume+'</g>',kind==='cat'?'':'rotate('+angle+' 150 200)');
  }
 }else if(dragon||kind==='penguin'){
  back+=pair(group(path(dragon?'M131 186 Q85 87 30 86 Q58 121 41 155 Q72 147 70 183 Q96 174 112 203Z':'M135 179 Q89 135 45 135 Q50 152 77 160 L50 159 Q60 182 91 182 L70 188 Q97 202 125 194Z',fur,'var(--hair-dark)',2)+path('M120 184 Q80 136 55 125 M105 172 L77 166','none',gold,2),'','ys-wing'));
 }else back+=pair(group(path('M139 156 Q56 91 49 137 Q44 173 108 167 L55 213 L82 207 L89 224 L141 169Z',hair,gold,2),'','ys-wing'));
 if(long)back+=pair(group(path('M149 71 Q88 57 92 126 C95 176 34 169 69 216 Q59 193 91 201 Q121 216 150 182Z',hair,'var(--hair-dark)')+path('M103 135 Q96 192 64 182 Q98 201 103 135','#ffffff44'),'','ys-lock'));
 body+=pair(group(path('M127 191 L148 191 L144 235 Q145 246 125 243 Q119 239 131 231Z','#fff0e8',ink,1.5)+path('M129 215 L146 215 L144 235 Q145 246 125 243 Q119 239 131 231Z',silk,ink)+path('M129 218 L145 218 M125 241 L142 241','none',gold,2)+star(136,228,5,gem),'',walk?'ys-step':''));
 body+=pair(group(path('M127 136 Q108 140 90 169 L80 198 Q98 209 119 196 L139 150Z',silk,ink,1.6)+path('M123 140 L107 200 L80 198 Q105 180 104 157Z','var(--trim)')+path('M84 189 Q95 198 115 192','none',gold,2)+star(99,180,7,gold)+path('M84 199 Q79 208 89 209 Q95 209 96 202Z','#ffdecf',ink),'','ys-arm'));
 body+=path(long?'M127 134 L173 134 L168 166 Q173 179 194 201 Q150 222 106 201 Q127 176 132 166Z':'M127 134 L173 134 L169 170 L181 204 L155 212 L150 193 L145 212 L119 204 L131 170Z',silk,ink,1.8);
 body+=pair(path('M125 139 L145 162 L136 165 L115 199 L131 198 L150 164Z','var(--trim)')+path('M131 174 L125 195 L143 203','none',gold,1.7)+star(133,188,5,gem));
 body+=path('M128 137 L150 158 L172 137Z',milk,gold,2)+path('M128 159 H172 V169 H128Z',gem,ink)+path('M150 153 L161 164 L150 175 L139 164Z',gold,ink)+star(150,164,8,'var(--cloth)');
 if(outfit==='scarf')body+=path('M121 132 Q146 149 179 132 L177 145 L192 179 L174 175 L165 148 Q130 151 121 143Z','#e95b75',ink);
 let ear={
 fox:'M102 86 Q75 58 83 13 Q121 30 135 63Z',cat:'M93 87 L94 25 Q121 34 138 61Z',dog:'M112 53 C63 36 52 133 77 135 Q96 136 112 53',rabbit:'M108 68 C53 -6 100 -27 127 61Z',dragon:'M110 68 Q78 53 85 19 L99 38 L101 20 Q111 48 132 52Z',penguin:'M113 64 Q72 68 84 111 L113 107Z'
 }[kind];
 head+=pair(group(path(ear,dragon?gold:hair,ink,1.8)+(['fox','cat','rabbit'].includes(kind)?path(kind==='rabbit'?'M112 55 Q78 4 96 16 L121 55Z':fox?'M105 71 Q87 51 89 26 L123 62Z':'M101 69 L100 35 L126 62Z','#ffb7bc'):'')+star(104,52,6,milk),'','ys-ear'));
 head+=path('M94 103 C77 33 138 27 151 32 C209 27 221 88 198 124 L183 138 L114 136Z',hair,ink,2);
 head+=path('M101 87 Q98 135 150 141 Q202 135 199 87 Q151 33 101 87Z','#ffebdd',ink,1.6);
 head+=pair(oval(113,115,10,4,'#ffb2ae')+path('M108 116 l3 -4 m2 4 l3 -4','none','#ed8488'));
 const eye=oval(128,102,13,15,milk)+oval(129,102,10.8,14,iris)+oval(129,99,6.6,9,ink)+oval(124,96,4,4,'white')+oval(134,104,2,2,'white')+star(129,111,3,milk)+path('M114 103 Q113 94 107 90 L114 91 L111 85 L119 90 Q131 82 141 96 Q124 85 114 103Z',ink);
 head+=pair(sleep?path('M116 102 Q128 111 140 102','none',ink,3):group(eye,'','ys-eye'));
 head+=path('M144 121 Q150 126 156 121','none','#a14e60',1.8);
 head+=pair(group(path(long?'M104 66 C80 90 106 131 86 152 Q118 145 108 101 L116 74Z':'M99 62 Q84 85 106 126 L116 71Z',hair,ink,1.4)+path('M101 87 Q96 107 104 122','none','var(--hair-light)',2),'','ys-lock'));
 if(!long||kind==='dragon'||kind==='cat')head+=path('M94 89 Q91 32 144 33 L138 24 L162 32 Q212 33 206 94 L189 76 L193 88 Q174 79 170 61 Q151 88 129 89 L142 72 Q119 88 111 84 L116 77Z',hair,ink,1.6);
 else head+=path('M94 88 Q91 28 152 32 Q206 30 206 91 Q177 85 160 60 Q162 76 176 84 Q152 84 142 65 Q144 80 129 87 L132 74 Q118 86 94 88Z',hair,ink,1.6);
 head+=path('M99 69 Q110 38 151 39 Q128 40 118 61 L118 54Z M166 43 Q192 50 198 70 L187 61 L189 67Z','#ffffff60');
 head+=star(150,83,5,gold);
 const ornament=Array.from({length:5},(_,i)=>group(oval(0,-6,4,7,i%2?milk:gem),'rotate('+i*72+')')).join('')+oval(0,0,4,4,gold);
 if(kind==='dragon'||kind==='cat')head+=group(star(0,0,14,gold)+star(0,0,8,gem),'translate(104 79)');
 head+=group(ornament+path('M0 10 V32 M6 8 V24','none',gold,1.6)+star(0,34,6,gold)+star(6,26,4,gem),'translate(197 80)');
 if(awake||rare)head+=group(path('M117 39 Q150 27 183 39 Q150 20 117 39',gold)+star(150,30,10,gold),'','ys-halo');
 if(outfit==='crown'||kind==='penguin')head+=path('M131 38 L125 18 L140 27 L150 10 L160 27 L175 18 L169 38Z',gold,ink)+star(150,27,7,gem);
 if(outfit==='bow')head+=path('M111 62 Q79 37 87 76 L111 65 Q134 85 133 48Z','#ff719b',ink)+oval(111,63,6,6,gold);
 if(awake||rare||outfit==='snow')for(let i=0;i<10;i++)front+='<g class="ys-glint" style="animation-delay:-'+i*.41+'s">'+star(i%2?224+i*5:68-i*6,58+i*18,i%3?5:9,outfit==='snow'?milk:i%2?gold:gem)+'</g>';
 if(frame.dataset.dress==='true'){
  const stone={fox:'#ff7286',rabbit:'#67e8ab',dog:'#6998ff',cat:'#d6a4ff',penguin:'#9bfaff',dragon:'#ffc148'}[kind];
  body+=pair(path('M149 153 L116 137 L98 152 L119 149 L127 188 L147 171Z',stone,gold,2))+star(150,154,12,gold)+star(150,154,7,stone);
  head+=pair(path('M147 48 L115 23 L118 43 L131 56Z',stone,gold,2))+star(150,45,9,gold);
 }
 if(stage===6)back+=pair(path('M135 156 Q28 71 28 106 Q35 160 108 187 L68 186 Q97 211 138 195Z','#99f6ff99',gold,2));
 svg.innerHTML=defs+group(oval(150,248,57,7,'#30234232')+group(back+body+group(head,'','ys-head')+front,'','ys-float'),'translate(9 12) scale(.94)','ys-main');
 frame.append(svg);

}
