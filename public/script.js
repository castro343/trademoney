(()=>{'use strict';
const $=id=>document.getElementById(id);
const state={balance:100000,price:128.45,start:128.45,candles:[],currency:'USD',dark:false,trades:[],timeframe:'1m',candleStarted:Date.now()};
const rates={KES:129,USD:1,EUR:0.92},symbols={KES:'KSh',USD:'$',EUR:'€'};
const durations={'1m':60000,'5m':300000,'15m':900000,'1h':3600000};
const rand=(a,b)=>a+Math.random()*(b-a);
function makeHistory(){
 let p=state.price,now=Date.now(),duration=durations[state.timeframe];
 state.candles=[];
 for(let i=59;i>=0;i--){
  let open=p,high=p,low=p,steps=8;
  for(let j=0;j<steps;j++){p=Math.max(1,p+rand(-.32,.32));high=Math.max(high,p);low=Math.min(low,p)}
  state.candles.push({time:now-(i+1)*duration,open,high,low,close:p,volume:Math.round(rand(80,900))});
 }
 state.price=p;state.start=state.candles[0].open;state.candleStarted=now;
 state.candles.push({time:now,open:p,high:p,low:p,close:p,volume:0});
}
const money=n=>symbols[state.currency]+' '+(n/rates[state.currency]).toLocaleString('en-KE',{minimumFractionDigits:2,maximumFractionDigits:2});
function paintBalance(){$('mainBalance').textContent=money(state.balance);$('sideBalance').textContent=money(state.balance)}
window.setTrademoneyDemoBalance=amount=>{const n=Number(amount);if(Number.isFinite(n)&&n>=0){state.balance=n;paintBalance()}};
function draw(){
 const c=$('marketChart');if(!c)return;
 const rect=c.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const dpr=Math.min(window.devicePixelRatio||1,2);c.width=Math.floor(rect.width*dpr);c.height=Math.floor(rect.height*dpr);
 const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 const w=rect.width,h=rect.height,left=7,right=53,top=12,bottom=17,plotW=w-left-right,plotH=h-top-bottom;
 const visible=state.candles.slice(-48),rawLow=Math.min(...visible.map(x=>x.low)),rawHigh=Math.max(...visible.map(x=>x.high));
 const pad=Math.max((rawHigh-rawLow)*.1,.12),min=rawLow-pad,max=rawHigh+pad,range=max-min||1;
 const y=v=>top+(max-v)/range*plotH;
 ctx.clearRect(0,0,w,h);
 const dark=document.body.classList.contains('dark');
 ctx.font='10px system-ui';ctx.lineWidth=1;ctx.strokeStyle=dark?'#35434e':'#e9edf0';ctx.fillStyle=dark?'#9eabb5':'#8b969f';
 for(let i=0;i<=4;i++){let yy=top+plotH*i/4;ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(left+plotW,yy);ctx.stroke();let value=max-range*i/4;ctx.fillText(value.toFixed(2),left+plotW+6,yy+3)}
 const slot=plotW/visible.length,bodyW=Math.max(3,Math.min(11,slot*.62));
 visible.forEach((c,i)=>{
  const x=left+i*slot+slot/2,up=c.close>=c.open,color=up?'#159b70':'#d64c56';
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,Math.min(2,slot*.12));ctx.beginPath();ctx.moveTo(x,y(c.high));ctx.lineTo(x,y(c.low));ctx.stroke();
  const topY=Math.min(y(c.open),y(c.close)),bodyH=Math.max(1.5,Math.abs(y(c.open)-y(c.close)));
  ctx.fillStyle=color;ctx.fillRect(x-bodyW/2,topY,bodyW,bodyH);
 });
 const last=visible[visible.length-1],currentY=y(state.price);
 ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle='#8293a1';ctx.beginPath();ctx.moveTo(left,currentY);ctx.lineTo(left+plotW,currentY);ctx.stroke();ctx.restore();
 $('currentPrice').textContent=state.price.toFixed(3);
 const change=(state.price/state.start-1)*100;$('priceChange').textContent=(change>=0?'+':'')+change.toFixed(2)+'%';
 $('priceChange').style.color=change>=0?'#159b70':'#d64c56';
 $('candleOpen').textContent=last.open.toFixed(3);$('candleHigh').textContent=last.high.toFixed(3);
 $('candleLow').textContent=last.low.toFixed(3);$('candleClose').textContent=last.close.toFixed(3);
}
function tick(){
 const drift=rand(-.19,.19)+(Math.sin(Date.now()/13000)*.025);
 state.price=Math.max(1,state.price+drift);
 const candle=state.candles[state.candles.length-1];
 if(Date.now()-state.candleStarted>=durations[state.timeframe]){
  state.candleStarted=Date.now();
  state.candles.push({time:state.candleStarted,open:candle.close,high:state.price,low:state.price,close:state.price,volume:1});
  if(state.candles.length>120)state.candles.shift();
 }else{
  candle.close=state.price;candle.high=Math.max(candle.high,state.price);candle.low=Math.min(candle.low,state.price);candle.volume++;
 }
 draw();
}
function setTimeframe(tf){
 if(!durations[tf])return;state.timeframe=tf;
 document.querySelectorAll('.timeframe').forEach(b=>b.classList.toggle('active',b.dataset.timeframe===tf));
 makeHistory();draw();
}
function navigate(page){
 $('sidebar').classList.remove('open');$('backdrop').classList.remove('show');
 document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 $('tradePage').classList.toggle('active',page==='trade');$('otherPage').classList.toggle('active',page!=='trade');
 if(page==='trade')return;
 const content={
 profile:['Profile','Your demo account overview.','<p><strong>Account type:</strong> Demo practice</p><p><strong>Virtual balance:</strong> '+money(state.balance)+'</p><p>Real account registration and identity verification are not connected yet.</p>'],
 deposit:['Deposit','Funding options','<p>Real deposits are not enabled. Do not send money to any number or account claiming to fund this demo dashboard.</p><p>The demo balance is virtual and cannot be withdrawn.</p>'],
 withdraw:['Withdraw','Withdrawal information','<p>Withdrawals are disabled in this demo. Virtual funds have no cash value and cannot be paid out.</p>'],
 history:['History','Your recent demo trades','<div id="historyList">'+(state.trades.length?state.trades.slice().reverse().map(t=>'<p><strong>'+t.side+'</strong> · KSh '+t.amount.toFixed(2)+' · '+t.time+'</p>').join(''):'<p>No demo trades yet.</p>')+'</div>'],
 referrals:['Referrals','Referral programme','<p>Referral tracking will be added after member accounts and backend verification are implemented.</p>'],
 support:['Support','Help and support','<p>Support messaging is not connected yet. Please do not share passwords, PINs, or payment credentials.</p>'],
 bonus:['Bonus','Demo rewards','<p>No cash bonus is active. Any future promotional credit will be clearly labelled and governed by published terms.</p>'],
 guide:['How to trade','Practice mode guide','<ol><li>Choose a demo stake between KSh 100 and KSh 100,000.</li><li>Select BUY if you think the simulated price will rise, or SELL if you think it will fall.</li><li>Trades are recorded locally in this browser session only.</li><li>The candlestick chart displays simulated OHLC price movement, not a real market feed.</li></ol>']
 };
 const v=content[page]||content.profile;$('otherTitle').textContent=v[0];$('otherSubtitle').textContent=v[1];$('otherContent').innerHTML=v[2];
}
function place(side){
 const amount=Number($('tradeAmount').value);
 if(!Number.isFinite(amount)||amount<100||amount>100000){$('tradeMessage').textContent='Enter an amount from $100 to $100,000.';return}
 if(amount>state.balance){$('tradeMessage').textContent='Not enough demo funds. Your demo balance is '+money(state.balance)+'.';return}
 state.balance-=amount;state.trades.push({side,amount,time:new Date().toLocaleTimeString()});paintBalance();
 $('tradeMessage').textContent=side+' demo position opened at '+state.price.toFixed(3)+'. Stake reserved: +'.';
}
$('menuToggle').addEventListener('click',()=>{$('sidebar').classList.toggle('open');$('backdrop').classList.toggle('show')});
$('backdrop').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('backdrop').classList.remove('show')});
document.querySelectorAll('.nav-link').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$('profileShortcut').addEventListener('click',()=>navigate('profile'));
$('currency').addEventListener('change',e=>{state.currency=e.target.value;paintBalance()});
$('tradeAmount').addEventListener('input',e=>{let v=Math.max(100,Math.min(100000,Number(e.target.value)||100));$('amountRange').value=v});
$('amountRange').addEventListener('input',e=>{$('tradeAmount').value=e.target.value});
$('buyButton').addEventListener('click',()=>place('BUY'));$('sellButton').addEventListener('click',()=>place('SELL'));
$('themeToggle').addEventListener('click',()=>{document.body.classList.toggle('dark');state.dark=!state.dark;draw()});
document.querySelectorAll('.timeframe').forEach(b=>b.addEventListener('click',()=>setTimeframe(b.dataset.timeframe)));
makeHistory();paintBalance();draw();setInterval(tick,1200);window.addEventListener('resize',draw);
})();,EUR:'€'};
const durations={'1m':60000,'5m':300000,'15m':900000,'1h':3600000};
const rand=(a,b)=>a+Math.random()*(b-a);
function makeHistory(){
 let p=state.price,now=Date.now(),duration=durations[state.timeframe];
 state.candles=[];
 for(let i=59;i>=0;i--){
  let open=p,high=p,low=p,steps=8;
  for(let j=0;j<steps;j++){p=Math.max(1,p+rand(-.32,.32));high=Math.max(high,p);low=Math.min(low,p)}
  state.candles.push({time:now-(i+1)*duration,open,high,low,close:p,volume:Math.round(rand(80,900))});
 }
 state.price=p;state.start=state.candles[0].open;state.candleStarted=now;
 state.candles.push({time:now,open:p,high:p,low:p,close:p,volume:0});
}
const money=n=>symbols[state.currency]+' '+(n/rates[state.currency]).toLocaleString('en-KE',{minimumFractionDigits:2,maximumFractionDigits:2});
function paintBalance(){$('mainBalance').textContent=money(state.balance);$('sideBalance').textContent=money(state.balance)}
function draw(){
 const c=$('marketChart');if(!c)return;
 const rect=c.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const dpr=Math.min(window.devicePixelRatio||1,2);c.width=Math.floor(rect.width*dpr);c.height=Math.floor(rect.height*dpr);
 const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 const w=rect.width,h=rect.height,left=7,right=53,top=12,bottom=17,plotW=w-left-right,plotH=h-top-bottom;
 const visible=state.candles.slice(-48),rawLow=Math.min(...visible.map(x=>x.low)),rawHigh=Math.max(...visible.map(x=>x.high));
 const pad=Math.max((rawHigh-rawLow)*.1,.12),min=rawLow-pad,max=rawHigh+pad,range=max-min||1;
 const y=v=>top+(max-v)/range*plotH;
 ctx.clearRect(0,0,w,h);
 const dark=document.body.classList.contains('dark');
 ctx.font='10px system-ui';ctx.lineWidth=1;ctx.strokeStyle=dark?'#35434e':'#e9edf0';ctx.fillStyle=dark?'#9eabb5':'#8b969f';
 for(let i=0;i<=4;i++){let yy=top+plotH*i/4;ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(left+plotW,yy);ctx.stroke();let value=max-range*i/4;ctx.fillText(value.toFixed(2),left+plotW+6,yy+3)}
 const slot=plotW/visible.length,bodyW=Math.max(3,Math.min(11,slot*.62));
 visible.forEach((c,i)=>{
  const x=left+i*slot+slot/2,up=c.close>=c.open,color=up?'#159b70':'#d64c56';
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,Math.min(2,slot*.12));ctx.beginPath();ctx.moveTo(x,y(c.high));ctx.lineTo(x,y(c.low));ctx.stroke();
  const topY=Math.min(y(c.open),y(c.close)),bodyH=Math.max(1.5,Math.abs(y(c.open)-y(c.close)));
  ctx.fillStyle=color;ctx.fillRect(x-bodyW/2,topY,bodyW,bodyH);
 });
 const last=visible[visible.length-1],currentY=y(state.price);
 ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle='#8293a1';ctx.beginPath();ctx.moveTo(left,currentY);ctx.lineTo(left+plotW,currentY);ctx.stroke();ctx.restore();
 $('currentPrice').textContent=state.price.toFixed(3);
 const change=(state.price/state.start-1)*100;$('priceChange').textContent=(change>=0?'+':'')+change.toFixed(2)+'%';
 $('priceChange').style.color=change>=0?'#159b70':'#d64c56';
 $('candleOpen').textContent=last.open.toFixed(3);$('candleHigh').textContent=last.high.toFixed(3);
 $('candleLow').textContent=last.low.toFixed(3);$('candleClose').textContent=last.close.toFixed(3);
}
function tick(){
 const drift=rand(-.19,.19)+(Math.sin(Date.now()/13000)*.025);
 state.price=Math.max(1,state.price+drift);
 const candle=state.candles[state.candles.length-1];
 if(Date.now()-state.candleStarted>=durations[state.timeframe]){
  state.candleStarted=Date.now();
  state.candles.push({time:state.candleStarted,open:candle.close,high:state.price,low:state.price,close:state.price,volume:1});
  if(state.candles.length>120)state.candles.shift();
 }else{
  candle.close=state.price;candle.high=Math.max(candle.high,state.price);candle.low=Math.min(candle.low,state.price);candle.volume++;
 }
 draw();
}
function setTimeframe(tf){
 if(!durations[tf])return;state.timeframe=tf;
 document.querySelectorAll('.timeframe').forEach(b=>b.classList.toggle('active',b.dataset.timeframe===tf));
 makeHistory();draw();
}
function navigate(page){
 $('sidebar').classList.remove('open');$('backdrop').classList.remove('show');
 document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 $('tradePage').classList.toggle('active',page==='trade');$('otherPage').classList.toggle('active',page!=='trade');
 if(page==='trade')return;
 const content={
 profile:['Profile','Your demo account overview.','<p><strong>Account type:</strong> Demo practice</p><p><strong>Virtual balance:</strong> '+money(state.balance)+'</p><p>Real account registration and identity verification are not connected yet.</p>'],
 deposit:['Deposit','Funding options','<p>Real deposits are not enabled. Do not send money to any number or account claiming to fund this demo dashboard.</p><p>The demo balance is virtual and cannot be withdrawn.</p>'],
 withdraw:['Withdraw','Withdrawal information','<p>Withdrawals are disabled in this demo. Virtual funds have no cash value and cannot be paid out.</p>'],
 history:['History','Your recent demo trades','<div id="historyList">'+(state.trades.length?state.trades.slice().reverse().map(t=>'<p><strong>'+t.side+'</strong> · KSh '+t.amount.toFixed(2)+' · '+t.time+'</p>').join(''):'<p>No demo trades yet.</p>')+'</div>'],
 referrals:['Referrals','Referral programme','<p>Referral tracking will be added after member accounts and backend verification are implemented.</p>'],
 support:['Support','Help and support','<p>Support messaging is not connected yet. Please do not share passwords, PINs, or payment credentials.</p>'],
 bonus:['Bonus','Demo rewards','<p>No cash bonus is active. Any future promotional credit will be clearly labelled and governed by published terms.</p>'],
 guide:['How to trade','Practice mode guide','<ol><li>Choose a demo stake between KSh 100 and KSh 100,000.</li><li>Select BUY if you think the simulated price will rise, or SELL if you think it will fall.</li><li>Trades are recorded locally in this browser session only.</li><li>The candlestick chart displays simulated OHLC price movement, not a real market feed.</li></ol>']
 };
 const v=content[page]||content.profile;$('otherTitle').textContent=v[0];$('otherSubtitle').textContent=v[1];$('otherContent').innerHTML=v[2];
}
function place(side){
 const amount=Number($('tradeAmount').value);
 if(!Number.isFinite(amount)||amount<100||amount>100000){$('tradeMessage').textContent='Enter an amount from KSh 100 to KSh 100,000.';return}
 if(amount>state.balance){$('tradeMessage').textContent='Not enough demo funds. Your demo balance is '+money(state.balance)+'.';return}
 state.balance-=amount;state.trades.push({side,amount,time:new Date().toLocaleTimeString()});paintBalance();
 $('tradeMessage').textContent=side+' demo position opened at '+state.price.toFixed(3)+'. Stake reserved: KSh '+amount.toFixed(2)+'.';
}
$('menuToggle').addEventListener('click',()=>{$('sidebar').classList.toggle('open');$('backdrop').classList.toggle('show')});
$('backdrop').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('backdrop').classList.remove('show')});
document.querySelectorAll('.nav-link').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$('profileShortcut').addEventListener('click',()=>navigate('profile'));
$('currency').addEventListener('change',e=>{state.currency=e.target.value;paintBalance()});
$('tradeAmount').addEventListener('input',e=>{let v=Math.max(100,Math.min(100000,Number(e.target.value)||100));$('amountRange').value=v});
$('amountRange').addEventListener('input',e=>{$('tradeAmount').value=e.target.value});
$('buyButton').addEventListener('click',()=>place('BUY'));$('sellButton').addEventListener('click',()=>place('SELL'));
$('themeToggle').addEventListener('click',()=>{document.body.classList.toggle('dark');state.dark=!state.dark;draw()});
document.querySelectorAll('.timeframe').forEach(b=>b.addEventListener('click',()=>setTimeframe(b.dataset.timeframe)));
makeHistory();paintBalance();draw();setInterval(tick,1200);window.addEventListener('resize',draw);
})();+amount.toFixed(2)+'.';
}
$('menuToggle').addEventListener('click',()=>{$('sidebar').classList.toggle('open');$('backdrop').classList.toggle('show')});
$('backdrop').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('backdrop').classList.remove('show')});
document.querySelectorAll('.nav-link').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$('profileShortcut').addEventListener('click',()=>navigate('profile'));
$('currency').addEventListener('change',e=>{state.currency=e.target.value;paintBalance()});
$('tradeAmount').addEventListener('input',e=>{let v=Math.max(100,Math.min(100000,Number(e.target.value)||100));$('amountRange').value=v});
$('amountRange').addEventListener('input',e=>{$('tradeAmount').value=e.target.value});
$('buyButton').addEventListener('click',()=>place('BUY'));$('sellButton').addEventListener('click',()=>place('SELL'));
$('themeToggle').addEventListener('click',()=>{document.body.classList.toggle('dark');state.dark=!state.dark;draw()});
document.querySelectorAll('.timeframe').forEach(b=>b.addEventListener('click',()=>setTimeframe(b.dataset.timeframe)));
makeHistory();paintBalance();draw();setInterval(tick,1200);window.addEventListener('resize',draw);
})();,EUR:'€'};
const durations={'1m':60000,'5m':300000,'15m':900000,'1h':3600000};
const rand=(a,b)=>a+Math.random()*(b-a);
function makeHistory(){
 let p=state.price,now=Date.now(),duration=durations[state.timeframe];
 state.candles=[];
 for(let i=59;i>=0;i--){
  let open=p,high=p,low=p,steps=8;
  for(let j=0;j<steps;j++){p=Math.max(1,p+rand(-.32,.32));high=Math.max(high,p);low=Math.min(low,p)}
  state.candles.push({time:now-(i+1)*duration,open,high,low,close:p,volume:Math.round(rand(80,900))});
 }
 state.price=p;state.start=state.candles[0].open;state.candleStarted=now;
 state.candles.push({time:now,open:p,high:p,low:p,close:p,volume:0});
}
const money=n=>symbols[state.currency]+' '+(n/rates[state.currency]).toLocaleString('en-KE',{minimumFractionDigits:2,maximumFractionDigits:2});
function paintBalance(){$('mainBalance').textContent=money(state.balance);$('sideBalance').textContent=money(state.balance)}
function draw(){
 const c=$('marketChart');if(!c)return;
 const rect=c.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const dpr=Math.min(window.devicePixelRatio||1,2);c.width=Math.floor(rect.width*dpr);c.height=Math.floor(rect.height*dpr);
 const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 const w=rect.width,h=rect.height,left=7,right=53,top=12,bottom=17,plotW=w-left-right,plotH=h-top-bottom;
 const visible=state.candles.slice(-48),rawLow=Math.min(...visible.map(x=>x.low)),rawHigh=Math.max(...visible.map(x=>x.high));
 const pad=Math.max((rawHigh-rawLow)*.1,.12),min=rawLow-pad,max=rawHigh+pad,range=max-min||1;
 const y=v=>top+(max-v)/range*plotH;
 ctx.clearRect(0,0,w,h);
 const dark=document.body.classList.contains('dark');
 ctx.font='10px system-ui';ctx.lineWidth=1;ctx.strokeStyle=dark?'#35434e':'#e9edf0';ctx.fillStyle=dark?'#9eabb5':'#8b969f';
 for(let i=0;i<=4;i++){let yy=top+plotH*i/4;ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(left+plotW,yy);ctx.stroke();let value=max-range*i/4;ctx.fillText(value.toFixed(2),left+plotW+6,yy+3)}
 const slot=plotW/visible.length,bodyW=Math.max(3,Math.min(11,slot*.62));
 visible.forEach((c,i)=>{
  const x=left+i*slot+slot/2,up=c.close>=c.open,color=up?'#159b70':'#d64c56';
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,Math.min(2,slot*.12));ctx.beginPath();ctx.moveTo(x,y(c.high));ctx.lineTo(x,y(c.low));ctx.stroke();
  const topY=Math.min(y(c.open),y(c.close)),bodyH=Math.max(1.5,Math.abs(y(c.open)-y(c.close)));
  ctx.fillStyle=color;ctx.fillRect(x-bodyW/2,topY,bodyW,bodyH);
 });
 const last=visible[visible.length-1],currentY=y(state.price);
 ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle='#8293a1';ctx.beginPath();ctx.moveTo(left,currentY);ctx.lineTo(left+plotW,currentY);ctx.stroke();ctx.restore();
 $('currentPrice').textContent=state.price.toFixed(3);
 const change=(state.price/state.start-1)*100;$('priceChange').textContent=(change>=0?'+':'')+change.toFixed(2)+'%';
 $('priceChange').style.color=change>=0?'#159b70':'#d64c56';
 $('candleOpen').textContent=last.open.toFixed(3);$('candleHigh').textContent=last.high.toFixed(3);
 $('candleLow').textContent=last.low.toFixed(3);$('candleClose').textContent=last.close.toFixed(3);
}
function tick(){
 const drift=rand(-.19,.19)+(Math.sin(Date.now()/13000)*.025);
 state.price=Math.max(1,state.price+drift);
 const candle=state.candles[state.candles.length-1];
 if(Date.now()-state.candleStarted>=durations[state.timeframe]){
  state.candleStarted=Date.now();
  state.candles.push({time:state.candleStarted,open:candle.close,high:state.price,low:state.price,close:state.price,volume:1});
  if(state.candles.length>120)state.candles.shift();
 }else{
  candle.close=state.price;candle.high=Math.max(candle.high,state.price);candle.low=Math.min(candle.low,state.price);candle.volume++;
 }
 draw();
}
function setTimeframe(tf){
 if(!durations[tf])return;state.timeframe=tf;
 document.querySelectorAll('.timeframe').forEach(b=>b.classList.toggle('active',b.dataset.timeframe===tf));
 makeHistory();draw();
}
function navigate(page){
 $('sidebar').classList.remove('open');$('backdrop').classList.remove('show');
 document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 $('tradePage').classList.toggle('active',page==='trade');$('otherPage').classList.toggle('active',page!=='trade');
 if(page==='trade')return;
 const content={
 profile:['Profile','Your demo account overview.','<p><strong>Account type:</strong> Demo practice</p><p><strong>Virtual balance:</strong> '+money(state.balance)+'</p><p>Real account registration and identity verification are not connected yet.</p>'],
 deposit:['Deposit','Funding options','<p>Real deposits are not enabled. Do not send money to any number or account claiming to fund this demo dashboard.</p><p>The demo balance is virtual and cannot be withdrawn.</p>'],
 withdraw:['Withdraw','Withdrawal information','<p>Withdrawals are disabled in this demo. Virtual funds have no cash value and cannot be paid out.</p>'],
 history:['History','Your recent demo trades','<div id="historyList">'+(state.trades.length?state.trades.slice().reverse().map(t=>'<p><strong>'+t.side+'</strong> · KSh '+t.amount.toFixed(2)+' · '+t.time+'</p>').join(''):'<p>No demo trades yet.</p>')+'</div>'],
 referrals:['Referrals','Referral programme','<p>Referral tracking will be added after member accounts and backend verification are implemented.</p>'],
 support:['Support','Help and support','<p>Support messaging is not connected yet. Please do not share passwords, PINs, or payment credentials.</p>'],
 bonus:['Bonus','Demo rewards','<p>No cash bonus is active. Any future promotional credit will be clearly labelled and governed by published terms.</p>'],
 guide:['How to trade','Practice mode guide','<ol><li>Choose a demo stake between KSh 100 and KSh 100,000.</li><li>Select BUY if you think the simulated price will rise, or SELL if you think it will fall.</li><li>Trades are recorded locally in this browser session only.</li><li>The candlestick chart displays simulated OHLC price movement, not a real market feed.</li></ol>']
 };
 const v=content[page]||content.profile;$('otherTitle').textContent=v[0];$('otherSubtitle').textContent=v[1];$('otherContent').innerHTML=v[2];
}
function place(side){
 const amount=Number($('tradeAmount').value);
 if(!Number.isFinite(amount)||amount<100||amount>100000){$('tradeMessage').textContent='Enter an amount from KSh 100 to KSh 100,000.';return}
 if(amount>state.balance){$('tradeMessage').textContent='Not enough demo funds. Your demo balance is '+money(state.balance)+'.';return}
 state.balance-=amount;state.trades.push({side,amount,time:new Date().toLocaleTimeString()});paintBalance();
 $('tradeMessage').textContent=side+' demo position opened at '+state.price.toFixed(3)+'. Stake reserved: KSh '+amount.toFixed(2)+'.';
}
$('menuToggle').addEventListener('click',()=>{$('sidebar').classList.toggle('open');$('backdrop').classList.toggle('show')});
$('backdrop').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('backdrop').classList.remove('show')});
document.querySelectorAll('.nav-link').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$('profileShortcut').addEventListener('click',()=>navigate('profile'));
$('currency').addEventListener('change',e=>{state.currency=e.target.value;paintBalance()});
$('tradeAmount').addEventListener('input',e=>{let v=Math.max(100,Math.min(100000,Number(e.target.value)||100));$('amountRange').value=v});
$('amountRange').addEventListener('input',e=>{$('tradeAmount').value=e.target.value});
$('buyButton').addEventListener('click',()=>place('BUY'));$('sellButton').addEventListener('click',()=>place('SELL'));
$('themeToggle').addEventListener('click',()=>{document.body.classList.toggle('dark');state.dark=!state.dark;draw()});
document.querySelectorAll('.timeframe').forEach(b=>b.addEventListener('click',()=>setTimeframe(b.dataset.timeframe)));
makeHistory();paintBalance();draw();setInterval(tick,1200);window.addEventListener('resize',draw);
})();