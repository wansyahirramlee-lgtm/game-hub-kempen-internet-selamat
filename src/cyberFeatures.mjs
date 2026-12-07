/* Cyber Hero enhancements: registration, checkpoint cards, confetti and local parent reports.
   Local mode stores data in this browser only; shared multi-device reporting needs a secured backend. */
const KEY="cyberHeroCampaignRecords_v1", app=document.getElementById("app");
if(!app) throw new Error("Cyber Hero app root not found");
const s={player:null,correct:0,wrong:0,key:"",counted:false,errors:0,answers:[],checkpoints:[],complete:false};
const stickers=[["🛡️","Cyber Guardian"],["🕵️","Scam Detective"],["🔐","Password Master"],["🎯","Phishing Hunter"],["⭐","Cyber Star"],["💎","Privacy Hero"],["🚀","Digital Explorer"],["🏆","Cyber Champion"]];
function records(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return []}}
function save(rows){localStorage.setItem(KEY,JSON.stringify(rows))}
function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function btn(txt,cls,fn){const b=node("button",cls,txt);b.type="button";b.addEventListener("click",fn);return b}
const css=[
"#chfx-overlay{position:fixed;inset:0;z-index:10000;background:rgba(8,12,42,.88);backdrop-filter:blur(8px);display:grid;place-items:center;padding:16px;overflow:auto;font-family:inherit}",
"#chfx-overlay[hidden]{display:none}.chfx-modal{width:min(100%,520px);max-height:92vh;overflow:auto;background:#fbfcff;color:#20254c;border-radius:24px;padding:24px;box-shadow:0 24px 80px #0008;text-align:center}",
".chfx-modal h2{font-size:25px;margin:5px 0 8px;font-weight:1000}.chfx-modal p{font-size:13px;line-height:1.5;color:#737a9c}",
".chfx-form{text-align:left;margin:15px 0}.chfx-form label{display:block;font-size:11px;font-weight:900;color:#777da0;margin:12px 0 5px}.chfx-form input{width:100%;padding:12px;border:1px solid #dce2f1;border-radius:11px;font:inherit;color:#20254c}",
".chfx-primary,.chfx-secondary{border:0;border-radius:12px;padding:12px 17px;font:inherit;font-size:13px;font-weight:1000;cursor:pointer}.chfx-primary{background:linear-gradient(100deg,#625be8,#a45ee9);color:white}.chfx-secondary{background:#eceef9;color:#535a83}.chfx-actions{display:flex;gap:9px;justify-content:center;flex-wrap:wrap;margin-top:16px}",
".chfx-small{font-size:10px!important;color:#9298b3!important}.chfx-stars{font-size:29px;letter-spacing:4px;color:#f4bb43;margin:8px 0}.chfx-score{font-size:42px;font-weight:1000;color:#655be7;line-height:1.1}",
".chfx-metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:15px 0}.chfx-metric{background:#f0f2fb;border-radius:12px;padding:11px 4px}.chfx-metric b{display:block;font-size:19px}.chfx-metric small{font-size:9px;font-weight:900;color:#7c82a2}",
".chfx-sticker{display:inline-block;background:#fff4d9;border:1px dashed #e7b94d;border-radius:13px;padding:10px 15px;margin:8px;font-weight:1000;color:#86621c}.chfx-review{background:#f2f4fc;border-radius:12px;padding:12px;text-align:left;font-size:12px;line-height:1.5;margin-top:12px}",
"#chfx-parent{position:fixed;right:14px;bottom:14px;z-index:9000;border:1px solid #7d8ad0;border-radius:30px;padding:10px 14px;background:#202858;color:#fff;font:900 11px Arial;box-shadow:0 8px 24px #0004;cursor:pointer}#chfx-confetti{position:fixed;inset:0;width:100%;height:100%;z-index:11000;pointer-events:none}",
"@media print{body>*:not(#chfx-overlay){display:none!important}#chfx-overlay{position:static;background:white;padding:0}#chfx-overlay .chfx-modal{box-shadow:none;max-height:none;width:100%}.chfx-actions{display:none}}"
].join("\n");
const style=node("style");style.textContent=css;document.head.append(style);
const canvas=node("canvas");canvas.id="chfx-confetti";document.body.append(canvas);const ctx=canvas.getContext("2d");let bits=[],anim=false;
function resize(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}addEventListener("resize",resize);resize();
function confetti(big){for(let i=0;i<(big?220:100);i++)bits.push({x:Math.random()*innerWidth,y:-20-Math.random()*innerHeight*.3,vx:(Math.random()-.5)*(big?8:5),vy:2+Math.random()*5,size:4+Math.random()*7,rot:Math.random()*6,spin:(Math.random()-.5)*.2,h:Math.random()*360,life:120+Math.random()*50});if(!anim){anim=true;requestAnimationFrame(draw)}}
function draw(){ctx.clearRect(0,0,innerWidth,innerHeight);bits=bits.filter(p=>p.life-->0&&p.y<innerHeight+30);bits.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.035;p.rot+=p.spin;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle="hsl("+p.h+",95%,65%)";ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*.65);ctx.restore()});if(bits.length)requestAnimationFrame(draw);else{anim=false;ctx.clearRect(0,0,innerWidth,innerHeight)}}
const overlay=node("div");overlay.id="chfx-overlay";overlay.hidden=true;const modal=node("section","chfx-modal");modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");overlay.append(modal);document.body.append(overlay);
function close(){overlay.hidden=true}
function show(title,body,actions){modal.replaceChildren(node("div","","🛡️"),node("h2","",title));body.forEach(x=>modal.append(x));if(actions&&actions.length){const row=node("div","chfx-actions");actions.forEach(x=>row.append(x));modal.append(row)}overlay.hidden=false}
function esc(v){return String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function registration(){
 const form=node("form","chfx-form"),fields=[];
 [["Nama panggilan pemain","text","Contoh: Aiman"],["Umur","number","Contoh: 12"],["Sekolah / NADI (pilihan)","text","Contoh: NADI Taman ..."],["PIN penjaga (4 digit)","password","Tetapkan PIN penjaga"]].forEach((f,i)=>{const label=node("label","",f[0]),input=document.createElement("input");input.type=f[1];input.placeholder=f[2];input.required=i!==2;if(i===0){input.maxLength=40;input.autocomplete="nickname"}if(i===1){input.min="5";input.max="99"}if(i===2)input.maxLength=70;if(i===3){input.inputMode="numeric";input.pattern="[0-9]{4}";input.maxLength=4}form.append(label,input);fields.push(input)});
 form.addEventListener("submit",e=>{e.preventDefault();if(!form.reportValidity())return;const age=Number(fields[1].value);if(age<5||age>99){alert("Sila masukkan umur 5 hingga 99.");return}s.player={id:"CH-"+Date.now().toString(36).toUpperCase(),name:fields[0].value.trim(),age:age,centre:fields[2].value.trim(),pin:fields[3].value,startedAt:new Date().toISOString()};localStorage.setItem("cyberHeroCurrentPlayer",JSON.stringify({id:s.player.id,name:s.player.name,age:age,centre:s.player.centre}));close();app.style.pointerEvents="auto";app.style.filter="none"});
 const note=node("p","chfx-small","Gunakan nama panggilan jika sesuai. Untuk pemain bawah umur, dapatkan kebenaran penjaga. Rekod versi ini disimpan pada peranti ini sahaja.");
 const start=btn("MULA PERMAINAN 🚀","chfx-primary",()=>{});start.type="submit";
 show("Selamat Datang, Cyber Hero!",[node("p","","Daftar ringkas sebelum membantu Cyber Hero menewaskan Scam Master."),form,note],[start]);app.style.pointerEvents="none";app.style.filter="blur(2px)";
}
function stars(n){return n>=5?5:n>=4?4:n>=3?3:n>=2?2:n>=1?1:0}
function checkpoint(final){const start=final?0:0,end=final?10:5,part=s.answers.slice(start,end),got=part.filter(a=>a.correct).length,st=stars(final?Math.round(got/2):got),gift=stickers[Math.floor(Math.random()*stickers.length)],marks=final?got*10:got*20;
 const body=[node("p","",final?"Pengembaraan selesai! Ini keputusan keseluruhan kamu.":"Kamu sudah melengkapkan lima soalan pertama!"),node("div","chfx-stars",st?"⭐".repeat(st):"☆"),node("div","chfx-score",String(marks)+"/100")];
 const metrics=node("div","chfx-metrics");[[got,"BETUL"],[part.length-got,"SALAH"],[st+"/5","BINTANG"]].forEach(x=>{const m=node("div","chfx-metric");m.append(node("b","",String(x[0])),node("small","",x[1]));metrics.append(m)});body.push(metrics,node("div","chfx-sticker",gift[0]+" "+gift[1]));
 const review=node("div","chfx-review");review.innerHTML="<b>Prestasi soalan</b><br>"+part.map((a,i)=>(start+i+1)+". "+esc(a.topic)+": Betul, "+a.errors+" cubaan salah").join("<br>");body.push(review);
 show(final?"CYBER HERO REPORT CARD":"LAPORAN SEPARUH PERMAINAN",body,[btn("Cetak / Simpan PDF","chfx-secondary",()=>print()),btn(final?"Tutup":"Teruskan permainan","chfx-primary",close)]);confetti(true);
}
function saveCompleted(){if(s.complete)return;s.complete=true;const r={id:s.player.id,name:s.player.name,age:s.player.age,centre:s.player.centre,startedAt:s.player.startedAt,completedAt:new Date().toISOString(),correct:s.correct,wrongAttempts:s.wrong,score:s.correct*10,stars:stars(Math.round(s.correct/2)),answers:s.answers};const all=records();all.push(r);save(all)}
function csvExport(){const rows=[["Player ID","Nama","Umur","Sekolah/NADI","Mula","Selesai","Betul","Cubaan salah","Markah","Bintang","Status"]];records().forEach(r=>rows.push([r.id,r.name,r.age,r.centre,r.startedAt,r.completedAt,r.correct,r.wrongAttempts,r.score,r.stars,"Selesai"]));const csv=rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n"),blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=node("a");a.href=url;a.download="cyber-hero-player-report.csv";a.click();URL.revokeObjectURL(url)}
function parentPanel(){const form=node("form","chfx-form"),label=node("label","","PIN penjaga"),pin=document.createElement("input");pin.type="password";pin.inputMode="numeric";pin.maxLength=4;pin.placeholder="Masukkan PIN";form.append(label,pin);form.addEventListener("submit",e=>{e.preventDefault();if(!s.player||pin.value!==s.player.pin){alert("PIN tidak tepat.");return}const mine=records().filter(r=>r.id===s.player.id),latest=mine[mine.length-1],report=node("div","chfx-review");if(!latest)report.textContent="Permainan belum selesai. Jawapan betul setakat ini: "+s.correct+"/10.";else{const weak=latest.answers.filter(a=>a.errors>0).map(a=>a.topic).filter((v,i,a)=>a.indexOf(v)===i);report.innerHTML="<b>Prestasi "+esc(latest.name)+"</b><br>Markah: "+latest.score+"/100<br>Jawapan betul: "+latest.correct+"/10<br>Cubaan salah: "+latest.wrongAttempts+"<br>Tarikh selesai: "+new Date(latest.completedAt).toLocaleString("ms-MY")+"<br><br><b>Topik untuk ulang kaji</b><br>"+(weak.length?weak.map(esc).join(", "):"Tiada kesilapan direkodkan.")}show("LAPORAN IBU BAPA",[report,node("p","chfx-small","Rekod hanya daripada peranti ini. Untuk laporan semua NADI/peranti, sambungkan backend berpusat.")],[btn("Tutup","chfx-primary",close),btn("Muat turun CSV untuk Excel","chfx-secondary",()=>csvExport())])});
 show("PANTAUAN IBU BAPA",[node("p","","Masukkan PIN yang ditetapkan semasa pendaftaran."),form],[btn("Kembali","chfx-secondary",close)])}
const parent=btn("👨‍👩‍👧 LAPORAN PENJAGA","","");parent.id="chfx-parent";parent.addEventListener("click",parentPanel);document.body.append(parent);
registration();
const observer=new MutationObserver(()=>{
 const prompt=app.querySelector(".question-prompt"),key=prompt?.textContent?.trim()||"";
 if(key&&key!==s.key){s.key=key;s.counted=false;s.errors=0}
 const wrong=app.querySelector(".answer-button.is-wrong");
 if(wrong&&!wrong.dataset.chfxCounted){wrong.dataset.chfxCounted="1";s.wrong++;s.errors++}
 const right=app.querySelector(".answer-button.is-right");
 if(right&&!s.counted&&key){s.counted=true;s.correct++;const topic=app.querySelector(".question-lead")?.textContent||app.querySelector(".level-progress-label")?.textContent||"Keselamatan Internet";s.answers.push({topic:topic,question:key,correct:true,errors:s.errors});confetti(false);
 if(s.correct===5&&s.checkpoints.indexOf(5)<0){s.checkpoints.push(5);setTimeout(()=>checkpoint(false),350)}
 if(s.correct===10){saveCompleted();setTimeout(()=>checkpoint(true),500)}
 }
});
observer.observe(app,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
