(function(){
  const KEY="mindset_book_progress_v1";

  function loadState(){
    try{ return JSON.parse(localStorage.getItem(KEY)) || { lastId:null, pages:{} }; }
    catch{ return { lastId:null, pages:{} }; }
  }
  function saveState(state){
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function now(){ return Date.now(); }

  // ذخیره درصد و اسکرول برای یک صفحه
  function setPageProgress(pageId, scrollY, percent){
    const state=loadState();
    state.lastId=pageId;
    state.pages[pageId]={ scrollY, percent, updatedAt: now() };
    saveState(state);
  }

  function getPageProgress(pageId){
    const state=loadState();
    return state.pages[pageId] || null;
  }

  function getLastId(){
    return loadState().lastId;
  }

  // علامت‌گذاری آیتم‌های TOC
  function applyTocMarks(tocRoot){
    const state=loadState();
    const links=tocRoot.querySelectorAll("[data-id]");
    links.forEach(a=>{
      const id=a.getAttribute("data-id");
      const p=state.pages[id]?.percent ?? 0;
      a.classList.toggle("is-read", p>=95);
      a.classList.toggle("is-in-progress", p>0 && p<95);
      a.style.setProperty("--p", `${Math.min(100, Math.max(0, p))}%`);
    });
  }

  // هایلایت آیتم فعال
  function setActive(tocRoot, id){
    tocRoot.querySelectorAll(".is-active").forEach(x=>x.classList.remove("is-active"));
    const a=tocRoot.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if(a) a.classList.add("is-active");
  }

  // محاسبه درصد مطالعه با اسکرول
  function calcPercent(){
    const doc=document.documentElement;
    const max=doc.scrollHeight - doc.clientHeight;
    if(max<=0) return 100;
    return (window.scrollY / max) * 100;
  }

  // نوار درصد بالای محتوا
  function ensureReadingBar(contentEl){
    let bar=contentEl.querySelector(".readingbar");
    if(bar) return bar;
    bar=document.createElement("div");
    bar.className="readingbar";
    bar.innerHTML=`<div class="readingbar__fill"></div><div class="readingbar__label">0%</div>`;
    contentEl.prepend(bar);
    return bar;
  }
  function updateReadingBar(bar, percent){
    const fill=bar.querySelector(".readingbar__fill");
    const label=bar.querySelector(".readingbar__label");
    fill.style.width=`${percent.toFixed(0)}%`;
    label.textContent=`${percent.toFixed(0)}%`;
  }

  // API عمومی
  window.ProgressTracker={
    init({ tocEl, contentEl, getCurrentId, onNavigateToId }){
      // اگر کاربر هیچ hash ندارد، بره آخرین صفحه
      const last=getLastId();
      if(!location.hash && last){
        onNavigateToId(last);
      }

      // با هر بار لود صفحه، وضعیت TOC رو آپدیت کن
      applyTocMarks(tocEl);

      // وقتی صفحه عوض شد (تو app.js صداش می‌زنیم)
      this.onPageLoaded=function(pageId){
        setActive(tocEl, pageId);
        applyTocMarks(tocEl);

        // restore scroll
        const saved=getPageProgress(pageId);
        if(saved && typeof saved.scrollY==="number"){
          requestAnimationFrame(()=>window.scrollTo({ top:saved.scrollY, behavior:"auto" }));
        }else{
          window.scrollTo({ top:0, behavior:"auto" });
        }

        // بار درصد
        const bar=ensureReadingBar(contentEl);
        updateReadingBar(bar, saved?.percent ?? 0);
      };

      // ذخیره پیشرفت با اسکرول (throttle)
      let t=null;
      window.addEventListener("scroll", ()=>{
        if(t) return;
        t=setTimeout(()=>{
          t=null;
          const pageId=getCurrentId();
          if(!pageId) return;
          const percent=calcPercent();
          setPageProgress(pageId, window.scrollY, percent);
          applyTocMarks(tocEl);
          const bar=contentEl.querySelector(".readingbar");
          if(bar) updateReadingBar(bar, percent);
        }, 200);
      }, { passive:true });
    }
  };
})();
