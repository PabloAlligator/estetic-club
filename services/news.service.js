'use strict';

function statusOf(item, now = new Date()) {
  if (!item.isPublished) return 'DRAFT';
  if (item.kind === 'PROMOTION' && new Date(item.endsAt) <= now) return 'ENDED';
  if (new Date(item.publishedAt) > now) return 'SCHEDULED';
  if (item.kind === 'PROMOTION' && new Date(item.startsAt) > now) return 'UPCOMING';
  return 'ACTIVE';
}

function publicWhere(now) {
  return { isPublished: true, publishedAt: { lte: now }, OR: [
    { kind: 'NEWS' },
    { kind: 'PROMOTION', endsAt: { gt: now } },
  ] };
}

function publicItem(item, now) {
  const { id, kind, title, description, imagePath, publishedAt, startsAt, endsAt } = item;
  return { id, kind, title, description, imagePath, publishedAt, startsAt, endsAt, status: statusOf(item, now) };
}

async function getHomeNews(prisma, now) {
  const visible = publicWhere(now);
  const hero = { isPublished: true, publishedAt: { lte: now }, kind: 'PROMOTION', showInHero: true, endsAt: { gt: now } };
  const [news, works, active, upcoming] = await Promise.all([
    prisma.studioNews.findMany({ where: visible, orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }], take: 3 }),
    prisma.work.findMany({ where: { isPublished: true }, orderBy: [{ showOnHome: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }], take: 9,
      select: { id: true, slug: true, title: true, category: true, afterImage: true } }),
    prisma.studioNews.findFirst({ where: { ...hero, startsAt: { lte: now } }, orderBy: [{ endsAt: 'asc' }, { id: 'asc' }] }),
    prisma.studioNews.findFirst({ where: { ...hero, startsAt: { gt: now } }, orderBy: [{ startsAt: 'asc' }, { id: 'asc' }] }),
  ]);
  return { serverTime: now.toISOString(), news: news.map(item => publicItem(item, now)), works,
    hero: upcoming || active ? publicItem(upcoming || active, now) : null };
}

module.exports = { statusOf, publicWhere, publicItem, getHomeNews };
