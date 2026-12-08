'use strict';
const express = require('express');
const { z } = require('zod');
const path = require('node:path');
const fs = require('node:fs/promises');
const prisma = require('../lib/prisma');
const requireAuth = require('../middleware/require-auth');
const requireRole = require('../middleware/require-role');
const requireCsrf = require('../middleware/require-csrf');
const validateOrigin = require('../middleware/validate-origin');
const { statusOf, publicWhere, publicItem, getHomeNews } = require('../services/news.service');

const admin = express.Router();
const publicRouter = express.Router();
const owner = [requireAuth, requireRole('OWNER')];
const write = [validateOrigin, ...owner, requireCsrf];
const safeId = z.coerce.number().int().positive().max(2147483647);
const date = z.iso.datetime().transform(v => new Date(v)).refine(v => Number.isFinite(v.getTime()));
const schema = z.object({
  kind: z.enum(['NEWS', 'PROMOTION']),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(4000),
  imagePath: z.string().max(250).refine(v => v === '' || /^\/site\/uploads\/news\/\d{13}-[a-f0-9]{24}\.webp$/.test(v)),
  publishedAt: date,
  startsAt: date,
  endsAt: date.nullable(),
  isPublished: z.boolean(),
  showInHero: z.boolean(),
}).strict().refine(v => v.kind === 'NEWS' ? v.endsAt === null && !v.showInHero && v.startsAt.getTime() === v.publishedAt.getTime() : v.endsAt !== null && v.endsAt > v.startsAt && v.publishedAt < v.endsAt,
  { message: 'Проверьте даты: окончание акции должно быть позже начала и публикации. У обычной новости нет периода акции.' });

admin.get('/news', requireAuth.page, requireRole.page('OWNER'), (req, res) => {
  res.set('Cache-Control', 'no-store');
  return res.sendFile(path.join(__dirname, '../admin-pages/news.html'));
});
admin.get('/api/news', ...owner, async (req, res, next) => {
  try {
    const now = new Date();
    const items = await prisma.studioNews.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
    res.set('Cache-Control', 'no-store').json({ items: items.map(item => ({ ...item, status: statusOf(item, now) })) });
  } catch (error) { next(error); }
});

async function save(req, res, next) {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Проверьте поля публикации.' });
    const data = parsed.data;
    if (data.imagePath) {
      const file = path.join(__dirname, '../site/uploads/news', path.basename(data.imagePath));
      if (!(await fs.stat(file).catch(() => null))?.isFile()) return res.status(400).json({ message: 'Загрузите изображение заново.' });
    }
    const id = req.params.id === undefined ? null : safeId.safeParse(req.params.id);
    if (id && !id.success) return res.status(400).json({ message: 'Некорректный ID.' });
    const item = await prisma.$transaction(async tx => {
      const result = id ? await tx.studioNews.update({ where: { id: id.data }, data }) : await tx.studioNews.create({ data });
      await tx.adminAuditLog.create({ data: { userId: req.auth.user.id, action: id ? 'NEWS_UPDATED' : 'NEWS_CREATED', entityType: 'StudioNews', entityId: String(result.id) } });
      return result;
    });
    res.status(id ? 200 : 201).json({ item });
  } catch (error) { if (error.code === 'P2025') return res.status(404).json({ message: 'Публикация не найдена.' }); next(error); }
}
admin.post('/api/news', ...write, save);
admin.patch('/api/news/:id', ...write, save);
admin.delete('/api/news/:id', ...write, async (req, res, next) => {
  const id = safeId.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ message: 'Некорректный ID.' });
  try {
    await prisma.$transaction(async tx => {
      await tx.studioNews.delete({ where: { id: id.data } });
      await tx.adminAuditLog.create({ data: { userId: req.auth.user.id, action: 'NEWS_DELETED', entityType: 'StudioNews', entityId: String(id.data) } });
    });
    res.status(204).end();
  } catch (error) { if (error.code === 'P2025') return res.status(404).json({ message: 'Публикация не найдена.' }); next(error); }
});
publicRouter.get('/news', async (req, res, next) => {
  try {
    const now = new Date();
    const items = await prisma.studioNews.findMany({ where: publicWhere(now), orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }] });
    res.set('Cache-Control', 'no-store').json({ items: items.map(item => publicItem(item, now)) });
  } catch (error) { next(error); }
});
publicRouter.get('/home-content', async (req, res, next) => {
  try { res.set('Cache-Control', 'no-store').json(await getHomeNews(prisma, new Date())); }
  catch (error) { next(error); }
});
module.exports = { admin, publicRouter };
