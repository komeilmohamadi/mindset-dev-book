(async function(){
  const tocEl=document.getElementById("toc");
  const contentEl=document.getElementById("content");
  const tocTitleEl=document.getElementById("tocTitle");
  const langBtn=document.getElementById("langToggle");
  const appTitle=document.getElementById("appTitle");
  const appSub=document.getElementById("appSub");

  let state={
    lang: localStorage.getItem("book_lang") || "fa",
    toc: null,
    currentId: null
  };

  const UI_TEXT = {
    fa: {
      title: "ساخت ذهن برنامه‌نویس",
      sub: "نسخه آفلاین / قابل چاپ",
      toc: "فهرست",
      chapters: "فصل‌ها",
      days: "روزها"
    },
    en: {
      title: "Build a Developer Mindset",
      sub: "Offline / Printable",
      toc: "Contents",
      chapters: "Chapters",
      days: "Days"
    }
  };

  function setLang(lang){
    state.lang=lang;
    localStorage.setItem("book_lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir  = (lang==="fa") ? "rtl" : "ltr";
    langBtn.querySelector(".iconbtn__text").textContent = lang.toUpperCase();

    // ✅ عنوان‌های بالا
    document.title = UI_TEXT[lang].title;
    if(appTitle) appTitle.textContent = UI_TEXT[lang].title;
    if(appSub) appSub.textContent = UI_TEXT[lang].sub;
    if(tocTitleEl) tocTitleEl.textContent = UI_TEXT[lang].toc;
  }

  function goTo(id){ location.hash = `#${id}`; }

  function renderGroup(label, items, openByDefault=true){
    const links = items.map(i =>
      `<a class="toc-item" href="#${i.id}" data-id="${i.id}" data-file="${i.file}">${i.title}</a>`
    ).join("");

    return `
      <details class="toc-group" ${openByDefault ? "open" : ""}>
        <summary class="toc-group__summary">${label}</summary>
        <div class="toc-group__body">${links}</div>
      </details>
    `;
  }

  async function loadToc(){
    const toc=await fetch(`content/${state.lang}/_toc.json`).then(r=>r.json());
    state.toc=toc;

    // گروه‌بندی
    const chapters = toc.items.filter(i => i.type === "mindset");
    const days = toc.items.filter(i => i.type === "day");

    // ✅ Accordion
    tocEl.innerHTML =
      renderGroup(UI_TEXT[state.lang].chapters, chapters, true) +
      renderGroup(UI_TEXT[state.lang].days, days, true);

    // ✅ progress
    if(window.ProgressTracker){
      window.ProgressTracker.init({
        tocEl,
        contentEl,
        getCurrentId: ()=>state.currentId,
        onNavigateToId: (id)=>goTo(id)
      });
    }

    // ✅ search context
    if(window.Search){
      window.Search.setContext({
        lang: state.lang,
        toc: toc,
        onOpenItem: (id)=>goTo(id),
        getItemTitle: (id)=> toc.items.find(x=>x.id===id)?.title || id
      });
    }
  }

  async function loadByHash(){
    const id=location.hash.replace("#","")||"";
    const item=state.toc?.items?.find(x=>x.id===id);
    if(!item){ return; }
    state.currentId=id;

    const html=await fetch(`content/${state.lang}/${item.file}`).then(r=>r.text());
    contentEl.innerHTML=html;

    if(window.ProgressTracker && typeof window.ProgressTracker.onPageLoaded==="function"){
      window.ProgressTracker.onPageLoaded(id);
    }
  }

  langBtn.addEventListener("click", async ()=>{
    const next = (state.lang==="fa") ? "en" : "fa";
    setLang(next);
    await loadToc();

    if(state.currentId){
      goTo(state.currentId);
      await loadByHash();
    }
  });

  // init
  setLang(state.lang);
  await loadToc();
  window.addEventListener("hashchange", loadByHash);
  await loadByHash();
})();
