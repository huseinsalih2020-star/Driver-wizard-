const RAW=[];
const KEY='custody-app-v1',EX=['جاز','كسارة','إكرامية / ميزان','صيانة / كاوتش','مصاريف طريق','أخرى'];
const CL=i=>i==='رمل'?'عميل الرمل (توريد رمل)':'عميل السن ('+i+')';
const mk=(d,i,n,dr,c,t,u,p,cl)=>[d,cl||CL(i),i==='رمل'?'رمل':'سن',i,n,dr,c,t,u,p];
function ens(s){const u=a=>[...new Set(a)];s.inp=s.inp||{};s.adv=s.adv||{};const m=s.m=s.m||{};m.dr=m.dr||u(s.ship.map(r=>r[5])).sort((a,b)=>a.localeCompare(b,'ar'));m.car=m.car||u(s.ship.map(r=>r[6])).sort();m.cl=m.cl||u(s.ship.map(r=>r[1]));m.ex=m.ex||EX.slice();s.led=s.led||[];s.pay=s.pay||[];return s}
const fresh=()=>ens({ship:RAW.map(r=>mk(...r)),inp:{},adv:{}});
let st=fresh(),tab='dash',qd='',F={s:'',t:'',d:'',pg:1,sort:'serial',dir:-1},DF={f:'',e:''},DS={sort:'t',dir:-1},DQ='',SEL=new Set(),lastSync=null,ADD={},XT=null,XA=null;
const PAGE_SIZE=50,METHODS=['نقدي','تحويل بنكي','إنستاباي / محفظة','شيك'];
let PAY={},PF='',HV=false;
const save=()=>{};
const $=s=>document.querySelector(s),n0=x=>Math.round(x).toLocaleString('en-US'),n1=x=>(+x).toLocaleString('en-US',{maximumFractionDigits:1}),M=x=>n0(x)+' ج.م',M2=x=>(+x).toLocaleString('en-US',{maximumFractionDigits:2})+' ج.م',pl=c=>`<bdi>${c}</bdi>`,H=a=>a.map(h=>`<th>${h}`).join(''),o=x=>`<option>${x}`,sd=d=>d?d.slice(8)+'/'+d.slice(5,7):'',today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)},back=(end,g)=>g&&end?new Date(+new Date(end)-(g-1)*864e5).toISOString().slice(0,10):'',ar=(a,b)=>a.localeCompare(b,'ar');
const NM=v=>String(v).toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);
const q=r=>r[7]*r[8],cost=r=>q(r)*r[9];
const KC=(a,s)=>a.map(([x,y])=>`<div class="k"><span>${x}</span><b${s?' class="sm"':''}>${y}</b></div>`).join('');
function toast(m){const t=$('#ts');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,2600)}
/* أي < > " قادمة من قاعدة البيانات تُستبدل قبل العرض حتى لا تتحول إلى كود، ويُعاد الأصل عند الحفظ */
const ORIG=new Map(),S=v=>{if(typeof v!=='string'||!/[&<>"'`]/.test(v))return v;const s=v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/`/g,'&#96;');ORIG.set(s,v);return s},O=v=>ORIG.has(v)?ORIG.get(v):v,OR=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,O(v)]));
function setLoading(b){const login=$('#lg');$('#ld').hidden=!b||!!(login&&!login.hidden)}
try{const t=localStorage.getItem('custody-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}
$('#th').onclick=()=>{const r=document.documentElement,dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches,t=dark?'light':'dark';r.dataset.theme=t;try{localStorage.setItem('custody-theme',t)}catch(e){}};
$('#pr').onclick=()=>window.print();
window.addEventListener('afterprint',()=>{document.body.classList.remove('pc');$('#prt').innerHTML=''});
/* ===== تصدير Excel (xlsx) بدون مكتبات خارجية ===== */
const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0});
function zip(files){const enc=new TextEncoder(),out=[],dir=[],d=new Date,time=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,date=(d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate();
 const le=(...a)=>{const b=[];for(let i=0;i<a.length;i+=2)for(let j=0;j<a[i];j++)b.push(a[i+1]>>>8*j&255);return new Uint8Array(b)};
 let off=0;
 for(const[name,text]of files){const n=enc.encode(name),data=enc.encode(text);let c=-1;for(const x of data)c=CRC[(c^x)&255]^(c>>>8);c=(c^-1)>>>0;
  const h=le(4,0x04034b50,2,20,2,0x800,2,0,2,time,2,date,4,c,4,data.length,4,data.length,2,n.length,2,0);
  out.push(h,n,data);
  dir.push(le(4,0x02014b50,2,20,2,20,2,0x800,2,0,2,time,2,date,4,c,4,data.length,4,data.length,2,n.length,2,0,2,0,2,0,2,0,4,0,4,off),n);
  off+=h.length+n.length+data.length}
 const size=dir.reduce((s,x)=>s+x.length,0);
 return new Blob([...out,...dir,le(4,0x06054b50,2,0,2,0,2,files.length,2,files.length,4,size,4,off,2,0)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const XE=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),
colN=i=>i<26?String.fromCharCode(65+i):colN(Math.floor(i/26)-1)+String.fromCharCode(65+i%26),r3=v=>Math.round(v*1000)/1000;
/* أنواع الأعمدة: t نص · n رقم · i رقم بلا فواصل · d تاريخ */
function cell(ref,v,t,style){
 if(v===''||v==null)return'';
 if(t==='d'){const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(v);return m?`<c r="${ref}" s="4"><v>${(Date.UTC(m[1],m[2]-1,m[3])-Date.UTC(1899,11,30))/864e5}</v></c>`:''}
 if(typeof v==='number'){if(!isFinite(v))return'';v=r3(v);return `<c r="${ref}" s="${t==='i'?0:Number.isInteger(v)?2:3}"><v>${v}</v></c>`}
 return `<c r="${ref}" t="inlineStr" s="${style||0}"><is><t xml:space="preserve">${XE(O(v))}</t></is></c>`}
function sheetXml(s){const n=s.rows.length,last=colN(s.cols.length-1);
 const width=(c,i)=>Math.min(50,Math.max(10,...[c[0],...s.rows.slice(0,300).map(r=>r[i])].map(v=>String(v??'').length+3)));
 let rows=`<row r="1">${s.cols.map((c,i)=>cell(colN(i)+1,c[0],'t',1)).join('')}</row>`+s.rows.map((r,k)=>`<row r="${k+2}">${r.map((v,i)=>cell(colN(i)+(k+2),v,s.cols[i][1])).join('')}</row>`).join('');
 if(s.sum&&n)rows+=`<row r="${n+2}">${s.cols.map((c,i)=>{const L=colN(i);if(!s.sum.includes(i))return i?'':cell('A'+(n+2),'الإجمالي','t',7);const v=r3(s.rows.reduce((a,r)=>a+(+r[i]||0),0));return `<c r="${L}${n+2}" s="${Number.isInteger(v)?5:6}"><f>SUM(${L}2:${L}${n+1})</f><v>${v}</v></c>`}).join('')}</row>`;
 return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${s.cols.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${width(c,i)}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData><autoFilter ref="A1:${last}${n+1}"/><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`}
const XSTYLE=(()=>{const xf=(num,font,fill=0,text)=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"${text?' applyAlignment="1"><alignment horizontal="right" readingOrder="2"/></xf>':'/>'}`,f=b=>`<font>${b}<sz val="11"/><name val="Arial"/></font>`;
 /* 0 عادي · 1 عنوان · 2 صحيح · 3 كسري · 4 تاريخ · 5 إجمالي صحيح · 6 إجمالي كسري · 7 إجمالي نص */
 return `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2">${f('')}${f('<b/>')}</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9ECEC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${xf(0,0,0,1)}${xf(0,1,2,1)}${xf(3,0)}${xf(4,0)}${xf(164,0)}${xf(3,1)}${xf(4,1)}${xf(0,1,0,1)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`})();
function xlsx(file,sheets){
 const NS='http://schemas.openxmlformats.org/',HEAD='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',CT='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const names=sheets.map(s=>s.name.replace(/[\\\/?*\[\]:]/g,' ').slice(0,31)),rel=(i,type,to)=>`<Relationship Id="rId${i}" Type="${NS}officeDocument/2006/relationships/${type}" Target="${to}"/>`,rels=x=>`<Relationships xmlns="${NS}package/2006/relationships">${x}</Relationships>`;
 const files=[
  ['[Content_Types].xml',`<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${CT}worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',rels(rel(1,'officeDocument','xl/workbook.xml'))],
  ['xl/workbook.xml',`<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${names.map((n,i)=>`<sheet name="${XE(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><definedNames>${sheets.map((s,i)=>`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${XE(`'${names[i].replace(/'/g,"''")}'!$A$1:$${colN(s.cols.length-1)}$${s.rows.length+1}`)}</definedName>`).join('')}</definedNames></workbook>`],
  ['xl/_rels/workbook.xml.rels',rels(sheets.map((s,i)=>rel(i+1,'worksheet',`worksheets/sheet${i+1}.xml`)).join('')+rel(sheets.length+1,'styles','styles.xml'))],
  ['xl/styles.xml',XSTYLE],
  ...sheets.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,sheetXml(s)])].map(([n,x])=>[n,HEAD+x]);
 const a=document.createElement('a');a.href=URL.createObjectURL(zip(files));a.download=file.replace(/[\\\/:*?"<>|]/g,' ')+'.xlsx';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('تم تنزيل ملف Excel')}
/* محتوى كل ورقة */
const XS={
 sh:list=>({name:'الشحنات',cols:[['رقم','i'],['التاريخ','d'],['العميل','t'],['الصنف','t'],['السيارة','t'],['السائق','t'],['النقلات','n'],['التكعيب م³','n'],['إجمالي م³','n'],['سعر المتر','n'],['التكلفة','n']],rows:list.map(r=>[r[4],r[0],r[1],r[3],r[6],r[5],r[7],r[8],q(r),r[9],cost(r)]),sum:[6,8,10]}),
 lg:list=>({name:'العهد والمصروفات',cols:[['التاريخ','d'],['النوع','t'],['السائق','t'],['عهدة','n'],['مصروف','n'],['البند','t'],['مصدر العهدة','t'],['اسم الجهة','t'],['تُخصم من','t'],['ملاحظة','t'],['السيارة','t']],rows:[...list].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0).map(r=>{const c=r.k==='c';return[r.d,c?'عهدة':'مصروف',r.dr,c?r.a:'',c?'':r.a,r.c||'',c?SN[r.s]:'',r.n||'',!c?'':r.g==='s'?'حساب الجهة':r.g==='ow'?'صاحب العمل':r.gn,r.t,r.v||'']}),sum:[3,4]}),
 op:()=>({name:'أرصدة افتتاحية',cols:[['السائق','t'],['عهدة مباشرة','n'],['من عميل الرمل','n'],['من عميل السن','n'],['من عملاء آخرين','n'],...st.m.ex.map(e=>['مصروف '+O(e),'n'])],rows:Object.entries(st.inp).map(([n,x])=>[n,+x.d||0,+x.a||0,+x.b||0,+x.o||0,...st.m.ex.map((_,i)=>+(x.e||[])[i]||0)])}),
 dr:list=>({name:'السواقين',cols:[['السائق','t'],['السيارات','t'],['النقلات','n'],['قيمة الشحنات','n'],['العهدة','n'],['المصروف','n'],['المتبقي','n'],['تجاوز العهدة','n'],['الحالة','t']],rows:list.map(g=>{const f=fin(g.n);return[g.n,[...g.cars].map(O).join('، '),g.t,g.c,f.cu,f.e,f.rem,f.ov,stat(f)[0]]}),sum:[2,3,4,5,6,7]}),
 car:()=>({name:'السيارات',cols:[['السيارة','t'],['السائقون','t'],['أيام التشغيل','n'],['حمولات رمل','n'],['حمولات سن','n'],['الأمتار م³','n'],['قيمة الشحنات','n']],rows:grp(6).map(g=>[g.n,[...g.drv].map(O).join('، '),g.days.size,g.sa,g.sn,g.q,g.c]),sum:[3,4,5,6]}),
 cl:()=>({name:'العملاء',cols:[['العميل','t'],['النقلات','n'],['الأمتار م³','n'],['المستحق','n'],['دفعات بدون تاريخ','n'],['استلمها السواقين','n'],['تحصيلات مباشرة','n'],['صافي المستحق','n'],['رصيد له','n'],['نسبة السداد %','n'],['الحالة','t']],rows:grp(1).map(g=>{const b=bal(g);return[g.n,g.t,g.q,g.c,b.old,b.via,b.paid,b.due,b.credit,b.pct,b.status[0]]}),sum:[1,2,3,4,5,6,7,8]}),
 pay:list=>({name:'التحصيلات',cols:[['التاريخ','d'],['العميل','t'],['المبلغ','n'],['طريقة الدفع','t'],['ملاحظة','t']],rows:[...list].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id-b.id).map(r=>[r.d,r.client,r.a,r.method,r.note]),sum:[2]}),
 ex:()=>({name:'بنود المصروف',cols:[['البند','t']],rows:st.m.ex.map(x=>[x])})};
const XB=(k,l='تصدير Excel')=>`<button class="b s no-print" data-exp="${k}">${l}</button>`;
function confirmBox(msg,onOk,okLabel='تأكيد الحذف'){const cf=$('#cf');
 cf.innerHTML=`<div class="dl"><h2>تأكيد الإجراء</h2><p>${msg}</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="b s" id="cfNo">إلغاء</button><button class="b r" id="cfOk">${okLabel}</button></div></div>`;
 cf.showModal();$('#cfNo').onclick=()=>cf.close();$('#cfOk').onclick=()=>{cf.close();onOk()}}
function grp(k,rows){const m={},G=n=>m[n]||(m[n]={n,t:0,q:0,c:0,sa:0,sn:0,days:new Set,cars:new Set,drv:new Set});(st.m[{5:'dr',6:'car',1:'cl'}[k]]||[]).forEach(n=>G(n));(rows||st.ship).filter(r=>!r[11]).forEach(r=>{const g=G(r[k]);g.t+=r[7];g.q+=q(r);g.c+=cost(r);r[2]==='رمل'?g.sa+=r[7]:g.sn+=r[7];g.days.add(r[0]);g.cars.add(r[6]);g.drv.add(r[5])});return Object.values(m).sort((a,b)=>b.t-a.t||ar(a.n,b.n))}
function fin(n){const x=st.inp[n]||{},w=f=>st.led.reduce((s,r)=>s+(f(r)?+r.a||0:0),0),e=(x.e||[]).reduce((a,b)=>a+(+b||0),0)+w(r=>r.k==='x'&&r.dr===n),cu=(+x.d||0)+(+x.a||0)+(+x.b||0)+(+x.o||0)+w(r=>r.k==='c'&&r.dr===n)-w(r=>r.k==='c'&&r.g==='s'&&r.s==='dr'&&r.n===n),dd=Math.max(0,Math.min(e,cu));return{cu,e,dd,rem:cu-dd,ov:Math.max(0,e-cu),p:cu?dd/cu:0}}
const stat=f=>!f.cu&&!f.e?['بدون حركة','n']:f.ov>0?['تجاوز العهدة','r']:f.p>=.8?['قارب النفاد','a']:['سليمة','g'];
const chip=f=>{const[s,c]=stat(f);return `<span class="chip ${c}">${s}</span>`};
const bad=()=>st.m.dr.map(n=>({n,f:fin(n)})).filter(x=>x.f.ov>0||x.f.p>=.8).sort((a,b)=>b.f.ov-a.f.ov||b.f.p-a.f.p);
function updateAlerts(){const c=bad().length,el=$('#alN');el.textContent=c;el.hidden=!c}
$('#al').onclick=()=>{const B=bad(),d=$('#dg');d.dataset.n='';
 d.innerHTML=`<div class="dl"><div class="row" style="justify-content:space-between"><h1>تنبيهات العهد (${B.length})</h1><button class="b s" data-x>إغلاق</button></div>`+(B.length?`<div class="tw" style="margin-top:12px"><table><thead><tr>${H(['السائق','العهدة','المصروف','المتبقي','الحالة',''])}</tr></thead><tbody>${B.map(x=>`<tr><td><b>${x.n}</b><td>${M(x.f.cu)}<td>${M(x.f.e)}<td>${M(x.f.rem)}<td>${chip(x.f)}<td><button class="b s" data-trk="dr:${x.n}">تتبع</button></tr>`).join('')}</tbody></table></div>`:'<p class="sub" style="margin-top:12px">لا توجد تنبيهات حالية.</p>')+'</div>';d.showModal()};
function cert(n){const f=fin(n),x=st.inp[n]||{},L=st.led.filter(r=>r.dr===n),ex={};
 st.m.ex.forEach((c,i)=>{const v=(+(x.e||[])[i]||0)+L.filter(r=>r.k==='x'&&r.c===c).reduce((s,r)=>s+r.a,0);if(v)ex[c]=v});
 const row=(a,b)=>`<tr><td>${a}<td>${M(b)}</tr>`;
 $('#prt').innerHTML=`<div class="cert"><h1>إقرار تصفية عهدة</h1><div class="meta"><span>السائق: <b>${n}</b></span><span>التاريخ: ${today()}</span></div>
<table><tbody>${row('إجمالي العهدة',f.cu)}${Object.entries(ex).map(([c,v])=>row('مصروف: '+c,v)).join('')}${row('إجمالي المصروف',f.e)}${row('المتبقي من العهدة',f.rem)}${f.ov?row('تجاوز العهدة',f.ov):''}</tbody></table>
<p>أقر أنا السائق المذكور أعلاه بصحة البيانات الموضحة في هذا الإقرار.</p><div class="sigs"><div>توقيع السائق<br><br>..............................</div><div>توقيع المسؤول<br><br>..............................</div></div></div>`;
 document.body.classList.add('pc');window.print()}
function qc(){const g=grp(5).find(x=>x.n===qd),f=fin(qd);if(!g)return'';return KC([['السيارات',[...g.cars].map(pl).join('، ')],['الحمولات',g.t],['قيمة الشحنات',M(g.c)],['العهدة',M(f.cu)],['المصروف',M(f.e)],['المتبقي',M(f.rem)],['الحالة',chip(f)]],1)}
const pm=k=>{const[y,n]=k.split('-').map(Number);return n>1?y+'-'+String(n-1).padStart(2,'0'):(y-1)+'-12'};
function monthly(T){const m={},G=k=>m[k]||(m[k]={n:0,q:0,c:0,p:0});
 T.forEach(r=>{const g=G(r[0].slice(0,7));g.n+=r[7];g.q+=q(r);g.c+=cost(r)});
 st.pay.forEach(r=>{if(r.d&&(!DF.f||r.d>=DF.f)&&(!DF.e||r.d<=DF.e))G(r.d.slice(0,7)).p+=+r.a||0});
 const ks=Object.keys(m).sort().reverse();if(!ks.length)return'';
 const ch=(a,b)=>b?`<span class="chip ${a>=b?'g':'r'}"><bdi>${a>=b?'+':''}${Math.round((a-b)/b*100)}%</bdi></span>`:'—';
 return `<div class="card"><h2>الملخص الشهري</h2><div class="tw"><table><thead><tr>${H(['الشهر','الحمولات','م³','قيمة الشحنات','التغير عن الشهر السابق','التحصيلات المباشرة'])}</tr></thead><tbody>${ks.map((k,i)=>`<tr><td><bdi>${k}</bdi><td>${n0(m[k].n)}<td>${n1(m[k].q)}<td>${M(m[k].c)}<td>${ch(m[k].c,m[pm(k)]&&m[pm(k)].c)}<td>${M(m[k].p)}`).join('')}</tbody></table></div><p class="sub">الشهر الحالي قد يكون غير مكتمل.</p></div>`}
function dash(){
 const T=st.ship.filter(r=>(!DF.f||r[0]>=DF.f)&&(!DF.e||r[0]<=DF.e)),on=DF.f||DF.e,D=grp(5,T).filter(g=>!on||g.t),sf=f=>st.m.dr.reduce((a,n)=>a+fin(n)[f],0),cu=sf('cu'),dd=sf('dd'),ov=sf('ov');
 if(!D.some(g=>g.n===qd))qd=D.length?D[0].n:'';
 const K=[['الحمولات',n0(T.reduce((a,r)=>a+r[7],0))],['الأمتار م³',n0(T.reduce((a,r)=>a+q(r),0))],['قيمة الشحنات',M(T.reduce((a,r)=>a+cost(r),0))],['المستحق على العملاء',M(grp(1).reduce((s,g)=>s+bal(g).due,0))],['إجمالي العهد',M(cu)],['الخصم من العهد',M(dd)],['صافي المتبقي',M(cu-dd)],['السواقين',D.length],['السيارات',grp(6,T).filter(g=>!on||g.t).length]];
 const days={};T.forEach(r=>{const d=days[r[0]]||(days[r[0]]={sa:0,sn:0,c:0});r[2]==='رمل'?d.sa+=r[7]:d.sn+=r[7];d.c+=cost(r)});
 const ks=Object.keys(days).sort(),mx=Math.max(1,...ks.map(k=>days[k].sa+days[k].sn));
 const cols=ks.map(k=>{const d=days[k],t=d.sa+d.sn;return `<div class="col" title="${M(d.c)}"><span>${t}</span><div style="height:${t/mx*68}%"><i class="sd" style="height:${d.sa/t*100}%"></i><i class="st" style="flex:1"></i></div><span>${sd(k)}</span></div>`}).join('');
 const top=D.slice(0,8);
 return `<div class="card no-print" style="margin:0 0 12px"><div class="row"><label>من تاريخ<input type="date" id="dff" value="${DF.f}"></label><label>إلى تاريخ<input type="date" id="dfe" value="${DF.e}"></label><button class="b s" data-dfr="7">آخر 7 أيام</button><button class="b s" data-dfr="30">آخر 30 يوم</button><button class="b s" data-dfr="0">كل الفترة</button>${XB('all','تصدير كل البيانات Excel')}</div>${on?'<p class="sub">الفلتر يخص الشحنات فقط؛ أرقام العهد ومستحقات العملاء إجمالية لكل الفترة.</p>':''}</div><div class="grid">${KC(K)}</div>${cu||ov?'':'<div class="card note">لم تُسجَّل عهد أو مصروفات بعد. افتح سائقًا من تبويب السواقين وأدخل العهدة وبنود المصروف لتظهر الأرصدة هنا.</div>'}
<div class="card"><div class="row" style="justify-content:space-between"><h2>حمولات كل يوم (${ks.length} يوم)</h2><div><span class="chip" style="background:var(--sand);color:var(--bg)">رمل</span> <span class="chip" style="background:var(--stone);color:var(--bg)">سن</span></div></div><div class="cols">${cols||'<p class="sub">لا توجد شحنات في هذه الفترة</p>'}</div></div>
${monthly(T)}
<div class="two"><div class="card"><h2>الاستعلام الفوري عن سائق</h2><div class="row"><select id="qd">${D.map(g=>`<option${g.n===qd?' selected':''}>${g.n}`).join('')}</select><button class="b" data-open>فتح صفحة السائق</button><button class="b s" data-trkq>مركز التتبع</button></div><div class="grid" id="qr" style="margin-top:12px">${qc()}</div></div>
<div class="card"><h2>أعلى السواقين في الحمولات</h2>${top.map(g=>`<div class="rk"><span>${g.n}</span><div class="bar"><i style="width:${g.t/(top[0].t||1)*100}%"></i></div><b>${g.t}</b></div>`).join('')}</div></div>`}
function dlist(s){const k=DS.sort,d=DS.dir,v=x=>k==='n'?x.g.n:['cu','e','rem','p'].includes(k)?x.f[k]:x.g[k];
 return grp(5).filter(g=>(g.n+' '+[...g.cars].join(' ')).includes(s)).map(g=>({g,f:fin(g.n)})).sort((a,b)=>k==='n'?d*ar(v(a),v(b)):d*(v(a)-v(b)))}
function drows(s){return dlist(s).map(({g,f})=>`<tr class="c" data-d="${g.n}"><td><b>${g.n}</b><td>${[...g.cars].map(pl).join('، ')}<td>${g.t}<td>${M(g.c)}<td>${M(f.cu)}<td>${M(f.e)}<td>${M(f.rem)}<td><div class="bar"><i style="width:${Math.min(1,f.p)*100}%"></i></div><td>${chip(f)}</tr>`).join('')}
const TH=(a,cur,dir,attr)=>a.map(([k,l])=>k?`<th class="sort" ${attr}="${k}">${l}${cur===k?(dir>0?' ▲':' ▼'):''}`:`<th>${l}`).join('');
const drv=()=>`<div class="card"><div class="row" style="justify-content:space-between"><label>بحث<input id="ds" placeholder="اسم السائق أو السيارة" value="${DQ}"></label>${XB('drv')}</div><p class="sub">اضغط على صف السائق لإدخال العهدة والمصروفات أو طباعة إقرار تصفية العهدة. اضغط على عنوان العمود للترتيب.</p><div class="tw"><table><thead><tr>${TH([['n','السائق'],['','السيارات'],['t','حمولات'],['c','قيمة الشحنات'],['cu','العهدة'],['e','المصروف'],['rem','المتبقي'],['p','الاستهلاك'],['','الحالة']],DS.sort,DS.dir,'data-dsort')}</tr></thead><tbody id="tb">${drows(DQ)}</tbody></table></div></div>`;
function filteredShips(){const k=F.sort,d=F.dir,i={date:0,client:1,serial:4,driver:5,car:6,trips:7,price:9}[k],v=r=>k==='cost'?cost(r):k==='q'?q(r):r[i];
 return st.ship.map((r,i)=>[r,i]).filter(([r])=>!r[11]&&(!F.t||r[2]===F.t)&&(!F.d||r[5]===F.d)&&(!F.f||r[0]>=F.f)&&(!F.e||r[0]<=F.e)&&(!F.s||NM(r.slice(0,10).join(' ')).includes(NM(F.s)))).sort(([a],[b])=>{const x=v(a),y=v(b);return d*(typeof x==='string'?ar(x,y):x-y)})}
function sfill(){const all=filteredShips(),pages=Math.max(1,Math.ceil(all.length/PAGE_SIZE));F.pg=Math.min(pages,Math.max(1,F.pg));
 const ids=new Set(st.ship.map(r=>r[10]));SEL.forEach(x=>ids.has(x)||SEL.delete(x));
 let L=0,Q=0,C=0;all.forEach(([r])=>{L+=r[7];Q+=q(r);C+=cost(r)});
 const page=all.slice((F.pg-1)*PAGE_SIZE,F.pg*PAGE_SIZE);
 $('#tb').innerHTML=page.map(([r,i])=>`<tr><td class="no-print"><input type="checkbox" data-sel="${r[10]}"${SEL.has(r[10])?' checked':''} aria-label="تحديد"><td>${r[4]}<td>${sd(r[0])}<td>${r[1]}<td>${pl(r[6])}<td>${r[5]}<td>${r[7]}<td>${n1(q(r))}<td>${r[9]}<td>${M(cost(r))}<td class="no-print"><button class="b s" data-ed="${i}">تعديل</button> <button class="b s" data-del="${i}">حذف</button></tr>`).join('')||'<tr><td colspan="11" class="sub">لا توجد شحنات مطابقة</td></tr>';
 $('#sa').checked=page.length>0&&page.every(([r])=>SEL.has(r[10]));
 $('#sx').textContent=`${all.length} شحنة · ${L} حمولة · ${n1(Q)} م³ · ${M(C)}${SEL.size?' · محدد: '+SEL.size:''}`;
 $('#bk').hidden=!SEL.size;
 $('#pgn').innerHTML=`<button class="b s" data-pg="${F.pg-1}"${F.pg<=1?' disabled':''}>السابق</button><span>صفحة ${F.pg} من ${pages}</span><button class="b s" data-pg="${F.pg+1}"${F.pg>=pages?' disabled':''}>التالي</button>`}
function shp(){const dr=grp(5).map(g=>g.n).sort(ar),cs=grp(6).map(g=>g.n).sort(),last=st.ship.reduce((m,r)=>r[0]>m?r[0]:m,'');
const opts=(a,c)=>a.map(x=>`<option${x===c?' selected':''}>${x}`).join('');
return `<details class="card" id="ad"${ADD.open?' open':''}><summary><b>إضافة شحنة جديدة</b></summary><div class="row" style="margin-top:12px"><label>التاريخ<input type="date" id="a0" value="${ADD.a0||last}"></label><label>الصنف<select id="a1">${opts(['رمل','سن1','سن2'],ADD.a1)}</select></label><label>العميل<select id="a7">${opts(st.m.cl,ADD.a7||dc(ADD.a1||'رمل'))}</select></label><label>السائق<select id="a2">${opts(dr,ADD.a2)}</select></label><label>السيارة<select id="a3">${opts(cs,ADD.a3)}</select></label><label>عدد النقلات<input type="number" id="a4" value="${ADD.a4||1}" min="1"></label><label>التكعيب م³<input type="number" id="a5" value="${ADD.a5||65}" step="any"></label><label>سعر المتر<input type="number" id="a6" step="any" value="${ADD.a6||''}"></label><button class="b" data-add>إضافة</button></div><p class="sub" id="ph"></p></details>
<div class="card"><div class="row"><label>بحث<input id="fs" placeholder="سائق أو سيارة أو عميل" value="${F.s.replace(/"/g,'&quot;')}"></label><label>من تاريخ<input type="date" id="ff" value="${F.f||''}"></label><label>إلى تاريخ<input type="date" id="fe" value="${F.e||''}"></label><label>النوع<select id="ft"><option value="">الكل<option${F.t==='رمل'?' selected':''}>رمل<option${F.t==='سن'?' selected':''}>سن</select></label><label>السائق<select id="fd"><option value="">الكل${dr.map(x=>`<option${F.d===x?' selected':''}>${x}`).join('')}</select></label><button class="b s no-print" data-clear>مسح الفلاتر</button></div><div class="row no-print" style="margin-top:10px">${XB('shp')}<button class="b r" id="bk" data-bulk hidden>حذف المحدد</button></div><p class="sub" id="sx"></p><div class="tw"><table><thead><tr><th class="no-print"><input type="checkbox" id="sa" data-selall aria-label="تحديد كل الصفحة">${TH([['serial','رقم'],['date','التاريخ'],['client','العميل'],['car','السيارة'],['driver','السائق'],['trips','حمولات'],['q','م³'],['price','سعر المتر'],['cost','التكلفة']],F.sort,F.dir,'data-ssort')}<th class="no-print"></tr></thead><tbody id="tb"></tbody></table></div><div class="pgn" id="pgn"></div></div>`}
function clrows(){const ro=CU&&CU.role==='viewer'?' disabled':'';return grp(1).map(g=>{const b=bal(g);return `<tr><td><b>${g.n}</b><div class="sub mo">${b.credit?'له '+M(b.credit):'صافي المستحق: '+M(b.due)}</div><div class="acts no-print"><button class="b s" data-pay="${g.n}">تحصيل</button>${g.c||b.total?`<button class="b s" data-stm="${g.n}" title="كشف حساب">كشف</button>`:''}<button class="b s" data-trk="cl:${g.n}">تتبع</button></div><td>${g.t}<td>${n1(g.q)}<td>${M(g.c)}<td><input type="number" min="0" step="any" data-adv="${g.n}" value="${b.old||''}" placeholder="0" style="width:110px"${ro}><td>${M(b.via+b.paid)}${b.via?`<div class="sub">منها ${M(b.via)} استلمها السواقين</div>`:''}<td>${M(b.due)}${b.credit?`<div class="sub">له ${M(b.credit)}</div>`:''}<td>${b.pct}%<td><span class="chip ${b.status[1]}">${b.status[0]}</span></tr>`}).join('')}
const veh=()=>`<div class="card"><div class="row" style="justify-content:space-between"><h2>السيارات</h2>${XB('veh')}</div><div class="tw"><table><thead><tr>${H(['السيارة','السائقون','أيام التشغيل','حمولات رمل','حمولات سن','الأمتار م³','قيمة الشحنات'])}</tr></thead><tbody>${grp(6).map(g=>`<tr><td><b>${pl(g.n)}</b> <button class="b s" data-trk="car:${g.n}">تتبع</button><td>${[...g.drv].join('، ')}<td>${g.days.size}<td>${g.sa}<td>${g.sn}<td>${n1(g.q)}<td>${M(g.c)}</tr>`).join('')}</tbody></table></div></div>
<div class="card"><div class="row" style="justify-content:space-between"><h2>العملاء والمستحقات</h2>${XB('cl')}</div><div class="tw"><table><thead><tr>${H(['العميل','حمولات','الأمتار م³','المستحق','دفعات بدون تاريخ','تحصيلات','صافي المستحق','نسبة السداد','الحالة'])}</tr></thead><tbody id="cl">${clrows()}</tbody></table></div><p class="sub no-print">«دفعات بدون تاريخ» للمبالغ القديمة فقط. سجّل أي مبلغ جديد من زر «تحصيل» ليظهر بتاريخه، ولا تكتبه في المكانين.</p></div>${payBox()}`;
function payBox(){if(PF&&!st.m.cl.includes(PF))PF='';const cl=sel=>st.m.cl.map(x=>`<option value="${x}"${x===sel?' selected':''}>${x}`).join('');
 return `<details class="card" id="pd"${PAY.open?' open':''}><summary><b>تسجيل تحصيل من عميل</b></summary><div class="row" style="margin-top:12px"><label>التاريخ<input type="date" id="p0"></label><label>العميل<select id="p1">${cl()}</select></label><label>المبلغ<input type="number" id="p2" min="0" step="any" inputmode="decimal"></label><label>طريقة الدفع<select id="p3">${METHODS.map(o).join('')}</select></label><label>ملاحظة<input id="p4" dir="auto"></label><button class="b" data-payadd>تسجيل التحصيل</button></div><p><b id="pbal"></b></p><p class="sub">سجّل هنا ما يصلك من العميل مباشرة. المبلغ الذي يسلّمه العميل للسائق يُسجَّل في «العهد والمصروفات» فقط حتى لا يُحسب مرتين.</p></details>
<div class="card"><div class="row" style="justify-content:space-between"><h2>التحصيلات</h2>${XB('pay')}</div><div class="row" style="margin-bottom:8px"><label>العميل<select id="pf"><option value="">كل العملاء${cl(PF)}</select></label></div><p class="sub" id="px"></p><div class="tw"><table><thead><tr>${H(['التاريخ','العميل','المبلغ','طريقة الدفع','ملاحظة',''])}</tr></thead><tbody id="pb"></tbody></table></div></div>`}
function payHint(){const s=$('#p1');if(!s)return;const c=s.value,g=grp(1).find(x=>x.n===c),out=$('#pbal');if(!g)return out.textContent='';const b=bal(g);
 out.textContent=b.due?`المستحق على ${O(c)} الآن: ${M2(b.due)}`:b.credit?`${O(c)} له رصيد: ${M2(b.credit)}`:`لا توجد مستحقات على ${O(c)}`}
function pinit(){$('#p0').value=PAY.p0||today();if(st.m.cl.includes(PAY.p1))$('#p1').value=PAY.p1;$('#p2').value=PAY.p2||'';if(PAY.p3)$('#p3').value=PAY.p3;$('#p4').value=PAY.p4||'';payHint()}
const payList=()=>st.pay.filter(r=>!PF||r.client===PF).sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:b.id-a.id);
function pfill(){const L=payList();$('#px').textContent=L.length?`عدد التحصيلات: ${L.length} · الإجمالي ${M2(L.reduce((s,r)=>s+r.a,0))}`:'';
 $('#pb').innerHTML=L.map(r=>`<tr><td>${sd(r.d)}/${r.d.slice(2,4)}<td>${r.client}<td>${M2(r.a)}<td>${r.method}<td>${r.note}<td><button class="b s" data-paydel="${r.id}">حذف</button></tr>`).join('')||'<tr><td colspan="6" class="sub">لا توجد تحصيلات مسجلة</td></tr>'}
const sm=n=>{const f=fin(n);return KC([['إجمالي العهدة',M(f.cu)],['إجمالي المصروف',M(f.e)],['الخصم من العهدة',M(f.dd)],['المتبقي من العهدة',M(f.rem)],['الاستهلاك',Math.round(f.p*100)+'%'],['الحالة',chip(f)+(f.ov?` <span class="sub">تجاوز ${M(f.ov)}</span>`:'')]],1)};
function dlg(n){const g=grp(5).find(x=>x.n===n),x=st.inp[n]||{},f=(k,l,i)=>`<label>${l}<input type="number" min="0" step="any" inputmode="decimal" data-k="${k}"${i>=0?` data-i="${i}"`:''} value="${(i>=0?(x.e||[])[i]:x[k])||''}" placeholder="0"></label>`,days={};
 st.ship.filter(r=>r[5]===n).forEach(r=>{const d=days[r[0]]||(days[r[0]]={c:new Set,t:0,k:0});d.c.add(r[6]);d.t+=r[7];d.k+=cost(r)});
 return `<div class="dl"><div class="row" style="justify-content:space-between;align-items:start"><div><h1>${n}</h1><div class="sub">${g?[...g.cars].map(pl).join('، ')+' · '+g.t+' حمولة · '+M(g.c)+' تكلفة شحنات':''}</div></div><div><button class="b" data-trk="dr:${n}">مركز التتبع</button> <button class="b s" data-cert>طباعة إقرار التصفية</button> <button class="b s" data-x>إغلاق</button></div></div>
<h2 style="margin-top:14px">العهدة (أرصدة افتتاحية)</h2><p class="sub">الحركات المسجّلة بتاريخ في تبويب العهد والمصروفات تُضاف إليها تلقائيًا.</p><div class="row">${f('d','عهدة مباشرة',-1)}${f('a','من عميل الرمل',-1)}${f('b','من عميل السن',-1)}${f('o','من عملاء آخرين',-1)}</div>
<h2 style="margin-top:14px">بنود المصروف</h2><div class="row">${st.m.ex.map((l,i)=>f('e',l,i)).join('')}</div>
<div class="grid" id="sm" style="margin:14px 0">${sm(n)}</div><h2>التسلسل اليومي</h2><div class="tw"><table><thead><tr>${H(['التاريخ','السيارات','حمولات','قيمة الشحنات'])}</tr></thead><tbody>${Object.keys(days).sort().map(k=>`<tr><td>${sd(k)}<td>${[...days[k].c].map(pl).join('، ')}<td>${days[k].t}<td>${M(days[k].k)}</tr>`).join('')}</tbody></table></div></div>`}
const AM={dr:['السواقين','اسم سائق جديد'],car:['السيارات','رقم سيارة جديدة'],cl:['العملاء','اسم عميل جديد'],ex:['بنود المصروف','اسم بند جديد']},CI={dr:5,car:6,cl:1};
let AS='dr';
const dc=i=>{const l=[...st.ship].reverse().find(r=>r[3]===i);return l?l[1]:st.m.cl[0]},cln=s=>s.replace(/[<>"&]/g,'').trim();
function mlist(k){const L=st.m[k],un='استخدام',u=i=>(k==='ex'?Object.values(st.inp).filter(x=>x.e&&+x.e[i]).length:st.ship.filter(r=>r[CI[k]]===L[i]).length)+lu(k,L[i]).length;
 return `<div class="card"><h2>${AM[k][0]} (${L.length})</h2><div class="row" style="margin-bottom:12px"><label>${AM[k][1]}<input id="nm" dir="auto"></label><button class="b" data-am>إضافة</button></div><div class="tw"><table><thead><tr>${H(['الاسم','الاستخدام',''])}</tr></thead><tbody>${L.map((n,i)=>`<tr><td><input data-rn="${i}" dir="auto" value="${n}" style="width:260px"><td><span class="chip n">${u(i)} ${un}</span><td><button class="b s" data-dl="${i}">حذف</button></tr>`).join('')}</tbody></table></div></div>`}
const adm=()=>`<div class="seg">${Object.keys(AM).concat('sh',CU&&CU.role==='owner'?'us':[]).map(k=>`<button class="b s${AS===k?' on':''}" data-as="${k}">${k==='sh'?'الحمولات':k==='us'?'المستخدمون':AM[k][0]}</button>`).join('')}</div>`+(AS==='sh'?shp():AS==='us'?usersView():mlist(AS));
function ren(i,nv){const k=AS,L=st.m[k],old=L[i],mv=o=>{if(o[old]!==undefined){o[nv]=o[old];delete o[old]}};nv=cln(nv);
 if(!nv||nv===old)return render();
 if(L.includes(nv)){toast('الاسم موجود بالفعل');return render()}
 L[i]=nv;if(CI[k])st.ship.forEach(r=>{if(r[CI[k]]===old)r[CI[k]]=nv});
 st.led.forEach(r=>{if(k==='dr'){if(r.dr===old)r.dr=nv;if(r.s==='dr'&&r.n===old)r.n=nv}if(k==='cl'&&r.s==='cl'&&r.n===old)r.n=nv;if(k==='ex'&&r.c===old)r.c=nv});
 if(k==='dr'){mv(st.inp);F.d=''}if(k==='cl')mv(st.adv);
 save();render();toast('تم حفظ الاسم الجديد في كل الشحنات والحسابات')}
function delM(i){const k=AS,L=st.m[k],n=L[i];
 if(CI[k]&&st.ship.some(r=>r[CI[k]]===n)||lu(k,n)){toast('لا يمكن الحذف: الاسم مستخدم في شحنات أو حركات. عدّل تلك الشحنات أو احذفها أولًا');return render()}
 L.splice(i,1);if(k==='dr'){delete st.inp[n];F.d=''}if(k==='cl')delete st.adv[n];
 if(k==='ex')Object.values(st.inp).forEach(x=>x.e&&x.e.splice(i,1));
 save();render();toast('تم الحذف')}
function addM(){const L=st.m[AS],n=cln($('#nm').value);
 if(!n)return toast('اكتب الاسم أولًا');
 if(L.includes(n))return toast('الاسم موجود بالفعل');
 L.push(n);save();render();toast('تمت الإضافة')}
function editS(i){const r=st.ship[i],s=(id,l,a,c)=>`<label>${l}<select id="${id}">${a.map(x=>`<option${x===c?' selected':''}>${x}`).join('')}</select></label>`,n=(id,l,v)=>`<label>${l}<input type="number" id="${id}" value="${v}" step="any"></label>`;
 dg.dataset.n='';dg.innerHTML=`<div class="dl"><div class="row" style="justify-content:space-between;align-items:start"><h1>تعديل الشحنة رقم ${r[4]}</h1><button class="b s" data-x>إلغاء</button></div><div class="row" style="margin:14px 0"><label>التاريخ<input type="date" id="e0" value="${r[0]}"></label>${s('e1','الصنف',['رمل','سن1','سن2'],r[3])}${s('e7','العميل',st.m.cl,r[1])}${s('e2','السائق',st.m.dr,r[5])}${s('e3','السيارة',st.m.car,r[6])}${n('e4','عدد النقلات',r[7])}${n('e5','التكعيب م³',r[8])}${n('e6','سعر المتر',r[9])}</div><button class="b" data-sv="${i}">حفظ التعديل</button></div>`;dg.showModal()}
function saveS(i){const g=k=>$('#e'+k).value;
 if(!validDate(g(0))||!positiveFinite(g(4))||!positiveFinite(g(5)))return toast('أدخل تاريخًا صحيحًا ونقلات وتكعيبًا أكبر من صفر');
 const r=st.ship[i],it=g(1);r.splice(0,10,g(0),g(7),it==='رمل'?'رمل':'سن',it,r[4],g(2),g(3),+g(4),+g(5),+g(6)||0);save();dg.close();toast('تم حفظ التعديل')}
let TK={k:'dr',n:'',f:'',e:'',t:''};
const TX={dr:[5,'السائق',[['العميل',1],['السيارة',6]]],cl:[1,'العميل',[['السائق',5],['السيارة',6]]],car:[6,'السيارة',[['السائق',5],['العميل',1]]]},TL={dr:'السواقين',cl:'العملاء',car:'السيارات'};
function goT(s){const i=s.indexOf(':');TK={k:s.slice(0,i),n:s.slice(i+1),f:'',e:'',t:''};tab='trk';if(dg.open)dg.close();else render();scrollTo(0,0)}
function trk(){const x=TX[TK.k],G=grp(x[0]);if(!G.some(g=>g.n===TK.n))TK.n=G.length?G[0].n:'';
 return `<div class="seg">${Object.keys(TX).map(k=>`<button class="b s${TK.k===k?' on':''}" data-tk="${k}">${TL[k]}</button>`).join('')}</div>
<div class="card"><div class="row"><label>${x[1]}<select id="tn">${G.map(g=>`<option${g.n===TK.n?' selected':''}>${g.n}`).join('')}</select></label><label>من<input type="date" id="tf" value="${TK.f}"></label><label>إلى<input type="date" id="te" value="${TK.e}"></label><label>الصنف<select id="tt"><option value="">الكل<option${TK.t==='رمل'?' selected':''}>رمل<option${TK.t==='سن'?' selected':''}>سن</select></label><button class="b s" data-rg="7">آخر 7 أيام</button><button class="b s" data-rg="0">كل الفترة</button></div></div><div id="tr"></div>`}
function tfill(){const x=TX[TK.k],n=TK.n,ds=st.ship.map(r=>r[0]).sort(),end=ds[ds.length-1]||'',
 A=st.ship.map((r,i)=>[r,i]).filter(([r])=>r[x[0]]===n),
 L=A.filter(([r])=>(!TK.f||r[0]>=TK.f)&&(!TK.e||r[0]<=TK.e)&&(!TK.t||r[2]===TK.t)).sort((a,b)=>a[0][0]<b[0][0]?-1:a[0][0]>b[0][0]?1:a[0][4]-b[0][4]),
 R=L.map(a=>a[0]),sm2=f=>R.reduce((s,r)=>s+f(r),0),T=sm2(r=>r[7]),Q=sm2(q),C=sm2(cost),
 last=A.reduce((m,[r])=>r[0]>m?r[0]:m,''),gap=last?Math.round((new Date(end)-new Date(last))/864e5):0,
 [sl,sc]=!last?['لا توجد حركات','n']:gap<=2?['نشط','g']:gap<=5?['قليل الحركة','a']:['متوقف','r'],dy={};
 R.forEach(r=>{const d=dy[r[0]]||(dy[r[0]]=[0,0,0]);r[2]==='رمل'?d[0]+=r[7]:d[1]+=r[7];d[2]+=cost(r)});
 const ks=Object.keys(dy).sort(),nd=ks.length,mx=Math.max(1,...ks.map(k=>dy[k][0]+dy[k][1])),
 cols=ks.map(k=>{const d=dy[k],t=d[0]+d[1];return `<div class="col" title="${M(d[2])}"><span>${t}</span><div style="height:${t/mx*68}%"><i class="sd" style="height:${d[0]/t*100}%"></i><i class="st" style="flex:1"></i></div><span>${sd(k)}</span></div>`}).join(''),
 by=i=>{const m={};R.forEach(r=>{const g=m[r[i]]||(m[r[i]]={n:r[i],t:0,c:0});g.t+=r[7];g.c+=cost(r)});return Object.values(m).sort((a,b)=>b.t-a.t)},
 bk=([l,i])=>{const B=by(i),m=B.length?B[0].t:1;return `<div class="card"><h2>حسب ${l}</h2>${B.map(g=>`<div class="rk" title="${M(g.c)}"><span>${g.n}</span><div class="bar"><i style="width:${g.t/m*100}%"></i></div><b>${g.t}</b></div>`).join('')||'<p class="sub">لا توجد حركات</p>'}</div>`};
 let X=[],cum=0;const ME=st.led.filter(r=>TK.k==='dr'?r.dr===n||r.k==='c'&&r.s==='dr'&&r.n===n:TK.k==='cl'&&r.s==='cl'&&r.n===n).concat(TK.k==='cl'?st.pay.filter(r=>r.client===n).map(r=>({d:r.d,a:r.a,t:r.note,pm:r.method||'—'})):[]).filter(r=>(!TK.f||r.d>=TK.f)&&(!TK.e||r.d<=TK.e)).sort((a,b)=>a.d<b.d?-1:1),lt=r=>r.pm?['تحصيل مباشر','g',r.pm]:TK.k==='cl'?[r.g==='s'?'دفعة عن حسابه':'عهدة على حساب آخر',r.g==='s'?'g':'n','إلى '+r.dr+(r.g==='ow'?' · على صاحب العمل':r.g==='ot'?' · على '+r.gn:'')]:r.k==='x'?['مصروف','a',r.c]:r.dr===n?['عهدة مستلمة','g',dsc(r)]:['تسليم عهدة','n','إلى '+r.dr+(r.g==='s'?' · خُصمت من رصيده':'')];
 if(TK.k==='dr'){const f=fin(n);X=[['العهدة',M(f.cu)],['المصروف',M(f.e)],['المتبقي',M(f.rem)],['حالة العهدة',chip(f)]]}
 if(TK.k==='cl'){const b=bal({n,c:A.reduce((s,[r])=>s+cost(r),0)});X=[['إجمالي المدفوع',M(b.total)],[b.credit?'رصيد له':'صافي المستحق',M(b.credit||b.due)],['نسبة السداد',b.pct+'%']]}
 if(TK.k==='car')X=[['حمولات رمل',R.filter(r=>r[2]==='رمل').reduce((s,r)=>s+r[7],0)],['حمولات سن',R.filter(r=>r[2]!=='رمل').reduce((s,r)=>s+r[7],0)]];
 let run_=0;XT={log:{name:'الشحنات',cols:[['التاريخ','d'],['رقم','i'],[x[2][0][0],'t'],[x[2][1][0],'t'],['الصنف','t'],['النقلات','n'],['م³','n'],['سعر المتر','n'],['التكلفة','n'],['التراكمي','n']],rows:R.map(r=>[r[0],r[4],r[x[2][0][1]],r[x[2][1][1]],r[3],r[7],q(r),r[9],cost(r),run_+=cost(r)]),sum:[5,6,8]},
  mv:{name:TK.k==='cl'?'حركات السداد':'حركات العهدة',cols:[['التاريخ','d'],['النوع','t'],['التفاصيل','t'],['المبلغ','n'],['ملاحظة','t']],rows:ME.map(r=>{const[a,,c]=lt(r);return[r.d,a,c,r.a,r.t]})}};
 const rows=L.map(([r,i])=>{cum+=cost(r);return `<tr><td>${sd(r[0])}<td>${r[4]}<td>${x[2].map(([l,j])=>j===6?pl(r[j]):r[j]).join('<td>')}<td>${r[3]}<td>${r[7]}<td>${n1(q(r))}<td>${r[9]}<td>${M(cost(r))}<td>${M(cum)}<td><button class="b s" data-ed="${i}">تعديل</button></tr>`}).join('');
 $('#tr').innerHTML=`<div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h1>${TK.k==='car'?pl(n):n}</h1><span class="chip ${sc}">${sl}</span>${last?`<span class="sub">آخر حركة ${sd(last)}${gap?' · قبل '+gap+' يوم من نهاية البيانات':''}</span>`:''}</div>
<div class="grid" style="margin-top:12px">${KC([['الحمولات',T],['الأمتار م³',n1(Q)],['قيمة الشحنات',M(C)],['أيام التشغيل',nd],['المتوسط يوميًا',nd?n1(T/nd):0]])}${KC(X,1)}</div>${TK.k==='car'?'':'<p class="sub">العهدة والدفعات إجمالية ولا تتأثر بفلتر التاريخ.</p>'}
<div class="card"><h2>حمولات كل يوم</h2><div class="cols">${cols||'<p class="sub">لا توجد حركات في هذه الفترة</p>'}</div></div>
<div class="two">${x[2].map(bk).join('')}</div>
<div class="card"><div class="row" style="justify-content:space-between"><h2>سجل الحركات (${L.length})</h2>${XB('tkl')}</div><div class="tw"><table><thead><tr>${H(['التاريخ','رقم',x[2][0][0],x[2][1][0],'الصنف','حمولات','م³','سعر المتر','التكلفة','التراكمي',''])}</tr></thead><tbody>${rows}</tbody><tfoot><tr style="font-weight:700"><td colspan="5">الإجمالي<td>${T}<td>${n1(Q)}<td><td>${M(C)}<td><td></tr></tfoot></table></div></div>${TK.k==='car'?'':`<div class="card"><div class="row" style="justify-content:space-between"><h2>${TK.k==='cl'?'حركات السداد':'حركات العهدة والمصروفات'} (${ME.length})</h2>${XB('tkm')}</div><div class="tw"><table><thead><tr>${H(['التاريخ','النوع','التفاصيل','المبلغ','ملاحظة'])}</tr></thead><tbody>${ME.map(r=>{const[a,b,c]=lt(r);return `<tr><td>${sd(r.d)}<td><span class="chip ${b}">${a}</span><td>${c}<td>${M(r.a)}<td>${r.t||''}</tr>`}).join('')||'<tr><td colspan="5" class="sub">لا توجد حركات</td></tr>'}</tbody></table></div></div>`}`}
let MV={t:'',d:''};
const SN={cl:'عميل',dr:'سائق',ow:'صاحب العمل',ot:'أخرى'},ac=r=>r.g==='s'?[r.s,r.n]:r.g==='ow'?['ow','']:['ot',r.gn],
dsc=r=>r.k==='x'?r.c:SN[r.s]+(r.n?': '+r.n:'')+(r.s==='cl'||r.s==='dr'?' · يُخصم من '+(r.g==='s'?'حسابه':r.g==='ow'?'صاحب العمل':'حساب '+r.gn):''),
adv=n=>(+st.adv[n]||0)+via(n)+paid(n),
lu=(k,nm)=>st.led.filter(r=>k==='dr'?r.dr===nm||r.s==='dr'&&r.n===nm:k==='cl'?r.s==='cl'&&r.n===nm:r.c===nm).concat(k==='cl'?st.pay.filter(r=>r.client===nm):[]);
/* رصيد العميل = المستحق − (دفعات بدون تاريخ + ما استلمه السواقين منه + التحصيلات المباشرة) */
function via(n){return st.led.reduce((s,r)=>s+(r.k==='c'&&r.g==='s'&&r.s==='cl'&&r.n===n?+r.a||0:0),0)}
function paid(n){return st.pay.reduce((s,r)=>s+(r.client===n?r.a:0),0)}
function bal(g){const old=+st.adv[g.n]||0,v=via(g.n),p=paid(g.n),total=old+v+p,rem=Math.round((g.c-total)*100)/100,due=Math.max(0,rem),credit=Math.max(0,-rem),
 pct=rem<=0?(g.c||total?100:0):Math.min(99,Math.round(total/g.c*100)),status=!g.c&&!total?['—','n']:rem<=0?['مسدد','g']:total>0?['سداد جزئي','a']:['غير مسدد','n'];
 return{old,via:v,paid:p,total,due,credit,pct,status}}
function mfs(){const c=$('#m1').value==='c',s=$('#m3').value,p=s==='cl'||s==='dr',L=s==='cl'?st.m.cl:st.m.dr.filter(x=>x!==$('#m2').value),sel=$('#m4'),cur=sel.value,V=(i,b)=>{$('#m'+i).parentNode.hidden=!b};
 if(p){sel.innerHTML=L.map(o).join('')+'<option value="__new">+ جديد</option>';if([...sel.options].some(x=>x.value===cur))sel.value=cur}
 V(3,c);V(4,c&&p);V(5,c&&(s==='ot'||p&&sel.value==='__new'));V(10,c&&p);V(11,c&&p&&$('#m10').value==='ot');V(6,!c);$('#m12')&&V(12,!c);V(9,!c&&$('#m6').value==='__new')}
const mvOk=r=>(!MV.t||r.k===MV.t)&&(!MV.d||r.dr===MV.d||r.k==='c'&&r.s==='dr'&&r.n===MV.d);
function mfill(){$('#lb').innerHTML=st.led.map((r,i)=>[r,i]).filter(([r])=>mvOk(r)).sort((a,b)=>a[0].d<b[0].d?1:-1).map(([r,i])=>`<tr><td>${sd(r.d)}<td><span class="chip ${r.k==='c'?'g':'a'}">${r.k==='c'?'عهدة':'مصروف'}</span><td>${r.dr}<td>${dsc(r)}<td>${M(r.a)}<td>${r.v?`<span class="chip n"><bdi>${r.v}</bdi></span> `:''}${r.t||''}<td><button class="b s" data-dm="${i}">حذف</button></tr>`).join('')||'<tr><td colspan="7" class="sub">لا توجد حركات</td></tr>'}
function addMv(){const g=i=>$('#m'+i).value.trim(),k=g(1),a=+g(7);
 if(!validDate(g(0))||!g(2)||!positiveFinite(a))return toast('أدخل تاريخًا صحيحًا وسائقًا ومبلغًا أكبر من صفر');
 const e={d:g(0),k,dr:g(2),a,t:cln(g(8))};
 if(k==='c'){const s=g(3),p=s==='cl'||s==='dr',n=cln(s==='ow'?'':p&&g(4)!=='__new'?g(4):g(5));
  if(s!=='ow'&&!n)return toast('اكتب اسم الجهة');
  if(s==='dr'&&n===e.dr)return toast('المصدر لا يمكن أن يكون نفس السائق');
  e.s=s;e.n=n;e.g=s==='ow'?'ow':s==='ot'?'ot':g(10);e.gn=e.g==='ot'?cln(s==='ot'?n:g(11)):'';
  if(e.g==='ot'&&!e.gn)return toast('اكتب اسم الحساب');
  if(s==='cl'&&!st.m.cl.includes(n))st.m.cl.push(n);if(s==='dr'&&!st.m.dr.includes(n))st.m.dr.push(n)}
 else{const c=cln(g(6)==='__new'?g(9):g(6));if(!c)return toast('اكتب اسم البند');if(!st.m.ex.includes(c))st.m.ex.push(c);e.c=c}
 st.led.push(e);save();render();toast('تم تسجيل الحركة')}
function mv(){const S=f=>M(st.led.reduce((s,r)=>s+(f(r)?+r.a||0:0),0)),dr=st.m.dr,AC={};
 st.led.filter(r=>r.k==='c').forEach(r=>{const[t,n]=ac(r),key=t+'|'+n,g=AC[key]||(AC[key]={t,n,c:0,a:0});g.c++;g.a+=+r.a||0});
 const NT={cl:'خُصمت من مستحقه',dr:'خُصمت من رصيد عهدته',ow:'على حساب صاحب العمل',ot:'على حساب جهة أخرى'};
 return `<div class="grid">${KC([['العهد المستلمة',S(r=>r.k==='c')],['المصروفات',S(r=>r.k==='x')],['على حساب العملاء',S(r=>r.g==='s'&&r.s==='cl')],['على حساب السواقين',S(r=>r.g==='s'&&r.s==='dr')],['على صاحب العمل',S(r=>r.g==='ow')],['على جهات أخرى',S(r=>r.g==='ot')]],1)}</div>
<details class="card" open><summary><b>تسجيل حركة جديدة</b></summary><div class="row" style="margin-top:12px"><label>النوع<select id="m1"><option value="c">عهدة مستلمة<option value="x">مصروف</select></label><label>التاريخ<input type="date" id="m0" value="${today()}"></label><label>السائق<select id="m2">${dr.map(o).join('')}</select></label><label>مصدر العهدة<select id="m3"><option value="cl">عميل<option value="dr">سائق<option value="ow">صاحب العمل<option value="ot">أخرى</select></label><label>الجهة<select id="m4"></select></label><label>اسم الجهة<input id="m5" dir="auto"></label><label>تُخصم من<select id="m10"><option value="s">حساب الجهة<option value="ow">صاحب العمل<option value="ot">حساب آخر</select></label><label>اسم الحساب الآخر<input id="m11" dir="auto"></label><label>البند<select id="m6">${st.m.ex.map(o).join('')}<option value="__new">+ بند جديد</option></select></label><label>اسم البند الجديد<input id="m9" dir="auto"></label>${HV?`<label>السيارة (اختياري)<select id="m12"><option value="">بدون${st.m.car.map(o).join('')}</select></label>`:''}<label>المبلغ<input type="number" id="m7" min="0" step="any" inputmode="decimal"></label><label>ملاحظة<input id="m8" dir="auto"></label><button class="b" data-mv>تسجيل</button></div><p class="sub">العهدة من عميل «تُخصم من حساب الجهة» تُخصم من مستحقه، ومن سائق تُخصم من رصيد عهدته. اختر صاحب العمل أو حسابًا آخر لتُسجَّل على حسابه دون المساس بحساب الجهة.</p></details>
<div class="card"><h2>حسابات الجهات</h2><div class="tw"><table><thead><tr>${H(['الحساب','الجهة','عدد العهد','الإجمالي','الأثر'])}</tr></thead><tbody>${Object.values(AC).sort((a,b)=>b.a-a.a).map(g=>`<tr><td>${SN[g.t]}<td>${g.n||'—'}<td>${g.c}<td>${M(g.a)}<td>${NT[g.t]}</tr>`).join('')||'<tr><td colspan="5" class="sub">لا توجد عهد مسجلة بعد</td></tr>'}</tbody></table></div></div>
<div class="card"><div class="row"><label>النوع<select id="gt"><option value="">الكل<option value="c"${MV.t==='c'?' selected':''}>عهد<option value="x"${MV.t==='x'?' selected':''}>مصروفات</select></label><label>السائق<select id="gd"><option value="">الكل${dr.map(x=>`<option${MV.d===x?' selected':''}>${x}`).join('')}</select></label>${XB('mv')}</div><div class="tw" style="margin-top:12px"><table><thead><tr>${H(['التاريخ','النوع','السائق','التفاصيل','المبلغ','ملاحظة',''])}</tr></thead><tbody id="lb"></tbody></table></div></div>`}
let AA={v:'tb',f:'',e:'',a:''};
const AV={tb:'ميزان المراجعة',sa:'كشف حساب',jr:'قيود اليومية',pl:'قائمة الدخل'},AY={K:'خزينة التحصيل: ',D:'عهدة السائق: ',C:'ذمم العميل: ',O:'جاري صاحب العمل',T:'حساب آخر: ',Q:'أرصدة افتتاحية',R:'إيراد شحنات ',X:'مصروف تشغيل النقل: '},GR={K:'أصول',D:'أصول',C:'أصول',O:'خصوم وحقوق ملكية',T:'خصوم وحقوق ملكية',Q:'خصوم وحقوق ملكية',R:'إيرادات',X:'مصروفات تشغيل النقل'},
an=k=>AY[k[0]]+k.slice(2),
cd=k=>{const t=k[0],n=k.slice(2),L={K:METHODS,D:st.m.dr,C:st.m.cl,X:st.m.ex,R:['رمل','سن'],T:[...new Set(st.led.map(r=>r.gn).filter(Boolean))]}[t];return {K:'13',D:'11',C:'12',O:'21',T:'22',Q:'31',R:'41',X:'51'}[t]+(L?String(L.indexOf(n)+1).padStart(2,'0'):'01')};
function jl(){const E=[],P=(d,m,l)=>E.push({d,m,l});
 st.ship.forEach(r=>P(r[0],`شحنة رقم ${r[4]} — ${r[5]} / ${r[6]}`,[['C:'+r[1],cost(r),0],['R:'+r[2],0,cost(r)]]));
 st.led.forEach(r=>{const a=+r.a||0;
  if(r.k==='x')return P(r.d,`مصروف ${r.c} — ${r.dr}${r.t?' — '+r.t:''}`,[['X:'+r.c,a,0],['D:'+r.dr,0,a]]);
  P(r.d,`عهدة ${r.dr} من ${SN[r.s]}${r.n?' '+r.n:''}${r.t?' — '+r.t:''}`,[['D:'+r.dr,a,0],[r.g==='s'?(r.s==='cl'?'C:':'D:')+r.n:r.g==='ow'?'O':'T:'+r.gn,0,a]])});
 st.pay.forEach(r=>P(r.d,`تحصيل من ${r.client}${r.method?' — '+r.method:''}${r.note?' — '+r.note:''}`,[['K:'+(r.method||METHODS[0]),r.a,0],['C:'+r.client,0,r.a]]));
 Object.entries(st.inp).forEach(([n,x])=>{const c=(+x.d||0)+(+x.a||0)+(+x.b||0)+(+x.o||0);
  if(c)P('','رصيد افتتاحي — عهدة '+n,[['D:'+n,c,0],['Q',0,c]]);
  (x.e||[]).forEach((v,i)=>{if(+v)P('',`مصروفات إجمالية — ${st.m.ex[i]||'بند'} — ${n}`,[['X:'+(st.m.ex[i]||'بند'),+v,0],['D:'+n,0,+v]])})});
 Object.entries(st.adv).forEach(([n,v])=>{if(+v)P('','دفعات بدون تاريخ — '+n,[['Q',+v,0],['C:'+n,0,+v]])});
 return E.map((e,i)=>({...e,i})).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.i-b.i).map((e,i)=>({...e,n:i+1}))}
function acc(){const J=jl(),ks=[...new Set(J.flatMap(e=>e.l.map(x=>x[0])))].sort((a,b)=>cd(a)<cd(b)?-1:1);if(!ks.includes(AA.a))AA.a=ks[0]||'';
 return `<div class="seg">${Object.keys(AV).map(k=>`<button class="b s${AA.v===k?' on':''}" data-av="${k}">${AV[k]}</button>`).join('')}</div>
<div class="card"><div class="row"><label>من<input type="date" id="af" value="${AA.f}"></label><label>إلى<input type="date" id="ae" value="${AA.e}"></label>${AA.v==='sa'?`<label>الحساب<select id="aa">${ks.map(k=>`<option value="${k}"${k===AA.a?' selected':''}>${cd(k)} — ${an(k)}</option>`).join('')}</select></label>`:''}<button class="b s" data-ar>كل الفترة</button>${XB('acc')}</div><p class="sub">القيود تُولَّد تلقائيًا من الشحنات والحركات والتحصيلات المسجلة، فلا تُعدَّل هنا بل من مصدرها. الأرصدة الافتتاحية والدفعات المُدخلة بلا تاريخ تُعرض كرصد سابق مستقل، ولا تدخل ضمن حركة الفترة أو قائمة الدخل.</p></div><div id="av"></div>`}
function afill(){const J=jl(),ok=d=>!!d&&(!AA.f||d>=AA.f)&&(!AA.e||d<=AA.e),Q2=J.filter(e=>ok(e.d)),T={},B={},mm=x=>x?M(x):'';
 Q2.forEach(e=>e.l.forEach(([k,d,c])=>{const t=T[k]||(T[k]={k,d:0,c:0});t.d+=d;t.c+=c}));
 J.filter(e=>!e.d||(AA.f&&e.d<AA.f)).forEach(e=>e.l.forEach(([k,d,c])=>{const t=B[k]||(B[k]={k,d:0,c:0});t.d+=d;t.c+=c}));
 const R=Object.values(T).sort((a,b)=>cd(a.k)<cd(b.k)?-1:1),CM={};
 Object.values(B).concat(Object.values(T)).forEach(t=>{const x=CM[t.k]||(CM[t.k]={k:t.k,d:0,c:0});x.d+=t.d;x.c+=t.c});
 const C=Object.values(CM).sort((a,b)=>cd(a.k)<cd(b.k)?-1:1),bl=t=>t.d-t.c,sg=(rows,g,s)=>rows.filter(t=>GR[t.k[0]]===g).reduce((a,t)=>a+s*bl(t),0),A=sg(C,'أصول',1),L=sg(C,'خصوم وحقوق ملكية',-1),Rv=sg(R,'إيرادات',-1),Ex=sg(R,'مصروفات تشغيل النقل',1),sum=(rows,f)=>rows.reduce((a,t)=>a+f(t),0);
 let h='';const per=AA.f||AA.e?` من ${AA.f||'البداية'} إلى ${AA.e||'النهاية'}`:'',XAS=(cols,rows,sum,extra='')=>({name:AV[AA.v],title:AV[AA.v]+extra+per,cols,rows,sum});
 if(AA.v==='tb')XA=XAS([['الرمز','t'],['الحساب','t'],['مدين الفترة','n'],['دائن الفترة','n'],['رصيد مدين حتى النهاية','n'],['رصيد دائن حتى النهاية','n']],C.map(t=>{const p=T[t.k]||{d:0,c:0};return[cd(t.k),an(t.k),p.d,p.c,Math.max(0,bl(t)),Math.max(0,-bl(t))]}),[2,3,4,5]);
 if(AA.v==='jr')XA=XAS([['قيد','i'],['التاريخ','d'],['البيان','t'],['الحساب','t'],['مدين','n'],['دائن','n']],Q2.flatMap(e=>e.l.map(y=>[e.n,e.d,e.m,an(y[0]),y[1]||'',y[2]||''])),[4,5]);
 if(AA.v==='pl'){const ln2=(g,s)=>R.filter(y=>GR[y.k[0]]===g).map(y=>[an(y.k),s*bl(y)]);XA=XAS([['البند','t'],['المبلغ','n']],[['الإيرادات',''],...ln2('إيرادات',-1),['إجمالي الإيرادات',Rv],['مصروفات تشغيل النقل',''],...ln2('مصروفات تشغيل النقل',1),['إجمالي مصروفات تشغيل النقل',Ex],['الربح بعد مصروفات التشغيل',Rv-Ex],['هامش الربح بعد مصروفات التشغيل %',Rv?Math.round((Rv-Ex)/Rv*100):0],['الفائض بعد مصروفات النقل المسجلة',Rv-Ex]])}
 if(AA.v==='tb')h=`<div class="grid">${KC([['إجمالي الأصول حتى نهاية الفترة',M(A)],['الخصوم وحقوق الملكية حتى نهاية الفترة',M(L)],['إيرادات الفترة',M(Rv)],['مصروفات تشغيل النقل خلال الفترة',M(Ex)],['الربح بعد مصروفات التشغيل للفترة',M(Rv-Ex)],['ميزان الأرصدة الختامية',Math.abs(sum(C,bl))<.01?'<span class="chip g">متوازن</span>':'<span class="chip r">غير متوازن</span>']],1)}</div><div class="card"><div class="tw"><table><thead><tr>${H(['الرمز','الحساب','مدين الفترة','دائن الفترة','رصيد مدين حتى النهاية','رصيد دائن حتى النهاية'])}</tr></thead><tbody>${C.map(t=>{const p=T[t.k]||{d:0,c:0};return`<tr><td>${cd(t.k)}<td>${an(t.k)}<td>${mm(p.d)}<td>${mm(p.c)}<td>${mm(Math.max(0,bl(t)))}<td>${mm(Math.max(0,-bl(t)))}</tr>`}).join('')}</tbody><tfoot><tr style="font-weight:700"><td colspan="2">الإجمالي<td>${M(sum(R,t=>t.d))}<td>${M(sum(R,t=>t.c))}<td>${M(sum(C,t=>Math.max(0,bl(t))))}<td>${M(sum(C,t=>Math.max(0,-bl(t))))}</tr></tfoot></table></div></div>`;
 if(AA.v==='sa'){const k=AA.a,ln=e=>e.l.filter(y=>y[0]===k),pre=J.filter(e=>!e.d||(AA.f&&e.d<AA.f)).reduce((s,e)=>s+ln(e).reduce((u,y)=>u+y[1]-y[2],0),0),bs=v=>M(Math.abs(v))+(v>=0?' مدين':' دائن');let run=pre,td=0,tc=0;
  const rows=Q2.filter(e=>ln(e).length).map(e=>{const x=ln(e).reduce((s,y)=>[s[0]+y[1],s[1]+y[2]],[0,0]);td+=x[0];tc+=x[1];run+=x[0]-x[1];return `<tr><td>${e.n}<td>${e.d?sd(e.d):''}<td>${e.m}<td>${mm(x[0])}<td>${mm(x[1])}<td>${bs(run)}</tr>`}).join('');
  let bal=pre;const side=v=>[Math.abs(v),v>=0?'مدين':'دائن'];
  XA=XAS([['قيد','i'],['التاريخ','d'],['البيان','t'],['مدين','n'],['دائن','n'],['الرصيد','n'],['طبيعة الرصيد','t']],[['','','رصيد سابق','','',...side(pre)],...Q2.filter(e=>ln(e).length).map(e=>{const y=ln(e).reduce((s,z)=>[s[0]+z[1],s[1]+z[2]],[0,0]);bal+=y[0]-y[1];return[e.n,e.d,e.m,y[0]||'',y[1]||'',...side(bal)]})],[3,4],k?' '+an(k):'');
  h=`<div class="card"><h2>${k?cd(k)+' — '+an(k):'اختر حسابًا'}</h2><div class="tw"><table><thead><tr>${H(['قيد','التاريخ','البيان','مدين','دائن','الرصيد'])}</tr></thead><tbody><tr><td><td><td>رصيد سابق<td><td><td>${bs(pre)}</tr>${rows}</tbody><tfoot><tr style="font-weight:700"><td colspan="3">الإجمالي<td>${M(td)}<td>${M(tc)}<td>${bs(run)}</tr></tfoot></table></div></div>`}
 if(AA.v==='jr')h=`<div class="card"><h2>قيود اليومية (${Q2.length})</h2><div class="tw"><table><thead><tr>${H(['قيد','التاريخ','البيان','الحساب','مدين','دائن'])}</tr></thead><tbody>${Q2.map(e=>e.l.map((x,i)=>`<tr><td>${i?'':e.n}<td>${i||!e.d?'':sd(e.d)}<td>${i?'':e.m}<td${x[2]?' style="padding-right:26px"':''}>${an(x[0])}<td>${mm(x[1])}<td>${mm(x[2])}</tr>`).join('')).join('')}</tbody></table></div></div>`;
 if(AA.v==='pl'){const sec=(g,t,s)=>`<tr style="font-weight:700"><td colspan="2">${t}</tr>`+R.filter(x=>GR[x.k[0]]===g).map(x=>`<tr><td>${an(x.k)}<td>${M(s*bl(x))}</tr>`).join(''),tot=(t,v)=>`<tr style="font-weight:700"><td>${t}<td>${M(v)}</tr>`;
  h=`<div class="card"><h2>قائمة الدخل التشغيلي</h2><p class="sub">يعرض هذا التقرير إيرادات الشحنات مطروحًا منها مصروفات تشغيل النقل المسجلة فقط؛ ولا يمثل صافي الربح النهائي قبل تسجيل بقية المصروفات والضرائب.</p><div class="tw"><table><tbody>${sec('إيرادات','الإيرادات',-1)}${tot('إجمالي الإيرادات',Rv)}${sec('مصروفات تشغيل النقل','مصروفات تشغيل النقل المسجلة',1)}${tot('إجمالي مصروفات تشغيل النقل',Ex)}${tot('الربح بعد مصروفات التشغيل',Rv-Ex)}<tr><td>هامش الربح بعد مصروفات التشغيل<td>${Rv?Math.round((Rv-Ex)/Rv*100):0}%</tr>${tot('الفائض بعد مصروفات النقل المسجلة',Rv-Ex)}</tbody></table></div></div>`}
 $('#av').innerHTML=h}
/* لا يتطلب التطبيق أي تغيير في قاعدة البيانات؛ تتبع مصروفات السيارة يظهر فقط إذا كان العمود الاختياري موجودًا مسبقًا. */
function vexp(){let el=$('#vx');if(TK.k!=='car'){el&&el.remove();return}
 if(!el){$('#v .card').insertAdjacentHTML('afterend','<div id="vx"></div>');el=$('#vx')}
 if(!HV)return el.innerHTML=`<div class="card note"><h2>تتبع مصروفات السيارات غير متاح حاليًا</h2><p>هذه الميزة تحتاج إلى حقل ربط إضافي غير موجود في بنية قاعدة البيانات الحالية. لم يتم إجراء أي تغيير على قاعدة البيانات، ويمكنك الاستمرار في استخدام باقي وظائف التطبيق بشكل طبيعي.</p></div>`;
 const n=TK.n,ok=d=>(!TK.f||d>=TK.f)&&(!TK.e||d<=TK.e),E=st.led.filter(r=>r.k==='x'&&ok(r.d)),X=E.filter(r=>r.v===n).sort((a,b)=>a.d<b.d?1:-1),R=st.ship.filter(r=>r[6]===n&&ok(r[0])),
  sum=X.reduce((t,r)=>t+r.a,0),rev=R.reduce((t,r)=>t+cost(r),0),trips=R.reduce((t,r)=>t+r[7],0),none=E.filter(r=>!r.v).length,by={};
 X.forEach(r=>by[r.c]=(by[r.c]||0)+r.a);const top=Object.entries(by).sort((a,b)=>b[1]-a[1]);
 el.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><h2>مصروفات السيارة <bdi>${n}</bdi></h2><button class="b s" id="vxe">تصدير Excel</button></div><div class="grid">${KC([['إجمالي المصروفات',M(sum)],['قيمة حمولاتها',M(rev)],['الفرق',M(rev-sum)],['المصروف لكل حمولة',trips?M(sum/trips):'—']],1)}</div>${top.map(([c,a])=>`<div class="rk" style="grid-template-columns:110px 1fr auto"><span>${c}</span><div class="bar"><i style="width:${a/top[0][1]*100}%"></i></div><b>${M(a)}</b></div>`).join('')}${X.length?`<div class="tw"><table><thead><tr>${H(['التاريخ','السائق','البند','المبلغ','ملاحظة'])}</tr></thead><tbody>${X.map(r=>`<tr><td><bdi>${r.d}</bdi><td>${r.dr}<td>${r.c}<td>${M(r.a)}<td>${r.t}`).join('')}</tbody></table></div>`:'<p class="sub">لا توجد مصروفات مربوطة بهذه السيارة في الفترة.</p>'}<p class="sub">يُطبَّق فلتر التاريخ فقط.${none?` يوجد ${none} مصروف في الفترة غير مربوط بأي سيارة.`:''}</p></div>`;
 $('#vxe').onclick=()=>xlsx('مصروفات سيارة '+n+' '+today(),[{name:'مصروفات السيارة',cols:[['التاريخ','d'],['السائق','t'],['البند','t'],['المبلغ','n'],['ملاحظة','t']],rows:X.map(r=>[r.d,r.dr,r.c,r.a,r.t]),sum:[3]}])}
const tfill0=tfill;tfill=()=>{tfill0();vexp()};
function aging(){const now=Date.parse(today()),T=[0,0,0,0];
 const R=grp(1).map(g=>{const due=bal(g).due;if(!(due>0))return 0;let left=g.c-due;const a=[0,0,0,0];
  st.ship.filter(r=>r[1]===g.n).sort((x,y)=>x[0]<y[0]?-1:1).forEach(r=>{const c=cost(r),used=Math.min(c,left);left-=used;a[Math.min(3,Math.max(0,Math.ceil((now-Date.parse(r[0]))/864e5/30)-1))]+=c-used});
  a.forEach((x,i)=>T[i]+=x);return{n:g.n,due,a}}).filter(Boolean).sort((x,y)=>y.due-x.due);
 const tr=(n,a,due,x)=>`<tr><td>${n}${a.map(v=>`<td>${v>=.5?M(v):'—'}`).join('')}<td><b>${M(due)}</b><td class="no-print">${x}`;
 const wa=r=>`<a target="_blank" rel="noopener" style="color:var(--pri)" href="https://wa.me/?text=${encodeURIComponent(`العميل: ${O(r.n)}\nالمبلغ المستحق: ${M(r.due)}\nحتى تاريخ: ${today()}`)}">واتساب</a>`;
 return `<div class="card" id="ag"><h2>أعمار مستحقات العملاء</h2>${R.length?`<div class="tw"><table><thead><tr>${H(['العميل','حتى 30 يوم','31 إلى 60','61 إلى 90','أكثر من 90','الإجمالي',''])}</tr></thead><tbody>${R.map(r=>tr(r.n,r.a,r.due,wa(r))).join('')}${tr('<b>الإجمالي</b>',T,R.reduce((s,r)=>s+r.due,0),'')}</tbody></table></div><p class="sub">العمر من تاريخ الشحنة، والمدفوعات تُخصم من الأقدم أولًا.</p>`:'<p class="sub">لا توجد مبالغ مستحقة حاليًا.</p>'}</div>`}
function render(){if($('#ad')){ADD.open=$('#ad').open;for(let i=0;i<8;i++)ADD['a'+i]=$('#a'+i).value}if($('#pd')){PAY.open=$('#pd').open;for(let i=0;i<5;i++)PAY['p'+i]=$('#p'+i).value}document.querySelectorAll('#nv button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.t===tab));$('#v').innerHTML=({dash,drv,shp,veh,adm,trk,mv,acc})[tab]()+(tab==='veh'?aging():'');if(tab==='shp'||tab==='adm'&&AS==='sh'){sfill();priceHint()}if(tab==='trk')tfill();if(tab==='mv'){mfs();mfill()}if(tab==='acc')afill();if(tab==='veh'){pinit();pfill()}updateAlerts();$('#sy').textContent=lastSync?'آخر تحديث '+lastSync.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'}):'';const d=st.ship.filter(r=>!r[11]).map(r=>r[0]).sort();$('#rg').textContent=`شحنات من ${sd(d[0])} إلى ${sd(d[d.length-1])} · البيانات مشتركة ومحفوظة في قاعدة البيانات`}
function add(){const g=i=>$('#a'+i).value,it=g(1),sr=Math.max(0,...st.ship.map(r=>r[4]))+1,l=[...st.ship].reverse().find(r=>r[3]===it),p=+g(6)||(l?l[9]:0);
 if(!validDate(g(0))||!g(2)||!g(3)||!g(7)||!positiveFinite(g(4))||!positiveFinite(g(5)))return toast('أكمل التاريخ والسائق والسيارة والعميل، وتأكد من صحة النقلات والتكعيب');
 st.ship.push(mk(g(0),it,sr,g(2),g(3),+g(4),+g(5),p,g(7)));save();render();toast('أُضيفت الشحنة رقم '+sr)}
const dg=$('#dg'),v=$('#v'),openD=n=>{dg.innerHTML=dlg(n);dg.dataset.n=n;dg.showModal()};
$('#nv').onclick=e=>{const b=e.target.closest('button');if(b){tab=b.dataset.t;render();scrollTo(0,0)}};
v.onclick=e=>{const t=e.target,r=t.closest('tr[data-d]'),x=t.closest('[data-del]');
 if(t.closest('[data-open]'))return openD($('#qd').value);
 if(r)return openD(r.dataset.d);
 if(x){if(x.dataset.c){st.ship.splice(+x.dataset.del,1);save();return sfill()}x.dataset.c=1;x.textContent='تأكيد';x.classList.add('r')}
 if(t.closest('[data-add]'))return add();
 const s=t.closest('[data-as]'),y=t.closest('[data-dl]'),w=t.closest('[data-ed]');
 if(s){AS=s.dataset.as;return render()}
 if(w)return editS(+w.dataset.ed);
 if(t.closest('[data-am]'))return addM();
 const a=t.closest('[data-tk]'),b=t.closest('[data-rg]'),z=t.closest('[data-trk]');
 if(t.closest('[data-trkq]'))return goT('dr:'+$('#qd').value);
 if(t.closest('[data-mv]'))return addMv();
 const av=t.closest('[data-av]');if(av){AA.v=av.dataset.av;return render()}
 if(t.closest('[data-ar]')){AA.f=AA.e='';return render()}
 const dm=t.closest('[data-dm]');if(dm){if(dm.dataset.c){st.led.splice(+dm.dataset.dm,1);save();return render()}dm.dataset.c=1;dm.textContent='تأكيد';dm.classList.add('r')}
 if(z)return goT(z.dataset.trk);
 if(a){TK={k:a.dataset.tk,n:'',f:'',e:'',t:''};return render()}
 if(b){const g=+b.dataset.rg,ds=st.ship.map(r=>r[0]).sort(),end=ds[ds.length-1];TK.e='';TK.f=g?new Date(+new Date(end)-(g-1)*864e5).toISOString().slice(0,10):'';return render()}
 if(y){const i=+y.dataset.dl,k=AS,nm=st.m[k][i];return confirmBox(`حذف «${nm}» من ${AM[k][0]}؟`,()=>{const j=st.m[k].indexOf(nm);if(j>=0&&AS===k)delM(j)})}};
v.oninput=e=>{const t=e.target;if(t.id==='ds'){DQ=t.value.trim();$('#tb').innerHTML=drows(DQ)}if(t.id==='fs'){F.s=t.value.trim();F.pg=1;sfill()}};
v.onchange=e=>{const t=e.target;
 if(t.id==='qd'){qd=t.value;$('#qr').innerHTML=qc()}
 if(['ft','fd','ff','fe'].includes(t.id)){F[t.id[1]]=t.value;F.pg=1;sfill()}
 if(t.dataset.adv!=null){st.adv[t.dataset.adv]=+t.value||0;save();$('#cl').innerHTML=clrows()}
 if(t.dataset.rn!=null)ren(+t.dataset.rn,t.value);
 if(t.dataset.sel!=null){const id=st.ship.find(r=>String(r[10])===t.dataset.sel)[10];t.checked?SEL.add(id):SEL.delete(id);sfill()}
 if(t.id==='sa'){filteredShips().slice((F.pg-1)*PAGE_SIZE,F.pg*PAGE_SIZE).forEach(([r])=>t.checked?SEL.add(r[10]):SEL.delete(r[10]));sfill()}
 if(t.id==='dff'||t.id==='dfe'){DF[t.id==='dff'?'f':'e']=t.value;render()}
 if(t.id==='a1')$('#a7').value=dc(t.value);
 if(t.id==='a1'||t.id==='a7')priceHint();
 const K2={tn:'n',tf:'f',te:'e',tt:'t'};if(K2[t.id]){TK[K2[t.id]]=t.value;tfill()}
 if(/^m(1|2|3|4|6|10)$/.test(t.id))mfs();
 if(t.id==='gt'||t.id==='gd'){MV[t.id[1]]=t.value;mfill()}
 const AK={af:'f',ae:'e',aa:'a'};if(AK[t.id]){AA[AK[t.id]]=t.value;afill()}};
dg.oninput=e=>{const t=e.target,n=dg.dataset.n;if(!t.dataset.k)return;const x=st.inp[n]||(st.inp[n]={}),val=+t.value||0;if(t.dataset.i!=null)(x.e=x.e||[])[+t.dataset.i]=val;else x[t.dataset.k]=val;save();$('#sm').innerHTML=sm(n)};
dg.onclick=e=>{if(e.target.closest('[data-cert]'))return cert(dg.dataset.n);const s=e.target.closest('[data-sv]');if(s)return saveS(+s.dataset.sv);const z=e.target.closest('[data-trk]');if(z)return goT(z.dataset.trk);if(e.target===dg||e.target.closest('[data-x]'))dg.close()};
dg.onclose=render;
$('#rs').onclick=async()=>{if(!sb)return;const result=await sb.auth.signOut();if(result.error){toast(errMsg(result.error));return}CU=null;st=fresh();document.body.dataset.role='';$('#nv').hidden=false;$('#v').innerHTML='';$('#me').textContent='';showLogin('تم تسجيل الخروج');};
v.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='nm')addM()};
