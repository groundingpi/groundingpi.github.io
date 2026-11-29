/* Bilingual copy only; chart geometry, model names and numeric data stay intact. */
(() => {
  'use strict';
  const dictionaries = window.PROJECT_TRANSLATIONS || {text:{},html:{}};
  const normalize = value => value.replace(/\s+/g, ' ').trim();
  const textMap = new Map(Object.entries(dictionaries.text).map(([key,value])=>[normalize(key),value]));
  const htmlMap = new Map();
  Object.entries(dictionaries.html).forEach(([key,value])=>{
    const template = document.createElement('template'); template.innerHTML=key;
    htmlMap.set(template.innerHTML,value);
  });
  const originals=new WeakMap(), attributes=new WeakMap(), blocks=new Map();
  document.querySelectorAll('p,h1,h2,h3,h4,figcaption').forEach(element=>{
    if(htmlMap.has(element.innerHTML)) blocks.set(element,{en:element.innerHTML,zh:htmlMap.get(element.innerHTML)});
  });
  let language='en';
  try { if(localStorage.getItem('grounding-language')==='zh') language='zh'; } catch {}
  function translate(value) {
    const normalized=normalize(value);
    if(textMap.has(normalized)) return value.replace(/\S[\s\S]*\S|\S/,()=>textMap.get(normalized));
    const ranked=normalized.match(/^(\d+(?: \/ \d+)?) models · (.+) · (higher|lower) is better$/);
    if(ranked) return `${ranked[1]} 个模型 · ${ranked[2]} · ${ranked[3]==='higher'?'越高越好':'越低越好'}`;
    // Tooltip fields retain their exact numbers, units, model and benchmark names.
    const parts=normalized.split(/( · |; |: )/);
    if(parts.length>1) return parts.map(part=>textMap.get(part)||part).join('');
    return value;
  }
  const skip='script,style,pre,code,svg,math,[data-no-translate]';
  function translateText(node) {
    const previous=originals.get(node);
    const source=previous && node.nodeValue===previous.rendered ? previous.en : node.nodeValue;
    const rendered=language==='zh' ? translate(source) : source;
    if (node.nodeValue!==rendered) node.nodeValue=rendered;
    if (source!==rendered) originals.set(node,{en:source,rendered});
    else originals.delete(node);
  }
  function translateAttributes(element) {
    const saved=attributes.get(element)||{};
    for (const name of ['placeholder','title','aria-label']) {
      if (!element.hasAttribute(name)) continue;
      const current=element.getAttribute(name), old=saved[name];
      const source=old && old.rendered===current ? old.en : current;
      const rendered=language==='zh' ? translate(source) : source;
      if(current!==rendered) element.setAttribute(name,rendered);
      saved[name]={en:source,rendered};
    }
    attributes.set(element,saved);
  }
  function visit(node) {
    if (node.nodeType===Node.TEXT_NODE) {
      translateText(node);
      return;
    }
    if (node.nodeType!==Node.ELEMENT_NODE || node.matches(skip)) return;
    if (node.matches('[placeholder],[title],[aria-label]')) translateAttributes(node);
    const block=blocks.get(node);
    if (block) {
      if (node.innerHTML!==block[language]) node.innerHTML=block[language];
      return;
    }
    for (const child of node.childNodes) visit(child);
  }
  const options={childList:true,subtree:true,characterData:true};
  const observer=new MutationObserver(records=>{
    if(language!=='zh') return;
    // Translate only changed content (e.g. a leaderboard row or tooltip). Exclude the
    // SVG subtree before traversal so a pointer movement never re-walks chart paths.
    observer.disconnect();
    const roots=new Set();
    for(const record of records) {
      const element=record.target.nodeType===Node.ELEMENT_NODE ? record.target : record.target.parentElement;
      if (!element?.isConnected || element.closest(skip)) continue;
      const block=element.closest('p,h1,h2,h3,h4,figcaption');
      if (blocks.has(block)) { roots.add(block); continue; }
      if (record.type==='characterData') roots.add(record.target);
      else for(const added of record.addedNodes) roots.add(added);
    }
    for (const node of roots) if (node.isConnected) visit(node);
    observer.observe(document.body, options);
  });
  function apply() {
    observer.disconnect();
    visit(document.body);
    document.documentElement.lang=language==='zh'?'zh-CN':'en';
    document.querySelectorAll('[data-set-language]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.setLanguage===language)));
    if(language==='zh') observer.observe(document.body,options);
  }
  document.querySelectorAll('[data-set-language]').forEach(button=>button.addEventListener('click',()=>{
    language=button.dataset.setLanguage;
    try { localStorage.setItem('grounding-language',language); } catch {}
    apply();document.dispatchEvent(new CustomEvent('site-language-change',{detail:{language}}));
  }));
  window.SiteI18n={t:value=>language==='zh'?translate(value):value,get language(){return language;},refresh:apply};
  const switcher=document.querySelector('.language-switch');
  const hero=document.querySelector('.hero'), chapter=document.querySelector('.chapter-inner');
  if(switcher && hero && chapter) {
    const home=document.createComment('language-switch-home');switcher.before(home);
    new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting) home.after(switcher);
      else chapter.append(switcher);
    }).observe(hero);
  }
  apply();
})();
