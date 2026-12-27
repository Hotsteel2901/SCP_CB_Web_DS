/* Each page has its own scroll position. Keep the game controls as the
   source of truth for launching and validating the selected snapshot. */
addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  const deck = $('menuDeck'), back = $('menuBack'), load = $('loadBtn');
  const pages = Array.from(deck.children);
  const triggers = ['startBtn','openSession','openOptions','openGuide'];
  const icons = {
    startBtn:'M6 3L21 12 6 21Z',
    loadBtn:'M3 7H10L12 9H21V20H3Z M5 4H11L13 6H19',
    openSession:'M3 5H21V19H3Z M3 10H21 M7 14H10 M14 14H17',
    openOptions:'M3 7H8 M12 7H21 M8 5H12V9H8Z M3 17H13 M17 17H21 M13 15H17V19H13Z',
    openGuide:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20'
  };
  for (const [id,d] of Object.entries(icons)) {
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="'+(id==='startBtn'?'black':'none')+'" stroke="black" stroke-width="1.7" d="'+d+'"/></svg>';
    $(id).style.setProperty('--glyph','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
  }
  let current=0;
  // Inactive pages are outside the clipped viewport. Keep Tab and screen
  // readers on the selected page, including dynamically created controls.
  const originals=new WeakMap();
  function selectPage(index) {
    current=index;
    back.hidden=!index;
    $('siteMark').hidden=!!index;
    pages.forEach((section,i)=>{
      section.setAttribute('aria-hidden',String(i!==index));
      for(const field of section.querySelectorAll('button, input, select, summary')) {
        if(!originals.has(field)) originals.set(field,field.getAttribute('tabindex'));
        if(i!==index) field.tabIndex=-1;
        else if(originals.get(field)===null) field.removeAttribute('tabindex');
        else field.setAttribute('tabindex',originals.get(field));
      }
    });
  }
  selectPage(0);
  function show(index) {
    const previous=current;
    document.activeElement?.blur();
    selectPage(index);
    deck.scrollLeft=index*deck.clientWidth;
    if(index) {
      pages[index].scrollTop=0;
      back.focus({preventScroll:true});
    } else $(triggers[previous]).focus({preventScroll:true});
  }
  triggers.forEach((id,i)=>{ if(i) $(id).onclick=()=>show(i); });
  back.onclick=()=>show(0);
  $('menu').addEventListener('keydown',e=>{
    if(e.key==='Escape' && current && !e.defaultPrevented) show(0);
  });
  deck.addEventListener('scroll',()=>{
    if(!deck.clientWidth)return;
    const index=Math.round(deck.scrollLeft/deck.clientWidth);
    if(index!==current && pages[index]) selectPage(index);
  });
  new ResizeObserver(()=>{deck.scrollLeft=current*deck.clientWidth;}).observe(deck);
  $('newRun').onclick=()=>$('startBtn').click();
  $('resumeSlot').onclick=()=>load.click();
  function sync(){ $('resumeSlot').classList.toggle('hidden',load.classList.contains('hidden')); }
  new MutationObserver(sync).observe(load,{attributes:true,attributeFilter:['class']});
  sync();
});
