// AINterior - 前端交互 + API对接
(function(){
  'use strict';

  const API_BASE = window.location.origin;

  // ===== API 封装 =====
  const api = {
    async request(method, path, data, isForm) {
      const opts = {
        method,
        credentials: 'include',
        headers: isForm ? {} : {'Content-Type': 'application/json'},
      };
      if (data) {
        opts.body = isForm ? data : JSON.stringify(data);
      }
      const resp = await fetch(API_BASE + path, opts);
      return resp.json();
    },
    get(path) { return this.request('GET', path); },
    post(path, data) { return this.request('POST', path, data); },
    postForm(path, formData) { return this.request('POST', path, formData, true); },
    // 用户
    sendCode(email) { return this.post('/api/auth/send-code', {email}); },
    register(email, password, code) { return this.post('/api/auth/register', {email, password, code}); },
    login(email, password, code) { return this.post('/api/auth/login', {email, password, code}); },
    logout() { return this.post('/api/auth/logout'); },
    me() { return this.get('/api/auth/me'); },
    // 设计
    generate(formData) { return this.postForm('/api/design/generate', formData); },
    getDesigns(page) { return this.get('/api/designs?page=' + (page || 1)); },
    getDesign(id) { return this.get('/api/design/' + id); },
  };

  // 全局暴露
  window.api = api;

  // ===== 用户状态 =====
  window.user = null;

  async function checkLogin() {
    try {
      const res = await api.me();
      if (res.user) {
        window.user = res.user;
        updateUIForLogin(res.user);
      }
    } catch(e) {}
  }

  function updateUIForLogin(user) {
    document.querySelectorAll('.nav-login').forEach(el => {
      if (el.tagName === 'A') {
        el.textContent = user.email;
        el.href = '/dashboard/';
      }
    });
    document.querySelectorAll('.nav-register').forEach(el => {
      if (el.tagName === 'A') {
        el.textContent = '我的设计';
        el.href = '/dashboard/';
      }
    });
    document.querySelectorAll('.show-when-login').forEach(el => el.style.display = '');
    document.querySelectorAll('.hide-when-login').forEach(el => el.style.display = 'none');
  }

  // ===== 导航栏 =====
  const header = document.getElementById('header');
  window.addEventListener('scroll', function() {
    header.classList.toggle('shadow', window.scrollY > 80);
  });

  // ===== 汉堡菜单 =====
  const hamburger = document.getElementById('hamburger');
  const nav = document.getElementById('nav');
  if (hamburger && nav) {
    hamburger.addEventListener('click', function(e){
      e.stopPropagation();
      nav.classList.toggle('open');
    });
    document.addEventListener('click', function(e){
      if (!nav.contains(e.target) && !hamburger.contains(e.target)) nav.classList.remove('open');
    });
    nav.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){ nav.classList.remove('open'); });
    });
  }

  // ===== 滚动动画 =====
  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('[data-animate]').forEach(function(el) { observer.observe(el); });

  // ===== 平滑滚动 =====
  document.querySelectorAll('a[href^="#"]').forEach(function(a) {
    a.addEventListener('click', function(e) {
      var target = document.querySelector(this.getAttribute('href'));
      if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
    });
  });

  // ===== 登录页逻辑 =====
  const loginForm = document.getElementById('login-form');
  const sendCodeBtn = document.getElementById('send-code-btn');
  const loginEmail = document.getElementById('login-email');
  const loginCode = document.getElementById('login-code');
  const loginPassword = document.getElementById('login-password');
  const loginTabBtns = document.querySelectorAll('.login-tab-btn');

  if (loginTabBtns.length) {
    loginTabBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        loginTabBtns.forEach(function(b){ b.classList.remove('active'); });
        this.classList.add('active');
        var mode = this.dataset.mode;
        document.querySelector('.login-code-row').style.display = mode === 'code' ? '' : 'none';
        document.querySelector('.login-password-row').style.display = mode === 'password' ? '' : 'none';
      });
    });
  }

  if (sendCodeBtn) {
    sendCodeBtn.addEventListener('click', async function() {
      var email = loginEmail ? loginEmail.value.trim() : '';
      if (!email || !email.includes('@')) { alert('请输入有效邮箱'); return; }
      this.disabled = true;
      this.textContent = '发送中...';
      var res = await api.sendCode(email);
      if (res.code) {
        alert('验证码: ' + res.code + ' (开发模式)');
      }
      var countdown = 60;
      this.textContent = countdown + 's';
      var timer = setInterval(function() {
        countdown--;
        sendCodeBtn.textContent = countdown + 's';
        if (countdown <= 0) {
          clearInterval(timer);
          sendCodeBtn.disabled = false;
          sendCodeBtn.textContent = '获取验证码';
        }
      }, 1000);
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      var email = loginEmail ? loginEmail.value.trim() : '';
      var code = loginCode ? loginCode.value.trim() : '';
      var password = loginPassword ? loginPassword.value.trim() : '';
      var btn = this.querySelector('button[type="submit"]');
      if (!email) { alert('请输入邮箱'); return; }
      btn.disabled = true;
      btn.textContent = '登录中...';
      var res;
      if (code) {
        res = await api.login(email, '', code);
      } else if (password) {
        res = await api.login(email, password, '');
      } else {
        alert('请输入验证码或密码');
        btn.disabled = false;
        btn.textContent = '登录 / 注册';
        return;
      }
      if (res.user) {
        window.user = res.user;
        localStorage.setItem('ainterior_user', JSON.stringify(res.user));
        // 跳转到首页
        window.location.href = '/';
      } else {
        alert(res.error || '登录失败');
      }
      btn.disabled = false;
      btn.textContent = '登录 / 注册';
    });
  }

  // ===== 首页 - 上传设计 =====
  const designForm = document.getElementById('design-form');
  const photoInput = document.getElementById('photo-input');
  const photoPreview = document.getElementById('photo-preview');
  const styleSelect = document.getElementById('style-select');
  const promptInput = document.getElementById('prompt-input');
  const generateBtn = document.getElementById('generate-btn');
  const resultArea = document.getElementById('result-area');
  const resultImage = document.getElementById('result-image');
  const resultLoading = document.getElementById('result-loading');
  const designHistory = document.getElementById('design-history');

  if (photoInput && photoPreview) {
    // 点击上传区域触发文件选择
    const uploadArea = document.getElementById('upload-area');
    if (uploadArea) {
      uploadArea.addEventListener('click', function() {
        photoInput.click();
      });
      // 拖拽上传支持
      uploadArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        this.classList.add('dragover');
      });
      uploadArea.addEventListener('dragleave', function() {
        this.classList.remove('dragover');
      });
      uploadArea.addEventListener('drop', function(e) {
        e.preventDefault();
        this.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
          photoInput.files = e.dataTransfer.files;
          photoInput.dispatchEvent(new Event('change'));
        }
      });
    }
    photoInput.addEventListener('change', function() {
      var file = this.files[0];
      if (file) {
        var reader = new FileReader();
        reader.onload = function(e) {
          photoPreview.innerHTML = '<img src="' + e.target.result + '" style="width:100%;height:100%;object-fit:cover;border-radius:12px">';
          photoPreview.style.background = 'none';
        };
        reader.readAsDataURL(file);
      }
    });
  }

  if (designForm) {
    designForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      if (!window.user) {
        if (confirm('请先登录才能使用AI设计，现在去登录？')) {
          window.location.href = '/login/';
        }
        return;
      }
      var file = photoInput ? photoInput.files[0] : null;
      if (!file) { alert('请先拍一张或上传房间照片'); return; }
      var style = styleSelect ? styleSelect.value : '现代简约';
      var prompt = promptInput ? promptInput.value.trim() : '';
      if (generateBtn) { generateBtn.disabled = true; generateBtn.textContent = 'AI生成中...'; }
      if (resultLoading) resultLoading.style.display = 'block';

      var fd = new FormData();
      fd.append('image', file);
      fd.append('style', style);
      fd.append('prompt', prompt);

      var res = await api.generate(fd);
      if (res.design) {
        // 轮询等待结果
        pollDesign(res.design.id);
      } else {
        alert(res.error || '生成失败');
        if (generateBtn) { generateBtn.disabled = false; generateBtn.textContent = '开始AI设计 →'; }
        if (resultLoading) resultLoading.style.display = 'none';
      }
    });
  }

  async function pollDesign(designId) {
    var maxAttempts = 30;
    for (var i = 0; i < maxAttempts; i++) {
      await sleep(2000);
      try {
        var res = await api.getDesign(designId);
        if (res.design) {
          if (res.design.status === 'completed') {
            showResult(res.design);
            loadHistory();
            return;
          } else if (res.design.status === 'failed') {
            showError(res.design.error_msg || '生成失败');
            return;
          }
        }
      } catch(e) {}
    }
    showError('生成超时，请重试');
  }

  function showResult(design) {
    if (resultLoading) resultLoading.style.display = 'none';
    if (generateBtn) { generateBtn.disabled = false; generateBtn.textContent = '开始AI设计 →'; }
    if (resultArea) resultArea.style.display = 'block';
    if (resultImage) resultImage.src = design.result_image;
  }

  function showError(msg) {
    if (resultLoading) resultLoading.style.display = 'none';
    if (generateBtn) { generateBtn.disabled = false; generateBtn.textContent = '开始AI设计 →'; }
    if (resultArea) {
      resultArea.style.display = 'block';
      resultArea.innerHTML = '<div style="padding:40px;text-align:center;color:#ef4444">❌ ' + msg + '</div>';
    }
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  // ===== 设计历史 =====
  async function loadHistory() {
    if (!designHistory) return;
    try {
      var res = await api.getDesigns(1);
      if (res.designs && res.designs.length) {
        designHistory.innerHTML = res.designs.map(function(d) {
          return '<div class="history-item' + (d.status === 'completed' ? '' : ' processing') + '">' +
            '<div class="history-thumb" style="background:' + (d.result_image ? 'url(' + d.result_image + ') center/cover' : 'var(--bg-card)') + '">' +
            (d.status === 'processing' ? '<span style="color:var(--text-muted)">生成中...</span>' : '') +
            '</div>' +
            '<div class="history-info">' +
            '<span class="history-style">' + d.style + '</span>' +
            '<span class="history-date">' + (d.created_at ? d.created_at.slice(0,10) : '') + '</span>' +
            '</div></div>';
        }).join('');
      }
    } catch(e) {}
  }

  // ===== 首页案例轮播 =====
  const track = document.getElementById('carousel-track');
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const dotsContainer = document.getElementById('carousel-dots');
  if (track && dotsContainer) {
    var slides = track.querySelectorAll('.carousel-slide');
    var current = 0;
    for (var i = 0; i < slides.length; i++) {
      var dot = document.createElement('span');
      if (i === 0) dot.classList.add('active');
      dot.dataset.index = i;
      dot.addEventListener('click', function(){ goTo(parseInt(this.dataset.index)); });
      dotsContainer.appendChild(dot);
    }
    function goTo(index) {
      current = index;
      track.style.transform = 'translateX(-' + (current * 100) + '%)';
      dotsContainer.querySelectorAll('span').forEach(function(d, i){
        d.classList.toggle('active', i === current);
      });
    }
    if (prevBtn) prevBtn.addEventListener('click', function(){
      current = (current - 1 + slides.length) % slides.length;
      goTo(current);
    });
    if (nextBtn) nextBtn.addEventListener('click', function(){
      current = (current + 1) % slides.length;
      goTo(current);
    });
  }

  // ===== 价格切换 =====
  document.querySelectorAll('.toggle-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.toggle-btn').forEach(function(b){ b.classList.remove('active'); });
      this.classList.add('active');
      var plan = this.dataset.plan;
      document.querySelectorAll('.pricing-card .price').forEach(function(p) {
        p.textContent = p.getAttribute('data-' + plan);
      });
      document.querySelectorAll('.price-period').forEach(function(p) {
        p.textContent = plan === 'yearly' ? '/月（年付）' : '/月';
      });
    });
  });

  // ===== FAQ折叠 =====
  document.querySelectorAll('.faq-item').forEach(function(item) {
    var q = item.querySelector('.faq-question');
    if (q) {
      q.addEventListener('click', function() {
        var isActive = item.classList.contains('active');
        document.querySelectorAll('.faq-item.active').forEach(function(i) { i.classList.remove('active'); });
        if (!isActive) item.classList.add('active');
      });
    }
  });

  // ===== Gallery筛选 =====
  document.querySelectorAll('.filter-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.filter-btn').forEach(function(b){ b.classList.remove('active'); });
      this.classList.add('active');
      var filter = this.dataset.filter || 'all';
      document.querySelectorAll('.gallery-item').forEach(function(item) {
        item.style.display = (filter === 'all' || item.dataset.category === filter) ? 'flex' : 'none';
      });
    });
  });

  // ===== 仪表盘 =====
  const dashboardContent = document.getElementById('dashboard-content');
  if (dashboardContent) {
    loadDashboard();
  }

  async function loadDashboard() {
    var res = await api.me();
    if (!res.user) {
      window.location.href = '/login/';
      return;
    }
    window.user = res.user;
    updateUIForLogin(res.user);

    // 显示用户信息
    document.getElementById('dashboard-email').textContent = res.user.email;
    document.getElementById('dashboard-plan').textContent = res.user.plan_name;
    document.getElementById('dashboard-used').textContent = res.user.designs_used;
    document.getElementById('dashboard-total').textContent = res.user.designs_total;
    document.getElementById('dashboard-remaining').textContent = res.user.designs_remaining;

    // 加载设计历史
    var designsRes = await api.getDesigns(1);
    var list = document.getElementById('dashboard-designs');
    if (designsRes.designs && designsRes.designs.length) {
      list.innerHTML = designsRes.designs.map(function(d) {
        return '<div class="dashboard-design-item">' +
          '<div class="dd-thumb">' +
          (d.result_image ? '<img src="' + d.result_image + '">' : '') +
          (d.original_image ? '<img src="' + d.original_image + '" class="dd-original">' : '') +
          '</div>' +
          '<div class="dd-info">' +
          '<strong>' + d.style + '</strong>' +
          '<span>' + (d.status === 'completed' ? '✅ 已完成' : d.status === 'failed' ? '❌ 失败' : '⏳ 生成中') + '</span>' +
          '<small>' + (d.created_at || '').slice(0, 16).replace('T', ' ') + '</small>' +
          '</div></div>';
      }).join('');
    } else {
      list.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:40px">还没有设计记录，去首页试试AI设计吧</p>';
    }

    // 退出按钮
    document.getElementById('logout-btn').addEventListener('click', async function() {
      await api.logout();
      window.location.href = '/';
    });
  }

  // ===== 初始化 =====
  checkLogin();
  if (designHistory) loadHistory();
})();
