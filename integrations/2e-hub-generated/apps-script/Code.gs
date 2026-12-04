/* Shared by Node tests and Apps Script. No tenant data, credentials or platform globals. */
var HubCore = (function () {
  'use strict';
  const schemas = {
    Events:['id','date','time','title','venue','description','url','capacity','status'],
    Inquiries:['createdAt','id','kind','name','email','phone','preferredContact','message','details','status','submissionKey','payloadHash'],
    Reservations:['createdAt','id','eventId','name','email','status','submissionKey','payloadHash'],
    Testimonials:['createdAt','id','name','email','displayName','message','rating','consent','status','publicName','publicText','submissionKey','payloadHash'],
    Notifications:['createdAt','id','entity','recordId','owner','customer']
  };
  const text = v => typeof v === 'string' ? v.trim() : '';
  const fail = (message,status=400) => { const e=new Error(message);e.status=status;throw e; };
  const cell = v => /^[=+\-@\t\r\n]/.test(String(v)) ? "'"+v : v;
  const emailOK = v => v.length<=150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const dateOK = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
  const timeOK = v => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
  const https = v => !v || /^https:\/\/[^\s]+$/i.test(v);
  function validateConfig(c) {
    if(c&&Object.keys(c).some(k=>!['key','businessName','timeZone','modules','requestStatuses','spam','notifications','forms','installation'].includes(k)))fail('Unknown profile option. Keep credentials, IDs and records outside profiles.');
    if(!c || !/^[a-z][a-z0-9-]{1,63}$/.test(c.key)||!text(c.businessName)||!c.modules)fail('Invalid client profile.');
    try {new Intl.DateTimeFormat('en-US',{timeZone:c.timeZone});}catch{fail('Invalid timezone.');}
    if(c.modules.reservations&&!c.modules.events)fail('Reservations require events.');
    if(!Array.isArray(c.requestStatuses)||!c.requestStatuses.includes('new')||c.requestStatuses.some(s=>typeof s!=='string'||!/^[a-z][a-z0-9_]{0,39}$/.test(s)))fail('Use safe request status identifiers including new.');
    if(c.installation&&(!['managed','client-owned'].includes(c.installation.model)||Object.keys(c.installation).some(k=>k!=='model')))fail('Choose managed or client-owned installation.');
    if(!c.notifications||typeof c.notifications.owner!=='boolean'||typeof c.notifications.reservationCustomer!=='boolean')fail('Configure notification options.');
    for(const key of ['events','inquiries','testimonials','reservations'])if(typeof c.modules[key]!=='boolean')fail('Configure all module flags.');
    if(!c.spam||![c.spam.perEmail,c.spam.perMinute,c.spam.windowSeconds].every(n=>Number.isInteger(n)&&n>0))fail('Invalid spam limits.');
    const ids=new Set();
    for(const form of c.forms||[]){
      if(!/^[a-z][a-z0-9-]{0,63}$/.test(form.id)||ids.has(form.id))fail('Invalid/duplicate form ID.');ids.add(form.id);
      const fields=new Set();
      for(const f of form.fields||[]){
        if(!/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(f.key)||['__proto__','constructor','prototype'].includes(f.key)||fields.has(f.key))fail('Invalid/duplicate custom field.');fields.add(f.key);
        if(!['text','textarea','select','date','url','number','checkbox'].includes(f.type))fail('Unsupported custom field.');
        if(f.type==='select'&&(!Array.isArray(f.options)||!f.options.length||f.options.some(x=>typeof x!=='string')))fail('Select options required.');
      }
    }
    if(c.modules.inquiries&&!ids.size)fail('An inquiry form is required.');
    return c;
  }
  function customFields(definition,raw) {
    const source=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};const result={};
    for(const f of definition.fields||[]){
      const value=f.type==='checkbox'?source[f.key]===true:text(source[f.key]);
      if(f.required&&!value)fail('Please complete '+f.label+'.');
      if(f.type==='checkbox'){result[f.key]=value;continue;}
      if(value.length>(f.maxLength||1000))fail(f.label+' is too long.');
      if(value&&f.type==='select'&&!f.options.includes(value))fail('Please check '+f.label+'.');
      if(value&&f.type==='date'&&!dateOK(value))fail('Please check '+f.label+'.');
      if(value&&f.type==='url'&&!https(value))fail('Please use an HTTPS link.');
      if(value&&f.type==='number'&&(!Number.isFinite(Number(value))||(f.min!==undefined&&Number(value)<f.min)||(f.max!==undefined&&Number(value)>f.max)))fail('Please check '+f.label+'.');
      result[f.key]=value;
    }
    return result; // Ignore arbitrary extra keys; never accept client-chosen schema or statuses.
  }
  function person(input) {
    const p={name:text(input.name),email:text(input.email).toLowerCase(),phone:text(input.phone),preferredContact:text(input.preferredContact)||'email'};
    if(input.website||p.name.length<2||p.name.length>100||!emailOK(p.email))fail('Please check your name and email.');
    const digits=p.phone.replace(/\D/g,'');
    if(!['email','phone','text'].includes(p.preferredContact)||(p.phone&&(!/^[+0-9() .-]+$/.test(p.phone)||p.phone.length>30||digits.length<7||digits.length>15))||(p.preferredContact!=='email'&&!p.phone))fail('Please check your phone and contact preference.');
    return p;
  }
  function publishedEvents(ctx) {
    const confirmed={};
    if(ctx.config.modules.reservations)ctx.store.rows('Reservations').filter(r=>text(r.status).toLowerCase()==='confirmed').forEach(r=>{confirmed[r.eventId]=(confirmed[r.eventId]||0)+1;});
    return ctx.store.rows('Events').filter(r=>text(r.id)&&text(r.status).toLowerCase()==='published'&&dateOK(r.date)&&r.date>=ctx.today&&timeOK(r.time)&&text(r.title)&&https(text(r.url))&&(!ctx.config.modules.reservations||/^[1-9]\d*$/.test(String(r.capacity))))
      .map(r=>({id:r.id,date:r.date,time:r.time,title:r.title,venue:r.venue,description:r.description,url:r.url,...(ctx.config.modules.reservations?{spotsLeft:Math.max(0,Number(r.capacity)-(confirmed[r.id]||0))}:{})}))
      .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  }
  function publicTestimonials(ctx) {
    return ctx.store.rows('Testimonials').filter(r=>text(r.status).toLowerCase()==='approved'&&String(r.consent).toLowerCase()==='true'&&text(r.publicName)&&text(r.publicText))
      .map(r=>({id:r.id,name:r.publicName,text:r.publicText,rating:Number(r.rating)||null}));
  }
  function submit(entity,data,input,ctx) {
    const key=text(input.submissionKey);if(key&&!/^[a-zA-Z0-9_-]{8,100}$/.test(key))fail('Invalid submission key.');
    const fingerprint=ctx.hash(JSON.stringify(data));
    return ctx.withLock(()=>{
      if(key){const previous=ctx.store.rows(entity).find(r=>r.submissionKey===key);if(previous){if(previous.payloadHash!==fingerprint)fail('This submission key was already used.',409);return receipt(entity,previous.id);}}
      if(!ctx.limit(data.email))fail('Please wait before submitting again.',429);
      if(entity==='Reservations'){
        const event=publishedEvents(ctx).find(e=>e.id===data.eventId);if(!event)fail('This event is unavailable.',404);if(event.spotsLeft<1)fail('This event is full.',409);
        if(ctx.store.rows(entity).some(r=>r.eventId===data.eventId&&r.email.toLowerCase()===data.email&&r.status==='confirmed'))fail('This email already has a reservation.',409);
      }
      const record={createdAt:ctx.now,id:ctx.uuid(),...data,submissionKey:key,payloadHash:fingerprint};
      ctx.store.append(entity,Object.fromEntries(Object.entries(record).map(([k,v])=>[k,typeof v==='string'?cell(v):v])));
      // Delivery failures cannot undo a persisted request/reservation.
      try{ctx.notify(entity,record);}catch{ctx.log('Notification setup failed for '+entity+' '+record.id);}
      return receipt(entity,record.id);
    });
  }
  function receipt(entity,id){return entity==='Reservations'?{ok:true,reservationId:id}:{ok:true,message:entity==='Testimonials'?'Thank you. Your testimonial is awaiting review.':'Your request is saved. It is not a confirmed appointment.'};}
  function dispatch(input,ctx) {
    try{
      const c=ctx.config;
      if(input.action==='events'&&c.modules.events)return {ok:true,events:publishedEvents(ctx)};
      if(input.action==='testimonials'&&c.modules.testimonials)return {ok:true,testimonials:publicTestimonials(ctx)};
      if(input.action==='inquire'&&c.modules.inquiries){
        const p=person(input),form=(c.forms||[]).find(f=>f.id===input.kind);if(!form)fail('Choose an inquiry type.');
        const message=text(input.message);if(message.length<10||message.length>3000)fail('Please enter a note between 10 and 3000 characters.');
        return submit('Inquiries',{...p,kind:form.id,message,details:JSON.stringify(customFields(form,input.details)),status:'new'},input,ctx);
      }
      if(input.action==='testimonial'&&c.modules.testimonials){
        const p=person(input),displayName=text(input.displayName),message=text(input.message),rating=Number(input.rating);
        if(input.consent!==true||displayName.length<2||displayName.length>80||message.length<10||message.length>1500||!Number.isInteger(rating)||rating<1||rating>5)fail('Please complete the testimonial and publishing consent.');
        return submit('Testimonials',{name:p.name,email:p.email,displayName,message,rating,consent:true,status:'pending',publicName:displayName,publicText:message},input,ctx);
      }
      if(input.action==='reserve'&&c.modules.reservations){const p=person(input),eventId=text(input.eventId);if(!eventId)fail('Choose an event.');return submit('Reservations',{eventId,name:p.name,email:p.email,status:'confirmed'},input,ctx);}
      return {ok:false,status:404,error:'This feature is unavailable.'};
    }catch(e){return {ok:false,status:e.status||500,error:e.status?e.message:'The request could not be confirmed. Contact the business before resubmitting.'};}
  }
  return {schemas,validateConfig,customFields,dateOK,timeOK,publishedEvents,publicTestimonials,dispatch,cell};
})();
if(typeof module!=='undefined')module.exports=HubCore;

var HubProfile = {
  "key": "chaotically-enchanted",
  "businessName": "Chaotically Enchanted",
  "timeZone": "America/Chicago",
  "modules": {
    "events": true,
    "inquiries": true,
    "testimonials": true,
    "reservations": false
  },
  "requestStatuses": [
    "new",
    "reviewing",
    "quoted",
    "in_progress",
    "completed",
    "closed"
  ],
  "spam": {
    "perEmail": 4,
    "perMinute": 30,
    "windowSeconds": 600
  },
  "notifications": {
    "owner": true,
    "reservationCustomer": false
  },
  "forms": [
    {
      "id": "custom-design",
      "label": "Custom design request",
      "fields": [
        {
          "key": "idea",
          "label": "What would you like designed?",
          "type": "textarea",
          "required": true,
          "maxLength": 1500
        },
        {
          "key": "timeframe",
          "label": "Preferred timeframe (optional)",
          "type": "text",
          "maxLength": 200
        },
        {
          "key": "reference",
          "label": "Reference link (optional)",
          "type": "url",
          "maxLength": 500
        }
      ]
    },
    {
      "id": "general",
      "label": "General inquiry",
      "fields": [
        {
          "key": "subject",
          "label": "Subject",
          "type": "text",
          "required": true,
          "maxLength": 120
        }
      ]
    }
  ],
  "installation": {
    "model": "managed"
  }
};
/* Private standalone Apps Script adapter. Configure private Script Properties; never browser code. */
function hubSettings_() {
  const p=PropertiesService.getScriptProperties().getProperties();
  if(!p.SHEET_ID||!p.OWNER_EMAIL||!p.BACKEND_OWNER_EMAIL||!p.SHARED_SECRET||p.SHARED_SECRET.length<32)throw new Error('Complete private Script Properties first.');
  return p;
}
function hubSheet_(){return SpreadsheetApp.openById(hubSettings_().SHEET_ID);}
function hubRows_(name){
  const sh=hubSheet_().getSheetByName(name), headers=HubCore.schemas[name];
  if(!sh||!headers)throw new Error('Run the hub installer.');
  if(JSON.stringify(sh.getRange(1,1,1,headers.length).getDisplayValues()[0])!==JSON.stringify(headers))throw new Error('Unexpected sheet headers.');
  if(sh.getLastRow()<2)return [];
  return sh.getRange(2,1,sh.getLastRow()-1,headers.length).getDisplayValues().map(row=>Object.fromEntries(headers.map((key,i)=>[key,row[i]])));
}
function hubHash_(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');}
function hubContext_(){
  const c=HubCore.validateConfig(HubProfile);
  return {config:c,today:Utilities.formatDate(new Date(),c.timeZone,'yyyy-MM-dd'),now:new Date().toISOString(),uuid:()=>Utilities.getUuid(),hash:hubHash_,
    store:{rows:hubRows_,append:(name,row)=>{
      hubRows_(name);hubSheet_().getSheetByName(name).appendRow(HubCore.schemas[name].map(k=>row[k]===undefined?'':row[k]));SpreadsheetApp.flush();
    }},
    withLock:fn=>{const lock=LockService.getScriptLock();lock.waitLock(20000);try{return fn();}finally{lock.releaseLock();}},
    limit:email=>{
      // Invoked under the same script lock as writes. Persistent counters survive cache eviction.
      const props=PropertiesService.getScriptProperties(),now=Date.now(),c=HubProfile.spam;
      const keys=[['RATE_EMAIL_'+hubHash_(email),c.windowSeconds*1000,c.perEmail],['RATE_GLOBAL',60000,c.perMinute]];
      const counters=keys.map(([key,windowMs,max])=>{let item;try{item=JSON.parse(props.getProperty(key)||'null');}catch{}if(!item||now-item.start>=windowMs)item={start:now,count:0};return {key,item,max};});
      if(counters.some(x=>x.item.count>=x.max))return false;
      // Bound property growth and discard expired email counters. No raw email is retained here.
      const all=props.getProperties();Object.keys(all).filter(k=>k.indexOf('RATE_EMAIL_')===0).forEach(k=>{try{if(now-JSON.parse(all[k]).start>=c.windowSeconds*1000)props.deleteProperty(k);}catch{props.deleteProperty(k);}});
      counters.forEach(x=>{x.item.count++;props.setProperty(x.key,JSON.stringify(x.item));});return true;
    },notify:hubNotify_,log:message=>console.warn(message)};
}
function doPost(e){
  let result;
  try{
    const raw=e&&e.postData&&e.postData.contents;if(!raw||raw.length>24000)throw new Error('Invalid body');
    const input=JSON.parse(raw),secret=hubSettings_().SHARED_SECRET;
    // No public Sheet reads or owner operations; this deployment is called by the server proxy only.
    if(input.secret!==secret)result={ok:false,status:403,error:'Forbidden.'};
    else result=HubCore.dispatch(input,hubContext_());
  }catch(error){result={ok:false,status:503,error:'The business hub is temporarily unavailable.'};}
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(){return ContentService.createTextOutput(JSON.stringify({ok:false,error:'Use the website integration.'})).setMimeType(ContentService.MimeType.JSON);}
function hubNotify_(entity,record){
  const settings=hubSettings_(),sh=hubSheet_().getSheetByName('Notifications');
  const owner=HubProfile.notifications.owner!==false,customer=entity==='Reservations'&&HubProfile.notifications.reservationCustomer===true;
  sh.appendRow([new Date().toISOString(),Utilities.getUuid(),entity,record.id,owner?'pending':'disabled',customer?'pending':'disabled']);const row=sh.getLastRow();SpreadsheetApp.flush();
  const send=(column,to,subject,body)=>{
    // Record attempted before sending: interrupted deliveries require owner review, never blind retries.
    sh.getRange(row,column).setValue('attempted');SpreadsheetApp.flush();
    try{MailApp.sendEmail({to,subject,body,name:HubProfile.businessName});sh.getRange(row,column).setValue('sent');}
    catch(error){sh.getRange(row,column).setValue('failed');}SpreadsheetApp.flush();
  };
  if(owner)send(5,settings.OWNER_EMAIL,HubProfile.businessName+' — new '+entity.toLowerCase(),
    'New record '+record.id+'\n'+Object.entries(record).filter(([key])=>!['submissionKey','payloadHash'].includes(key)).map(([key,value])=>key+': '+value).join('\n')+'\n\nManage this record in your private Google Sheet.');
  if(customer)send(6,record.email,HubProfile.businessName+' — reservation saved','Your reservation reference is '+record.id+'.\nEvent reference: '+record.eventId+'\nContact the business to change or cancel your reservation. Payment is separate.');
}

/* Owner-run installer. No web-accessible administration functions. */
function hubInstallationModel_(){return HubProfile.installation ? HubProfile.installation.model : 'managed';}
function hubPrivateProjectCheck_(operator){
  // A bound project inherits Sheet editors. Only a private, standalone project is acceptable.
  if(SpreadsheetApp.getActiveSpreadsheet())throw new Error('Use a standalone project at script.google.com, never Extensions > Apps Script.');
  const file=DriveApp.getFileById(ScriptApp.getScriptId());
  if(!file.getOwner()||file.getOwner().getEmail().toLowerCase()!==operator.toLowerCase()||file.getSharingAccess()!==DriveApp.Access.PRIVATE||file.getEditors().some(u=>u.getEmail().toLowerCase()!==operator.toLowerCase())||file.getViewers().length)throw new Error('Backend project must be private and owned by the installation operator. Do not share it with Sheet editors.');
}
function hubOwnerCheck_(){
  const p=hubSettings_(),ss=hubSheet_(),owner=ss.getOwner(),operator=p.BACKEND_OWNER_EMAIL.toLowerCase();
  if(!owner||owner.getEmail().toLowerCase()!==operator||Session.getEffectiveUser().getEmail().toLowerCase()!==operator)throw new Error('Installation must be run by the configured backend owner who owns this spreadsheet. Shared Drive ownership is not supported.');
  hubPrivateProjectCheck_(operator);
  if(p.HUB_TENANT_KEY&&p.HUB_TENANT_KEY!==HubProfile.key)throw new Error('This project belongs to another client. Create a separate project.');
  return ss;
}
function hubEnabledSheets_(){return ['Events','Inquiries','Testimonials','Reservations'].filter(n=>HubProfile.modules[n.toLowerCase()]).concat('Notifications');}
function installBusinessHub(){
  const ss=hubOwnerCheck_();HubCore.validateConfig(HubProfile);
  PropertiesService.getScriptProperties().setProperty('HUB_TENANT_KEY',HubProfile.key);
  ss.setSpreadsheetTimeZone(HubProfile.timeZone);
  if(!PropertiesService.getScriptProperties().getProperty('DASHBOARD_INSTALLED_'+ss.getId())){
    for(const name of ['Open Requests','Review Testimonials'])if(ss.getSheetByName(name))throw new Error('Existing '+name+' needs review before installation.');
    const start=ss.getSheetByName('Start Here');if(start&&start.getLastRow()&&ss.getSheetByName('Hub Instructions'))throw new Error('Hub Instructions already exists; review before installation.');
  }
  // Validate ALL existing schemas before creating anything. Existing records are never rewritten.
  hubEnabledSheets_().forEach(name=>{const sh=ss.getSheetByName(name),h=HubCore.schemas[name];if(sh&&sh.getLastRow()&&JSON.stringify(sh.getRange(1,1,1,h.length).getDisplayValues()[0])!==JSON.stringify(h))throw new Error('Unexpected headers in '+name+'. Installation stopped.');});
  hubEnabledSheets_().forEach(name=>{
    const sh=ss.getSheetByName(name)||ss.insertSheet(name),h=HubCore.schemas[name];
    if(!sh.getLastRow())sh.getRange(1,1,1,h.length).setValues([h]);
    sh.setFrozenRows(1);sh.getRange(1,1,1,h.length).setFontWeight('bold').setBackground('#e3e9e3');
    const rows=sh.getMaxRows()-1;
    const list=(column,values)=>sh.getRange(2,h.indexOf(column)+1,rows,1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values,true).setAllowInvalid(false).build());
    if(name==='Events'){
      list('status',['draft','published','cancelled']);
      sh.getRange(2,2,rows,2).setNumberFormat('@'); // ISO date and HH:mm stay unambiguous strings.
      if(HubProfile.modules.reservations)sh.getRange(2,8,rows,1).setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThan(0).setAllowInvalid(false).build());
    }
    if(name==='Inquiries')list('status',HubProfile.requestStatuses);
    if(name==='Testimonials')list('status',['pending','approved','rejected']);
    if(name==='Reservations')list('status',['confirmed','cancelled']);
    const editable={Events:['date','time','title','venue','description','url','capacity','status'],Inquiries:['status'],Testimonials:['status','publicName','publicText'],Reservations:['status'],Notifications:[]}[name];
    hubProtectSheet_(sh,editable.map(k=>sh.getRange(2,h.indexOf(k)+1,rows,1)),'2e table '+name);
    h.filter(k=>!editable.includes(k)).forEach(k=>hubProtect_(sh.getRange(1,h.indexOf(k)+1,sh.getMaxRows(),1),'2e system: '+name+'.'+k));
  });
  hubInstallDashboard_(ss);
  if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='businessHubOnEdit'))ScriptApp.newTrigger('businessHubOnEdit').forSpreadsheet(ss).onEdit().create();
  return 'Installed. Review Start Here, then test before deploying.';
}
function hubProtect_(range,label){
  const sh=range.getSheet();let protection=sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).find(p=>p.getDescription()===label);
  if(!protection)protection=range.protect().setDescription(label);else protection.setRange(range);
  hubRestrictProtection_(protection);
}
function hubProtectSheet_(sh,editable,label){
  let protection=sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).find(p=>p.getDescription()===label);
  if(!protection)protection=sh.protect().setDescription(label);
  protection.setUnprotectedRanges(editable);hubRestrictProtection_(protection);
}
function hubRestrictProtection_(protection){
  protection.setWarningOnly(false);
  const owner=hubSettings_().BACKEND_OWNER_EMAIL;protection.addEditor(owner);
  const others=protection.getEditors().filter(u=>u.getEmail().toLowerCase()!==owner.toLowerCase());if(others.length)protection.removeEditors(others);
  if(protection.canDomainEdit())protection.setDomainEdit(false);
}
function businessHubOnEdit(e){
  if(!e||!e.range||e.range.getSheet().getName()!=='Events'||!HubProfile.modules.events)return;
  if(e.source.getId()!==hubSettings_().SHEET_ID)return;
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{const sh=e.range.getSheet();for(let row=Math.max(2,e.range.getRow());row<=e.range.getLastRow();row++)if(sh.getRange(row,4).getDisplayValue()&&!sh.getRange(row,1).getValue())sh.getRange(row,1).setValue(Utilities.getUuid());SpreadsheetApp.flush();}finally{lock.releaseLock();}
}
function hubDashboardPlan_(){
  const m=HubProfile.modules, upcoming='Events!I2:I="published",IFERROR(DATEVALUE(Events!B2:B),0)>=TODAY(),Events!A2:A<>""';
  const plan=[['Business hub',null],[HubProfile.businessName,null],['Upcoming published events',m.events?'=IFERROR(ROWS(FILTER(Events!A2:A,'+upcoming+')),0)':'=0'],['Open inquiries',m.inquiries?'=SUM(COUNTIF(Inquiries!J2:J,{'+HubProfile.requestStatuses.filter(s=>!['closed','completed'].includes(s)).map(s=>'"'+s+'"').join(',')+'}))':'=0'],['Testimonials awaiting review',m.testimonials?'=COUNTIF(Testimonials!I2:I,"pending")':'=0']];
  if(m.reservations){
    plan.push(['Upcoming capacity','=IFERROR(SUM(FILTER(Events!H2:H,'+upcoming+')),0)']);
    plan.push(['Confirmed upcoming reservations','=IFERROR(SUM(MAP(FILTER(Events!A2:A,'+upcoming+'),LAMBDA(id,COUNTIFS(Reservations!C2:C,id,Reservations!F2:F,"confirmed")))),0)']);
    plan.push(['Remaining spaces','=MAX(0,B6-B7)'],['Overall occupancy','=IFERROR(B7/B6,0)']);
  }
  return plan;
}
function hubInstallDashboard_(ss){
  const props=PropertiesService.getScriptProperties(),marker='DASHBOARD_INSTALLED_'+ss.getId();
  if(props.getProperty(marker))return; // Never silently overwrite dashboard edits on reinstallation.
  let sh=ss.getSheetByName('Start Here');
  if(sh&&sh.getLastRow()){
    const backupName='Hub Instructions';if(ss.getSheetByName(backupName))throw new Error('Hub Instructions already exists. Review before installing dashboard.');
    // Entire original instructions tab survives, including formulas, formatting and links.
    sh.setName(backupName);sh=null;
  }
  sh=ss.insertSheet('Start Here',0);const plan=hubDashboardPlan_();
  plan.forEach(([label,formula],i)=>{sh.getRange(i+1,1).setValue(label);if(formula)sh.getRange(i+1,2).setFormula(formula);});
  if(HubProfile.modules.reservations)sh.getRange(9,2).setNumberFormat('0%');
  let row=plan.length+3;
  if(HubProfile.modules.events){
    sh.getRange(row,1,1,HubProfile.modules.reservations?8:4).setValues([HubProfile.modules.reservations?['Date','Event','Venue','Capacity','Confirmed','Remaining','Occupancy','Progress']:['Date','Event','Venue','Status']]);row++;
    const condition='Events!I2:I="published",IFERROR(DATEVALUE(Events!B2:B),0)>=TODAY(),Events!A2:A<>""';
    let formula='=IFERROR(SORT(FILTER({Events!B2:B,Events!D2:D,Events!E2:E,Events!I2:I},'+condition+'),1,TRUE),"No upcoming published events")';
    if(HubProfile.modules.reservations)formula='=IFERROR(LET(e,SORT(FILTER({Events!B2:B,Events!D2:D,Events!E2:E,Events!H2:H,Events!A2:A},'+condition+'),1,TRUE),ids,CHOOSECOLS(e,5),cap,CHOOSECOLS(e,4),booked,MAP(ids,LAMBDA(id,COUNTIFS(Reservations!C2:C,id,Reservations!F2:F,"confirmed"))),ratio,MAP(cap,booked,LAMBDA(c,b,IFERROR(b/c,0))),HSTACK(CHOOSECOLS(e,1,2,3,4),booked,MAP(cap,booked,LAMBDA(c,b,MAX(0,c-b))),ratio,MAP(ratio,LAMBDA(r,SPARKLINE(MIN(1,r),{"charttype","bar";"max",1;"color1","#6b8074"}))))),"No upcoming published events")';
    sh.getRange(row,1).setFormula(formula);
    // Separate native tabs keep variable-length array output from colliding with instructions or requests.
    hubProtect_(sh.getRange(row,1,sh.getMaxRows()-row+1,8),'2e dashboard events');
  }
  if(HubProfile.modules.inquiries)hubQueue_(ss,'Open Requests','Inquiries',10,HubProfile.requestStatuses.filter(s=>!['closed','completed'].includes(s)));
  if(HubProfile.modules.testimonials)hubQueue_(ss,'Review Testimonials','Testimonials',9,['pending']);
  // Keep instructions directly above the expanding table and in their original retained tab.
  const instructions=ss.getSheetByName('Hub Instructions');
  sh.getRange(plan.length+1,1).setValue(instructions?'Existing instructions retained in “Hub Instructions” (unchanged).':'Instructions: Events use YYYY-MM-DD dates and HH:mm times. Set status to published to list. Manage requests in Open Requests / Inquiries.');
  sh.getRange(plan.length+2,1).setValue('Notifications: sent / failed / attempted; review failures manually. Never resubmit a saved request to retry email.');
  sh.setColumnWidth(1,230);sh.setColumnWidth(2,230);sh.getRange(1,1).setFontSize(20).setFontWeight('bold');sh.setFrozenRows(2);
  hubProtect_(sh.getRange(1,1,plan.length,2),'2e dashboard metrics');
  hubProtectSheet_(sh,[],'2e dashboard');
  props.setProperty(marker,'1');
}
function hubQueue_(ss,name,source,statusColumn,statuses){
  if(ss.getSheetByName(name))throw new Error('Existing '+name+' needs review; nothing will be overwritten.');
  const sh=ss.insertSheet(name),headers=HubCore.schemas[source];sh.getRange(1,1,1,headers.length).setValues([headers]);
  const col=String.fromCharCode(64+statusColumn),last=String.fromCharCode(64+headers.length);
  sh.getRange(2,1).setFormula('=IFERROR(FILTER('+source+'!A2:'+last+',REGEXMATCH('+source+'!'+col+'2:'+col+',"^('+statuses.join('|')+')$")),"No items awaiting response")');
  sh.setFrozenRows(1);hubProtectSheet_(sh,[],'2e view '+name);hubProtect_(sh.getRange(1,1,sh.getMaxRows(),headers.length),'2e queue '+name);
}

/* Run from the editor as 2e Studio (default), never exposed by the web gateway. */
function setupManagedHub(){
  if(hubInstallationModel_()!=='managed')throw new Error('This package is configured for client-owned installation.');
  return hubProvision_();
}
function setupClientOwnedHub(){
  if(hubInstallationModel_()!=='client-owned')throw new Error('Generate a client-owned package first.');
  return hubProvision_();
}
function hubProvision_(){
  HubCore.validateConfig(HubProfile);
  const props=PropertiesService.getScriptProperties(),operator=Session.getEffectiveUser().getEmail().toLowerCase();
  if(!operator)throw new Error('Sign into the installation owner account.');
  hubPrivateProjectCheck_(operator);
  const p=props.getProperties();
  if(p.BACKEND_OWNER_EMAIL&&p.BACKEND_OWNER_EMAIL.toLowerCase()!==operator)throw new Error('Wrong installation account.');
  if(p.HUB_TENANT_KEY&&p.HUB_TENANT_KEY!==HubProfile.key)throw new Error('Another client is already configured. Use a new project.');
  if(p.SHEET_ID&&!p.HUB_TENANT_KEY)throw new Error('An existing Sheet is configured without a tenant marker. Review manually; automatic provisioning will not adopt it.');
  const valid=email=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const editors=(p.CLIENT_EDITOR_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  if(!valid(p.OWNER_EMAIL||'')||editors.some(e=>!valid(e)))throw new Error('Set approved OWNER_EMAIL and optional comma-separated CLIENT_EDITOR_EMAILS in private Script Properties.');
  if(p.SHARED_SECRET&&p.SHARED_SECRET.length<32)throw new Error('Use a unique secret of at least 32 characters, or leave blank to generate.');
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    props.setProperty('BACKEND_OWNER_EMAIL',operator);props.setProperty('HUB_TENANT_KEY',HubProfile.key);
    if(!p.SHARED_SECRET)props.setProperty('SHARED_SECRET',Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,''));
    // Persist the ID immediately so reruns resume this client's Sheet, never create duplicates.
    if(!p.SHEET_ID)props.setProperty('SHEET_ID',SpreadsheetApp.create(HubProfile.businessName+' — Business Hub').getId());
    const ss=hubOwnerCheck_(),file=DriveApp.getFileById(ss.getId());
    file.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);file.setShareableByEditors(false);
    // On initial provisioning refuse unexpected individual access; never remove collaborators silently.
    const allowed=[operator,...editors];
    if(file.getEditors().some(u=>!allowed.includes(u.getEmail().toLowerCase()))||file.getViewers().length)throw new Error('Unexpected Sheet sharing. Review permissions before proceeding.');
    installBusinessHub();
    // Invite clients only after protections and formulas are in place. Script project stays private.
    editors.filter(e=>e!==operator).forEach(email=>file.addEditor(email));
    return 'Configured '+hubInstallationModel_()+' hub: '+ss.getUrl()+'. Backend and credentials remain private. Deploy and run connected acceptance tests next.';
  }finally{lock.releaseLock();}
}
