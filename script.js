(()=>{'use strict';
const $=id=>document.getElementById(id);
const state={balance:1000,price:128.45,start:128.45,history:[],currency:'KES',dark:false,closed:false,trades:[]};
const rates={KES:1,USD:129,EUR:139},symbols={KES:'KSh',USD:'$',EUR:'€'};
for(let i=0;i<72;i++){state.price+=(Math.random()-.5)*.7;state.history.push(state.price)}
const money=n=>symbols[state.currency]+' '+(n/rates[state.currency]).toLocaleString('en-KE',{minimumFractionDigits:2,maximumFractionDigits:2});
function paintBalance(){$('mainBalance').textContent=money(state.balance);$('sideBalance').textContent=money(state.balance)}
function draw(){
 const c=$('marketChart');if(!c)return;const rect=c.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,2);c.width=Math.max(1,Math.floor(rect.width*dpr));c.height=Math.max(1,Math.floor(rect.height*dpr));const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 const w=rect.width,h=rect.height,vals=state.history,min=Math.min(...vals)-.5,max=Math.max(...vals)+.5,range=max-min||1;
 ctx.clearRect(0,0,w,h);ctx.strokeStyle=getComputedStyle(document.body).color==='rgb(237, 241, 244)'?'#34434e':'#e9edf0';ctx.lineWidth=1;
 for(let i=1;i<=4;i++){let y=h*i/5;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 const step=w/(vals.length-1);for(let i=1;i<vals.length;i++){let x1=(i-1)*step,y1=h-(vals[i-1]-min)/range*h,x2=i*step,y2=h-(vals[i]-min)/range*h;ctx.strokeStyle=vals[i]>=vals[i-1]?'#25845b':'#c44343';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 const y=h-(vals.at(-1)-min)/range*h;ctx.setLineDash([4,4]);ctx.strokeStyle='#75899a';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();ctx.setLineDash([]);
 $('currentPrice').textContent=state.price.toFixed(3);$('priceChange').textContent=((state.price/state.start-1)*100>=0?'+':'')+((state.price/state.start-1)*100).toFixed(2)+'%';
}
function tick(){const drift=(Math.random()-.49)*.62+(Math.sin(Date.now()/13000)*.035);state.price=Math.max(1,state.price+drift);state.history.push(state.price);if(state.history.length>72)state.history.shift();draw()}
function navigate(page){$('sidebar').classList.remove('open');$('backdrop').classList.remove('show');document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('tradePage').classList.toggle('active',page==='trade');$('otherPage').classList.toggle('active',page!=='trade');if(page==='trade')return;
 const content={profile:['Profile','Your demo account overview.','<p><strong>Account type:</strong> Demo practice</p><p><strong>Virtual balance:</strong> '+money(state.balance)+'</p><p>Real account registration and identity verification are not connected yet.</p>'],deposit:['Deposit','Funding options','<p>Real deposits are not enabled. Do not send money to any number or account claiming to fund this demo dashboard.</p><p>The demo balance is virtual and cannot be withdrawn.</p>'],withdraw:['Withdraw','Withdrawal information','<p>Withdrawals are disabled in this demo. Virtual funds have no cash value and cannot be paid out.</p>'],history:['History','Your recent demo trades','<div id="historyList">'+(state.trades.length?state.trades.slice().reverse().map(t=>'<p><strong>'+t.side+'</strong> · KSh '+t.amount.toFixed(2)+' · '+t.time+'</p>').join(''):'<p>No demo trades yet.</p>')+'</div>'],referrals:['Referrals','Referral programme','<p>Referral tracking will be added after member accounts and backend verification are implemented.</p>'],support:['Support','Help and support','<p>Support messaging is not connected yet. Please do not share passwords, PINs, or payment credentials.</p>'],bonus:['Bonus','Demo rewards','<p>No cash bonus is active. Any future promotional credit will be clearly labelled and governed by published terms.</p>'],guide:['How to trade','Practice mode guide','<ol><li>Choose a demo stake between KSh 100 and KSh 100,000.</li><li>Select BUY if you think the simulated price will rise, or SELL if you think it will fall.</li><li>Trades are recorded locally in this browser session only.</li><li>This is a visual practice simulation, not a real market or investment service.</li></ol>']};
 const v=content[page]||content.profile;$('otherTitle').textContent=v[0];$('otherSubtitle').textContent=v[1];$('otherContent').innerHTML=v[2];
}
function place(side){const input=$('tradeAmount'),amount=Number(input.value);if(!Number.isFinite(amount)||amount<100||amount>100000){$('tradeMessage').textContent='Enter an amount from KSh 100 to KSh 100,000.';return}if(amount>state.balance){$('tradeMessage').textContent='Not enough demo funds. Your demo balance is '+money(state.balance)+'.';return}state.balance-=amount;state.trades.push({side,amount,time:new Date().toLocaleTimeString()});paintBalance();$('tradeMessage').textContent=side+' demo position opened at '+state.price.toFixed(3)+'. Stake reserved: KSh '+amount.toFixed(2)+'.';}
$('menuToggle').addEventListener('click',()=>{$('sidebar').classList.toggle('open');$('backdrop').classList.toggle('show')});$('backdrop').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('backdrop').classList.remove('show')});
document.querySelectorAll('.nav-link').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));$('profileShortcut').addEventListener('click',()=>navigate('profile'));
$('currency').addEventListener('change',e=>{state.currency=e.target.value;paintBalance()});
$('tradeAmount').addEventListener('input',e=>{let v=Math.max(100,Math.min(100000,Number(e.target.value)||100));$('amountRange').value=v});
$('amountRange').addEventListener('input',e=>{$('tradeAmount').value=e.target.value});
$('buyButton').addEventListener('click',()=>place('BUY'));$('sellButton').addEventListener('click',()=>place('SELL'));
$('themeToggle').addEventListener('click',()=>{document.body.classList.toggle('dark');state.dark=!state.dark;draw()});
paintBalance();draw();setInterval(tick,1200);window.addEventListener('resize',draw);
})();