'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { statusOf, publicWhere, publicItem, getHomeNews } = require('../services/news.service');
const at = value => new Date(`2026-12-08T${value}:00.000Z`);
const base = {id: 1, kind:'PROMOTION', title:'Тест', description:'Условия', imagePath:'', isPublished:true, showInHero:true, publishedAt:at('07:00'), startsAt:at('09:00'), endsAt:at('11:00')};
test('draft, scheduled announcement, upcoming promotion and exact boundaries',()=>{
  assert.equal(statusOf({...base,isPublished:false},at('10:00')),'DRAFT');
  assert.equal(statusOf(base,at('06:59')),'SCHEDULED');
  assert.equal(statusOf(base,at('07:00')),'UPCOMING');
  assert.equal(statusOf(base,at('08:59')),'UPCOMING');
  assert.equal(statusOf(base,at('09:00')),'ACTIVE');
  assert.equal(statusOf(base,at('10:59')),'ACTIVE');
  assert.equal(statusOf(base,at('11:00')),'ENDED');
});
test('ordinary news has a publication date and no timer; public projection hides admin fields',()=>{
  const news={...base,kind:'NEWS',startsAt:base.publishedAt,endsAt:null,showInHero:false};
  assert.equal(statusOf(news,at('06:59')),'SCHEDULED');
  assert.equal(statusOf(news,at('07:00')),'ACTIVE');
  const result=publicItem(news,at('11:00'));
  assert.equal(result.isPublished,undefined); assert.equal(result.showInHero,undefined);
  assert.equal(result.publishedAt,base.publishedAt);
});
function matches(item, where) {
  return Object.entries(where).every(([key, value]) => {
    if(key==='OR') return value.some(w=>matches(item,w));
    if(value && typeof value==='object') return Object.entries(value).every(([op,target])=>op==='lte'?item[key]<=target:op==='gt'?item[key]>target:false);
    return item[key]===value;
  });
}
function select(items,query) {
  return items.filter(item=>matches(item,query.where)).sort((a,b)=>{
    for(const entry of query.orderBy){const [key,dir]=Object.entries(entry)[0];if(a[key]!==b[key]){const diff=a[key]>b[key]?1:a[key]<b[key]?-1:0;if(diff)return dir==='asc'?diff:-diff;}}
    return 0;
  }).slice(0,query.take??items.length);
}
test('published announcement visible before promotion starts; scheduled/draft/ended excluded',()=>{
  const now=at('08:00');
  const news={...base,kind:'NEWS',endsAt:null,showInHero:false};
  const where=publicWhere(now);
  assert.equal(matches(base,where),true);
  assert.equal(matches(news,where),true);
  assert.equal(matches({...base,publishedAt:at('08:01')},where),false);
  assert.equal(matches({...news,publishedAt:at('08:01')},where),false);
  assert.equal(matches({...base,isPublished:false},where),false);
  assert.equal(matches(base,publicWhere(at('11:00'))),false);
});
test('home selects nearest published upcoming promotion, then active, and skips hidden promotions',async()=>{
  const now=at('10:00');
  const next={...base,id:2,startsAt:at('12:00'),endsAt:at('13:00')};
  const later={...next,id:3,startsAt:at('14:00'),endsAt:at('15:00')};
  const notYetPublished={...next,id:4,publishedAt:at('11:00'),startsAt:at('11:30')};
  const notHero={...next,id:5,showInHero:false,startsAt:at('10:30')};
  const draft={...next,id:6,isPublished:false,startsAt:at('10:15')};
  let items=[base,next,later,notYetPublished,notHero,draft];
  const prisma={studioNews:{findMany:async query=>{assert.equal(query.take,3); assert.deepEqual(query.where,publicWhere(now));return select(items,query);},findFirst:async query=>select(items,query)[0]??null},work:{findMany:async query=>{assert.equal(query.take,9);assert.equal(query.where.isPublished,true);return [];}}};
  let home=await getHomeNews(prisma,now);
  assert.equal(home.hero.id,2);assert.equal(home.hero.status,'UPCOMING');assert.equal(home.news.length,3);
  items=[base,notYetPublished,notHero,draft];home=await getHomeNews(prisma,now);assert.equal(home.hero.id,1);assert.equal(home.hero.status,'ACTIVE');
  items=[notYetPublished,notHero,draft];assert.equal((await getHomeNews(prisma,now)).hero,null);
});
