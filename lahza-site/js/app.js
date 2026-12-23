(function(){
"use strict";
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
$("#year").textContent=new Date().getFullYear();

/* NAV */
const nav=$("#nav"),burger=$("#burger"),menu=$("#mobileMenu");
addEventListener("scroll",()=>nav.classList.toggle("scrolled",scrollY>30),{passive:true});
burger.addEventListener("click",()=>{
  const open=menu.hidden;menu.hidden=!open;
  burger.setAttribute("aria-expanded",String(open));
  burger.setAttribute("aria-label",open?"إغلاق القائمة":"فتح القائمة");
});
$$("a",menu).forEach(a=>a.addEventListener("click",()=>{menu.hidden=true;burger.setAttribute("aria-expanded","false")}));

/* REVEAL */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
$$(".reveal").forEach(el=>io.observe(el));

/* DATA-DRIVEN SECTIONS */
const categories=[
 ["حب ورومانسية","💌","art-love","رسائل وذكريات تفتح قلب اللي بتحبه."],
 ["عيد ميلاد","🎂","art-birthday","عدّ تنازلي وشموع ومفاجأة في آخر المشهد."],
 ["ذكرى سنوية","💍","art-anniv","حكايتكم من أول يوم لحد النهاردة."],
 ["اعتذار ومصالحة","🕊️","art-apology","كلام صعب يتقال... يتقال بلحظة."],
 ["تخرج ونجاح","🎓","art-grad","احتفال بإنجاز يستاهل يتوثق."],
 ["صداقة وذكريات","📸","art-friend","ضحك وصور ومواقف ما بتتنسيش."],
 ["مفاجأة بدون مناسبة","✦","art-surprise","أحلى المفاجآت اللي بتيجي من غير سبب."]];
$("#catGrid").innerHTML=categories.map(([n,i,c,d])=>`
 <article class="card reveal"><div class="card-art ${c}" aria-hidden="true">${i}</div>
 <h3>${n}</h3><p>${d}</p>
 <a class="btn btn-small btn-ghost" href="#builder" data-preset-occasion="${n}">اكتشف</a></article>`).join("");

const why=[
 ["✦","كل هدية بتصميم مختلف","مش قالب واحد لكل الناس — كل لحظة ليها روحها."],
 ["♥","تجربة شخصية بالاسم","اسم اللي بتحبه ورسالتك في قلب التجربة."],
 ["▦","ذكريات ورسائل وصور","كل حاجة غالية في مكان واحد يتفتح أي وقت."],
 ["❀","تصميم يناسب المناسبة","رومانسي، احتفالي، أو هادي — حسب اللحظة."],
 ["▣","سهلة على الموبايل","تتفتح من رابط أو QR من غير أي تعقيد."],
 ["✧","تفاصيل صغيرة تفرق","الحركة والكلمة والموسيقى... محسوبة بحب."]];
$("#whyGrid").innerHTML=why.map(([i,t,d])=>`<article class="card reveal"><div class="why-icon" aria-hidden="true">${i}</div><h3>${t}</h3><p>${d}</p></article>`).join("");

const how=["اختار المناسبة","حدد شكل التجربة","ابعت التفاصيل والصور","راجع التصميم","استلم رابط المفاجأة أو QR بعد تأكيد تنفيذ الطلب"];
$("#howSteps").innerHTML=how.map(s=>`<li class="reveal"><strong>${s}</strong></li>`).join("");

const prices=[
 ["اللحظة الأساسية",["تجربة رقمية شخصية","اسم ورسالة مخصوصة","رابط سهل المشاركة"],false],
 ["اللحظة الكاملة",["كل مزايا الأساسية","صور وذكريات أكتر","QR للمفاجأة"],true],
 ["لحظة مخصوصة بالكامل",["تصميم من الصفر على ذوقك","تفاصيل وتفاعلات خاصة","حسب نوع التجربة والتخصيص"],false]];
$("#priceGrid").innerHTML=prices.map(([t,items,f])=>`
 <article class="card price-card reveal ${f?"featured":""}"><h3>${t}</h3>
 <p class="price">اطلب عرض سعر</p><ul>${items.map(i=>`<li>${i}</li>`).join("")}</ul>
 <a class="btn ${f?"btn-primary":"btn-ghost"}" href="#builder">تواصل لمعرفة التفاصيل</a></article>`).join("");

const timeline=[
 ["البداية","أول لقاء","اليوم اللي الحكاية بدأت فيه من غير ما حد يعرف."],
 ["ذكرى","أول صورة","صورة بسيطة... بس كل ما نشوفها نبتسم."],
 ["يوم مميز","أجمل يوم","اليوم اللي اتحول لذكرى بنحكيها على طول."],
 ["لحظة","لحظة لا تُنسى","التفصيلة الصغيرة اللي غيّرت كل حاجة."],
 ["المستقبل","رسالة للمستقبل","وعد صغير إن اللي جاي أحلى."]];
$("#timelineList").innerHTML=timeline.map(([t,h,d])=>`<li class="reveal"><time>${t}</time><h3>${h}</h3><p>${d}</p></li>`).join("");

const faqs=[
 ["يعني إيه هدية رقمية؟","تجربة تفاعلية على الموبايل معمولة مخصوص لشخص واحد: اسمه ورسالتك وصوركم وذكرياتكم، تتفتح من رابط أو كود QR."],
 ["هل أقدر أضيف صوري ورسائلي؟","أيوه، الصور والرسائل والأغاني بتاعتك هي قلب الهدية، وبتبعتها وقت تنفيذ الطلب."],
 ["هل التصميم بيتعمل مخصوص؟","كل هدية بتتصمم على المناسبة والشخص، مش نسخة جاهزة بتتكرر."],
 ["هل أقدر أشارك الهدية برابط؟","أيوه، الهدية بتوصلك رابط سهل تبعته على واتساب أو أي مكان."],
 ["إيه فكرة QR Surprise؟","كود QR تطبع على كارت أو علبة هدية، واللي بتحبه يعمل سكان فيفتح تجربته الشخصية."],
 ["هل الهدية تشتغل على الموبايل؟","أيوه، التجربة مصممة للموبايل أولًا وتشتغل على الكمبيوتر كمان."],
 ["إزاي أطلب؟","كوّن فكرتك في صانع المفاجآت فوق، وابعت ملخص طلبك — أو اطلب من بوت تيليجرام."],
 ["هل ممكن أطلب تعديل؟","تفاصيل التعديل بتتفق عليها وقت تنفيذ الطلب حسب نوع التجربة."]];
$("#faqList").innerHTML=faqs.map(([q,a],i)=>`
 <div class="faq-item"><button class="faq-q" aria-expanded="false" aria-controls="faq-a-${i}">${q}<span class="chev" aria-hidden="true">▾</span></button>
 <div class="faq-a" id="faq-a-${i}"><p>${a}</p></div></div>`).join("");
$$(".faq-item").forEach(item=>{
  const btn=$(".faq-q",item),panel=$(".faq-a",item);
  btn.addEventListener("click",()=>{
    const open=item.classList.toggle("open");
    btn.setAttribute("aria-expanded",String(open));
    panel.style.maxHeight=open?panel.scrollHeight+"px":"0";
  });
});
$$("#catGrid .reveal,#whyGrid .reveal,#howSteps .reveal,#priceGrid .reveal,#timelineList .reveal").forEach(el=>io.observe(el));

/* DEMOS */
const letterText="كل مرة بشوفك فيها بحس إن الدنيا لسه بخير. الهدية دي مش عشان مناسبة... دي عشانك انتِ، وعشان كل لحظة معاكِ تستاهل تتعاش مرتين.";
let typeTimer=null;
function typeLetter(){
  const el=$("#typewriter");clearInterval(typeTimer);el.textContent="";
  if(reduced){el.textContent=letterText;return}
  let i=0;typeTimer=setInterval(()=>{el.textContent=letterText.slice(0,++i);if(i>=letterText.length)clearInterval(typeTimer)},34);
}
const memories=[["📸","أول صورة","ضحكتك فيها لسه فاكرها"],["🌙","ليلة ما تتنسيش","الكلام خلص والسكوت كان أحلى"],["🎂","عيد ميلادك","أمنيتي اتحققت من قبله"],["♥","النهاردة","ولسه الحكاية بتتكتب"]];
const memStage=$("#memoriesStage");
function renderMemories(){
  memStage.innerHTML=memories.map(([i,t,d])=>`<button class="mem-card" type="button" aria-pressed="false"><span aria-hidden="true">${i}</span>${t}<small>${d}</small></button>`).join("");
  $$(".mem-card",memStage).forEach(card=>card.addEventListener("click",()=>{
    card.classList.add("found");card.setAttribute("aria-pressed","true");
    $("#memHint").textContent=`اكتشفت ${$$(".mem-card.found",memStage).length} من 4 ذكريات`;
  }));
  $("#memHint").textContent="اكتشفت 0 من 4 ذكريات";
}
renderMemories();
$$("[data-demo]").forEach(el=>el.addEventListener("click",()=>{
  const kind=el.dataset.demo;
  if(kind==="letter")typeLetter();else el.classList.toggle("open");
}));
$$("[data-reset]").forEach(btn=>btn.addEventListener("click",()=>{
  const kind=btn.dataset.reset;
  if(kind==="envelope")$('[data-demo="envelope"]').classList.remove("open");
  if(kind==="box")$('[data-demo="box"]').classList.remove("open");
  if(kind==="letter"){clearInterval(typeTimer);$("#typewriter").textContent=""}
  if(kind==="memories")renderMemories();
}));

/* BUILDER */
const state={occasion:"",experience:"",recipient:"",sender:"",message:"",date:"",theme:"وردي ناعم"};
const chipData={
 occasion:["عيد ميلاد","حب ورومانسية","ذكرى سنوية","اعتذار","تخرج","صداقة","مناسبة أخرى"],
 experience:["ظرف سري","صندوق هدية","رسالة حب","ألبوم ذكريات","رحلة ذكريات","QR Surprise"],
 theme:["وردي ناعم","ليلي فاخر","ذهبي احتفالي"]};
$$(".chips").forEach(group=>{
  const field=group.dataset.field;
  group.innerHTML=chipData[field].map(v=>`<button type="button" class="chip" data-value="${v}" aria-pressed="${state[field]===v}">${v}</button>`).join("");
  $$(".chip",group).forEach(chip=>chip.addEventListener("click",()=>{
    state[field]=chip.dataset.value;
    $$(".chip",group).forEach(c=>c.setAttribute("aria-pressed",String(c===chip)));
    hideError();syncPreview();
  }));
});
const bind=(id,key)=>$(id).addEventListener("input",e=>{state[key]=e.target.value.trim();syncPreview()});
bind("#f-recipient","recipient");bind("#f-sender","sender");bind("#f-message","message");bind("#f-date","date");

function syncPreview(){
  $("#pv-occasion").textContent=state.occasion||"مناسبتك";
  $("#pv-experience").textContent=state.experience||"شكل التجربة";
  $("#pv-to").textContent=state.recipient?`إلى ${state.recipient}`:"لأغلى الناس";
  $("#pv-msg").textContent=state.message||"رسالتك هتظهر هنا...";
  $("#pv-from").textContent=state.sender?`— ${state.sender}`:"";
  $("#pv-date").textContent=state.date?new Date(state.date+"T00:00:00").toLocaleDateString("ar-EG",{day:"numeric",month:"long",year:"numeric"}):"";
  $("#phonePreview").dataset.theme=state.theme;
}
syncPreview();

let step=1;const stepNames=["نوع المناسبة","شكل التجربة","تخصيص المحتوى","المعاينة","الطلب"];
const errBox=$("#builderError");
function showError(m){errBox.textContent=m;errBox.hidden=false}
function hideError(){errBox.hidden=true}
function summaryHTML(){
  const rows=[["المناسبة",state.occasion],["شكل التجربة",state.experience],["اسم الشخص",state.recipient],
   ["اسم المرسل",state.sender],["الرسالة",state.message],["تاريخ المناسبة",state.date||"—"],["طابع التصميم",state.theme]];
  return `<dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v||"—"}</dd></div>`).join("")}</dl>`;
}
function orderMessage(){
  return ["مرحبًا LAHZA ❤️","","حابب أطلب هدية رقمية.","",
   `المناسبة: ${state.occasion}`,`نوع التجربة: ${state.experience}`,
   `اسم الشخص: ${state.recipient}`,`اسم المرسل: ${state.sender}`,
   state.message?`الرسالة: ${state.message}`:null,
   state.date?`تاريخ المناسبة: ${state.date}`:null,
   `طابع التصميم: ${state.theme}`,"","ممكن أعرف التفاصيل والتكلفة؟"]
   .filter(x=>x!==null).join("\n");
}
function renderStep(){
  $$(".bstep").forEach(fs=>fs.hidden=+fs.dataset.step!==step);
  $("#stepLabel").textContent=`الخطوة ${step} من 5 — ${stepNames[step-1]}`;
  $("#progressFill").style.width=(step/5*100)+"%";
  $("#progressBar").setAttribute("aria-valuenow",String(step));
  $("#backBtn").hidden=step===1;
  $("#nextBtn").textContent=step===5?"ابدأ من جديد":"التالي";
  hideError();
  if(step===4)$("#previewSummary").innerHTML=summaryHTML();
  if(step===5){
    $("#orderSummary").innerHTML=summaryHTML();
    const msg=orderMessage();$("#msgPreview").value=msg;
    const num=(window.LAHZA_CONFIG||{}).whatsappNumber||"";
    const wa=$("#waBtn");
    if(/^\d{10,15}$/.test(num)){
      wa.href=`https://wa.me/${num}?text=${encodeURIComponent(msg)}`;wa.hidden=false;
      $("#waNote").textContent="دوس الزر وهيتفتح واتساب برسالة طلبك جاهزة.";
    }else{
      wa.hidden=true;
      $("#waNote").textContent="رقم واتساب لسه ما اتربطش بالموقع — انسخ رسالة الطلب وابعتها، أو اطلب من بوت تيليجرام.";
    }
  }
}
function validate(){
  if(step===1&&!state.occasion)return"اختار نوع المناسبة الأول.";
  if(step===2&&!state.experience)return"اختار شكل التجربة الأول.";
  if(step===3&&!state.recipient)return"اكتب اسم الشخص اللي هتفرحه.";
  if(step===3&&!state.sender)return"اكتب اسمك كمرسل.";
  return"";
}
$("#nextBtn").addEventListener("click",()=>{
  if(step===5){step=1;renderStep();$("#builder").scrollIntoView({behavior:reduced?"auto":"smooth"});return}
  const e=validate();if(e){showError(e);return}
  step++;renderStep();
});
$("#backBtn").addEventListener("click",()=>{if(step>1){step--;renderStep()}});
$("#copyBtn").addEventListener("click",async()=>{
  const ta=$("#msgPreview");
  try{await navigator.clipboard.writeText(ta.value);$("#copyBtn").textContent="اتنسخت ✓"}
  catch{ta.select();document.execCommand("copy");$("#copyBtn").textContent="اتنسخت ✓"}
  setTimeout(()=>$("#copyBtn").textContent="انسخ رسالة الطلب",2200);
});
renderStep();

/* Presets from category/experience cards */
$$("[data-preset-occasion]").forEach(a=>a.addEventListener("click",()=>{
  const map={"ذكرى سنوية":"ذكرى سنوية","اعتذار ومصالحة":"اعتذار","تخرج ونجاح":"تخرج","صداقة وذكريات":"صداقة","مفاجأة بدون مناسبة":"مناسبة أخرى"};
  const occ=map[a.dataset.presetOccasion]||a.dataset.presetOccasion;
  const chip=$(`.chips[data-field="occasion"] .chip[data-value="${occ}"]`);if(chip)chip.click();
  if(a.dataset.presetExp){const c2=$(`.chips[data-field="experience"] .chip[data-value="${a.dataset.presetExp}"]`);if(c2)c2.click()}
  step=1;renderStep();
}));

/* QR STUDIO — local generation only */
function drawQR(text){
  const box=$("#qrBox");
  try{
    const qr=qrcode(0,"M");qr.addData(text);qr.make();
    box.innerHTML=qr.createSvgTag({cellSize:6,margin:8,scalable:true});
    box.setAttribute("aria-label","كود QR للرابط: "+text);
    return true;
  }catch(e){return false}
}
const demoURL=location.href.split("#")[0]+"#experiences";
drawQR(demoURL);
$("#qrDemo").addEventListener("click",()=>{
  $("#qrInput").value=demoURL;drawQR(demoURL);
  $("#qrNote").textContent="ده QR تجريبي بيفتح قسم التجارب في الموقع ده — رابط هديتك المنشور بيتعمل وقت تنفيذ الطلب.";
});
$("#qrGen").addEventListener("click",()=>{
  const v=$("#qrInput").value.trim();
  if(!/^https?:\/\/.+\..+/.test(v)){$("#qrNote").textContent="اكتب رابط صحيح يبدأ بـ https:// عشان نولّد الكود.";return}
  if(drawQR(v))$("#qrNote").textContent="الكود اتولّد محليًا في متصفحك للرابط اللي كتبته.";
});
})();
