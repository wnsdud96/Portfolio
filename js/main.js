(function () {
    const VIEWS = ['about', 'ae', 'pr', 'ps', 'ai'];
    const TITLE = { ae: 'After Effects', pr: 'Premiere', ps: 'Graphic Design', ai: 'Interview' };
    let currentView = 'about'; let $bar, $underline, lastFocused;

    function moveUnderline($tab) {
        if (!$bar || !$bar[0] || !$underline || !$underline[0]) return;
        if (!$tab || !$tab[0]) return;
        const barRect = $bar[0].getBoundingClientRect();
        const tabRect = $tab[0].getBoundingClientRect();
        const left = tabRect.left - barRect.left + 8; const width = tabRect.width - 16;
        $underline.css({ width: width + 'px', transform: `translateX(${left}px)` });
    }
    function underlineSync() { const $active = $('.tab.is-active'); if ($active.length) moveUnderline($active); }
    function showPanel(id) { const $in = $('#view-' + id); if (!$in.length) return; $('.view').removeClass('is-active is-visible'); $in.addClass('is-active'); requestAnimationFrame(() => { $in.addClass('is-visible'); }); }
    function renderCategory(view) { const key = (view || '').toString().trim().toLowerCase(); $('#worksGrid .thumb').each(function () { const cat = ($(this).data('cat') || '').toString().trim().toLowerCase(); $(this).toggle(cat === key); }); revealThumbs(); }
    function setTabA11y(view) { $('.tab').attr('aria-selected', 'false'); const $tab = $(`.tab[data-view="${view}"]`); $tab.attr('aria-selected', 'true'); }
    function switchTo(view, pushHash = true, doScroll = true) {
        const isAbout = view === 'about'; const $tab = $(`.tab[data-view="${view}"]`);
        $('.tab').removeClass('is-active'); $tab.addClass('is-active'); setTabA11y(view); moveUnderline($tab);
        if (isAbout) { showPanel('about'); currentView = 'about'; }
        else { $('#worksTitle').text(TITLE[view] || 'Works'); $('#worksDesc').text(`${TITLE[view] || 'Works'} 카테고리 작업입니다.`); renderCategory(view); showPanel('works'); currentView = view; }
        if (doScroll) { const top = $('#page').offset().top || 0; if ($(document).scrollTop() < top - 40) { $('html, body').stop().animate({ scrollTop: top }, 600, 'easeInOutCubic'); } }
        if (pushHash) { history.replaceState(null, '', '#' + view); }
        try { localStorage.setItem('lastView', view); } catch { }
    }

    // easing + scroll
    if (window.jQuery && jQuery.easing) { jQuery.easing.easeInOutCubic = function (x, t, b, c, d) { if ((t /= d / 2) < 1) return c / 2 * t * t * t + b; return c / 2 * ((t -= 2) * t * t + 2) + b; }; }
    $('#toPage').on('click', function (e) { e.preventDefault(); const top = $('#page').offset().top || 0; $('html, body').stop().animate({ scrollTop: top }, 700, 'easeInOutCubic'); });

    // thumbs reveal
    let thumbObserver;
    function revealThumbs() {
        if (!('IntersectionObserver' in window)) { document.querySelectorAll('.thumb.reveal').forEach(el => el.classList.add('on')); return; }
        if (thumbObserver) thumbObserver.disconnect();
        thumbObserver = new IntersectionObserver((entries) => { entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); thumbObserver.unobserve(e.target); } }) }, { threshold: .08 });
        document.querySelectorAll('.thumb.reveal').forEach(el => thumbObserver.observe(el));
    }

    // video parse
    function parseVideo(url) {
        if (!url || typeof url !== 'string') return null;
        const u = url.trim();
        const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
        if (yt) return { type: 'youtube', id: yt[1] };
        const ext = (u.split('?')[0].split('#')[0].split('.').pop() || '').toLowerCase();
        if (['mp4', 'webm', 'mov', 'm4v'].includes(ext)) return { type: 'file', src: u };
        return null;
    }
    function initVideoThumbs() {
        document.querySelectorAll('#worksGrid .thumb[data-video]').forEach(el => {
            try {
                const info = parseVideo(el.dataset.video); if (!info) return;
                if (info.type === 'file' && !el.querySelector('video')) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = info.src; el.prepend(v); }
                else if (info.type === 'youtube' && !el.querySelector('img')) { const img = document.createElement('img'); img.loading = 'lazy'; img.alt = 'YouTube Thumbnail'; img.src = `https://img.youtube.com/vi/${info.id}/hqdefault.jpg`; el.prepend(img); }
            } catch (err) { console.warn('[initVideoThumbs] 처리 실패:', err); }
        });
    }

    // hover preview
    $('#worksGrid').on('mouseenter', '.thumb', function () { const v = $(this).find('video')[0]; if (v) { v.currentTime = 0; v.play().catch(() => { }); } });
    $('#worksGrid').on('mouseleave', '.thumb', function () { const v = $(this).find('video')[0]; if (v) { v.pause(); v.currentTime = 0; } });

    // modal media cleanup
    function stopModalMedia() {
        $('#modalContent').find('video').each(function () { try { this.pause(); this.removeAttribute('src'); this.load(); } catch { } });
        $('#modalContent').find('iframe').each(function () { try { this.src = ''; } catch { } });
    }
    function closeModal(opts) {
        const o = Object.assign({ manageHistory: true }, opts || {});
        stopModalMedia(); $('#modalContent').empty(); $('#modal').fadeOut(140).removeAttr('data-open');
        $('body').css('overflow', '');
        if (o.manageHistory && (location.hash || '').startsWith('#work-')) { history.replaceState(null, '', '#' + currentView); }
        if (lastFocused && typeof lastFocused.focus === 'function') { lastFocused.focus(); }
    }
    function openModalFromThumb($thumb, push) {
        lastFocused = document.activeElement;
        const title = $thumb.find('.thumb__label').text();
        const desc = $thumb.data('desc') || '';
        const id = $thumb.data('id');
        const info = parseVideo($thumb.data('video'));
        const img = $thumb.find('img')[0];
        $('#modalTitle').text(title);
        if (info && info.type === 'youtube') {
            const src = `https://www.youtube-nocookie.com/embed/${info.id}?autoplay=1&mute=1&rel=0&modestbranding=1&enablejsapi=1`;
            $('#modalContent').html(`<iframe src="${src}" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`);
        } else if (info && info.type === 'file') {
            $('#modalContent').html(`<video controls playsinline preload="metadata" src="${info.src}"></video>`);
        } else if (img) {
            $('#modalContent').html(`<img src="${img.currentSrc || img.getAttribute('src')}" alt="${title}" style="display:block;width:100%;height:auto;background:#000">`);
        } else {
            $('#modalContent').html(`<div style="color:#9aa4bf;padding:24px">미디어가 없습니다.</div>`);
        }
        /* ✅ 오른쪽 설명에 주입 */
        $('#modalMeta').text(desc);

        $('#modal').fadeIn(160).attr('data-open', '1');
        $('body').css('overflow', 'hidden');
        if (push) { history.pushState(null, '', `#work-${id}`); }
        $('#modalClose').trigger('focus');
    }

    // focus trap
    function trapFocus(e) {
        if ($('#modal').attr('data-open') !== '1') return;
        const $scope = $('#modal');
        const $f = $scope.find('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])').filter(':visible');
        if (!$f.length) return;
        const first = $f[0], last = $f[$f.length - 1];
        if (e.key === 'Tab') {
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    }
    $(document).on('keydown', trapFocus);

    // modal events
    $('#worksGrid').on('click', '.thumb', function () { openModalFromThumb($(this), true); });
    $('#modalClose').on('click', () => closeModal({ manageHistory: true }));
    $('#modal').on('click', function (e) { if (e.target === this) closeModal({ manageHistory: true }); });
    $(document).on('keydown', function (e) {
        if ($('#modal').attr('data-open') === '1') {
            if (e.key === 'Escape') return closeModal({ manageHistory: true });
            const $visible = $('#worksGrid .thumb:visible'); if (!$visible.length) return;
            const currentTitle = $('#modalTitle').text();
            let idx = $visible.toArray().findIndex(el => $(el).find('.thumb__label').text() === currentTitle);
            if (idx < 0) idx = 0;
            if (e.key === 'ArrowRight') { idx = (idx + 1) % $visible.length; openModalFromThumb($($visible[idx]), true); }
            if (e.key === 'ArrowLeft') { idx = (idx - 1 + $visible.length) % $visible.length; openModalFromThumb($($visible[idx]), true); }
        }
    });

    // tabs
    $('.tab').on('click', function () { if ($('#modal').attr('data-open') === '1') { closeModal({ manageHistory: true }); } switchTo($(this).data('view')); });

    // popstate
    window.addEventListener('popstate', function () {
        const hash = (location.hash || '').replace('#', '');
        if ($('#modal').attr('data-open') === '1' && !hash.startsWith('work-')) { closeModal({ manageHistory: false }); }
        if (VIEWS.includes(hash)) { switchTo(hash, false, false); return; }
        if (hash.startsWith('work-')) {
            const id = hash.slice(5); const $thumb = $(`#worksGrid .thumb[data-id="${id}"]`);
            if ($thumb.length) {
                const cat = ($thumb.data('cat') || '').toString().trim().toLowerCase();
                if (VIEWS.includes(cat)) { switchTo(cat, false, false); }
                openModalFromThumb($thumb, false);
            }
        }
    });

    // FAQ (존재 시)
    function setFaqHeight($content, open) { if (!$content || !$content[0]) return; const h = open ? $content[0].scrollHeight : 0; $content.css({ maxHeight: h + 'px', opacity: open ? 1 : 0, transform: open ? 'translateY(0)' : 'translateY(-6px)' }); }
    function initFaqTransitions() { const $faqWrap = $('#faq'); if (!$faqWrap.length) return; const $faqs = $('#faq details'); $faqs.each(function () { const $c = $(this).find('.faq__content'); setFaqHeight($c, this.open); }); $faqWrap.find('details').on('toggle', function () { const $c = $(this).find('.faq__content'); setFaqHeight($c, this.open); }); }

    // Theme toggle (html에 theme-dark 적용)
    const $modeToggle = $('#modeToggle');
    function setThemeClass(isDark) { document.documentElement.classList.toggle('theme-dark', isDark); }
    function getSavedTheme() { try { return localStorage.getItem('theme'); } catch { return null; } }
    function applyThemeLabel() { const isDark = document.documentElement.classList.contains('theme-dark'); $modeToggle.text(isDark ? '☀️ Light' : '🌙 Dark'); $modeToggle.attr('aria-pressed', String(isDark)); }
    $modeToggle.on('click', () => { const next = !document.documentElement.classList.contains('theme-dark'); setThemeClass(next); applyThemeLabel(); try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { } });

    // clipboard helper
    window.copyMail = function () {
        const email = 'abcd0778@naver.com';
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(email).then(() => alert('이메일 주소가 복사되었습니다.')).catch(() => alert(email)); }
        else { alert(email); }
    }

    // init
    $(function () {
        // 초기 테마
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const savedTheme = getSavedTheme();
        const initialDark = savedTheme ? (savedTheme === 'dark') : prefersDark;
        setThemeClass(initialDark); applyThemeLabel();

        // refs
        $bar = $('#dockBar'); $underline = $('#tabUnderline');

        // 초기 뷰/모달 상태
        const rawHash = (location.hash || '').replace('#', '');
        const saved = (() => { try { return localStorage.getItem('lastView') } catch { return null } })();
        if (rawHash && rawHash.startsWith('work-')) {
            const id = rawHash.slice(5); const $thumb = $(`#worksGrid .thumb[data-id="${id}"]`);
            const cat = ($thumb.data('cat') || 'about').toString().trim().toLowerCase();
            switchTo(VIEWS.includes(cat) ? cat : 'about', false, false);
            if ($thumb.length) { openModalFromThumb($thumb, false); }
        } else {
            const initial = VIEWS.includes(rawHash) ? rawHash : (VIEWS.includes(saved) ? saved : 'about');
            switchTo(initial, false, false);
        }

        underlineSync(); initFaqTransitions(); initVideoThumbs(); revealThumbs();

        // Reduced motion
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            $('html').css('scroll-behavior', 'auto');
            const style = document.createElement('style'); style.innerHTML = `.faq__content{transition:none !important}`; document.head.appendChild(style);
        }
    });

    $(window).on('resize', underlineSync);
})();