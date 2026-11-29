(function () {
  var form = document.getElementById('form');
  var input = document.getElementById('q');
  var btn = document.getElementById('btn');
  var err = document.getElementById('err');
  var loader = document.getElementById('loader');
  var result = document.getElementById('result');
  var fill = document.getElementById('fill');
  var pct = document.getElementById('pct');
  var stepText = document.getElementById('stepText');
  var searchScreen = document.getElementById('searchScreen');
  var payment = document.getElementById('payment');
  var paymentReceipt = document.getElementById('paymentReceipt');
  var paymentForm = document.getElementById('paymentForm');
  var paymentToken = document.getElementById('paymentToken');
  var paymentError = document.getElementById('paymentError');
  var verifyPayment = document.getElementById('verifyPayment');
  var pendingSearchValue = '';
  var paymentTimer;
  var deviceDetails = document.getElementById('deviceDetails');
  var deviceSearchEntry = document.getElementById('deviceSearchEntry');
  var simNumber = document.getElementById('simNumber');
  var Lock = document.getElementById('Lock');
  var lockDialog = document.getElementById('lockDialog');
  var powerAlertToggle = document.getElementById('powerAlertToggle');
  var alertDialog = document.getElementById('alertDialog');
  var alertNumber = document.getElementById('alertNumber');
  var previewAlert = document.getElementById('previewAlert');
  var alertPreview = document.getElementById('alertPreview');
  var deviceToolsScreen = document.getElementById('device-tools');
  var deviceToolsNav = document.getElementById('deviceToolsNav');
  var LOG = [['3:34','on'],['3:55','off'],['4:01','on'],['4:01','off'],['4:03','on'],['4:05','off'],['4:12','on'],['4:13','on'],['4:22','off'],['4:37','on'],['4:37','off'],['5:01','on'],['5:01','off'],['5:07','on'],['5:11','off'],['5:18','on'],['5:22','off'],['5:25','on'],['5:26','off'],['5:28','on'],['5:28','off'],['5:31','on'],['5:33','off']];
  function fmt(t){var p=t.split(':');return (p[0].length<2?'0'+p[0]:p[0])+':'+p[1];}
  function renderLog(){
    var rows='';
    for(var i=LOG.length-1;i>=0;i--){
      var on=LOG[i][1]==='on';
      rows+='<tr><td>'+(i+1)+'</td><td>'+fmt(LOG[i][0])+'</td><td><span class="pill '+(on?'on':'off')+'">'+(on?'Power ON':'Power OFF')+'</span></td></tr>';
    }
    document.getElementById('logBody').innerHTML=rows;
    var last=LOG[LOG.length-1];
    var off=last[1]==='off';
    var sv=document.getElementById('statusVal');
    sv.textContent=off?'Powered Off':'Powered On';
    sv.style.color=off?'var(--bad)':'var(--accent)';
    document.getElementById('lastLine').innerHTML='Last event: <b>Power '+last[1].toUpperCase()+'</b> at <b>'+fmt(last[0])+'</b>'+(off?' &mdash; device has not powered on since.':'.');
  }
  var tabs=document.querySelectorAll('.tab');
  tabs.forEach(function(t){t.addEventListener('click',function(){
    tabs.forEach(function(x){x.classList.toggle('active',x===t);});
    document.querySelectorAll('.panel').forEach(function(panel){
      panel.style.display=panel.id==='tab-'+t.dataset.tab?'block':'none';
    });
  });});
  Lock.addEventListener('click', function () {
    deviceSearchEntry.textContent =
      (isImei(pendingSearchValue) ? 'IMEI: ' : 'Gmail: ') + pendingSearchValue;
    deviceDetails.style.display = 'block';
    lockDialog.showModal();
  });
  powerAlertToggle.addEventListener('change', function () {
    if (powerAlertToggle.checked) {
      alertPreview.textContent = '';
      alertDialog.showModal();
    }
  });
  previewAlert.addEventListener('click', function () {
    var recipient = alertNumber.value.trim();
    alertPreview.textContent = recipient
      ? 'Sample preview for ' + recipient + ': Phone powered on. Sample location only (not real). No message sent.'
      : 'Enter a sample recipient number to preview the message. Nothing will be sent.';
  });
  document.getElementById('openDeviceTools').addEventListener('click', showDeviceTools);
  document.getElementById('backFromDeviceTools').addEventListener('click', showResultScreen);
  document.getElementById('backToSearch').addEventListener('click', showSearch);
  document.getElementById('backFromPayment').addEventListener('click', showSearch);
  deviceToolsNav.addEventListener('click', function (e) {
    e.preventDefault();
    if (result.style.display !== 'none') { showDeviceTools(); }
  });
  var DURATION = 15000; // 15 seconds
  var steps = [
    'Connecting to server…',
    'Verifying input…',
    'Searching device database…',
    'Matching device records…',
    'Fetching device information…',
    'Preparing result…'
  ];

  function isImei(v) { return /^\d{15}$/.test(v); }
  function isGmail(v) { return /^[a-z0-9._%+-]+@gmail\.com$/i.test(v); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim();
    err.textContent = '';
    if (!v) { err.textContent = 'Please enter an IMEI number or Gmail ID.'; return; }
    if (!isImei(v) && !isGmail(v)) {
      err.textContent = 'Enter a valid 15-digit IMEI or a Gmail address (name@gmail.com).';
      return;
    }
    startSearch(v);
  });

  function startSearch(value) {
    if (paymentTimer) { clearTimeout(paymentTimer); }
    result.style.display = 'none';
    payment.style.display = 'none';
    paymentReceipt.style.display = 'none';
    paymentError.textContent = '';
    verifyPayment.disabled = false;
    verifyPayment.textContent = ' verification';
    deviceDetails.style.display = 'none';
    simNumber.value = '';
    alertNumber.value = '';
    alertPreview.textContent = '';
    powerAlertToggle.checked = false;
    searchScreen.style.display = 'none';
    deviceToolsScreen.style.display = 'none';
    deviceToolsNav.style.display = 'none';
    document.body.classList.add('flow-active');
    loader.style.display = 'flex';
    btn.disabled = true;
    input.disabled = true;
    pendingSearchValue = value;
    window.scrollTo(0, 0);
    var start = Date.now();
    var timer = setInterval(function () {
      var p = Math.min(100, ((Date.now() - start) / DURATION) * 100);
      fill.style.width = p + '%';
      pct.textContent = Math.floor(p) + '%';
      stepText.textContent = steps[Math.min(steps.length - 1, Math.floor(p / (100 / steps.length)))];
      if (p >= 100) {
        clearInterval(timer);
        showPayment();
      }
    }, 100);
  }

  function showPayment() {
    loader.style.display = 'none';
    btn.disabled = false;
    input.disabled = false;
    payment.style.display = 'flex';
    window.scrollTo(0, 0);
  }

  function showResult(value) {
    loader.style.display = 'none';
    btn.disabled = false;
    input.disabled = false;
    document.getElementById('queryLine').textContent =
      (isImei(value) ? 'IMEI: ' : 'Gmail: ') + value;
    document.getElementById('time').textContent = new Date().toLocaleString();
    renderLog();
    tabs[0].click();
    showResultScreen();
  }

  function showResultScreen() {
    searchScreen.style.display = 'none';
    loader.style.display = 'none';
    payment.style.display = 'none';
    deviceToolsScreen.style.display = 'none';
    paymentReceipt.style.display = 'block';
    result.style.display = 'flex';
    deviceToolsNav.style.display = 'inline';
    document.body.classList.add('flow-active');
    window.scrollTo(0, 0);
  }

  function showDeviceTools() {
    result.style.display = 'none';
    deviceToolsScreen.style.display = 'flex';
    deviceToolsNav.style.display = 'inline';
    document.body.classList.add('flow-active');
    window.scrollTo(0, 0);
  }

  function showSearch() {
    if (paymentTimer) {
      clearTimeout(paymentTimer);
      paymentTimer = null;
    }
    searchScreen.style.display = 'flex';
    loader.style.display = 'none';
    payment.style.display = 'none';
    paymentReceipt.style.display = 'none';
    result.style.display = 'none';
    deviceToolsScreen.style.display = 'none';
    deviceToolsNav.style.display = 'none';
    verifyPayment.disabled = false;
    verifyPayment.textContent = ' verification';
    paymentError.textContent = '';
    btn.disabled = false;
    input.disabled = false;
    document.body.classList.remove('flow-active');
    window.scrollTo(0, 0);
  }

  paymentForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var token = paymentToken.value.trim();
    paymentError.textContent = '';
    if (!/^[A-Za-z0-9]{11}$/.test(token)) {
      paymentError.textContent = 'Enter exactly 11 English letters or numbers.';
      return;
    }

    verifyPayment.disabled = true;
    verifyPayment.textContent = ' verification…';
    paymentError.textContent = 'Checking reference…';
    paymentTimer = setTimeout(function () {
      paymentReceipt.innerHTML =
        '<div class="receipt-summary"><strong>✓ verification complete</strong>' +
        '<span>Smart Products Zone · $6.90 · <b id="receiptReference"></b></span>' +
        '<small></small></div>';
      document.getElementById('receiptReference').textContent = token;
      paymentError.textContent = '';
      verifyPayment.disabled = false;
      verifyPayment.textContent = ' verification';
      paymentTimer = null;
      showResult(pendingSearchValue);
    }, 5000);
  });
})();
