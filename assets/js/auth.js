const SB_URL='https://glxujojoexpufkigxmrz.supabase.co',SB_KEY='sb_publishable_n9_no7a3kiWiR5BQIDzSAg_O_ji4ssb';
let sb=null,CU=null,US=[],dtm={};
const canWrite=()=>!!CU&&['owner','editor'].includes(CU.role);
const canManageUsers=()=>!!CU&&CU.role==='owner';
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const positiveFinite=v=>Number.isFinite(Number(v))&&Number(v)>0;
const TB={dr:['drivers','name'],car:['vehicles','plate'],cl:['clients','name'],ex:['expense_items','name']};
const errMsg=e=>{const m=(e&&e.message)||String(e);
 if(/row-level security|permission denied|not allowed/i.test(m))return 'غير مسموح لصلاحيتك';
 if(/username already exists/i.test(m))return 'اسم المستخدم موجود بالفعل';
 if(/duplicate key|already exists/i.test(m))return 'الاسم أو الرقم موجود بالفعل';
 if(/foreign key/i.test(m))return 'الاسم مرتبط ببيانات أخرى، عدّلها أو احذفها أولًا';
 if(/used in custody/i.test(m))return 'الاسم مستخدم في حركات عهدة';
 if(/last owner/i.test(m))return 'لا يمكن إزالة آخر مالك';
 if(/delete yourself/i.test(m))return 'لا يمكنك حذف حسابك';
 if(/invalid username/i.test(m))return 'اسم المستخدم غير صالح: حروف وأرقام ومسافة و _ . - حتى 40 حرفًا';
 if(/password must be/i.test(m))return 'كلمة السر من 4 إلى 72 حرفًا';
 return 'تعذّر الحفظ: '+m.slice(0,80)};
const uemail=async u=>{const n=u.normalize('NFC').trim().toLowerCase().replace(/\s+/g,' '),h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n));return 'u_'+[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,24)+'@users.driverwizard.invalid'};
async function pg(t,c,o){let out=[],f=0;for(;;){const x=await sb.from(t).select(c).order(o).range(f,f+999);if(x.error)throw x.error;out=out.concat(x.data.map(r=>{for(const k in r)r[k]=S(r[k]);return r}));if(x.data.length<1000)break;f+=1000}return out}
async function loadAll(){
 const [dr,car,cl,ex,sh,lg,op,oe,ad,cp]=await Promise.all([pg('drivers','name','name'),pg('vehicles','plate','plate'),pg('clients','name','name'),pg('expense_items','name,sort_order','sort_order'),pg('shipments','id,serial,ship_date,client,item,kind,driver,vehicle,trips,cubic,price,canceled_at','serial'),pg('ledger','id,entry_date,kind,driver,amount,note,source_type,source_name,charge,charge_name,expense_item,vehicle','id').then(x=>(HV=true,x),()=>(HV=false,pg('ledger','id,entry_date,kind,driver,amount,note,source_type,source_name,charge,charge_name,expense_item','id'))),pg('driver_openings','*','driver'),pg('opening_expenses','*','driver'),pg('client_advances','*','client'),pg('client_payments','id,paid_on,client,amount,method,note','id')]);
 const s=fresh();
 s.m={dr:dr.map(r=>r.name).sort(ar),car:car.map(r=>r.plate).sort(),cl:cl.map(r=>r.name).sort(ar),ex:ex.map(r=>r.name)};
 s.ship=sh.map(r=>[r.ship_date,r.client,r.kind,r.item,r.serial,r.driver,r.vehicle,r.trips,+r.cubic,+r.price,r.id,r.canceled_at]);
 s.led=lg.map(r=>r.kind==='c'?{id:r.id,d:r.entry_date,k:'c',dr:r.driver,a:+r.amount,t:r.note||'',s:r.source_type,n:r.source_name||'',g:r.charge,gn:r.charge_name||''}:{id:r.id,d:r.entry_date,k:'x',dr:r.driver,a:+r.amount,t:r.note||'',c:r.expense_item,v:r.vehicle||''});
 op.forEach(o=>{s.inp[o.driver]={d:+o.direct,a:+o.from_sand,b:+o.from_stone,o:+o.from_other,e:[]}});
 oe.forEach(o=>{const x=s.inp[o.driver]||(s.inp[o.driver]={d:0,a:0,b:0,o:0,e:[]}),i=s.m.ex.indexOf(o.item);if(i>=0)x.e[i]=+o.amount});
 ad.forEach(a=>{s.adv[a.client]=+a.amount});
 s.pay=cp.map(r=>({id:r.id,d:r.paid_on,client:r.client,a:+r.amount,method:r.method||'',note:r.note||''}));
 st=s}
async function loadUsers(){const x=await sb.from('team_members').select('username,role,created_at,allow_custody,allow_expenses,allow_gps,allow_shipments,allow_cancel_shipments').order('created_at');US=x.error?[]:x.data.map(u=>({...u,username:S(u.username),role:S(u.role)}))}
const reload=async quiet=>{if(!CU)return;if(quiet!==true)setLoading(true);try{await loadAll();if(CU.role==='owner')await loadUsers();lastSync=new Date();render()}catch(e){toast(errMsg(e))}finally{setLoading(false)}};
async function run(fn,m){if(!canWrite())return toast('صلاحيات حسابك لا تسمح بإجراء تعديلات');setLoading(true);try{await fn();await reload();if(m)toast(m)}catch(e){console.error(e);toast(errMsg(e));render()}finally{setLoading(false)}}
const lastPrice=(cl,it)=>{let b;for(const r of st.ship)if(!r[11]&&r[1]===cl&&r[3]===it&&r[9]>0&&(!b||r[0]>=b[0]))b=r;return b?b[9]:0};
function priceHint(){const a=$('#a6');if(!a)return;const p=lastPrice($('#a7').value,$('#a1').value);a.placeholder=p||'مطلوب';$('#ph').textContent=p?`لو تركت سعر المتر فارغًا يُستخدم ${p} ج.م (آخر سعر لهذا العميل وهذا الصنف).`:'لا يوجد سعر سابق لهذا العميل وهذا الصنف، اكتب سعر المتر.'}
function add(){const g=i=>$('#a'+i).value,it=g(1),p=+g(6)||lastPrice(g(7),it);
 if(!validDate(g(0))||!g(2)||!g(3)||!g(7)||!positiveFinite(g(4))||!positiveFinite(g(5)))return toast('أكمل التاريخ والسائق والسيارة والعميل والنقلات والتكعيب');
 if(!Number.isFinite(p)||p<=0)return toast('اكتب سعر متر صحيحًا أكبر من صفر');
 const save1=()=>run(async()=>{const x=await sb.from('shipments').insert(OR({ship_date:g(0),client:g(7),item:it,driver:g(2),vehicle:g(3),trips:+g(4),cubic:+g(5),price:p})).select('serial').single();if(x.error)throw x.error;const n=$('#a4'),c=$('#a6');if(n)n.value=1;if(c)c.value=''},'أُضيفت الشحنة بنجاح');
 const same=st.ship.find(r=>r[0]===g(0)&&r[1]===g(7)&&r[3]===it&&r[5]===g(2)&&r[6]===g(3));
 if(same)return confirmBox(`توجد شحنة مشابهة برقم ${same[4]} (نفس التاريخ والعميل والصنف والسائق والسيارة). هل تريد إضافتها مرة أخرى؟`,save1,'إضافة على أي حال');
 save1()}
function saveS(i){const g=k=>$('#e'+k).value;
 if(!g(0)||!(g(4)>0)||!(g(5)>0))return toast('أكمل التاريخ والنقلات والتكعيب');
 const r=st.ship[i],it=g(1);
 run(async()=>{const x=await sb.from('shipments').update(OR({ship_date:g(0),client:g(7),item:it,driver:g(2),vehicle:g(3),trips:+g(4),cubic:+g(5),price:+g(6)||0})).eq('id',r[10]);if(x.error)throw x.error;dg.close()},'تم حفظ التعديل')}
function addM(){const k=AS,L=st.m[k],n=cln($('#nm').value);
 if(!n)return toast('اكتب الاسم أولًا');
 if(L.includes(n))return toast('الاسم موجود بالفعل');
 const row={[TB[k][1]]:n};if(k==='ex')row.sort_order=L.length+1;
 run(async()=>{const x=await sb.from(TB[k][0]).insert(row);if(x.error)throw x.error},'تمت الإضافة')}
function ren(i,nv){const k=AS,L=st.m[k],old=L[i];nv=cln(nv);
 if(!nv||nv===old)return render();
 if(L.includes(nv)){toast('الاسم موجود بالفعل');return render()}
 run(async()=>{const x=await sb.from(TB[k][0]).update({[TB[k][1]]:nv}).eq(TB[k][1],O(old));if(x.error)throw x.error},'تم حفظ الاسم الجديد في كل الشحنات والحسابات')}
function delM(i){const k=AS,n=st.m[k][i];
 run(async()=>{const x=await sb.from(TB[k][0]).delete().eq(TB[k][1],O(n));if(x.error)throw x.error},'تم الحذف')}
function addMv(){const g=i=>$('#m'+i).value.trim(),k=g(1),a=+g(7);
 if(!g(0)||!g(2)||!(a>0))return toast('أكمل التاريخ والسائق والمبلغ');
 const e={entry_date:g(0),kind:k,driver:g(2),amount:a,note:cln(g(8))||null},nw=[];
 if(k==='c'){const s=g(3),p=s==='cl'||s==='dr',n=cln(s==='ow'?'':p&&g(4)!=='__new'?g(4):g(5));
  if(s!=='ow'&&!n)return toast('اكتب اسم الجهة');
  if(s==='dr'&&n===e.driver)return toast('المصدر لا يمكن أن يكون نفس السائق');
  const ch=s==='ow'?'ow':s==='ot'?'ot':g(10),cn=ch==='ot'?cln(s==='ot'?n:g(11)):'';
  if(ch==='ot'&&!cn)return toast('اكتب اسم الحساب');
  Object.assign(e,{source_type:s,source_name:s==='ow'?null:n,charge:ch,charge_name:ch==='ot'?cn:null});
  if(s==='cl'&&!st.m.cl.includes(n))nw.push(['clients',{name:n}]);
  if(s==='dr'&&!st.m.dr.includes(n))nw.push(['drivers',{name:n}])}
 else{const c=cln(g(6)==='__new'?g(9):g(6));if(!c)return toast('اكتب اسم البند');e.expense_item=c;const car=$('#m12');if(car&&car.value)e.vehicle=car.value;if(!st.m.ex.includes(c))nw.push(['expense_items',{name:c,sort_order:st.m.ex.length+1}])}
 run(async()=>{for(const [t,row] of nw){const x=await sb.from(t).insert(OR(row));if(x.error)throw x.error}const x=await sb.from('ledger').insert(OR(e));if(x.error)throw x.error},'تم تسجيل الحركة')}
function addPay(){
 const d=$('#p0').value,c=$('#p1').value,a=Math.round((+$('#p2').value||0)*100)/100,m=$('#p3').value,note=cln($('#p4').value);
 if(!validDate(d)||!c||!positiveFinite(a))return toast('أدخل تاريخًا صحيحًا وعميلًا ومبلغًا أكبر من صفر');
 const go=()=>run(async()=>{const x=await sb.from('client_payments').insert(OR({paid_on:d,client:c,amount:a,method:m,note:note||null}));if(x.error)throw x.error;PAY.open=true;if(PF&&PF!==c)PF='';const p=$('#p2'),n=$('#p4');if(p)p.value='';if(n)n.value=''},'تم تسجيل التحصيل');
 if(st.pay.some(r=>r.client===c&&r.d===d&&r.a===a))return confirmBox(`يوجد تحصيل بنفس المبلغ من «${c}» بتاريخ ${sd(d)}. هل تسجّله مرة أخرى؟`,go,'تسجيل');
 go()}
async function saveOpen(n){if(!canWrite())return toast('صلاحيات حسابك لا تسمح بتعديل العهدة');const x=st.inp[n]||{},amounts=[x.d,x.a,x.b,x.o,...(x.e||[])].map(v=>Number(v||0));if(amounts.some(v=>!Number.isFinite(v)||v<0))return toast('قيم العهدة والمصروفات يجب أن تكون أرقامًا غير سالبة');try{const r=await sb.rpc('app_save_driver_opening',{p_driver:n,p_direct:+x.d||0,p_from_sand:+x.a||0,p_from_stone:+x.b||0,p_from_other:+x.o||0,p_expenses:st.m.ex.map((it,i)=>({item:it,amount:+(x.e||[])[i]||0}))});if(r.error)throw r.error}catch(e){toast(errMsg(e))}}
dg.oninput=e=>{const t=e.target,n=dg.dataset.n;if(!t.dataset.k)return;const x=st.inp[n]||(st.inp[n]={}),val=+t.value||0;
 if(t.dataset.i!=null)(x.e=x.e||[])[+t.dataset.i]=val;else x[t.dataset.k]=val;
 $('#sm').innerHTML=sm(n);clearTimeout(dtm[n]);dtm[n]=setTimeout(()=>{delete dtm[n];saveOpen(n)},700)};
dg.onclose=()=>{Object.keys(dtm).forEach(n=>{clearTimeout(dtm[n]);saveOpen(n)});dtm={};render()};
function usersView(){if(!canManageUsers())return '<div class="card note">هذه الصفحة متاحة للمالك فقط.</div>';const drv=(st.m.dr||[]).map(n=>'<option value="'+String(n).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')+'">'+String(n).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</option>').join('');return `<div class="card"><h2>المستخدمون (${US.length})</h2><div class="row" style="margin-bottom:12px"><label>اسم المستخدم<input id="un" dir="auto" autocomplete="off"></label><label>كلمة السر<input id="up" autocomplete="off"></label><label>الدور<select id="ur"><option value="editor">editor (يضيف ويعدّل)<option value="viewer">viewer (قراءة فقط)<option value="driver">driver (سائق)<option value="owner">owner (مدير)</select></label><label>ربط السائق<select id="udriver"><option value="">اختر السائق</option>${drv}</select></label><button class="b" data-uadd>إضافة</button></div><div class="tw"><table><thead><tr>${H(['المستخدم','الدور','العهد','المصروفات','GPS','تسجيل الشحنات','إلغاء الشحنات','كلمة سر جديدة',''])}</tr></thead><tbody>${US.map(u=>`<tr><td><b>${u.username}</b><td><select data-urole="${u.username}">${['owner','editor','viewer','driver'].map(r=>`<option${r===u.role?' selected':''}>${r}</option>`).join('')}</select><td><input type="checkbox" data-uperm="${u.username}" data-perm="allow_custody" ${u.allow_custody?'checked':''}  aria-label="صلاحية العهد"><td><input type="checkbox" data-uperm="${u.username}" data-perm="allow_expenses" ${u.allow_expenses?'checked':''}  aria-label="صلاحية المصروفات"><td><input type="checkbox" data-uperm="${u.username}" data-perm="allow_gps" ${u.allow_gps?'checked':''} aria-label="صلاحية GPS"><td><input type="checkbox" data-uperm="${u.username}" data-perm="allow_shipments" ${u.allow_shipments?'checked':''} aria-label="صلاحية تسجيل الشحنات"><td><input type="checkbox" data-uperm="${u.username}" data-perm="allow_cancel_shipments" ${u.allow_cancel_shipments?'checked':''} aria-label="صلاحية إلغاء الشحنات"><td><input placeholder="كلمة سر جديدة" style="width:140px" autocomplete="off"> <button class="b s" data-upwsave="${u.username}">حفظ</button><td><button class="b s" data-udel="${u.username}">حذف</button></tr>`).join('')}</tbody></table></div><p class="sub">يمكن للمالك تخصيص صلاحيات العهد والمصروفات وGPS وتسجيل الشحنات وإلغائها لكل مستخدم. إلغاء السائق يقتصر على الشحنات التي سجلها بنفسه، مع حفظ سبب الإلغاء وسجل الشحنة.</p></div>`}
const oldClick=v.onclick,oldChange=v.onchange;
const remove=(msg,fn)=>confirmBox(msg,()=>run(async()=>{const x=await fn();if(x.error)throw x.error},'تم الحذف'));
v.onclick=e=>{const t=e.target,del=t.closest('[data-del]'),dm=t.closest('[data-dm]'),ua=t.closest('[data-uadd]'),up=t.closest('[data-upwsave]'),ud=t.closest('[data-udel]');
 if(t.closest('[data-payadd]'))return addPay();
 const py=t.closest('[data-pay]'),stm=t.closest('[data-stm]'),pdl=t.closest('[data-paydel]');
 if(py){const d=$('#pd');d.open=true;$('#p1').value=py.dataset.pay;payHint();scrollTo({top:d.getBoundingClientRect().top+scrollY-$('header').offsetHeight-8,behavior:'smooth'});return $('#p2').focus({preventScroll:true})}
 if(stm){AA={v:'sa',f:'',e:'',a:'C:'+stm.dataset.stm};tab='acc';render();return scrollTo(0,0)}
 if(pdl){const r=st.pay.find(x=>String(x.id)===pdl.dataset.paydel);return r&&remove(`حذف تحصيل ${M2(r.a)} من ${r.client} بتاريخ ${sd(r.d)}؟`,()=>sb.from('client_payments').delete().eq('id',r.id))}
 if(del){const r=st.ship[+del.dataset.del],id=r[10];return remove(`حذف الشحنة رقم ${r[4]}؟`,()=>sb.from('shipments').delete().eq('id',id))}
 if(dm){const r=st.led[+dm.dataset.dm],id=r.id;return remove(`حذف ${r.k==='c'?'عهدة':'مصروف'} ${r.dr} بمبلغ ${M(r.a)}؟`,()=>sb.from('ledger').delete().eq('id',id))}
 if(t.closest('[data-bulk]')){const ids=[...SEL],shown=new Set(filteredShips().map(([r])=>r[10])),hid=ids.filter(x=>!shown.has(x)).length;return remove(`حذف ${ids.length} شحنة محددة؟${hid?` منها ${hid} مخفية بالفلتر الحالي.`:''}`,()=>sb.from('shipments').delete().in('id',ids))}
 const pg_=t.closest('[data-pg]'),ss=t.closest('[data-ssort]'),ds=t.closest('[data-dsort]'),dr=t.closest('[data-dfr]'),ex=t.closest('[data-exp]');
 if(t.closest('[data-clear]')){Object.assign(F,{s:'',t:'',d:'',f:'',e:'',pg:1});return render()}
 if(pg_){F.pg=+pg_.dataset.pg;return sfill()}
 if(ss){const k=ss.dataset.ssort;F.dir=F.sort===k?-F.dir:1;F.sort=k;F.pg=1;return render()}
 if(ds){const k=ds.dataset.dsort;DS.dir=DS.sort===k?-DS.dir:k==='n'?1:-1;DS.sort=k;return render()}
 if(dr){const g=+dr.dataset.dfr;DF.e='';DF.f=back(st.ship.map(r=>r[0]).sort().pop(),g);return render()}
 if(ex){const k=ex.dataset.exp,one=(n,s)=>xlsx(n+' '+today(),[s]);
  if(!lastSync)return toast('لم تُحمَّل البيانات بعد، اضغط تحديث أولًا');
  if(k==='all')return xlsx('نسخة كاملة '+today(),[XS.sh(st.ship),XS.lg(st.led),XS.op(),XS.dr(grp(5)),XS.cl(),XS.pay(st.pay),XS.car(),XS.ex()]);
  if(k==='shp')return one('الشحنات',XS.sh(filteredShips().map(a=>a[0])));
  if(k==='drv')return one('السواقين',XS.dr(dlist(DQ).map(a=>a.g)));
  if(k==='veh')return one('السيارات',XS.car());
  if(k==='cl')return one('العملاء',XS.cl());
  if(k==='pay')return one('التحصيلات'+(PF?' '+O(PF):''),XS.pay(payList()));
  if(k==='mv')return one('العهد والمصروفات',XS.lg(st.led.filter(mvOk)));
  if(k==='tkl')return one('سجل '+O(TK.n),XT.log);
  if(k==='tkm')return one('حركات '+O(TK.n),XT.mv);
  return one(XA.title,XA)}
 if(ua){if(!canManageUsers())return toast('إدارة المستخدمين متاحة للمالك فقط');const u=cln($('#un').value),p=$('#up').value,r=$('#ur').value,d=$('#udriver').value;if(!u||p.length<4)return toast('اكتب الاسم وكلمة سر من 4 أحرف على الأقل');if(r==='driver'&&!d)return toast('اختر السائق المرتبط بالحساب');if(r!=='driver'&&d)return toast('اختيار السائق مخصص لدور driver فقط');
  return run(async()=>{const x=await sb.rpc('app_create_user',{p_username:u,p_password:p,p_role:r,p_driver:r==='driver'?d:null});if(x.error)throw x.error;await loadUsers();render()},'تمت إضافة المستخدم')}
 if(up){if(!canManageUsers())return toast('إدارة المستخدمين متاحة للمالك فقط');const p=up.parentNode.querySelector('input').value;if(p.length<4)return toast('كلمة السر 4 أحرف على الأقل');
  return run(async()=>{const x=await sb.rpc('app_set_password',{p_username:O(up.dataset.upwsave),p_password:p});if(x.error)throw x.error},'تم تغيير كلمة السر')}
 if(ud){if(!canManageUsers())return toast('إدارة المستخدمين متاحة للمالك فقط');const u=ud.dataset.udel;return confirmBox(`حذف المستخدم ${u}؟`,()=>run(async()=>{const x=await sb.rpc('app_delete_user',{p_username:O(u)});if(x.error)throw x.error},'تم حذف المستخدم'))}
 return oldClick(e)};
v.onchange=e=>{const t=e.target;
 if(t.id==='pf'){PF=t.value;return pfill()}
 if(t.id==='p1')return payHint();
 if(t.dataset.adv!=null){if(!canWrite())return toast('صلاحيات حسابك لا تسمح بتعديل أرصدة العملاء');const c=t.dataset.adv,a=Number(t.value);if(!Number.isFinite(a)||a<0)return toast('أدخل رصيدًا صحيحًا غير سالب');st.adv[c]=a;$('#cl').innerHTML=clrows();payHint();const ag=$('#ag');if(ag)ag.outerHTML=aging();
  sb.from('client_advances').upsert({client:O(c),amount:a}).then(r=>{if(r.error)toast(errMsg(r.error))});return}
 if(t.dataset.uperm){if(!canManageUsers())return toast('إدارة المستخدمين متاحة للمالك فقط');const u=t.dataset.uperm,k=t.dataset.perm,existing=US.find(x=>x.username===u);if(!existing||!['allow_custody','allow_expenses','allow_gps','allow_shipments','allow_cancel_shipments'].includes(k))return render();const value=!!t.checked;return run(async()=>{const x=await sb.from('team_members').update({[k]:value}).eq('username',O(u)).select('username,allow_custody,allow_expenses,allow_gps,allow_shipments,allow_cancel_shipments').single();if(x.error)throw x.error;if(!x.data)throw new Error('لم يتم تحديث صلاحيات المستخدم')},'تم تحديث صلاحية المستخدم')}
 if(t.dataset.urole){if(!canManageUsers())return toast('إدارة المستخدمين متاحة للمالك فقط');const u=t.dataset.urole,r=t.value,existing=US.find(x=>x.username===u);if(r==='driver'&&existing&&existing.role!=='driver'){toast('لإسناد دور driver استخدم نموذج إنشاء الحساب مع اختيار السائق المرتبط.');render();return}return run(async()=>{const x=await sb.from('team_members').update({role:r}).eq('username',O(u));if(x.error)throw x.error},'تم تغيير الدور')}
 return oldChange(e)};
const LOGIN_USERNAME_KEY='driverwizard.login.username';
try{const savedLoginName=sessionStorage.getItem(LOGIN_USERNAME_KEY);if(savedLoginName)$('#lu').value=savedLoginName;$('#lu').addEventListener('input',()=>{try{sessionStorage.setItem(LOGIN_USERNAME_KEY,$('#lu').value)}catch(e){}})}catch(e){}
function showLogin(msg){CU=null;document.body.dataset.role='';$('#lg').hidden=false;$('#le').textContent=msg||'';$('#lp').value='';$('#lu').focus()}
async function enter(){
  const u=await sb.auth.getUser();
  if(u.error)throw u.error;
  if(!u.data||!u.data.user)throw new Error('لم يتم استلام جلسة دخول صالحة من خدمة المصادقة.');
  const r=await sb.from('team_members').select('username,role,driver_name,allow_custody,allow_expenses,allow_gps,allow_shipments,allow_cancel_shipments').eq('email',u.data.user.email).maybeSingle();
  if(r.error)throw new Error('تم التحقق من كلمة المرور، لكن تعذرت قراءة صلاحيات الحساب: '+r.error.message);
  if(!r.data){await sb.auth.signOut();throw new Error('بيانات الدخول صحيحة، لكن الحساب غير مربوط بمستخدم داخل إدارة الفريق. راجع البريد المرتبط بالحساب في صفحة المستخدمين.')}
  CU=r.data;document.body.dataset.role=CU.role;
  setLoading(true);
  try{await loadAll();if(CU.role==='owner')await loadUsers();lastSync=new Date()}
  catch(e){CU=null;document.body.dataset.role='';throw new Error('تم التحقق من الحساب، لكن تعذر تحميل بيانات التطبيق: '+((e&&e.message)||String(e)))}
  finally{setLoading(false)}
  $('#lg').hidden=true;$('#me').textContent=CU.username+' · '+CU.role;render()}
$('#lf').onsubmit=async e=>{e.preventDefault();const b=$('#lb2'),username=$('#lu').value,password=$('#lp').value;b.disabled=true;$('#le').textContent='جارٍ التحقق من بيانات الدخول…';
  try{const x=await sb.auth.signInWithPassword({email:await uemail(username),password});if(x.error)throw x.error;$('#le').textContent='تم التحقق، جارٍ تحميل بيانات الحساب…';await enter()}
  catch(err){console.error('Driver-wizard login failed:',err);const m=(err&&err.message)||String(err);$('#le').textContent=(err&&(err.status===400||/invalid login|invalid credentials/i.test(m)))?'اسم المستخدم أو كلمة السر غير صحيحة':m.slice(0,220);$('#lp').value='';$('#lp').focus()}
  finally{b.disabled=false}};
$('#cpb').onclick=()=>{const d=$('#cf'),f=(id,l)=>`<label style="display:grid;gap:4px">${l}<input type="password" id="${id}" autocomplete="new-password" minlength="6" required></label>`;
 d.innerHTML=`<form class="dl" id="cpf" style="display:grid;gap:10px"><h2>تغيير كلمة السر</h2>${f('cp1','كلمة السر الجديدة (6 أحرف على الأقل)')}${f('cp2','تأكيد كلمة السر')}<p class="sub" id="cpe" style="color:var(--er)"></p><div class="row" style="justify-content:flex-end"><button type="button" class="b s" id="cpx">إلغاء</button><button class="b" id="cps">حفظ</button></div></form>`;
 d.showModal();$('#cpx').onclick=()=>d.close();
 $('#cpf').onsubmit=async e=>{e.preventDefault();const p=$('#cp1').value,er=$('#cpe'),b=$('#cps');if(p!==$('#cp2').value)return er.textContent='كلمتا السر غير متطابقتين';b.disabled=true;
  try{const x=await sb.auth.updateUser({password:p});if(x.error)throw x.error;d.close();toast('تم تغيير كلمة السر')}catch(err){er.textContent='تعذر التغيير. سجّل الخروج ثم ادخل وحاول مرة أخرى. ('+err.message+')';b.disabled=false}}};
$('#rs').onclick=async()=>{try{await sb.auth.signOut()}catch(e){}st=fresh();SEL.clear();ADD={};PAY={};PF='';$('#v').innerHTML='';lastSync=null;$('#cf').close();if(dg.open)dg.close();$('#alN').hidden=true;showLogin()};
$('#rf').onclick=()=>reload();
window.addEventListener('offline',()=>toast('انقطع الاتصال بالإنترنت، لن تُحفظ التغييرات'));
window.addEventListener('online',()=>toast('عاد الاتصال، اضغط تحديث'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&CU&&!dg.open&&!$('#cf').open)reload(true)});
(async()=>{
 if(typeof supabase==='undefined')return showLogin('تعذّر تحميل مكتبة Supabase، تحقق من الاتصال');
 if(SB_KEY.startsWith('PASTE'))return showLogin('لم يُضبط مفتاح Supabase العام داخل الملف بعد');
 sb=supabase.createClient(SB_URL,SB_KEY);
 sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&CU)showLogin()});
 const s=await sb.auth.getSession();
 if(s.data&&s.data.session)enter().catch(e=>showLogin(errMsg(e)));else showLogin()})();
