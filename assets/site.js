/* 2Wise site: tiny, no dependencies. */
(function () {
  var nav = document.querySelector('.nav')
  if (nav) {
    var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 8) }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll()
    var btn = nav.querySelector('.menu-btn')
    if (btn) btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', open)
    })
  }

  // Referral: ?ref=CODE from a friend's brag link rides along to the app, so they get credit.
  var ref = null
  try {
    ref = new URLSearchParams(location.search).get('ref')
    if (ref) localStorage.setItem('2wise.ref', ref); else ref = localStorage.getItem('2wise.ref')
  } catch (e) { /* private mode */ }
  if (ref) {
    document.querySelectorAll('a[href^="https://app.2wise.com.ng"]').forEach(function (a) {
      var u = new URL(a.href); u.searchParams.set('ref', ref); a.href = u.toString()
    })
  }

  // ── Ad visitors ───────────────────────────────────────────────────────
  // Campaign tags (utm_*, fbclid) ride along to the app so sign-ups can be
  // traced to the ad that brought them. Ad visitors, and anyone inside the
  // Instagram/Facebook browser, keep the web sign-up buttons: an APK download
  // inside those browsers usually fails or scares people off.
  var CAMPAIGN_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid']
  var camp = {}
  try {
    var qs = new URLSearchParams(location.search)
    CAMPAIGN_KEYS.forEach(function (k) { if (qs.get(k)) camp[k] = qs.get(k) })
    if (Object.keys(camp).length) sessionStorage.setItem('2wise.camp', JSON.stringify(camp))
    else camp = JSON.parse(sessionStorage.getItem('2wise.camp') || '{}')
  } catch (e) { camp = {} }
  var inApp = /FBAN|FBAV|FB_IAB|FBIOS|Instagram/i.test(navigator.userAgent)
  var fromAd = !!(camp.utm_source || camp.fbclid)
  var keepWeb = inApp || fromAd

  function tagAppLinks() {
    if (!Object.keys(camp).length) return
    document.querySelectorAll('a[href^="https://app.2wise.com.ng"]').forEach(function (a) {
      var u = new URL(a.href)
      Object.keys(camp).forEach(function (k) { u.searchParams.set(k, camp[k]) })
      a.href = u.toString()
    })
  }
  tagAppLinks()

  if (inApp) document.querySelectorAll('.iab-note').forEach(function (el) { el.hidden = false })

  // Sign-up and download clicks: one Lead for Meta, one event for Google Analytics.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]')
    if (!a) return
    var h = a.getAttribute('href') || ''
    // Google Play: the main way in on Android.
    if (/play\.google\.com\/store\/apps\/details\?id=ng\.twowise\.app/.test(h)) {
      var spot = a.getAttribute('data-play') || 'page'
      if (window.fbq) window.fbq('track', 'Lead', { content_name: 'play_' + spot })
      if (window.gtag) window.gtag('event', 'play_store_click', { location: spot })
      return
    }
    // A real installer download (.apk, .exe, .deb, .AppImage) from the download page.
    var dl = h.match(/^\/download\/[^?#]+\.(apk|exe|msi|deb|AppImage)(\?|$)/i)
    if (dl) {
      var kind = { apk: 'android', exe: 'windows', msi: 'windows', deb: 'linux', appimage: 'linux' }[dl[1].toLowerCase()]
      if (window.fbq) window.fbq('track', 'Lead', { content_name: 'download_' + kind })
      if (window.gtag) window.gtag('event', 'file_download_app', { platform: kind })
      return
    }
    var isSignup = /app\.2wise\.com\.ng\/auth\?[^#]*mode=register/.test(h) || a.hasAttribute('data-get') || a.id === 'dl-mine-btn'
    if (!isSignup) return
    var where = a.closest('section, header, .launch-bar')
    var label = (where && (where.id || where.className.split(' ')[0])) || 'page'
    if (window.fbq) window.fbq('track', 'Lead', { content_name: label })
    if (window.gtag) window.gtag('event', 'sign_up_click', { location: label })
  })

  // ── Platforms ─────────────────────────────────────────────────────────
  // Every visitor gets one obvious button for the device they're on, and
  // every other platform one tap away. File names, versions and sizes come
  // from /download/downloads.json (written by release/update-downloads.py);
  // a platform with no file yet falls back to the web app, never a dead link.
  var APP = 'https://app.2wise.com.ng'
  // Google Play listing. The referrer shows up in Play Console's acquisition
  // reports, so we can see which button (and which ad) brought each install.
  var PLAY = 'https://play.google.com/store/apps/details?id=ng.twowise.app'
  function playUrl(spot) {
    var r = 'utm_source=' + (camp.utm_source || 'website') + '&utm_medium=' + (camp.utm_medium || 'landing') +
      '&utm_campaign=' + (camp.utm_campaign || spot || 'site')
    if (camp.utm_content) r += '&utm_content=' + camp.utm_content
    return PLAY + '&referrer=' + encodeURIComponent(r)
  }
  document.querySelectorAll('a[href^="' + PLAY + '"]').forEach(function (a) {
    a.href = playUrl(a.getAttribute('data-play') || 'page')
    a.rel = 'noopener'
  })
  var ua = navigator.userAgent
  var isIpadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1
  var OS = /Android/i.test(ua) ? 'android'
    : (/iPhone|iPad|iPod/.test(ua) || isIpadOS) ? 'ios'
    : /CrOS/.test(ua) ? 'web'
    : /Windows/.test(ua) ? 'windows'
    : /Macintosh|Mac OS X/.test(ua) ? 'mac'
    : /Linux/.test(ua) ? 'linux' : 'web'
  document.documentElement.setAttribute('data-os', OS)

  var I = window.__ICONS || {}
  var ico = function (n) { return I[n] ? '<svg class="i" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">' + I[n] + '</svg>' : '' }
  var P = {
    android: { name: 'Android', key: 'android', icon: 'google-play-logo', play: true, get: 'Get it on Google Play', short: 'Get the app' },
    windows: { name: 'Windows', key: 'windows', icon: 'windows-logo', get: 'Download for Windows', short: 'Get the app' },
    linux:   { name: 'Linux', key: 'linux_appimage', icon: 'linux-logo', get: 'Download for Linux', short: 'Get the app' },
    ios:     { name: 'iPhone & iPad', icon: 'apple-logo', web: true, get: 'Open 2Wise in Safari', short: 'Open app' },
    mac:     { name: 'Mac', icon: 'apple-logo', web: true, get: 'Open 2Wise on your Mac', short: 'Open app' },
    web:     { name: 'Web', icon: 'globe', web: true, get: 'Start free in your browser', short: 'Start free' }
  }
  var me = P[OS]

  function fileOf(m, key) { var f = m && m.platforms && m.platforms[key]; return f && f.file ? f : null }

  function applyCtas(m) {
    var hasApp = !keepWeb && !me.web && fileOf(m, me.key)
    document.querySelectorAll('[data-get]').forEach(function (a) {
      var mode = a.getAttribute('data-get') // long | short | keep
      var lbl = a.querySelector('.lbl')
      // Android: every sign-up button goes to Google Play, in-app browsers and
      // ad visitors included (Play links hand off to the Play Store app).
      if (me.play) {
        var spot = mode === 'keep' ? 'pricing' : (mode || 'cta')
        a.href = playUrl(spot); a.setAttribute('data-play', spot)
        if (lbl && mode !== 'keep') lbl.innerHTML = ico(me.icon) + ' ' + (mode === 'short' ? me.short : me.get)
        return
      }
      if (hasApp) {
        a.href = '/download/?get=' + OS
        if (lbl && mode !== 'keep') lbl.innerHTML = ico(me.icon) + ' ' + (mode === 'short' ? me.short : me.get)
      } else if (me.web && mode === 'long' && lbl) {
        lbl.innerHTML = ico(me.icon) + ' ' + me.get
      }
    })
    // "Also on" row: every platform, yours highlighted.
    document.querySelectorAll('[data-platform-row]').forEach(function (row) {
      row.innerHTML = '<span class="also-lbl">Also on</span>' + ['android', 'windows', 'linux', 'web', 'ios', 'mac'].map(function (k) {
        var p = P[k]
        var href = k === 'android' ? playUrl('also_row') : '/download/#' + k
        return '<a class="also' + (k === OS ? ' me' : '') + '" href="' + href + '"' + (k === 'android' ? ' data-play="also_row"' : '') + ' title="2Wise for ' + p.name + (k === 'android' ? ' on Google Play' : '') + '">' + ico(p.icon) + '<span>' + (k === 'web' ? 'Web' : k === 'ios' ? 'iPhone' : p.name) + '</span></a>'
      }).join('')
    })
  }

  function applyDownloadPage(m) {
    var mine = document.getElementById('dl-mine')
    if (!mine) return
    var plats = m && m.platforms || {}
    // Versions, sizes and missing files on every card
    document.querySelectorAll('[data-file]').forEach(function (a) {
      var f = plats[a.getAttribute('data-file')]
      if (f && f.file) {
        a.href = '/download/' + f.file + (f.version ? '?v=' + encodeURIComponent(f.version) : '')
        a.setAttribute('download', '')
      } else {
        a.classList.add('soon'); a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true')
        a.innerHTML = a.textContent.trim() + ' · coming soon'
      }
    })
    document.querySelectorAll('[data-meta]').forEach(function (el) {
      var f = plats[el.getAttribute('data-meta')]
      if (f && f.version) el.textContent = 'Version ' + f.version + (f.size_mb ? ' · ' + f.size_mb + ' MB' : '')
    })
    var hashes = Object.keys(plats).filter(function (k) { return plats[k].sha256 }).map(function (k) { return k + ': ' + plats[k].sha256 })
    var h = document.getElementById('hashes'); if (h && hashes.length) h.textContent = 'SHA-256 checksums · ' + hashes.join(' · ')

    // Your device first
    var card = document.getElementById(OS === 'web' ? 'web' : OS)
    if (card) { card.classList.add('mine'); card.parentNode.insertBefore(card, card.parentNode.firstChild) }

    var f = !me.web && !me.play && fileOf(m, me.key)
    document.getElementById('dl-title').textContent = '2Wise for ' + me.name
    document.getElementById('dl-mine-ic').innerHTML = ico(me.icon)
    document.getElementById('dl-mine-name').textContent = me.web ? '2Wise in your browser' : '2Wise for ' + me.name
    document.getElementById('dl-mine-meta').textContent = me.play
      ? 'Free on Google Play. Installs and updates like any other app.'
      : f ? 'Version ' + f.version + (f.size_mb ? ' · ' + f.size_mb + ' MB' : '') + ' · Free'
      : me.web ? 'Nothing to download. Works offline once added.' : 'Coming very soon. Use the web app meanwhile.'
    var btn = document.getElementById('dl-mine-btn')
    if (me.play) { btn.href = playUrl('download_page'); btn.setAttribute('data-play', 'download_page'); btn.querySelector('.lbl').innerHTML = ico(me.icon) + ' ' + me.get }
    else if (f) { btn.href = '/download/' + f.file; btn.setAttribute('download', ''); btn.querySelector('.lbl').innerHTML = ico('download-simple') + ' ' + me.get }
    else { btn.href = APP + '/auth'; btn.querySelector('.lbl').innerHTML = ico('globe') + ' ' + (me.web ? me.get : 'Use the web app') }
    mine.hidden = false

    // Install steps for this device, lifted from its card
    var steps = document.querySelector('[data-steps="' + (OS === 'web' ? 'web' : OS) + '"]')
    if (steps) {
      document.getElementById('dl-steps').innerHTML = steps.innerHTML
      document.getElementById('dl-steps-title').textContent = me.web ? 'How to add 2Wise to your ' + (OS === 'ios' ? 'Home Screen' : OS === 'mac' ? 'Dock' : 'browser') : 'How to install on ' + me.name
      document.getElementById('dl-steps-wrap').hidden = false
    }

    // Arrived from a "Download for …" button: start the download, show the steps.
    var want = new URLSearchParams(location.search).get('get')
    if (want && want === OS && me.play) { location.href = playUrl('download_redirect'); return }
    if (want && want === OS && f) {
      var st = document.getElementById('dl-status')
      st.innerHTML = 'Your download is starting. If it doesn\'t, <a href="/download/' + f.file + '" download>tap here</a>.'
      st.hidden = false
      setTimeout(function () { location.href = '/download/' + f.file }, 700)
    }
  }

  fetch('/download/downloads.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null })
    .catch(function () { return null })
    .then(function (m) { applyCtas(m); applyDownloadPage(m) })

  // Scored quiz: turns a plain question list into tap-to-answer. Without JS the
  // questions and answers are still on the page.
  document.querySelectorAll('[data-quiz]').forEach(function (quiz) {
    var qs = quiz.querySelectorAll('.pq'), done = 0, right = 0
    var score = quiz.querySelector('.quiz-score'), end = quiz.querySelector('.quiz-end')
    quiz.classList.add('quiz-on')
    qs.forEach(function (q) {
      var ans = +q.getAttribute('data-a'), btns = []
      q.querySelectorAll('.pq-o li').forEach(function (li, i) {
        var b = document.createElement('button'); b.type = 'button'
        var k = document.createElement('b'); k.textContent = 'ABCD'[i]
        var t = document.createElement('span'); t.textContent = li.textContent
        b.appendChild(k); b.appendChild(t); li.textContent = ''; li.appendChild(b); btns.push(b)
        b.addEventListener('click', function () {
          if (q.classList.contains('done')) return
          q.classList.add('done'); done++; if (i === ans) right++; else b.classList.add('no')
          btns[ans].classList.add('ok'); btns.forEach(function (x) { x.disabled = true })
          q.querySelector('details').open = true
          score.hidden = false; score.textContent = right + ' right out of ' + done
          if (done === 1 && window.gtag) window.gtag('event', 'quiz_start')
          if (done === qs.length) {
            end.hidden = false
            end.querySelector('strong').textContent = right + ' / ' + qs.length
            end.querySelector('p').textContent = right >= 34 ? 'You know this book. Now test the rest of your JAMB subjects.' : right >= 24 ? 'Good. Re-read the chapters behind the ones you missed.' : 'Read the novel again, then come back and beat this score.'
            if (window.gtag) window.gtag('event', 'quiz_complete', { score: right })
          }
        })
      })
    })
  })

  // Android readers on guide pages get one install bar once they start reading.
  if (OS === 'android' && document.querySelector('.post-grid') && !/google-play/.test(location.pathname)) {
    var hid = false
    try { hid = !!sessionStorage.getItem('2wise.bar') } catch (e) { /* private mode */ }
    var showBar = function () {
      if (hid || window.scrollY < 500) return
      window.removeEventListener('scroll', showBar)
      var bar = document.createElement('div'); bar.className = 'install-bar'
      bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Get the 2Wise app')
      bar.innerHTML = '<img src="/logo-64.png" width="40" height="40" alt=""><div><b>2Wise JAMB CBT</b>7 days of Premium free</div><a class="btn btn-green btn-sm" data-play="install_bar" rel="noopener">Install</a><button type="button" aria-label="Close">\u00d7</button>'
      bar.querySelector('a').href = playUrl('install_bar')
      bar.querySelector('button').addEventListener('click', function () {
        bar.remove(); document.body.classList.remove('has-install-bar')
        try { sessionStorage.setItem('2wise.bar', '1') } catch (e) { /* private mode */ }
      })
      document.body.appendChild(bar); document.body.classList.add('has-install-bar')
    }
    window.addEventListener('scroll', showBar, { passive: true })
  }

  // Target-score planner: a starting plan. The app re-plans after the first mock.
  var range = document.getElementById('target')
  if (range) {
    var $ = function (id) { return document.getElementById(id) }
    var update = function () {
      var t = +range.value
      range.style.setProperty('--p', ((t - range.min) / (range.max - range.min) * 100) + '%')
      $('t-val').textContent = t
      var mins = Math.round(Math.min(75, Math.max(25, 25 + (t - 200) * 0.32)) / 5) * 5
      var qs = Math.round(Math.min(60, Math.max(20, t / 6)) / 5) * 5
      var mocks = t >= 300 ? 2 : 1
      $('p-mins').textContent = mins + ' minutes a day'
      $('p-qs').textContent = qs + ' practice questions a day'
      $('p-mock').textContent = mocks === 2 ? '2 full mocks a week' : '1 full mock a week'
      $('p-tag').textContent = t >= 320 ? 'Top-of-the-class plan' : t >= 270 ? 'Competitive-course plan' : t >= 220 ? 'Solid admission plan' : 'Get-over-the-line plan'
    }
    range.addEventListener('input', update); update()
  }

  // Footer year
  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear()
})()
