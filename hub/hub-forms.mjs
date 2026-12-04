/* Progressive, dependency-free website adapter. All content uses textContent, never HTML input. */
const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
const key=()=>crypto.randomUUID();
export async function hubRequest(endpoint,payload){
  const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});let result;
  try{result=await response.json();}catch{throw new Error('Could not confirm the response. Please contact the business before submitting again.');}
  if(!response.ok||!result.ok)throw new Error(result.error||'Your request could not be confirmed.');return result;
}
export async function readEvents(endpoint='/api/hub'){const r=await fetch(endpoint+'?action=events');const b=await r.json();if(!r.ok||!b.ok)throw new Error('Events are unavailable.');return b.events;}
export async function readTestimonials(endpoint='/api/hub'){const r=await fetch(endpoint+'?action=testimonials');const b=await r.json();if(!r.ok||!b.ok)throw new Error('Testimonials are unavailable.');return b.testimonials;}
function field(form,definition){
  const wrapper=node('label',definition.label),input=node(definition.type==='textarea'?'textarea':definition.type==='select'?'select':'input');
  input.name=definition.key;input.required=!!definition.required;
  if(definition.type==='select')for(const option of definition.options){const o=node('option',typeof option==='string'?option:option.label);o.value=typeof option==='string'?option:option.value;input.append(o);}
  else if(definition.type!=='textarea')input.type=definition.type||'text';
  if(definition.maxLength)input.maxLength=definition.maxLength;
  if(definition.min!==undefined)input.min=definition.min;if(definition.max!==undefined)input.max=definition.max;
  if(definition.autocomplete)input.autocomplete=definition.autocomplete;
  wrapper.append(input);form.append(wrapper);return input;
}
function setup(target,endpoint){
  const form=node('form');form.className='business-hub-form';let submissionKey=key();const status=node('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const website=field(form,{key:'website',label:'Leave empty',type:'text'});website.tabIndex=-1;website.autocomplete='off';website.parentElement.className='hub-honeypot';website.parentElement.setAttribute('aria-hidden','true');
  function finish(payload){
    const button=node('button','Send request');button.type='submit';form.append(button,status);
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(!form.reportValidity())return;button.disabled=true;status.textContent='Sending…';
      try{const result=await hubRequest(endpoint,{...payload(),website:website.value,submissionKey});status.textContent=result.message||'Your reservation is saved. Payment is separate.';form.reset();submissionKey=key();form.dispatchEvent(new Event('hub-reset'));}
      catch(error){status.textContent=error.message;}finally{button.disabled=false;}
    });target.replaceChildren(form);
  }
  return {form,finish};
}
export function mountInquiryForm(target,profile,endpoint='/api/hub'){
  if(!profile.modules.inquiries)throw new Error('Inquiries are disabled.');
  const {form,finish}=setup(target,endpoint),kind=field(form,{key:'kind',label:'How can we help?',type:'select',options:profile.forms.map(f=>({value:f.id,label:f.label}))});
  const name=field(form,{key:'name',label:'Your name',required:true,maxLength:100,autocomplete:'name'}),email=field(form,{key:'email',label:'Email',type:'email',required:true,maxLength:150,autocomplete:'email'});
  const phone=field(form,{key:'phone',label:'Phone (optional unless phone/text is preferred)',type:'tel',maxLength:30,autocomplete:'tel'}),preferredContact=field(form,{key:'preferredContact',label:'Preferred contact',type:'select',options:[{value:'email',label:'Email'},{value:'phone',label:'Phone call'},{value:'text',label:'Text message'}]});
  const fields=node('div');fields.className='hub-custom-fields';form.append(fields);let current=[];
  function update(){const def=profile.forms.find(f=>f.id===kind.value)||profile.forms[0];fields.replaceChildren();current=(def.fields||[]).map(f=>({def:f,input:field(fields,f)}));}
  kind.addEventListener('change',update);preferredContact.addEventListener('change',()=>{phone.required=preferredContact.value!=='email';});form.addEventListener('hub-reset',()=>{phone.required=false;update();});update();
  const message=field(form,{key:'message',label:'Tell us a little more',type:'textarea',required:true,maxLength:3000});message.minLength=10;
  form.append(node('p','Your information is shared with this business to respond to your request. Sending this form does not place an order or confirm a custom design.'));
  finish(()=>({action:'inquire',kind:kind.value,name:name.value,email:email.value,phone:phone.value,preferredContact:preferredContact.value,message:message.value,details:Object.fromEntries(current.map(({def,input})=>[def.key,def.type==='checkbox'?input.checked:input.value]))}));
}
export function mountTestimonialForm(target,profile,endpoint='/api/hub'){
  if(!profile.modules.testimonials)throw new Error('Testimonials are disabled.');const {form,finish}=setup(target,endpoint);
  const name=field(form,{key:'name',label:'Your name (private)',required:true,maxLength:100}),email=field(form,{key:'email',label:'Email (private)',type:'email',required:true,maxLength:150}),displayName=field(form,{key:'displayName',label:'Name to display publicly',required:true,maxLength:80}),message=field(form,{key:'message',label:'Your testimonial',type:'textarea',required:true,maxLength:1500});message.minLength=10;
  const rating=field(form,{key:'rating',label:'Rating',type:'select',options:['5','4','3','2','1']}),consent=field(form,{key:'consent',label:'I consent to publishing my display name, testimonial and rating after review.',type:'checkbox',required:true});
  finish(()=>({action:'testimonial',name:name.value,email:email.value,displayName:displayName.value,message:message.value,rating:Number(rating.value),consent:consent.checked}));
}
export function reserveSpot(eventId,name,email,submissionKey,endpoint='/api/hub'){
  // Caller must retain one key per unchanged attempt; rotate only after success. No payment processing.
  return hubRequest(endpoint,{action:'reserve',eventId,name,email,submissionKey});
}
