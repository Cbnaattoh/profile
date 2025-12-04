// Small interactivity: focus first audio on load and simple greeting in console
window.addEventListener('DOMContentLoaded', ()=>{
  console.log('Profile page loaded — welcome!');
  // Optional: play first audio (commented out to respect user agent/autoplay rules)
  // const a = document.querySelector('audio'); if(a) a.volume = 0.8;
  // Slideshow logic
  (function initSlideshow(){
    const container = document.querySelector('.slideshow-container');
    if(!container) return;

    const slides = Array.from(container.querySelectorAll('.slide'));
    const prev = container.querySelector('.slideshow-btn.prev');
    const next = container.querySelector('.slideshow-btn.next');
    const dotsWrap = document.querySelector('.slideshow-dots');
    let current = slides.findIndex(s => s.classList.contains('active')) || 0;
    let interval = null;
    let isPaused = false;
    const AUTOPLAY_MS = 4500;
    const SWIPE_THRESHOLD = 40; // px

    // build dots
    slides.forEach((_, i)=>{
      const b = document.createElement('button');
      b.setAttribute('aria-label', 'Go to slide '+(i+1));
      if(i===current) b.classList.add('active');
      b.addEventListener('click', ()=>{ goTo(i); restartAutoplay(); });
      dotsWrap.appendChild(b);
    });

    const dots = Array.from(dotsWrap.querySelectorAll('button'));

    // lazy-load images for a given slide index and remove data-src when loaded
    function loadImage(i){
      if(i < 0) i = (i + slides.length) % slides.length;
      if(i >= slides.length) i = i % slides.length;
      const img = slides[i].querySelector('img');
      if(!img) return;
      const dataSrc = img.dataset && img.dataset.src;
      // if there's a real data-src and the img currently points to the tiny placeholder, load it
      if(dataSrc && (!img.src || img.src.indexOf('data:image') === 0)){
        img.src = dataSrc;
        img.removeAttribute('data-src');
      }
    }

    function show(index){
      slides.forEach((s, i)=> s.classList.toggle('active', i===index));
      dots.forEach((d, i)=> d.classList.toggle('active', i===index));
      current = index;
      // ensure current and adjacent images are loaded for smooth transitions
      loadImage(current);
      loadImage(current + 1);
      loadImage(current - 1);
    }

    function nextSlide(){ show((current+1) % slides.length); }
    function prevSlide(){ show((current-1 + slides.length) % slides.length); }
    function goTo(i){ show(i); }

    if(next) next.addEventListener('click', ()=>{ nextSlide(); restartAutoplay(); });
    if(prev) prev.addEventListener('click', ()=>{ prevSlide(); restartAutoplay(); });

    function startAutoplay(){ if(interval || isPaused) return; interval = setInterval(nextSlide, AUTOPLAY_MS); }
    function stopAutoplay(){ if(interval){ clearInterval(interval); interval = null; } }
    function restartAutoplay(){ stopAutoplay(); startAutoplay(); }

    container.addEventListener('mouseenter', ()=>{ stopAutoplay(); });
    container.addEventListener('mouseleave', ()=>{ startAutoplay(); });

    // Keyboard navigation: left/right to navigate, space to toggle pause/play
    function onKey(e){
      const tag = document.activeElement && document.activeElement.tagName;
      if(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable)) return;
      if(e.key === 'ArrowRight'){ nextSlide(); restartAutoplay(); }
      else if(e.key === 'ArrowLeft'){ prevSlide(); restartAutoplay(); }
      else if(e.key === ' ' || e.code === 'Space'){ // toggle pause/play
        e.preventDefault();
        isPaused = !isPaused;
        if(isPaused) stopAutoplay(); else startAutoplay();
      }
    }

    document.addEventListener('keydown', onKey);

    // Touch / swipe support
    let touchStartX = 0;
    let touchEndX = 0;
    let touchMoved = false;

    container.addEventListener('touchstart', (e)=>{
      if(e.touches && e.touches.length === 1){
        touchStartX = e.touches[0].clientX;
        touchMoved = false;
      }
    }, {passive:true});

    container.addEventListener('touchmove', (e)=>{
      if(e.touches && e.touches.length === 1){
        touchEndX = e.touches[0].clientX;
        touchMoved = true;
      }
    }, {passive:true});

    container.addEventListener('touchend', ()=>{
      if(!touchMoved) return;
      const delta = touchEndX - touchStartX;
      if(Math.abs(delta) > SWIPE_THRESHOLD){
        if(delta < 0) nextSlide(); else prevSlide();
        restartAutoplay();
      }
      touchStartX = touchEndX = 0;
      touchMoved = false;
    });

    // preload current and neighbours immediately
    loadImage(current);
    loadImage(current + 1);
    loadImage(current - 1);

    startAutoplay();

    // expose for debugging if needed
    window._slideshow = { next: nextSlide, prev: prevSlide, goTo, start: startAutoplay, stop: stopAutoplay };
  })();
  // (Music player removed) plain clickable links are used now.
 
  // Small in-page helper: edit/save song links (stored in localStorage)
  (function initSongLinksEditor(){
    const container = document.getElementById('songs-container');
    if(!container) return;

    const list = container.querySelector('.songs-list');
    const items = Array.from(list.querySelectorAll('li'));
    const editBtn = container.querySelector('.edit-links-btn');
    const resetBtn = container.querySelector('.reset-links-btn');
    let editMode = false;

    function loadStored(){
      items.forEach((li, i)=>{
        const a = li.querySelector('a');
        const stored = localStorage.getItem('song-link-' + i);
        if(stored) a.href = stored;
      });
    }

    function enterEdit(){
      editMode = true;
      editBtn.textContent = 'Save Links';
      items.forEach((li, i)=>{
        const a = li.querySelector('a');
        const input = document.createElement('input');
        input.type = 'url';
        input.className = 'song-input';
        input.placeholder = 'Paste a URL here';
        input.value = (a.href && a.href !== '#') ? a.href : '';
        li.appendChild(input);
      });
    }

    function exitEditAndSave(){
      editMode = false;
      editBtn.textContent = 'Edit Links';
      items.forEach((li, i)=>{
        const a = li.querySelector('a');
        const input = li.querySelector('input.song-input');
        if(input){
          const val = input.value.trim();
          if(val){
            localStorage.setItem('song-link-' + i, val);
            a.href = val;
          }
          li.removeChild(input);
        }
      });
      // brief feedback
      try{ window.alert('Links saved locally in this browser.'); }catch(e){}
    }

    editBtn.addEventListener('click', ()=>{
      if(!editMode) enterEdit(); else exitEditAndSave();
    });

    resetBtn.addEventListener('click', ()=>{
      if(!confirm('Clear saved song links?')) return;
      items.forEach((li, i)=>{
        localStorage.removeItem('song-link-' + i);
        const a = li.querySelector('a');
        if(a) a.href = '#';
        const input = li.querySelector('input.song-input');
        if(input) li.removeChild(input);
      });
      editMode = false;
      editBtn.textContent = 'Edit Links';
      try{ window.alert('Links cleared.'); }catch(e){}
    });

    loadStored();
  })();

});
