/* Driver shifts + consent-based mobile GPS. Location is collected only while a shift is open. */
(()=>{
 const loadBase=loadAll, renderBase=render;
 let activeShift=null, gpsWatch=null, lastGpsSent=0, lastGpsPosition=null, gpsAdminTimer=null, gpsMap=null, gpsMarkers=[], gpsRoute=null;
 const distanceMeters=(a,b)=>{
  const rad=x=>x*Math.PI/180, dLat=rad(b.latitude-a.latitude),dLon=rad(b.longitude-a.longitude);
  const h=Math.sin(dLat/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(dLon/2)**2;
  return 6371000*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
 };
 const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 const stopGps=()=>{if(gpsWatch!==null&&navigator.geolocation)navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null};
 const setGpsStatus=m=>{const e=document.getElementById('driver-gps-status');if(e)e.textContent=m};
 async function sendPosition(pos, shift=activeShift){
  if(!shift||!CU||!CU.allow_gps)return;
  const now=Date.now();if(now-lastGpsSent<60000)return;
  const c=pos.coords;
  if(lastGpsPosition&&distanceMeters(lastGpsPosition,c)<30&&now-lastGpsSent<120000)return;
  lastGpsSent=now;
  const row={shift_id:shift.id,driver:shift.driver,latitude:c.latitude,longitude:c.longitude,
    accuracy_m:Number.isFinite(c.accuracy)?c.accuracy:null,
    speed_mps:Number.isFinite(c.speed)?c.speed:null,
    heading_deg:Number.isFinite(c.heading)?c.heading:null,
    captured_at:new Date(pos.timestamp||now).toISOString()};
  const r=await sb.from('driver_location_points').insert(row);
  if(r.error){setGpsStatus('تعذر حفظ الموقع: '+(r.error.message||'خطأ صلاحيات/اتصال'));return}
  lastGpsPosition={latitude:c.latitude,longitude:c.longitude};
  setGpsStatus('الموقع يُحدّث تلقائيًا · آخر إرسال '+new Date().toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));
 }
 function startGps(){
  if(!activeShift||!CU||!CU.allow_gps){stopGps();setGpsStatus('صلاحية مشاركة GPS غير مفعّلة من الإدارة.');return}
  if(gpsWatch!==null)return;
  if(!navigator.geolocation){setGpsStatus('هذا المتصفح لا يدعم GPS.');return}
  setGpsStatus('جارٍ تحديد الموقع…');
  gpsWatch=navigator.geolocation.watchPosition(p=>{sendPosition(p).catch(e=>setGpsStatus('تعذر إرسال الموقع: '+e.message))},
   e=>setGpsStatus(e.code===1?'صلاحية الموقع مرفوضة؛ فعّلها من إعدادات الهاتف.':e.code===2?'إشارة GPS غير متاحة حاليًا.':'انتهت مهلة تحديد الموقع؛ ستتم إعادة المحاولة تلقائيًا.'),
   {enableHighAccuracy:true,maximumAge:30000,timeout:20000});
 }
 async function reloadShift(){
  const r=await sb.from('driver_shifts').select('id,driver,vehicle,started_at,odometer_start,fuel_start_pct,vehicle_condition_start,ended_at')
   .eq('driver',CU.driver_name).is('ended_at',null).maybeSingle();
  if(r.error)throw r.error;
  activeShift=r.data;
 }
 loadAll=async function(){
  await loadBase();
  if(CU&&CU.role==='driver'){
   await reloadShift();
   if(!activeShift||!CU.allow_gps)stopGps();
  }
 };
 function shiftPanel(){
  const cars=(st.m.car||[]).map(x=>'<option value="'+esc(O(x))+'">'+esc(O(x))+'</option>').join('');
  if(activeShift)return '<section class="driver-panel" id="driver-shift-panel"><h2>الوردية الحالية</h2>'+
   '<div class="grid">'+
   '<div class="k"><span>السيارة</span><b class="sm">'+esc(activeShift.vehicle)+'</b></div>'+
   '<div class="k"><span>بداية الوردية</span><b class="sm">'+new Date(activeShift.started_at).toLocaleString('ar-EG')+'</b></div>'+
   '<div class="k"><span>قراءة العداد عند الاستلام</span><b class="sm">'+esc(activeShift.odometer_start)+' كم</b></div></div>'+
   '<p id="driver-gps-status" class="sub">'+(CU.allow_gps?'جارٍ تهيئة GPS…':'مشاركة GPS متوقفة بقرار الإدارة.')+'</p>'+
   '<form id="driver-shift-end-form" class="driver-form"><h3>إنهاء الوردية وتسليم السيارة</h3>'+
   '<label>قراءة العداد عند التسليم (كم)<input id="shift-odometer-end" type="number" min="'+esc(activeShift.odometer_start)+'" step="0.1" required></label>'+
   '<label>مستوى الوقود عند التسليم (%)<input id="shift-fuel-end" type="number" min="0" max="100" step="1"></label>'+
   '<label>حالة السيارة عند التسليم<input id="shift-condition-end" maxlength="500"></label>'+
   '<label>ملاحظات التسليم<input id="shift-end-note" maxlength="1000"></label>'+
   '<button class="b r" type="submit" id="shift-end-btn">إنهاء الوردية وإيقاف GPS</button></form></section>';
  if(!CU.allow_gps)return '<section class="driver-panel" id="driver-shift-panel"><h2>GPS والورديات</h2><p class="sub">لا يمكنك بدء وردية أو مشاركة موقعك لأن صلاحية GPS غير مفعّلة من الإدارة.</p></section>';
   return '<section class="driver-panel" id="driver-shift-panel"><h2>بدء وردية واستلام سيارة</h2>'+
   '<form id="driver-shift-start-form" class="driver-form">'+
   '<label>السيارة المخصصة لهذه الوردية<select id="shift-vehicle" required><option value="">اختر السيارة</option>'+cars+'</select></label>'+
   '<label>قراءة العداد عند الاستلام (كم)<input id="shift-odometer-start" type="number" min="0" step="0.1" required></label>'+
   '<label>مستوى الوقود عند الاستلام (%)<input id="shift-fuel-start" type="number" min="0" max="100" step="1"></label>'+
   '<label>حالة السيارة عند الاستلام<input id="shift-condition-start" maxlength="500" placeholder="سليمة / ملاحظات أو أضرار"></label>'+
   '<label style="display:flex;grid-template-columns:auto 1fr;align-items:center;gap:9px"><input id="shift-location-consent" type="checkbox" required style="width:20px;min-height:20px"> أوافق على مشاركة موقعي GPS مع الإدارة أثناء الوردية المفتوحة فقط.</label>'+
   '<p class="sub">لن يبدأ التتبع قبل موافقتك. يتوقف إرسال الموقع عند إنهاء الوردية. يجب السماح للموقع الدقيق من إعدادات الهاتف.</p>'+
   '<button class="b" type="submit" id="shift-start-btn">بدء الوردية وتفعيل GPS</button></form></section>';
 }
 const v=$('#v');
 v.addEventListener('submit',async e=>{
  if(e.target.id==='driver-shift-start-form'){
   e.preventDefault();
   if(!CU||CU.role!=='driver'||!CU.allow_gps||activeShift)return toast('صلاحية GPS غير مفعّلة لهذا الحساب.');
   const vehicle=$('#shift-vehicle').value,odo=Number($('#shift-odometer-start').value),fuel=$('#shift-fuel-start').value,condition=$('#shift-condition-start').value.trim();
   if(!vehicle||!Number.isFinite(odo)||odo<0||!$('#shift-location-consent').checked)return toast('اختر السيارة والعداد ووافق على مشاركة الموقع.');
   if(!navigator.geolocation)return toast('المتصفح لا يدعم تحديد الموقع.');
   const btn=$('#shift-start-btn');btn.disabled=true;btn.textContent='جارٍ التحقق من GPS…';
   navigator.geolocation.getCurrentPosition(async pos=>{
    try{
     const row={driver:CU.driver_name,vehicle,odometer_start:odo,fuel_start_pct:fuel===''?null:Number(fuel),vehicle_condition_start:condition||null,location_consent_at:new Date().toISOString()};
     const r=await sb.from('driver_shifts').insert(row).select('id,driver,vehicle,started_at,odometer_start,fuel_start_pct,vehicle_condition_start,ended_at').single();
     if(r.error)throw r.error;
     activeShift=r.data;lastGpsSent=0;lastGpsPosition=null;await sendPosition(pos,activeShift);startGps();toast('بدأت الوردية وتم تفعيل GPS.');render();
    }catch(err){toast(err.message||'تعذر بدء الوردية.')}
    finally{const b=$('#shift-start-btn');if(b)b.disabled=false}
   },err=>{toast(err.code===1?'يجب السماح بصلاحية الموقع لبدء الوردية.':'تعذر تحديد موقع الهاتف؛ حاول في مكان مفتوح.');btn.disabled=false;btn.textContent='بدء الوردية وتفعيل GPS'},
   {enableHighAccuracy:true,maximumAge:0,timeout:25000});
  }
  if(e.target.id==='driver-shift-end-form'){
   e.preventDefault();if(!activeShift)return;
   const odo=Number($('#shift-odometer-end').value),fuel=$('#shift-fuel-end').value,btn=$('#shift-end-btn');
   if(!Number.isFinite(odo)||odo<Number(activeShift.odometer_start))return toast('قراءة العداد يجب ألا تقل عن قراءة الاستلام.');
   btn.disabled=true;
   try{
    const r=await sb.from('driver_shifts').update({ended_at:new Date().toISOString(),odometer_end:odo,fuel_end_pct:fuel===''?null:Number(fuel),vehicle_condition_end:$('#shift-condition-end').value.trim()||null,end_note:$('#shift-end-note').value.trim()||null}).eq('id',activeShift.id);
    if(r.error)throw r.error;
    stopGps();activeShift=null;toast('تم إنهاء الوردية وإيقاف GPS.');await loadAll();render();
   }catch(err){toast(err.message||'تعذر إنهاء الوردية.');btn.disabled=false}
  }
 });
 const addNav=()=>{const b=document.getElementById('driver-gps-tab');if(b)b.hidden=!(CU&&['owner','editor','viewer'].includes(CU.role));const a=document.getElementById('driver-gps-archive-tab');if(a)a.hidden=!(CU&&['owner','editor'].includes(CU.role))};

 let archivedGps=null, archiveMap=null, archiveLine=null, archiveExpiry=null;
 const archiveMeta=()=>archivedGps?'<p class="sub">تاريخ النسخة: '+esc(archivedGps.createdAt)+' · الورديات: '+archivedGps.shifts.length+' · نقاط GPS: '+archivedGps.points.length+'</p>':'<p class="sub">لا توجد نسخة مسترجعة حاليًا. الاسترجاع مؤقت في ذاكرة الصفحة فقط.</p>';
 function gpsArchivePage(){return '<section class="card"><h2>أرشيف GPS — احتفاظ 30 يومًا</h2><p class="sub">تنزيل نسخة JSON للمسارات الحديثة، ثم استرجاع أي نسخة سابقة وعرضها مؤقتًا على الخريطة. لا تُرفع النسخة إلى قاعدة البيانات.</p><div class="row"><button class="b" id="gps-backup-download">تنزيل نسخة احتياطية لآخر 30 يومًا</button><label class="b s" for="gps-backup-file" style="cursor:pointer">استرجاع نسخة محفوظة</label><input id="gps-backup-file" type="file" accept=".json,application/json" hidden><button class="b s r" id="gps-backup-clear">مسح العرض المؤقت</button></div><div id="gps-archive-meta">'+archiveMeta()+'</div><div id="gps-archive-status" class="sub"></div><div id="gps-archive-routes" class="tw"></div><div id="gps-archive-map" style="height:420px;border-radius:10px;border:1px solid var(--ln);margin-top:12px;z-index:1"></div><p class="sub">تُمسح النسخة المسترجعة من ذاكرة الصفحة تلقائيًا بعد 30 دقيقة أو عند تسجيل الخروج/إعادة تحميل التطبيق.</p></section>'}
 function clearArchivedGps(){archivedGps=null;if(archiveExpiry)clearTimeout(archiveExpiry);archiveExpiry=null;if(archiveLine&&archiveMap)archiveMap.removeLayer(archiveLine);archiveLine=null;const m=$('#gps-archive-meta'),r=$('#gps-archive-routes'),stt=$('#gps-archive-status');if(m)m.innerHTML=archiveMeta();if(r)r.innerHTML='';if(stt)stt.textContent='تم مسح العرض المؤقت.'}
 async function downloadGpsBackup(){
  const status=$('#gps-archive-status');if(status)status.textContent='جارٍ تجهيز نسخة آخر 30 يومًا…';
  const cutoff=new Date(Date.now()-30*86400000).toISOString(),points=[];let from=0;
  for(;;){const q=await sb.from('driver_location_points').select('id,shift_id,driver,latitude,longitude,accuracy_m,speed_mps,heading_deg,captured_at,received_at').gte('captured_at',cutoff).order('captured_at',{ascending:true}).range(from,from+999);if(q.error)throw q.error;points.push(...(q.data||[]));if(!q.data||q.data.length<1000)break;from+=1000}
  const ids=[...new Set(points.map(p=>p.shift_id))],shifts=[];
  for(let i=0;i<ids.length;i+=100){const q=await sb.from('driver_shifts').select('id,driver,vehicle,started_at,ended_at,odometer_start,odometer_end,fuel_start_pct,fuel_end_pct,vehicle_condition_start,vehicle_condition_end').in('id',ids.slice(i,i+100));if(q.error)throw q.error;shifts.push(...(q.data||[]))}
  const backup={format:'driver-wizard-gps-backup',version:1,createdAt:new Date().toISOString(),retentionDays:30,rangeStart:cutoff,rangeEnd:new Date().toISOString(),shifts,points};
  const blob=new Blob([JSON.stringify(backup)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='driver-wizard-gps-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  if(status)status.textContent='تم إنشاء النسخة: '+shifts.length+' وردية و'+points.length+' نقطة GPS. احتفظ بالملف في مكان آمن.';
 }
 function showArchivedRoutes(){
  const host=$('#gps-archive-routes');if(!host||!archivedGps)return;
  host.innerHTML='<table><thead><tr><th>السائق</th><th>السيارة</th><th>بداية الوردية</th><th>نقاط المسار</th><th>العرض</th></tr></thead><tbody>'+archivedGps.shifts.map(s=>{const n=archivedGps.points.filter(p=>p.shift_id===s.id).length;return '<tr><td>'+esc(s.driver)+'</td><td>'+esc(s.vehicle)+'</td><td>'+esc(new Date(s.started_at).toLocaleString('ar-EG'))+'</td><td>'+n+'</td><td><button class="b s" data-archive-route="'+esc(s.id)+'">عرض المسار</button></td></tr>'}).join('')+'</tbody></table>';
  const meta=$('#gps-archive-meta');if(meta)meta.innerHTML=archiveMeta();
 }
 function drawArchivedRoute(id){
  if(!archivedGps)return;const pts=archivedGps.points.filter(p=>p.shift_id===id).sort((a,b)=>new Date(a.captured_at)-new Date(b.captured_at)),sh=archivedGps.shifts.find(s=>s.id===id),status=$('#gps-archive-status');
  if(typeof L==='undefined'){if(status)status.textContent='مكتبة الخريطة غير متاحة.';return}
  if(!archiveMap){archiveMap=L.map('gps-archive-map').setView([30.0444,31.2357],7);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(archiveMap)}
  if(archiveLine)archiveMap.removeLayer(archiveLine);
  const coords=pts.map(p=>[p.latitude,p.longitude]);if(coords.length){archiveLine=L.polyline(coords,{weight:4}).addTo(archiveMap);archiveMap.fitBounds(archiveLine.getBounds().pad(.15))}
  if(status)status.textContent='المسار: '+(sh?sh.driver+' · '+sh.vehicle:'')+' · '+pts.length+' نقطة GPS · عرض مؤقت';
  setTimeout(()=>archiveMap&&archiveMap.invalidateSize(),100);
 }
 async function restoreGpsBackup(file){
  const status=$('#gps-archive-status');if(!file)return;if(file.size>50*1024*1024)throw new Error('حجم النسخة أكبر من 50 ميجابايت.');
  const data=JSON.parse(await file.text());
  if(data.format!=='driver-wizard-gps-backup'||data.version!==1||!Array.isArray(data.shifts)||!Array.isArray(data.points))throw new Error('ملف النسخة غير صالح أو غير متوافق.');
  if(data.points.length>300000||data.shifts.length>10000)throw new Error('النسخة أكبر من الحد المسموح للعرض المؤقت.');
  const ids=new Set(data.shifts.map(s=>s.id));
  for(const p of data.points){if(!ids.has(p.shift_id)||!Number.isFinite(+p.latitude)||+p.latitude < -90||+p.latitude>90||!Number.isFinite(+p.longitude)||+p.longitude < -180||+p.longitude>180||!Number.isFinite(Date.parse(p.captured_at)))throw new Error('تحتوي النسخة على نقاط GPS غير سليمة.')}
  clearArchivedGps();archivedGps=data;showArchivedRoutes();archiveExpiry=setTimeout(clearArchivedGps,30*60*1000);
  if(status)status.textContent='تم استرجاع النسخة مؤقتًا. اختر وردية لعرض مسارها.';
 }

 function gpsPage(){return '<section class="card"><div class="row" style="justify-content:space-between"><div><h2>تتبع السيارات والورديات — GPS</h2><p class="sub">الموقع المباشر متاح فقط أثناء الوردية المفتوحة وبموافقة السائق. يُعد التطبيق متصلًا عند وصول نقطة GPS خلال آخر 5 دقائق.</p></div><button class="b s" id="gps-refresh">تحديث الآن</button></div><div id="gps-status" class="sub">جارٍ تحميل مواقع السيارات…</div><div class="row" style="margin-top:8px"><span class="chip g">● متصل</span><span class="chip r">● غير متصل</span><span class="chip n">الوردية منتهية = التطبيق متوقف عن التتبع</span></div><div id="gps-map" style="height:420px;border-radius:10px;border:1px solid var(--ln);margin-top:12px;z-index:1"></div><div class="tw" style="margin-top:12px"><table><thead><tr><th>السائق</th><th>السيارة</th><th>بداية الوردية</th><th>حالة الوردية</th><th>اتصال التطبيق</th><th>آخر تحديث للموقع</th><th>الدقة</th><th>المسار</th></tr></thead><tbody id="gps-rows"></tbody></table></div><p class="sub">حالة الاتصال تقديرية وتعتمد على آخر نقطة GPS وصلت للخادم: أكثر من 5 دقائق دون تحديث تعني غير متصل. قد يحدث ذلك بسبب ضعف الإنترنت أو صلاحية الموقع أو تعليق التطبيق في الخلفية.</p></section>';
 }
 async function gpsAdminRefresh(){
  if(!(CU&&['owner','editor','viewer'].includes(CU.role))||tab!=='gps')return;
  const status=$('#gps-status');if(status)status.textContent='جارٍ تحديث المواقع…';
  const q=await sb.from('driver_shifts').select('id,driver,vehicle,started_at,odometer_start,ended_at').or('ended_at.is.null,started_at.gte.'+new Date(Date.now()-7*86400000).toISOString()).order('started_at',{ascending:false}).limit(200);
  if(q.error){if(status)status.textContent='تعذر تحميل الورديات: '+q.error.message;return}
  const shifts=q.data||[],ids=shifts.map(x=>x.id);let pts=[];
  if(ids.length){const p=await sb.from('driver_location_points').select('id,shift_id,driver,latitude,longitude,accuracy_m,speed_mps,heading_deg,captured_at').in('shift_id',ids).order('captured_at',{ascending:false}).limit(200);if(p.error){if(status)status.textContent='تعذر تحميل المواقع: '+p.error.message;return}pts=p.data||[]}
  const latest=new Map();pts.forEach(p=>{if(!latest.has(p.shift_id))latest.set(p.shift_id,p)});
  const rows=$('#gps-rows');if(rows)rows.innerHTML=shifts.map(s=>{const p=latest.get(s.id),age=p?Math.max(0,Math.floor((Date.now()-new Date(p.captured_at).getTime())/60000)):null,open=!s.ended_at,connected=open&&p&&age<=5;
   const shiftBadge=open?'<span class="chip g">مفتوحة</span>':'<span class="chip n">منتهية</span>';
   const appBadge=connected?'<span class="chip g">● متصل</span>':'<span class="chip r">● غير متصل</span>';
   const last=p?esc(new Date(p.captured_at).toLocaleTimeString('ar-EG'))+' · '+(age===0?'الآن':age+' د'):'لا توجد نقاط GPS';
   return '<tr><td>'+esc(s.driver)+'</td><td>'+esc(s.vehicle)+'</td><td>'+new Date(s.started_at).toLocaleString('ar-EG')+'</td><td>'+shiftBadge+'</td><td>'+appBadge+'</td><td>'+last+'</td><td>'+(p&&p.accuracy_m!=null?Math.round(p.accuracy_m)+' م':'—')+'</td><td>'+(p?'<button class="b s" data-gps-route="'+esc(s.id)+'">عرض المسار</button>':'—')+'</td></tr>'}).join('')||'<tr><td colspan="8">لا توجد ورديات مسجلة خلال الفترة المحددة.</td></tr>';
  if(status)status.textContent='الورديات المفتوحة: '+shifts.filter(s=>!s.ended_at).length+' · سجل آخر 7 أيام: '+shifts.length+' · آخر فحص '+new Date().toLocaleTimeString('ar-EG');
  if(typeof L==='undefined'){if(status)status.textContent+=' · تعذر تحميل مكتبة الخريطة.';return}
  if(!gpsMap){gpsMap=L.map('gps-map').setView([30.0444,31.2357],7);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(gpsMap)}
  gpsMarkers.forEach(m=>gpsMap.removeLayer(m));gpsMarkers=[];
  pts.filter(p=>latest.get(p.shift_id)===p&&shifts.some(s=>s.id===p.shift_id&&!s.ended_at)).forEach(p=>{const sh=shifts.find(s=>s.id===p.shift_id),age=Math.max(0,Math.floor((Date.now()-new Date(p.captured_at).getTime())/60000)),connected=age<=5,color=connected?'#2e7d4f':'#b3382c';const m=L.circleMarker([p.latitude,p.longitude],{radius:9,color,fillColor:color,fillOpacity:.9,weight:2}).addTo(gpsMap).bindPopup('<b>'+esc(p.driver)+'</b><br>'+esc(sh?.vehicle||'')+'<br>الوردية: مفتوحة<br>التطبيق: '+(connected?'متصل':'غير متصل')+'<br>آخر إرسال: '+new Date(p.captured_at).toLocaleString('ar-EG'));gpsMarkers.push(m)});
  if(gpsMarkers.length)gpsMap.fitBounds(L.featureGroup(gpsMarkers).getBounds().pad(0.2));else gpsMap.setView([30.0444,31.2357],7);
  setTimeout(()=>gpsMap&&gpsMap.invalidateSize(),100);
 }
 async function showRoute(id){
  const status=$('#gps-status');if(status)status.textContent='جارٍ تحميل مسار الوردية…';
  const r=await sb.from('driver_location_points').select('latitude,longitude,captured_at').eq('shift_id',id).order('captured_at',{ascending:true}).limit(3000);
  if(r.error){if(status)status.textContent='تعذر تحميل المسار: '+r.error.message;return}
  if(gpsRoute&&gpsMap)gpsMap.removeLayer(gpsRoute);
  const coords=(r.data||[]).map(p=>[p.latitude,p.longitude]);
  if(coords.length&&gpsMap){gpsRoute=L.polyline(coords,{weight:4}).addTo(gpsMap);gpsMap.fitBounds(gpsRoute.getBounds().pad(0.15))}
  if(status)status.textContent='نقاط المسار المحفوظة: '+coords.length;
 }
 v.addEventListener('click',e=>{
  if(e.target.closest('#gps-refresh'))gpsAdminRefresh();
  if(e.target.closest('#gps-backup-download'))downloadGpsBackup().catch(err=>toast('تعذر تنزيل النسخة: '+err.message));
  if(e.target.closest('#gps-backup-clear'))clearArchivedGps();
  const ab=e.target.closest('[data-archive-route]');if(ab)drawArchivedRoute(ab.dataset.archiveRoute);
  const b=e.target.closest('[data-gps-route]');if(b)showRoute(b.dataset.gpsRoute);
 });
 v.addEventListener('change',e=>{if(e.target&&e.target.id==='gps-backup-file'){restoreGpsBackup(e.target.files&&e.target.files[0]).catch(err=>toast('تعذر استرجاع النسخة: '+err.message));e.target.value=''}});
 render=function(){
  if(CU&&CU.role==='driver'){
   if(gpsAdminTimer){clearInterval(gpsAdminTimer);gpsAdminTimer=null}
   renderBase();addNav();
   if($('#driver-entry-form')){$('#v').insertAdjacentHTML('afterbegin',shiftPanel());if(activeShift)startGps()}
   return;
  }
  if(tab==='gps'&&CU&&['owner','editor','viewer'].includes(CU.role)){
   if(gpsAdminTimer)clearInterval(gpsAdminTimer);
   $('#nv').hidden=false;document.querySelectorAll('#nv button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.t==='gps'));
   $('#v').innerHTML=gpsPage();gpsMap=null;gpsMarkers=[];gpsRoute=null;
   gpsAdminRefresh();gpsAdminTimer=setInterval(gpsAdminRefresh,120000);addNav();return;
  }
  if(tab==='gps-archive'&&CU&&['owner','editor'].includes(CU.role)){
   if(gpsAdminTimer){clearInterval(gpsAdminTimer);gpsAdminTimer=null}
   $('#nv').hidden=false;document.querySelectorAll('#nv button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.t==='gps-archive'));
   $('#v').innerHTML=gpsArchivePage();archiveMap=null;archiveLine=null;showArchivedRoutes();addNav();return;
  }
  if(gpsAdminTimer){clearInterval(gpsAdminTimer);gpsAdminTimer=null}
  renderBase();addNav();
 };
 const oldLogout=$('#rs').onclick;
 $('#rs').addEventListener('click',()=>{stopGps();activeShift=null;clearArchivedGps();if(gpsAdminTimer)clearInterval(gpsAdminTimer);gpsAdminTimer=null});
 addNav();
})();
