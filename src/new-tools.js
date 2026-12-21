// Neio.pk naye code-defined tools (21 Dec 2026): Visa/Passport Photo Maker +
// Bank Statement Calculator. Ye tools DB page par depend nahi karte — content
// yahin se aata hai, taake deploy hote hi live hon. Guest full free use;
// guest data browser mein auto-save (tools.js generic serializer), login par
// account mein save. Photo sirf browser mein process hoti hai, server par
// kabhi upload nahi hoti.

const PHOTO_FAQS = [
  {q:'What is the passport size photo size in Pakistan?',a:'Pakistan passport and CNIC photos are 35 x 45 mm with a plain white background. For the DGIP online passport portal, the photo should be 350 x 467 pixels in JPEG format. This free tool has both presets ready.'},
  {q:'What size photo does a US visa need?',a:'A US visa photo is 2 x 2 inches (51 x 51 mm), square, on a plain white background. Select the USA preset in this tool and download the ready photo.'},
  {q:'How do I reduce my photo to 50 KB or 20 KB?',a:'Upload your photo, choose the size preset, then select the KB limit (20, 50, 60, 100 or 200 KB). The tool compresses the photo in your browser until it is under your chosen limit, then you download it.'},
  {q:'Is my photo uploaded to a server?',a:'No. Your photo is processed only inside your own browser. It is never uploaded to Neio or any other server, so your photo stays private on your phone or computer.'},
  {q:'Can I print passport photos at home or from a shop?',a:'Yes. Use the 4 x 6 print sheet download. It places copies of your photo on one 4 x 6 inch sheet with cut guides, which any photo shop can print cheaply.'},
  {q:'Which background should a visa photo have?',a:'Most countries want a plain white or light background with no shadows. Take your photo facing a window against a plain light wall. The tool can also clean a light background to white.'},
];

const BANK_FAQS = [
  {q:'How much bank balance is required for a visit visa?',a:'For most visit visas (UK, Schengen, USA, Canada, Australia) there is no fixed official minimum balance. Officers check that your money covers your trip, comes from a clear source, and has a stable history. This calculator estimates your trip cost and a safe buffer instead of promising a magic number.'},
  {q:'How many months of bank statement should I show?',a:'Six months is commonly requested for UK and Schengen applications. Other countries may ask for three to six months. Always check the official document list for your route before applying.'},
  {q:'Is a large recent deposit a problem?',a:'A large deposit shortly before applying can raise questions if its source is not explained. If money came from selling property, a gift, or savings moved from another account, keep proof and explain it in your cover letter.'},
  {q:'Should I borrow money to show a bigger balance?',a:'No. Borrowed money that appears and disappears is a common reason for refusal. A smaller, genuine balance with regular salary credits and a clear source is stronger than a large borrowed amount.'},
  {q:'Does a high balance guarantee a visa?',a:'No. Balance is only one part of the decision. Officers also look at your job, income, family ties, travel history and the purpose of your visit. No tool or agent can guarantee a visa.'},
  {q:'Can I save my calculation?',a:'Yes. Guests can use the calculator free and the data auto-saves in the browser. With a free Neio account you can save calculations for different countries and trips.'},
];

const PHOTO_HTML = `
<h2>Make Your Visa / Passport Photo Free</h2>
<p>Upload a photo from your phone, pick your country size, set the KB limit if the form asks for one, and download. <b>Your photo is processed only in your browser — it is never uploaded to any server.</b></p>
<div id="pm-wrap">
<p><label for="pm-file">1. Choose your photo</label>
<input type="file" id="pm-file" accept="image/*"></p>
<p><label for="pm-preset">2. Photo size (country / form)</label>
<select id="pm-preset">
<option value="pakistan">Pakistan Passport / CNIC — 35 x 45 mm</option>
<option value="dgip">Pakistan DGIP Online Portal — 350 x 467 px</option>
<option value="uk">UK Visa — 35 x 45 mm</option>
<option value="schengen">Schengen / Europe Visa — 35 x 45 mm</option>
<option value="usa">USA Visa — 2 x 2 inch (51 x 51 mm)</option>
<option value="canada">Canada Visa — 50 x 70 mm</option>
<option value="uae">UAE Visa — 43 x 55 mm</option>
<option value="saudi">Saudi Visa — 40 x 60 mm</option>
<option value="australia">Australia Visa — 35 x 45 mm</option>
</select></p>
<p><label for="pm-kb">3. File size limit (if the form asks)</label>
<select id="pm-kb">
<option value="0">No limit — best quality</option>
<option value="20">Under 20 KB</option>
<option value="50">Under 50 KB</option>
<option value="60">Under 60 KB</option>
<option value="100">Under 100 KB</option>
<option value="200">Under 200 KB</option>
</select></p>
<div id="pm-stage" style="display:none;max-width:340px;margin:18px auto">
<div id="pm-frame" style="position:relative;overflow:hidden;background:#fff;border:2px solid #059669;border-radius:10px;touch-action:none;cursor:grab">
<canvas id="pm-canvas" style="display:block;width:100%"></canvas>
<div aria-hidden="true" style="position:absolute;left:0;right:0;top:12%;border-top:2px dashed rgba(5,150,105,.65);pointer-events:none"></div>
<div aria-hidden="true" style="position:absolute;left:0;right:0;top:78%;border-top:2px dashed rgba(5,150,105,.65);pointer-events:none"></div>
<div aria-hidden="true" style="position:absolute;top:0;bottom:0;left:50%;border-left:1px dashed rgba(5,150,105,.4);pointer-events:none"></div>
</div>
<p style="font-size:13.5px;color:#5b6b78;text-align:center;margin-top:8px">Drag the photo to position your face between the green lines.</p>
</div>
<p><label for="pm-zoom">Zoom</label>
<input type="range" id="pm-zoom" min="100" max="300" value="100" style="width:100%;max-width:560px"></p>
<p><label for="pm-bright">Brightness</label>
<input type="range" id="pm-bright" min="70" max="130" value="100" style="width:100%;max-width:560px"></p>
<p><label><input type="checkbox" id="pm-whitebg" checked> Make background white (works best on a plain light background)</label></p>
<p>
<button type="button" id="pm-download">Download Photo</button>
<button type="button" id="pm-sheet">Download 4x6 Print Sheet</button>
</p>
<div id="pm-result"></div>
</div>
<script>
(function(){
'use strict';
var PRESETS={
 pakistan:{w:413,h:531,label:'Pakistan 35x45mm'},
 dgip:{w:350,h:467,label:'DGIP 350x467px'},
 uk:{w:413,h:531,label:'UK 35x45mm'},
 schengen:{w:413,h:531,label:'Schengen 35x45mm'},
 usa:{w:600,h:600,label:'USA 2x2 inch'},
 canada:{w:591,h:827,label:'Canada 50x70mm'},
 uae:{w:508,h:650,label:'UAE 43x55mm'},
 saudi:{w:472,h:709,label:'Saudi 40x60mm'},
 australia:{w:413,h:531,label:'Australia 35x45mm'}
};
var img=null,offX=0,offY=0,drag=null;
function el(id){return document.getElementById(id);}
function preset(){return PRESETS[el('pm-preset').value]||PRESETS.pakistan;}
function draw(){
 if(!img)return;
 var p=preset(),cv=el('pm-canvas');
 cv.width=p.w;cv.height=p.h;
 var ctx=cv.getContext('2d');
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,p.w,p.h);
 var zoom=Number(el('pm-zoom').value)/100;
 var scale=Math.max(p.w/img.naturalWidth,p.h/img.naturalHeight)*zoom;
 var dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
 var x=(p.w-dw)/2+offX,y=(p.h-dh)/2+offY;
 x=Math.min(0,Math.max(p.w-dw,x));y=Math.min(0,Math.max(p.h-dh,y));
 ctx.filter='brightness('+(Number(el('pm-bright').value)/100)+')';
 ctx.drawImage(img,x,y,dw,dh);
 ctx.filter='none';
 if(el('pm-whitebg').checked)whiten(ctx,p.w,p.h);
}
/* Light background ko white karo: borders se flood-fill, sirf halke rang
   wale pixels badalte hain — chehra/kapray mehfooz rehte hain. */
function whiten(ctx,w,h){
 try{
  var d=ctx.getImageData(0,0,w,h),px=d.data;
  var seen=new Uint8Array(w*h),stack=[];
  function light(i){
   var r=px[i],g=px[i+1],b=px[i+2];
   var mx=Math.max(r,g,b),mn=Math.min(r,g,b);
   return mn>185&&(mx-mn)<42;
  }
  function push(x,y){
   if(x<0||y<0||x>=w||y>=h)return;
   var n=y*w+x;
   if(seen[n])return;seen[n]=1;
   if(light(n*4))stack.push(n);
  }
  for(var x=0;x<w;x++){push(x,0);push(x,h-1);}
  for(var y=0;y<h;y++){push(0,y);push(w-1,y);}
  while(stack.length){
   var n=stack.pop(),i=n*4;
   px[i]=255;px[i+1]=255;px[i+2]=255;
   var cx=n%w,cy=(n-cx)/w;
   push(cx+1,cy);push(cx-1,cy);push(cx,cy+1);push(cx,cy-1);
  }
  ctx.putImageData(d,0,0);
 }catch(e){}
}
function toBlob(cv,q){
 return new Promise(function(res){cv.toBlob(function(b){res(b);},'image/jpeg',q);});
}
/* KB limit: pehle quality kam karo, phir size chhota karo jab tak limit ke
   andar na aa jaye. */
function compress(cv,limitKb){
 var limit=limitKb*1024;
 var work=document.createElement('canvas');
 work.width=cv.width;work.height=cv.height;
 work.getContext('2d').drawImage(cv,0,0);
 function attempt(scale){
  var c=document.createElement('canvas');
  c.width=Math.max(120,Math.round(cv.width*scale));
  c.height=Math.max(120,Math.round(cv.height*scale));
  var x=c.getContext('2d');
  x.fillStyle='#ffffff';x.fillRect(0,0,c.width,c.height);
  x.drawImage(work,0,0,c.width,c.height);
  var qs=[0.92,0.85,0.78,0.7,0.62,0.54,0.46,0.38,0.3];
  function next(i){
   if(i>=qs.length)return Promise.resolve(null);
   return toBlob(c,qs[i]).then(function(b){
    if(b&&b.size<=limit)return b;
    return next(i+1);
   });
  }
  return next(0);
 }
 if(!limitKb)return toBlob(work,0.92);
 var scales=[1,0.85,0.7,0.55,0.42];
 function go(i){
  if(i>=scales.length)return toBlob(work,0.5);
  return attempt(scales[i]).then(function(b){return b||go(i+1);});
 }
 return go(0);
}
function saveBlob(blob,name){
 var a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=name;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
}
function needPhoto(){
 if(img)return false;
 el('pm-result').innerHTML='<p><b>Please choose a photo first.</b></p>';
 return true;
}
el('pm-file').addEventListener('change',function(){
 var f=this.files&&this.files[0];
 if(!f)return;
 var url=URL.createObjectURL(f);
 var image=new Image();
 image.onload=function(){
  img=image;offX=0;offY=0;
  el('pm-zoom').value=100;
  el('pm-stage').style.display='block';
  draw();
  el('pm-result').innerHTML='<p>Photo ready. Position your face, then download.</p>';
 };
 image.onerror=function(){el('pm-result').innerHTML='<p><b>That file could not be read as a photo. Try a JPG or PNG.</b></p>';};
 image.src=url;
});
['pm-preset','pm-zoom','pm-bright','pm-whitebg'].forEach(function(id){
 el(id).addEventListener('input',draw);
 el(id).addEventListener('change',draw);
});
var frame=el('pm-frame');
frame.addEventListener('pointerdown',function(e){
 drag={x:e.clientX,y:e.clientY,ox:offX,oy:offY};
 frame.setPointerCapture(e.pointerId);
});
frame.addEventListener('pointermove',function(e){
 if(!drag||!img)return;
 var p=preset(),rect=frame.getBoundingClientRect();
 var ratio=p.w/rect.width;
 offX=drag.ox+(e.clientX-drag.x)*ratio;
 offY=drag.oy+(e.clientY-drag.y)*ratio;
 draw();
});
frame.addEventListener('pointerup',function(){drag=null;});
frame.addEventListener('pointercancel',function(){drag=null;});
el('pm-download').addEventListener('click',function(){
 if(needPhoto())return;
 draw();
 var kb=Number(el('pm-kb').value);
 compress(el('pm-canvas'),kb).then(function(blob){
  if(!blob){el('pm-result').innerHTML='<p><b>Download failed. Try again.</b></p>';return;}
  saveBlob(blob,'neio-visa-photo-'+el('pm-preset').value+'.jpg');
  el('pm-result').innerHTML='<p><b>Downloaded:</b> '+preset().label+', '+Math.round(blob.size/1024)+' KB. Check the photo before submitting your form.</p>';
 });
});
el('pm-sheet').addEventListener('click',function(){
 if(needPhoto())return;
 draw();
 var p=preset(),src=el('pm-canvas');
 var sheet=document.createElement('canvas');
 sheet.width=1800;sheet.height=1200;
 var ctx=sheet.getContext('2d');
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1800,1200);
 var margin=60,gap=40;
 var cols=Math.max(1,Math.floor((1800-margin*2+gap)/(p.w+gap)));
 var rows=Math.max(1,Math.floor((1200-margin*2+gap)/(p.h+gap)));
 var totalW=cols*p.w+(cols-1)*gap,totalH=rows*p.h+(rows-1)*gap;
 var sx=(1800-totalW)/2,sy=(1200-totalH)/2;
 ctx.strokeStyle='#cccccc';ctx.lineWidth=2;
 for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
  var x=sx+c*(p.w+gap),y=sy+r*(p.h+gap);
  ctx.drawImage(src,x,y);
  ctx.strokeRect(x,y,p.w,p.h);
 }
 toBlob(sheet,0.92).then(function(blob){
  if(!blob)return;
  saveBlob(blob,'neio-photo-print-sheet-4x6.jpg');
  el('pm-result').innerHTML='<p><b>Print sheet downloaded:</b> '+(cols*rows)+' copies on one 4 x 6 inch sheet. Print it at any photo shop and cut on the lines.</p>';
 });
});
})();
<\/script>
<h2>Visa Photo Sizes by Country</h2>
<table>
<tr><th>Country / Form</th><th>Photo Size</th><th>Background</th></tr>
<tr><td>Pakistan Passport / CNIC</td><td>35 x 45 mm</td><td>Plain white</td></tr>
<tr><td>Pakistan DGIP Online Portal</td><td>350 x 467 pixels</td><td>Plain white</td></tr>
<tr><td>UK Visa</td><td>35 x 45 mm</td><td>Plain light / white</td></tr>
<tr><td>Schengen / Europe Visa</td><td>35 x 45 mm</td><td>Plain white</td></tr>
<tr><td>USA Visa</td><td>2 x 2 inch (51 x 51 mm)</td><td>Plain white</td></tr>
<tr><td>Canada Visa</td><td>50 x 70 mm</td><td>Plain white</td></tr>
<tr><td>UAE Visa</td><td>43 x 55 mm</td><td>Plain white</td></tr>
<tr><td>Saudi Visa</td><td>40 x 60 mm</td><td>Plain white</td></tr>
<tr><td>Australia Visa</td><td>35 x 45 mm</td><td>Plain white</td></tr>
</table>
<p>Always confirm the exact photo rules on the official application page for your route, because portals sometimes ask for a specific pixel size or KB limit.</p>
<h2>How to Take a Good Visa Photo at Home</h2>
<ul>
<li>Stand facing a window in daylight, with a plain white or light wall behind you.</li>
<li>Keep your face straight, eyes open, mouth closed, and remove sunglasses and caps.</li>
<li>Ask someone to take the photo at eye level, or use a timer — avoid close-up selfies.</li>
<li>Upload the photo here, place your face between the green guide lines, and download.</li>
<li>If the form asks for a KB limit, select it above and the tool compresses the photo for you.</li>
</ul>
<h2>Frequently Asked Questions</h2>
${PHOTO_FAQS.map(f => `<h3>${f.q}</h3><p>${f.a}</p>`).join('\n')}
<p>Next steps: build your document list with the <a href="/visa-document-checklist-builder/">Visa Document Checklist</a>, work out your fee with the <a href="/visa-fee-calculator/">Visa Fee Calculator</a>, and read the free <a href="/blog/">visa guides</a> for your country.</p>
`;

const BANK_HTML = `
<h2>Bank Statement Calculator for Visit Visa</h2>
<p>Most visit visas have <b>no fixed official minimum bank balance</b>. What officers really check is simple: can your money cover your trip, where did it come from, and has it been stable? This calculator estimates your trip cost and a safe buffer, so you can judge your own statement honestly.</p>
<div id="bs-wrap">
<p><label for="bs-country">Country you are visiting</label>
<select id="bs-country">
<option value="uk">United Kingdom</option>
<option value="schengen">Schengen / Europe</option>
<option value="usa">USA</option>
<option value="canada">Canada</option>
<option value="australia">Australia</option>
<option value="uae">UAE (Dubai)</option>
<option value="saudi">Saudi Arabia</option>
<option value="qatar">Qatar</option>
<option value="turkey">Turkey</option>
<option value="malaysia">Malaysia</option>
<option value="thailand">Thailand</option>
<option value="japan">Japan</option>
</select></p>
<p><label for="bs-days">Trip length (days)</label>
<input type="number" id="bs-days" min="1" max="180" value="10"></p>
<p><label for="bs-people">Travellers (people)</label>
<input type="number" id="bs-people" min="1" max="12" value="1"></p>
<p><label for="bs-ticket">Return ticket cost per person (PKR)</label>
<input type="number" id="bs-ticket" min="0" value="220000"></p>
<p><label for="bs-hotel">Hotel per night (PKR, total for all travellers)</label>
<input type="number" id="bs-hotel" min="0" value="18000"></p>
<p><label><input type="checkbox" id="bs-prepaid"> Hotel already paid / staying with family (hotel cost 0)</label></p>
<p><label for="bs-daily">Food, transport and daily spending per person per day (PKR)</label>
<input type="number" id="bs-daily" min="0" value="15000"></p>
<p><label for="bs-fee">Visa fee + appointment charges per person (PKR)</label>
<input type="number" id="bs-fee" min="0" value="55000"></p>
<p><label for="bs-balance">Your current bank balance (PKR)</label>
<input type="number" id="bs-balance" min="0" value="1500000"></p>
<p><label for="bs-months">Bank statement history you can show (months)</label>
<select id="bs-months">
<option value="1">1 month</option>
<option value="3">3 months</option>
<option value="6" selected>6 months</option>
<option value="12">12 months</option>
</select></p>
<p><label for="bs-income">Monthly income / salary credit (PKR)</label>
<input type="number" id="bs-income" min="0" value="200000"></p>
<p><label><input type="checkbox" id="bs-deposit"> A large amount was deposited in the last 30 days</label></p>
<p><button type="button" id="bs-calc">Calculate My Bank Statement</button></p>
<div id="bs-result"></div>
</div>
<script>
(function(){
'use strict';
var NOTES={
 uk:{name:'United Kingdom',months:'6 months of statements are commonly requested.',guide:'/uk-visit-visa-guide-for-pakistanis/'},
 schengen:{name:'Schengen / Europe',months:'3 to 6 months of statements are commonly requested, depending on the country.',guide:'/schengen-visit-visa-guide-for-pakistanis/'},
 usa:{name:'USA',months:'The USA does not fix a statement period; bring recent statements that show stable funds.',guide:'/usa-b1-b2-visit-visa-guide-for-pakistanis/'},
 canada:{name:'Canada',months:'4 to 6 months of statements are commonly shown for visitor visas.',guide:'/canada-visitor-visa-guide-for-pakistanis/'},
 australia:{name:'Australia',months:'3 to 6 months of statements are commonly shown.',guide:'/australia-visitor-visa-guide-for-pakistanis/'},
 uae:{name:'UAE (Dubai)',months:'A recent statement showing stable funds is usually enough; rules depend on the visa type.',guide:'/uae-visit-visa-guide-for-pakistanis/'},
 saudi:{name:'Saudi Arabia',months:'Requirements depend on the visa type and sponsor; check the official route.',guide:'/saudi-visit-visa-guide-for-pakistanis/'},
 qatar:{name:'Qatar',months:'For visa on arrival, proof of funds such as a card or cash may be checked at entry.',guide:'/qatar-visit-visa-guide-for-pakistanis/'},
 turkey:{name:'Turkey',months:'3 months of statements are commonly shown for the sticker visa route.',guide:'/turkey-visit-visa-guide-for-pakistanis/'},
 malaysia:{name:'Malaysia',months:'A recent statement with stable balance is commonly uploaded for the eVisa.',guide:'/malaysia-evisa-guide-for-pakistanis/'},
 thailand:{name:'Thailand',months:'A recent statement showing enough funds for the trip is commonly uploaded for the eVisa.',guide:'/thailand-evisa-guide-for-pakistanis/'},
 japan:{name:'Japan',months:'3 to 6 months of statements are commonly shown.',guide:'/japan-visit-visa-guide-for-pakistanis/'}
};
function el(id){return document.getElementById(id);}
function num(id){var v=parseFloat(el(id).value);return isNaN(v)||v<0?0:v;}
function pkr(n){return 'PKR '+Math.round(n).toLocaleString('en-PK');}
function calc(){
 var note=NOTES[el('bs-country').value]||NOTES.uk;
 var days=Math.max(1,num('bs-days')),people=Math.max(1,num('bs-people'));
 var ticket=num('bs-ticket')*people;
 var hotel=el('bs-prepaid').checked?0:num('bs-hotel')*days;
 var daily=num('bs-daily')*days*people;
 var fee=num('bs-fee')*people;
 var trip=ticket+hotel+daily+fee;
 var buffer=Math.round(trip*0.5);
 var comfortable=trip+buffer;
 var balance=num('bs-balance'),income=num('bs-income');
 var months=Number(el('bs-months').value);
 var ratio=trip>0?balance/trip:0;
 var verdict,cls;
 if(balance<trip){verdict='Your balance does not cover the estimated trip cost. Build savings first, shorten the trip, or show other genuine funds with proof. Applying now is risky.';}
 else if(balance<comfortable){verdict='Your balance covers the trip, but the buffer is thin. A stronger balance above the comfortable level, with clean history, makes the file safer.';}
 else{verdict='Your balance covers the trip with a healthy buffer. Now the source of funds and statement history matter most.';}
 var checks=[];
 checks.push(note.months);
 if(months<3)checks.push('Your statement history is short. Waiting until you can show a longer, stable history usually makes a stronger file.');
 if(el('bs-deposit').checked)checks.push('You marked a large recent deposit. Keep proof of its source (sale deed, gift letter, transfer record) and explain it in your cover letter.');
 if(income>0&&balance>income*12)checks.push('Your balance is much larger than your monthly income. Be ready to explain where the savings came from.');
 if(income===0)checks.push('No monthly income entered. If a sponsor is paying, add sponsor documents and a sponsorship letter.');
 checks.push('Keep the balance in the account until the visa decision. Do not borrow money just to show a bigger figure.');
 checks.push('Salary or business credits should match your job letter, payslips or business documents.');
 var rows=[
  ['Return tickets ('+people+' person)',ticket],
  ['Hotel ('+days+' nights)',hotel],
  ['Food, transport, daily spending',daily],
  ['Visa fee and charges',fee],
  ['Estimated trip cost',trip],
  ['Suggested safety buffer (50% of trip)',buffer],
  ['Comfortable balance level',comfortable],
  ['Your current balance',balance]
 ];
 var html='<h3>Your Result for '+note.name+'</h3>';
 html+='<p><b>'+verdict+'</b></p>';
 html+='<p>Remember: there is <b>no fixed official minimum balance</b> for this visit visa. These figures are a planning guide from your own trip costs — not a guarantee and not an official requirement.</p>';
 html+='<table><tr><th>Item</th><th>Amount</th></tr>';
 rows.forEach(function(r){html+='<tr><td>'+r[0]+'</td><td>'+pkr(r[1])+'</td></tr>';});
 html+='</table>';
 html+='<h3>Your Statement Checklist</h3><ul>';
 checks.forEach(function(c){html+='<li>'+c+'</li>';});
 html+='</ul>';
 html+='<p>Read the full <a href="'+note.guide+'">'+note.name+' visa guide</a> and build your document list with the <a href="/visa-document-checklist-builder/">Visa Document Checklist</a>.</p>';
 el('bs-result').innerHTML=html;
}
el('bs-calc').addEventListener('click',calc);
})();
<\/script>
<h2>How Officers Really Judge Your Bank Statement</h2>
<ul>
<li><b>Trip cost covered:</b> your balance should comfortably cover tickets, hotel, food, transport and fees.</li>
<li><b>Source of money:</b> salary credits, business income or savings should be explainable with documents.</li>
<li><b>Stable history:</b> a balance that grows slowly over months looks genuine; a sudden jump needs proof.</li>
<li><b>Ties to Pakistan:</b> job, business, family and property show you will return after the visit.</li>
</ul>
<p>Agents who promise a fixed required balance for every case are guessing. The honest method is the one above: estimate your real trip cost, keep a buffer, and keep the history clean.</p>
<h2>Frequently Asked Questions</h2>
${BANK_FAQS.map(f => `<h3>${f.q}</h3><p>${f.a}</p>`).join('\n')}
<p>More free tools: <a href="/visa-photo-maker/">Visa Photo Maker</a>, <a href="/visa-fee-calculator/">Visa Fee Calculator</a> and the <a href="/cv-maker/">CV Maker</a>.</p>
`;

export const BUILTIN_TOOL_PAGES = {
  'visa-photo-maker': {
    slug: 'visa-photo-maker',
    title: 'Visa Photo Maker – Passport Size Photo Online Free',
    meta_title: 'Visa Photo Maker Pakistan – Passport Size Photo, 50KB Resize Free | Neio',
    meta_description: 'Make visa and passport size photos free online: Pakistan 35x45, DGIP 350x467, USA 2x2, UK, Schengen, Canada, UAE, Saudi sizes, 20/50/60/100KB resize and 4x6 print sheet. Photo stays in your browser.',
    content_html: PHOTO_HTML,
    faq_json: JSON.stringify(PHOTO_FAQS),
  },
  'bank-statement-calculator': {
    slug: 'bank-statement-calculator',
    title: 'Bank Statement Calculator for Visit Visa',
    meta_title: 'Bank Statement Calculator – How Much Balance for Visit Visa | Neio',
    meta_description: 'Estimate the bank balance you need for a UK, Schengen, USA, Canada or Australia visit visa from your real trip cost, with an honest buffer and statement checklist. No fixed official minimum.',
    content_html: BANK_HTML,
    faq_json: JSON.stringify(BANK_FAQS),
  },
};
