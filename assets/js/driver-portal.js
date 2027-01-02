/* واجهة السائق: الإدخال فقط؛ فرض الصلاحيات النهائي يتطلب RLS */
(()=>{
 const css='body[data-role="driver"] #nv,body[data-role="driver"] #al,body[data-role="driver"] #th,body[data-role="driver"] #pr,body[data-role="driver"] #rf,body[data-role="driver"] #sy,body[data-role="driver"] #rg{display:none!important}body[data-role="driver"] #v{max-width:760px}body[data-role="driver"] .driver-panel{background:var(--sf);border:1px solid var(--ln);border-radius:14px;padding:18px;margin:12px 0}body[data-role="driver"] .driver-form{display:grid;gap:12px}body[data-role="driver"] .driver-form label{display:grid;gap:5px;color:var(--mut);font-size:13px}body[data-role="driver"] .driver-form input,body[data-role="driver"] .driver-form select{width:100%;min-height:44px}body[data-role="driver"] .driver-type{display:flex;gap:8px;flex-wrap:wrap}body[data-role="driver"] .driver-type button{flex:1 1 110px;min-height:44px}';
 const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
 let expenseItems=[],driverPortalReady=false,driverPortalError='';
 const loadAllOriginal=loadAll;
 loadAll=async function(){
  if(!CU||CU.role!=='driver')return loadAllOriginal();
  driverPortalReady=false;driverPortalError='';
  if(!CU.driver_name){driverPortalError='لم يتم ربط هذا الحساب بسائق.';throw new Error(driverPortalError)}
  const pair=await Promise.all([
   sb.from('drivers').select('name').eq('name',CU.driver_name).maybeSingle(),
   sb.from('expense_items').select('name,sort_order').order('sort_order'),
   sb.from('clients').select('name').order('name'),
   sb.from('vehicles').select('plate').order('plate'),
   sb.from('shipments').select('id,serial,ship_date,client,item,vehicle,trips,cubic,price,created_at,canceled_at,cancellation_reason').eq('driver',CU.driver_name).order('created_at',{ascending:false}).limit(30)
  ]);
  if(pair[0].error){driverPortalError=errMsg(pair[0].error);throw pair[0].error}
  if(!pair[0].data){driverPortalError='اسم السائق المرتبط غير موجود في سجل السائقين.';throw new Error(driverPortalError)}
  for(let i=1;i<5;i++)if(pair[i].error){driverPortalError=errMsg(pair[i].error);throw pair[i].error}
  expenseItems=(pair[1].data||[]).map(x=>S(x.name));
  st=fresh();st.m={dr:[CU.driver_name],ex:expenseItems.slice(),cl:(pair[2].data||[]).map(x=>S(x.name)),car:(pair[3].data||[]).map(x=>S(x.plate))};
  st.ship=[];st.driverShipments=pair[4].data||[];st.led=[];st.pay=[];st.inp={};st.adv={};driverPortalReady=true;
 };
 const v=$('#v');
 v.addEventListener('click',async e=>{
  const b=e.target.closest('[data-driver-cancel]');if(!b)return;
  if(!CU||CU.role!=='driver'||!CU.allow_cancel_shipments)return toast('صلاحية إلغاء الشحنات غير مفعّلة لهذا الحساب.');
  const id=Number(b.dataset.driverCancel),reason=$('#driver-cancel-reason-'+id)?.value.trim();
  if(!Number.isSafeInteger(id)||!reason||reason.length<3)return toast('اكتب سبب الإلغاء (3 أحرف على الأقل).');
  if(!confirm('تأكيد إلغاء الشحنة؟ سيتم الاحتفاظ بسجلها وسبب الإلغاء.'))return;
  b.disabled=true;
  try{const auth=await sb.auth.getUser();if(auth.error||!auth.data?.user)throw auth.error||new Error('انتهت جلسة الدخول.');const r=await sb.from('shipments').update({canceled_at:new Date().toISOString(),canceled_by:auth.data.user.id,cancellation_reason:reason}).eq('id',id).is('canceled_at',null).select('id').single();if(r.error)throw r.error;await loadAll();render();toast('تم إلغاء الشحنة مع الاحتفاظ بسجلها.')}catch(err){toast(errMsg(err));b.disabled=false}
 });
 const renderOriginal=render;
 render=function(){
  if(!CU||CU.role!=='driver'){document.body.dataset.role=CU?CU.role:'';$('#nv').hidden=false;return renderOriginal()}
  document.body.dataset.role='driver';$('#nv').hidden=true;
  $('#me').textContent=CU.username+' · سائق';$('#rg').textContent='';$('#sy').textContent='';
  if(!driverPortalReady){$('#v').innerHTML='<section class="driver-panel"><h2>تعذر تهيئة بوابة السائق</h2><p id="driver-init-error" class="sub"></p><p class="sub">يرجى مراجعة مطابقة الاسم وصلاحيات القراءة في قاعدة البيانات.</p></section>';$('#driver-init-error').textContent=driverPortalError||'لم تكتمل قراءة بيانات السائق.';return}
  if(!CU.allow_custody&&!CU.allow_expenses&&!CU.allow_gps&&!CU.allow_shipments&&!CU.allow_cancel_shipments){
   $('#v').innerHTML='<section class="driver-panel"><h2>بوابة السائق</h2><p><b>'+String(CU.driver_name).replace(/[&<>"']/g,'')+'</b></p><p class="sub" role="status">لا توجد صلاحيات مفعّلة لحسابك حاليًا. يرجى التواصل مع الإدارة لتفعيل الصلاحيات المطلوبة.</p></section>';return;
  }
  const safe=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const opts=a=>a.map(x=>'<option value="'+safe(O(x))+'">'+safe(O(x))+'</option>').join('');
  const expenseOpts=opts(expenseItems),clientOpts=opts(st.m.cl),vehicleOpts=opts(st.m.car);
  const canRegister=!!(CU.allow_custody||CU.allow_expenses||CU.allow_shipments);
  $('#v').innerHTML='<section class="driver-panel"><h2>بوابة السائق</h2><div class="sub">تسجيل العهد والمصروفات والشحنات فقط</div><p><b>'+safe(CU.driver_name)+'</b></p></section>'+
   (canRegister?'<section class="driver-panel"><h2>تسجيل حركة جديدة</h2><form id="driver-entry-form" class="driver-form">'+
   '<div class="driver-type">'+(CU.allow_custody?'<button type="button" class="b" id="driver-custody" aria-pressed="false">عهدة مستلمة</button>':'')+(CU.allow_expenses?'<button type="button" class="b s" id="driver-expense" aria-pressed="false">مصروف</button>':'')+(CU.allow_shipments?'<button type="button" class="b s" id="driver-shipment" aria-pressed="false">شحنة عميل</button>':'')+'</div>'+
   '<label>التاريخ<input id="driver-date" type="date" value="'+today()+'" required></label>'+
   '<div id="driver-custody-fields"><label>من أين تم تحصيل العهدة؟<select id="driver-source"><option value="ow">الشركة</option><option value="cl">عميل</option><option value="dr">سائق آخر</option><option value="ot">جهة أخرى</option></select></label>'+
   '<div id="driver-source-client-field" hidden><label>العميل<select id="driver-source-client"><option value="">اختر عميلًا</option>'+clientOpts+'<option value="__new">+ إضافة عميل جديد</option></select></label></div>'+
   '<div id="driver-source-client-new-field" hidden><label>اسم العميل الجديد<input id="driver-source-client-new" maxlength="200" dir="auto"></label></div>'+
   '<div id="driver-source-text-field" hidden><label id="driver-source-text-label">اسم الجهة<input id="driver-source-text" maxlength="200" dir="auto"></label></div></div>'+
   '<div id="driver-expense-field" hidden><label>بند المصروف<select id="driver-expense-item"><option value="">اختر بندًا موجودًا</option>'+expenseOpts+'</select></label></div>'+
   '<div id="driver-shipment-fields" hidden><label>العميل<select id="driver-shipment-client"><option value="">اختر عميلًا</option>'+clientOpts+'<option value="__new">+ إضافة عميل جديد</option></select></label>'+
   '<div id="driver-shipment-client-new-field" hidden><label>اسم العميل الجديد<input id="driver-shipment-client-new" maxlength="200" dir="auto"></label></div>'+
   '<label>السيارة<select id="driver-shipment-vehicle"><option value="">اختر سيارة</option>'+vehicleOpts+'<option value="__new">+ إضافة سيارة جديدة</option></select></label>'+
   '<div id="driver-shipment-vehicle-new-field" hidden><label>رقم السيارة الجديدة<input id="driver-shipment-vehicle-new" maxlength="40" dir="auto"></label></div>'+
   '<label>الصنف<select id="driver-shipment-item"><option value="رمل">رمل</option><option value="سن1">سن 1</option><option value="سن2">سن 2</option></select></label>'+
   '<label>عدد النقلات<input id="driver-shipment-trips" type="number" min="1" step="1" value="1" inputmode="numeric"></label>'+
   '<label>الكمية بالمتر المكعب<input id="driver-shipment-cubic" type="number" min="0.01" step="0.01" inputmode="decimal"></label>'+
   '<label>سعر المتر بالجنيه<input id="driver-shipment-price" type="number" min="0.01" step="0.01" inputmode="decimal"></label>'+
   '<p class="sub" id="driver-shipment-total">إجمالي قيمة الشحنة: 0.00 جنيه</p></div>'+
   '<label id="driver-amount-field">المبلغ بالجنيه<input id="driver-amount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00"></label>'+
   '<label id="driver-note-field">ملاحظة (اختياري)<input id="driver-note" type="text" maxlength="500" dir="auto"></label>'+
   '<p class="sub">تُسجّل الحركة باسمك تلقائيًا. لا يمكنك تعديل الشحنات أو الحركات أو حذفها.</p>'+
   '<button class="b" id="driver-submit" type="submit">تسجيل</button><p id="driver-message" class="sub" role="status" aria-live="polite"></p></form></section>':'')+(CU.allow_cancel_shipments?'<section class="driver-panel"><h2>شحناتي المسجلة</h2><p class="sub">إلغاء الشحنات التي سجلتها بنفسك فقط، مع الاحتفاظ بسجل الشحنة وسبب الإلغاء.</p><div class="tw"><table><thead><tr><th>رقم</th><th>التاريخ</th><th>العميل</th><th>السيارة</th><th>الكمية</th><th>الحالة / الإجراء</th></tr></thead><tbody>'+(st.driverShipments||[]).map(r=>'<tr><td>'+safe(r.serial)+'</td><td>'+safe(r.ship_date)+'</td><td>'+safe(r.client)+'</td><td>'+safe(r.vehicle)+'</td><td>'+safe(r.cubic)+' م³</td><td>'+(r.canceled_at?'<span class="chip r">ملغاة</span><div class="sub">'+safe(r.cancellation_reason||'')+'</div>':'<input id="driver-cancel-reason-'+safe(r.id)+'" maxlength="500" placeholder="سبب الإلغاء" style="min-width:140px"><button type="button" class="b r s" data-driver-cancel="'+safe(r.id)+'">إلغاء الشحنة</button>')+'</td></tr>').join('')+'</tbody></table></div></section>':'');
  let kind=CU.allow_custody?'c':CU.allow_expenses?'x':CU.allow_shipments?'s':null;
  const custody=$('#driver-custody'),expense=$('#driver-expense'),shipment=$('#driver-shipment');
  const custodyFields=$('#driver-custody-fields'),expenseField=$('#driver-expense-field'),shipmentFields=$('#driver-shipment-fields');
  const amountField=$('#driver-amount-field'),noteField=$('#driver-note-field'),amountInput=$('#driver-amount');
  const source=$('#driver-source'),sourceClient=$('#driver-source-client');
  const sourceClientField=$('#driver-source-client-field'),sourceClientNewField=$('#driver-source-client-new-field'),sourceTextField=$('#driver-source-text-field');
  const shipmentClient=$('#driver-shipment-client'),shipmentVehicle=$('#driver-shipment-vehicle');
  const shipmentClientNewField=$('#driver-shipment-client-new-field'),shipmentVehicleNewField=$('#driver-shipment-vehicle-new-field');
  const trips=$('#driver-shipment-trips'),cubic=$('#driver-shipment-cubic'),price=$('#driver-shipment-price');
  const showSource=()=>{sourceClientField.hidden=source.value!=='cl';sourceClientNewField.hidden=source.value!=='cl'||sourceClient.value!=='__new';sourceTextField.hidden=source.value!=='dr'&&source.value!=='ot';$('#driver-source-text-label').firstChild.textContent=source.value==='dr'?'اسم السائق الآخر':'اسم الجهة الأخرى'};
  const showShipmentLookups=()=>{shipmentClientNewField.hidden=shipmentClient.value!=='__new';shipmentVehicleNewField.hidden=shipmentVehicle.value!=='__new'};
  const updateTotal=()=>{$('#driver-shipment-total').textContent='إجمالي قيمة الشحنة: '+((Number(trips.value)||0)*(Number(cubic.value)||0)*(Number(price.value)||0)).toFixed(2)+' جنيه'};
  const choose=k=>{kind=k;if(custody){custody.className=k==='c'?'b':'b s';custody.setAttribute('aria-pressed',String(k==='c'))}if(expense){expense.className=k==='x'?'b':'b s';expense.setAttribute('aria-pressed',String(k==='x'))}if(shipment){shipment.className=k==='s'?'b':'b s';shipment.setAttribute('aria-pressed',String(k==='s'))}custodyFields.hidden=k!=='c';expenseField.hidden=k!=='x';shipmentFields.hidden=k!=='s';amountField.hidden=k==='s';noteField.hidden=k==='s';amountInput.required=k!=='s';$('#driver-expense-item').required=k==='x';};
  if(custody)custody.onclick=()=>choose('c');if(expense)expense.onclick=()=>choose('x');if(shipment)shipment.onclick=()=>choose('s');if(kind)choose(kind);else{custodyFields.hidden=true;expenseField.hidden=true;shipmentFields.hidden=true;amountField.hidden=true;noteField.hidden=true}
  source.onchange=showSource;sourceClient.onchange=showSource;shipmentClient.onchange=showShipmentLookups;shipmentVehicle.onchange=showShipmentLookups;
  [trips,cubic,price].forEach(x=>x.addEventListener('input',updateTotal));
  showSource();showShipmentLookups();
  async function ensureLookup(table,column,value,known){
   const clean=value.trim();if(!clean)throw new Error('أدخل الاسم المطلوب.');
   const syncOption=()=>{
    if(!known.some(x=>O(x)===clean))known.push(S(clean));
    const ids=table==='clients'?['#driver-source-client','#driver-shipment-client']:['#driver-shipment-vehicle'];
    ids.forEach(id=>{const sel=$(id);if(!sel||[...sel.options].some(o=>o.value===clean))return;const opt=document.createElement('option');opt.value=clean;opt.textContent=clean;const marker=sel.querySelector('option[value="__new"]');if(marker)sel.insertBefore(opt,marker);else sel.appendChild(opt)});
   };
   if(known.some(x=>O(x)===clean)){syncOption();return clean}
   const ins=await sb.from(table).insert({[column]:clean});
   if(ins.error){
    if(ins.error.code==='23505'){const chk=await sb.from(table).select(column).eq(column,clean).maybeSingle();if(chk.data){syncOption();return clean}}
    throw ins.error;
   }
   syncOption();return clean;
  }
  $('#driver-entry-form').addEventListener('submit',async e=>{
   e.preventDefault();
   const btn=$('#driver-submit'),msg=$('#driver-message'),date=$('#driver-date').value,note=$('#driver-note').value.trim();
   if(!validDate(date)){msg.textContent='أدخل تاريخًا صحيحًا.';return}
   btn.disabled=true;msg.textContent='جارٍ التسجيل...';
   try{
    if(kind==='s'){
     if(!CU.allow_shipments)throw new Error('صلاحية تسجيل الشحنات غير مفعّلة لهذا الحساب.');
     const tripsValue=Number(trips.value),cubicValue=Number(cubic.value),priceValue=Number(price.value);
     if(!Number.isInteger(tripsValue)||tripsValue<=0||!positiveFinite(cubicValue)||!positiveFinite(priceValue)){msg.textContent='أدخل عدد نقلات صحيحًا وكمية وسعرًا أكبر من صفر.';return}
     let clientName=shipmentClient.value,vehicleName=shipmentVehicle.value;
     if(clientName==='__new')clientName=await ensureLookup('clients','name',$('#driver-shipment-client-new').value,st.m.cl);
     if(vehicleName==='__new')vehicleName=await ensureLookup('vehicles','plate',$('#driver-shipment-vehicle-new').value,st.m.car);
     if(!clientName||clientName==='__new'||!st.m.cl.some(x=>O(x)===clientName)||!vehicleName||vehicleName==='__new'||!st.m.car.some(x=>O(x)===vehicleName)){msg.textContent='اختر عميلًا وسيارة أو أضف اسمًا جديدًا.';return}
     const row={ship_date:date,client:clientName,item:$('#driver-shipment-item').value,driver:CU.driver_name,vehicle:vehicleName,trips:tripsValue,cubic:cubicValue,price:priceValue};
     const res=await sb.from('shipments').insert(row);if(res.error)throw res.error;
     msg.textContent='تم تسجيل الشحنة بنجاح.';toast('تم تسجيل الشحنة بنجاح.');
     shipmentClient.value='';shipmentVehicle.value='';$('#driver-shipment-client-new').value='';$('#driver-shipment-vehicle-new').value='';trips.value='1';cubic.value='';price.value='';updateTotal();
     return;
    }
    const amount=Number(amountInput.value);
    if(!positiveFinite(amount)){msg.textContent='أدخل مبلغًا أكبر من صفر.';return}
    const row={entry_date:date,kind:kind,driver:CU.driver_name,amount:amount,note:note||null};
    if(kind==='c'){if(!CU.allow_custody)throw new Error('صلاحية تسجيل العهد غير مفعلة لهذا الحساب.');
     const src=source.value;let name='';
     if(src==='cl'){
      name=sourceClient.value==='__new'?await ensureLookup('clients','name',$('#driver-source-client-new').value,st.m.cl):sourceClient.value;
      if(!name||name==='__new'){msg.textContent='اختر عميلًا أو أضف عميلًا جديدًا.';return}
     }else if(src==='dr'||src==='ot'){
      name=$('#driver-source-text').value.trim();
      if(!name){msg.textContent='اكتب اسم السائق أو الجهة.';return}
      if(src==='dr'&&name===CU.driver_name){msg.textContent='لا يمكن اختيار نفس السائق كمصدر للعهدة.';return}
     }
     row.source_type=src;row.source_name=src==='ow'?null:name;row.charge=src==='ow'?'ow':src==='ot'?'ot':'s';row.charge_name=src==='ot'?name:null;
    }else{
     if(!CU.allow_expenses)throw new Error('صلاحية تسجيل المصروفات غير مفعلة لهذا الحساب.');
     const exp=$('#driver-expense-item').value;if(!expenseItems.some(x=>O(x)===exp)){msg.textContent='اختر بند مصروف من القائمة.';return}
     row.expense_item=O(exp);
    }
    const res=await sb.from('ledger').insert(row);if(res.error)throw res.error;
    amountInput.value='';$('#driver-note').value='';
    if(kind==='x')$('#driver-expense-item').value='';
    else{source.value='ow';sourceClient.value='';$('#driver-source-client-new').value='';$('#driver-source-text').value='';showSource()}
    msg.textContent='تم تسجيل الحركة بنجاح.';toast('تم تسجيل الحركة');
   }catch(err){msg.textContent=errMsg(err);toast(errMsg(err))}
   finally{btn.disabled=false}
  });
 };

})();
