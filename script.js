(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const state = {
    balance: 100000, savingsBalanceKes: 0, savingsLedger: [], depositRequests: [], userId: null, accountMode: 'demo', price: 1.08, start: 1.08, candles: [], sourceBars: [],
    currency: 'USD', dark: false, trades: [], timeframe: '1m',
    candleStarted: Date.now(), momentum: 0
  };
  const rates = { KES: 129, USD: 1, EUR: 0.92 };
  const symbols = { KES: 'KSh', USD: '$', EUR: '€' };
  const durations = { '1m': 60000, '5m': 300000, '15m': 900000, '1h': 3600000 };
  const rand = (a, b) => a + Math.random() * (b - a);
  const toDisplay = usd => usd * rates[state.currency];
  const toUSD = displayed => displayed / rates[state.currency];
  const formatNumber = n => Number(n).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = usd => symbols[state.currency] + ' ' + formatNumber(toDisplay(usd));
  function syncTradeCurrency(keepValue = true) {
    const input = $('tradeAmount');
    const range = $('amountRange');
    if (!input || !range) return;
    const usdValue = keepValue ? toUSD(Number(input.value) || 100 * rates[state.currency]) : 100;
    const min = 100 * rates[state.currency];
    const max = 100000 * rates[state.currency];
    const step = 100 * rates[state.currency];
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    range.min = String(min);
    range.max = String(max);
    range.step = String(step);
    const shown = Math.max(min, Math.min(max, usdValue * rates[state.currency]));
    input.value = String(Math.round(shown / step) * step);
    range.value = input.value;
    $('amountPrefix').textContent = symbols[state.currency];
    $('amountHint').textContent = state.currency;
    $('amountMinLabel').textContent = symbols[state.currency] + ' ' + formatNumber(min);
    $('amountMaxLabel').textContent = symbols[state.currency] + ' ' + formatNumber(max);
  }

  function liveSavingsDisplay() {
    return money((Number(state.savingsBalanceKes) || 0) / rates.KES);
  }
  function paintBalance() {
    const live = state.accountMode === 'live';
    const shown = live ? liveSavingsDisplay() : money(state.balance);
    $('mainBalance').textContent = shown;
    $('sideBalance').textContent = shown;
  }
  window.setTrademoneyDemoBalance = amount => {
    const value = Number(amount);
    if (Number.isFinite(value) && value >= 0) {
      state.balance = value;
      paintBalance();
    }
  };
  const pairBases = {
    'OANDA:EURUSD': 1.08, 'OANDA:GBPUSD': 1.27, 'OANDA:USDJPY': 150.0,
    'OANDA:AUDUSD': 0.65, 'OANDA:USDCAD': 1.36, 'OANDA:USDCHF': 0.88,
    'OANDA:NZDUSD': 0.59
  };
  function pairPrecision() {
    return ( $('marketSymbol')?.value || 'OANDA:EURUSD').includes('JPY') ? 3 : 5;
  }
  function makeHistory() {
    const base = pairBases[$('marketSymbol')?.value || 'OANDA:EURUSD'] || 1.08;
    const minute = 60000;
    const now = Date.now();
    const currentMinute = Math.floor(now / minute) * minute;
    let price = base;
    state.sourceBars = [];
    for (let i = 1440; i >= 1; i--) {
      const open = price;
      const volatility = base * 0.00042;
      const drift = rand(-volatility, volatility);
      const close = Math.max(base * 0.5, open + drift);
      const high = Math.max(open, close) + rand(0, volatility * 0.45);
      const low = Math.min(open, close) - rand(0, volatility * 0.45);
      state.sourceBars.push({
        time: currentMinute - i * minute,
        open, high, low, close, volume: Math.round(rand(30, 500))
      });
      price = close;
    }
    state.price = price;
    state.start = price;
    state.candleStarted = currentMinute;
    state.sourceBars.push({
      time: currentMinute, open: price, high: price, low: price, close: price, volume: 0
    });
    state.momentum = 0;
    updateCandles();
  }
  function updateCandles() {
    const interval = durations[state.timeframe];
    const grouped = new Map();
    state.sourceBars.forEach(bar => {
      const bucket = Math.floor(bar.time / interval) * interval;
      const existing = grouped.get(bucket);
      if (!existing) {
        grouped.set(bucket, { time: bucket, open: bar.open, high: bar.high, low: bar.low, close: bar.close, volume: bar.volume });
      } else {
        existing.high = Math.max(existing.high, bar.high);
        existing.low = Math.min(existing.low, bar.low);
        existing.close = bar.close;
        existing.volume += bar.volume;
      }
    });
    state.candles = Array.from(grouped.values()).slice(-160);
  }
  function draw() {
    const canvas = $('marketChart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.floor(rect.width * dpr);
    const pixelHeight = Math.floor(rect.height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width, h = rect.height;
    const left = 10, right = 66, top = 16, bottom = 30;
    const plotW = Math.max(20, w - left - right), plotH = Math.max(20, h - top - bottom);
    const visible = state.candles.slice(-64);
    if (!visible.length) return;
    const rawLow = Math.min(...visible.map(c => c.low));
    const rawHigh = Math.max(...visible.map(c => c.high));
    const precision = pairPrecision();
    const pad = Math.max((rawHigh - rawLow) * 0.12, state.price * 0.00012);
    const min = rawLow - pad, max = rawHigh + pad, range = max - min || 1;
    const y = value => top + (max - value) / range * plotH;
    const darkBg = '#0b1220', grid = '#202c3c', muted = '#8291a5', textColor = '#cbd5e1';
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = darkBg;
    ctx.fillRect(0, 0, w, h);
    ctx.font = '10px system-ui, sans-serif';
    ctx.lineWidth = 1;
    ctx.strokeStyle = grid;
    ctx.fillStyle = muted;
    for (let i = 0; i <= 4; i++) {
      const yy = top + plotH * i / 4;
      ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(left + plotW, yy); ctx.stroke();
      ctx.fillText((max - range * i / 4).toFixed(precision), left + plotW + 7, yy + 3);
    }
    const slot = plotW / visible.length;
    const bodyW = Math.max(2, Math.min(12, slot * 0.66));
    visible.forEach((c, i) => {
      const x = left + i * slot + slot / 2;
      const up = c.close >= c.open;
      const color = up ? '#16c784' : '#ea3943';
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, Math.min(2, slot * 0.15));
      ctx.beginPath(); ctx.moveTo(x, y(c.high)); ctx.lineTo(x, y(c.low)); ctx.stroke();
      const bodyTop = Math.min(y(c.open), y(c.close));
      const bodyHeight = Math.max(1.5, Math.abs(y(c.open) - y(c.close)));
      ctx.fillStyle = color;
      ctx.fillRect(x - bodyW / 2, bodyTop, bodyW, bodyHeight);
    });
    const last = visible[visible.length - 1];
    const currentY = y(state.price);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#93a4b8';
    ctx.beginPath(); ctx.moveTo(left, currentY); ctx.lineTo(left + plotW, currentY); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = textColor;
    const labelCount = Math.min(5, visible.length);
    for (let i = 0; i < labelCount; i++) {
      const index = Math.round(i * (visible.length - 1) / Math.max(1, labelCount - 1));
      const x = left + index * slot + slot / 2;
      const date = new Date(visible[index].time);
      const label = state.timeframe === '1h' ? date.toLocaleDateString('en-GB', {day:'2-digit',month:'short'}) : date.toLocaleTimeString('en-GB', {hour:'2-digit',minute:'2-digit'});
      ctx.fillText(label, Math.max(left, Math.min(x - 15, left + plotW - 35)), h - 9);
    }
    const priceText = state.price.toFixed(precision);
    const priceNode = $('currentPrice');
    if (priceNode) priceNode.textContent = priceText;
    const change = state.start ? (state.price / state.start - 1) * 100 : 0;
    const changeNode = $('priceChange');
    if (changeNode) {
      changeNode.textContent = (change >= 0 ? '+' : '') + change.toFixed(2) + '%';
      changeNode.style.color = change >= 0 ? '#16c784' : '#ea3943';
    }
    const fields = { candleOpen: last.open, candleHigh: last.high, candleLow: last.low, candleClose: last.close };
    Object.entries(fields).forEach(([id, value]) => { const node = $(id); if (node) node.textContent = value.toFixed(precision); });
  }

  const tvIntervals = { '1m':'1', '5m':'5', '15m':'15', '1h':'60' };
  let tvChartLoadId = 0;
  function loadTradingViewChart() {
    const host = $('tv-chart-container');
    if (!host) return;
    const loadId = ++tvChartLoadId;
    const symbol = $('marketSymbol')?.value || 'OANDA:EURUSD';
    const interval = tvIntervals[state.timeframe] || '1';
    host.replaceChildren();
    const wrapper = document.createElement('div');
    wrapper.className = 'tradingview-widget-container';
    wrapper.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%;min-height:300px;';
    const widget = document.createElement('div');
    widget.className = 'tradingview-widget-container__widget';
    widget.style.cssText = 'display:block;width:100%;height:100%;min-height:300px;';
    wrapper.appendChild(widget);
    host.appendChild(wrapper);
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.async = true;
    script.textContent = JSON.stringify({
      autosize: true, symbol, interval, timezone: 'Africa/Nairobi',
      theme: 'dark', style: '1', locale: 'en', hide_side_toolbar: true,
      allow_symbol_change: false, withdateranges: true, save_image: false,
      calendar: false, support_host: 'https://www.tradingview.com'
    });
    script.onerror = () => {
      if (loadId === tvChartLoadId) {
        widget.innerHTML = '<div class="tv-chart-loading">TradingView is unavailable on this connection. Retry by changing the market or timeframe.</div>';
      }
    };
    wrapper.appendChild(script);
    window.setTimeout(() => {
      if (loadId === tvChartLoadId && !wrapper.querySelector('iframe') && !widget.querySelector('.tv-chart-loading')) {
        widget.innerHTML = '<div class="tv-chart-loading">Chart provider is taking too long to respond. Check your connection and retry.</div>';
      }
    }, 12000);
  }

  function tick() {
    const now = Date.now();
    const previous = state.price;

    // Small, continuous price steps with momentum create a more natural market path.
    const base = pairBases[$('marketSymbol')?.value || 'OANDA:EURUSD'] || 1.08;
    const tickVolatility = base * 0.000006;
    state.momentum = state.momentum * 0.72 + rand(-tickVolatility * 1.8, tickVolatility * 1.8);
    const microMove = rand(-tickVolatility, tickVolatility) + state.momentum;
    const gentleDrift = Math.sin(now / 11000) * tickVolatility * 0.35;
    state.price = Math.max(base * 0.5, previous + microMove + gentleDrift);

    const minute = 60000;
    const bucket = Math.floor(now / minute) * minute;
    let candle = state.sourceBars[state.sourceBars.length - 1];
    if (!candle || candle.time !== bucket) {
      candle = { time: bucket, open: previous, high: Math.max(previous, state.price), low: Math.min(previous, state.price), close: state.price, volume: 1 };
      state.sourceBars.push(candle);
      if (state.sourceBars.length > 1440) state.sourceBars.shift();
    } else {
      candle.close = state.price;
      candle.high = Math.max(candle.high, state.price);
      candle.low = Math.min(candle.low, state.price);
      candle.volume++;
    }
    updateCandles();
    draw();
  }
  function setTimeframe(tf) {
    if (!durations[tf]) return;
    state.timeframe = tf;
    document.querySelectorAll('.timeframe').forEach(button => {
      button.classList.toggle('active', button.dataset.timeframe === tf);
    });
    updateCandles();
    draw();
    loadTradingViewChart();
  }
  function navigate(page) {
    if (page === 'live') { setAccountMode('live'); closeSidebar(); return; }
    if (page === 'trade') { setAccountMode('demo'); closeSidebar(); return; }
    closeSidebar();
    document.querySelectorAll('.nav-link').forEach(button => button.classList.toggle('active', button.dataset.page === page));
    $('tradePage').classList.remove('active');
    $('liveAccountPage').classList.remove('active');
    $('otherPage').classList.add('active');
    const content = {
      profile: ['Profile', 'Your member account overview.',
        '<p><strong>Account type:</strong> ' + (state.accountMode === 'live' ? 'Live savings' : 'Demo practice') + '</p><p><strong>' + (state.accountMode === 'live' ? 'Confirmed savings:' : 'Virtual balance:') + '</strong> ' + (state.accountMode === 'live' ? kesMoney(state.savingsBalanceKes) : money(state.balance)) + '</p><p>Demo funds and actual savings are kept completely separate.</p>'],
      deposit: ['Deposit', 'Savings contributions', '<p>Real deposits are not enabled yet. Do not send money until verified payment instructions are published.</p><p>Your demo balance is virtual and cannot be withdrawn.</p>'],
      withdraw: ['Withdraw', 'Withdrawal information', '<p>Withdrawals are not enabled yet. The group withdrawal policy must be published before contributions are accepted.</p>'],
      history: ['History', 'Your recent demo trades', '<div id="historyList">' + (state.trades.length ? state.trades.slice().reverse().map(t => '<p><strong>' + t.side + '</strong> · ' + money(t.amount) + ' · ' + t.time + '</p>').join('') : '<p>No demo trades yet.</p>') + '</div>'],
      referrals: ['Referrals', 'Referral programme', '<p>Referral tracking will be added later.</p>'],
      support: ['Support', 'Help and support', '<p>Support messaging is not connected yet. Never share passwords, PINs or payment credentials.</p>'],
      bonus: ['Bonus', 'Demo rewards', '<p>No cash bonus is active. Any future promotional credit will be clearly labelled.</p>'],
      guide: ['How to trade', 'Practice mode guide', '<ol><li>Choose a demo stake between $100 and $100,000.</li><li>Use BUY or SELL to practise with virtual funds only.</li><li>Switch to Live Savings to view confirmed contributions.</li></ol>']
    };
    const view = content[page] || content.profile;
    $('otherTitle').textContent = view[0];
    $('otherSubtitle').textContent = view[1];
    $('otherContent').innerHTML = view[2];
  }
  function closeSidebar() {
    $('sidebar')?.classList.remove('open');
    $('backdrop')?.classList.remove('show');
  }
  function place(side) {
    if (state.accountMode !== 'demo') return;
    const displayedAmount = Number($('tradeAmount').value);
    const amount = toUSD(displayedAmount);
    if (!Number.isFinite(amount) || amount < 100 || amount > 100000) {
      $('tradeMessage').textContent = 'Enter an amount equivalent to USD 100–100,000.';
      return;
    }
    if (amount > state.balance) {
      $('tradeMessage').textContent = 'Not enough demo funds. Your demo balance is ' + money(state.balance) + '.';
      return;
    }
    state.balance -= amount;
    state.trades.push({ side, amount, time: new Date().toLocaleTimeString() });
    paintBalance();
    $('tradeMessage').textContent = side + ' demo position opened at ' + state.price.toFixed(3) +
      '. Virtual stake reserved: ' + money(amount) + '.';
  }
  $('menuToggle').addEventListener('click', () => {
    $('sidebar').classList.toggle('open'); $('backdrop').classList.toggle('show');
  });
  $('backdrop').addEventListener('click', closeSidebar);
  document.querySelectorAll('.nav-link').forEach(button => {
    button.addEventListener('click', () => navigate(button.dataset.page));
  });
  $('profileShortcut').addEventListener('click', () => navigate('profile'));
  $('marketSymbol').addEventListener('change', event => {
    const symbol = event.target.value;
    $('marketSymbolLabel').textContent = symbol.replace('OANDA:', '').replace(/([A-Z]{3})([A-Z]{3})/, '$1/$2');
    makeHistory();
    draw();
    loadTradingViewChart();
  });
  $('accountModeToggle').addEventListener('click', () => setAccountMode(state.accountMode === 'demo' ? 'live' : 'demo'));
  $('refreshSavings').addEventListener('click', refreshSavings);
  const savedCurrency = localStorage.getItem('trademoney_currency');
  if (savedCurrency && rates[savedCurrency]) {
    state.currency = savedCurrency;
    $('currency').value = savedCurrency;
  }
  $('currency').addEventListener('change', event => {
    const oldRate = rates[state.currency];
    const currentUsdAmount = (Number($('tradeAmount').value) || 100 * oldRate) / oldRate;
    state.currency = rates[event.target.value] ? event.target.value : 'USD';
    localStorage.setItem('trademoney_currency', state.currency);
    syncTradeCurrency(false);
    $('tradeAmount').value = String(Math.max(100 * rates[state.currency], Math.min(100000 * rates[state.currency], currentUsdAmount * rates[state.currency])));
    $('amountRange').value = $('tradeAmount').value;
    paintBalance();
    if ($('otherPage').classList.contains('active')) navigate(document.querySelector('.nav-link.active')?.dataset.page || 'profile');
  });
  $('tradeAmount').addEventListener('input', event => {
    const value = Math.max(100 * rates[state.currency], Math.min(100000 * rates[state.currency], Number(event.target.value) || 100 * rates[state.currency]));
    $('amountRange').value = value;
  });
  $('amountRange').addEventListener('input', event => {
    $('tradeAmount').value = event.target.value;
  });
  $('buyButton').addEventListener('click', () => place('BUY'));
  $('sellButton').addEventListener('click', () => place('SELL'));
  $('depositButton').addEventListener('click', () => navigate('deposit'));
  $('themeToggle').addEventListener('click', () => {
    document.body.classList.toggle('dark'); state.dark = !state.dark; draw();
  });
  document.querySelectorAll('.timeframe').forEach(button => {
    button.addEventListener('click', () => setTimeframe(button.dataset.timeframe));
  });
  syncTradeCurrency(false);
  makeHistory();
  paintBalance();
  renderLiveAccount();
  draw();
  const savedMode = (() => { try { return localStorage.getItem('trademoney_account_mode'); } catch (_) { return null; } })();
  async function refreshMemberData(user) {
    if (!user || !window.trademoneySupabase) return;
    state.userId = user.id;
    const client = window.trademoneySupabase;
    const wallet = await client.from('demo_wallets').select('starting_balance').eq('user_id', user.id).maybeSingle();
    if (!wallet.error && wallet.data) {
      state.balance = Number(wallet.data.starting_balance);
      paintBalance();
    }
    await refreshSavings();
  }
  async function refreshSavings() {
    if (!state.userId || !window.trademoneySupabase) return;
    const client = window.trademoneySupabase;
    const [ledgerResult, requestResult] = await Promise.all([
      client.from('savings_ledger').select('amount_kes,entry_type,reference,created_at').eq('user_id', state.userId).order('created_at', { ascending: false }),
      client.from('savings_deposit_requests').select('amount_kes,status,created_at').eq('user_id', state.userId).order('created_at', { ascending: false }).limit(20)
    ]);
    if (!ledgerResult.error) state.savingsLedger = ledgerResult.data || [];
    if (!requestResult.error) state.depositRequests = requestResult.data || [];
    state.savingsBalanceKes = state.savingsLedger.reduce((total, row) => {
      const amount = Number(row.amount_kes) || 0;
      return total + (row.entry_type === 'withdrawal' ? -amount : amount);
    }, 0);
    renderLiveAccount();
    paintBalance();
  }
  const kesMoney = amount => 'KSh ' + Number(amount || 0).toLocaleString('en-KE', {minimumFractionDigits:2, maximumFractionDigits:2});
  const safeText = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function renderLiveAccount() {
    const balance = $('liveBalance');
    if (balance) balance.textContent = kesMoney(state.savingsBalanceKes);
    const activity = $('liveActivity');
    if (activity) activity.innerHTML = state.savingsLedger.length ? state.savingsLedger.map(row => {
      const isWithdrawal = row.entry_type === 'withdrawal';
      const date = new Date(row.created_at).toLocaleString();
      const label = isWithdrawal ? 'Withdrawal' : row.entry_type === 'adjustment' ? 'Savings adjustment' : 'Deposit';
      return '<div class="live-row"><div><strong>' + label + '</strong><small>' + safeText(date) + (row.reference ? ' · ' + safeText(row.reference) : '') + '</small></div><span class="amount">' + (isWithdrawal ? '−' : '+') + kesMoney(row.amount_kes) + '</span></div>';
    }).join('') : '<p>No confirmed savings activity yet. Your live balance is KSh 0.00.</p>';
    const requests = $('depositRequests');
    if (requests) requests.innerHTML = state.depositRequests.length ? state.depositRequests.map(row =>
      '<div class="live-row"><div><strong>Deposit request · ' + safeText(row.status) + '</strong><small>' + safeText(new Date(row.created_at).toLocaleString()) + '</small></div><span class="amount">' + kesMoney(row.amount_kes) + '</span></div>'
    ).join('') : '<p>No deposit requests yet.</p>';
  }
  function setAccountMode(mode) {
    state.accountMode = mode === 'live' ? 'live' : 'demo';
    try { localStorage.setItem('trademoney_account_mode', state.accountMode); } catch (_) {}
    const live = state.accountMode === 'live';
    $('tradePage').classList.add('active');
    $('liveAccountPage').classList.remove('active');
    $('otherPage').classList.remove('active');
    $('accountModeToggle').textContent = live ? 'SWITCH TO DEMO' : 'SWITCH TO LIVE';
    $('sideAccountLabel').textContent = live ? 'LIVE BALANCE' : 'DEMO BALANCE';
    $('sideAccountHint').textContent = live ? 'Confirmed member savings' : 'Practice account';
    $('balanceLabel').textContent = live ? 'LIVE ACCOUNT BALANCE' : 'AVAILABLE DEMO FUNDS';
    $('mainBalance').textContent = live ? liveSavingsDisplay() : money(state.balance);
    $('sideBalance').textContent = live ? liveSavingsDisplay() : money(state.balance);
    $('tradePage').querySelector('.page-heading h1').textContent = live ? 'Live trading' : 'Trading';
    $('tradePage').querySelector('.page-heading .muted').textContent = live
      ? 'Live account view. Your confirmed savings balance is shown below.'
      : 'Explore the simulated market with virtual funds.';
    $('tv-chart-container')?.setAttribute('aria-label', 'TradingView live Forex candlestick chart');
    $('tradePage').querySelector('.market-head .demo-pill').textContent = 'TRADINGVIEW MARKET CHART';
    $('tradePage').querySelector('.trade-title h2').textContent = live ? 'Live trading' : 'Place a demo trade';
    $('tradePage').querySelector('.trade-title .muted').textContent = live
      ? 'Live orders are not enabled yet. Your savings remain separate.'
      : 'Choose a virtual stake from $100 to $100,000.';
    $('tradePage').querySelector('.practice-label').textContent = live ? 'LIVE ACCOUNT' : 'PRACTICE';
    $('buyButton').disabled = true;
    $('sellButton').disabled = true;
    $('buyButton').setAttribute('aria-disabled', String(live));
    $('sellButton').setAttribute('aria-disabled', String(live));
    $('depositButton').hidden = !live;
    $('riskNote').textContent = live
      ? 'Live savings are separate. Broker execution is not connected; BUY and SELL remain disabled.'
      : 'TradingView displays external market candles. Demo order pricing and results remain simulated and are not broker-executed.';
    $('tradeMessage').textContent = live ? 'Live trading is not connected yet. Use DEPOSIT to view contribution information.' : '';
    document.querySelectorAll('.nav-link').forEach(button => button.classList.toggle('active', button.dataset.page === (live ? 'live' : 'trade')));
    if (live) refreshSavings();
    requestAnimationFrame(draw);
  }
  window.addEventListener('trademoney:session', event => {
    refreshMemberData(event.detail && event.detail.user);
    requestAnimationFrame(() => { draw(); setTimeout(draw, 180); });
  });
  setAccountMode(savedMode === 'live' ? 'live' : 'demo');
  draw();
  loadTradingViewChart();
  // Keep the separate virtual demo-price engine running; it does not control the TradingView chart.
  setInterval(tick, 500);
  window.addEventListener('resize', () => requestAnimationFrame(draw));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(draw); });
  if ('ResizeObserver' in window) { const chart = $('tv-chart-container'); if (chart) new ResizeObserver(() => {}).observe(chart); }
})();