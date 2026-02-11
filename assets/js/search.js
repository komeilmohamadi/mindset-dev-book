(function(){
  const modal=document.getElementById("searchModal");
  const openBtn=document.getElementById("searchOpen");
  const closeBtn=document.getElementById("searchClose");
  const input=document.getElementById("searchInput");
  const resultsEl=document.getElementById("searchResults");
  const metaEl=document.getElementById("searchMeta");

  let ctx={
    lang:"fa",
    toc:null,
    onOpenItem:null,
    getItemTitle:null
  };

  let cache={ lang:null, index:null }; // index = [{id, title, text}]
  let indexing=false;

  function open(){
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden","false");
    input.value="";
    resultsEl.innerHTML="";
    metaEl.textContent = (ctx.lang==="fa") ? "برای جستجو تایپ کن…" : "Type to search…";
    setTimeout(()=>input.focus(), 0);
  }
  function close(){
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden","true");
  }
  function escapeHtml(s){
    return s.replace(/[&<>"']/g, m=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
  }
  function stripHtml(html){
    const tmp=document.createElement("div");
    tmp.innerHTML=html;
    return (tmp.textContent||tmp.innerText||"").replace(/\s+/g," ").trim();
  }
  function markSnippet(text, q){
    if(!q) return escapeHtml(text);
    const safeQ=q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    const re=new RegExp(safeQ,"ig");
    return escapeHtml(text).replace(re, m=>`<mark>${escapeHtml(m)}</mark>`);
  }

  async function buildIndex(){
    if(indexing) return;
    if(cache.lang===ctx.lang && cache.index) return;

    indexing=true;
    metaEl.textContent = (ctx.lang==="fa") ? "در حال ساخت ایندکس…" : "Indexing…";

    const items=ctx.toc?.items || [];
    const out=[];

    for(const it of items){
      const html=await fetch(`content/${ctx.lang}/${it.file}`).then(r=>r.text());
      out.push({
        id: it.id,
        title: it.title,
        text: stripHtml(html)
      });
    }

    cache={ lang: ctx.lang, index: out };
    indexing=false;
    metaEl.textContent = (ctx.lang==="fa") ? `ایندکس آماده است (${out.length} صفحه)` : `Index ready (${out.length} pages)`;
  }

  function search(q){
    q=q.trim();
    resultsEl.innerHTML="";
    if(!q){
      metaEl.textContent = (ctx.lang==="fa") ? "برای جستجو تایپ کن…" : "Type to search…";
      return;
    }
    const idx=cache.index || [];
    const qLower=q.toLowerCase();

    const hits=[];
    for(const page of idx){
      const t=page.text.toLowerCase();
      const pos=t.indexOf(qLower);
      if(pos!==-1){
        const start=Math.max(0, pos-80);
        const end=Math.min(page.text.length, pos+120);
        const snippet=page.text.slice(start,end);
        hits.push({ id:page.id, title:page.title, snippet });
      }
    }

    metaEl.textContent = (ctx.lang==="fa")
      ? `نتایج: ${hits.length}`
      : `Results: ${hits.length}`;

    resultsEl.innerHTML = hits.slice(0, 50).map(h=>`
      <div class="result" data-id="${h.id}">
        <p class="result__title">${escapeHtml(h.title)}</p>
        <p class="result__snippet">${markSnippet(h.snippet, q)}</p>
      </div>
    `).join("");

    resultsEl.querySelectorAll(".result").forEach(el=>{
      el.addEventListener("click", ()=>{
        const id=el.getAttribute("data-id");
        close();
        if(ctx.onOpenItem) ctx.onOpenItem(id);
      });
    });
  }

  // modal events
  openBtn?.addEventListener("click", async ()=>{
    open();
    await buildIndex();
  });
  closeBtn?.addEventListener("click", close);
  modal?.addEventListener("click", (e)=>{
    if(e.target && e.target.getAttribute("data-close")==="1") close();
  });
  window.addEventListener("keydown",(e)=>{
    if(e.key==="Escape" && modal.classList.contains("is-open")) close();
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="k"){
      e.preventDefault();
      openBtn?.click();
    }
  });
  input?.addEventListener("input", ()=>search(input.value));

  window.Search={
    setContext(nextCtx){
      ctx={...ctx,...nextCtx};
      cache={ lang:null, index:null };
    }
  };
})();
