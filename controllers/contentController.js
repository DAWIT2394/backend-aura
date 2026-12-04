import SiteContent from '../models/SiteContent.js';
import asyncHandler from '../utils/asyncHandler.js';
import { removeImage } from '../utils/storage.js';
import { logActivity } from '../utils/activity.js';

const OBJECT_SECTIONS = ['hero', 'about', 'contact', 'social', 'booking', 'collections'];
const ARRAY_SECTIONS = ['hours', 'team'];

const SECTION_LABELS = {
  hero: 'Homepage hero',
  about: 'About section',
  contact: 'Contact information',
  social: 'Social media links',
  hours: 'Opening hours',
  team: 'Team members',
  booking: 'Booking settings',
  collections: 'Collections',
};

/** Collects every stored image id in the content document. */
function collectImageIds(doc) {
  const ids = [
    doc.hero?.image?.publicId,
    doc.about?.image?.publicId,
    doc.collections?.women?.image?.publicId,
    doc.collections?.men?.image?.publicId,
  ];
  (doc.about?.atmosphere || []).forEach((img) => ids.push(img?.publicId));
  (doc.team || []).forEach((m) => ids.push(m?.photo?.publicId));
  return new Set(ids.filter(Boolean));
}

const EMPTY_IMAGE = { url: '', publicId: '' };
const img = (v) => (v && typeof v === 'object' && v.url ? { url: v.url, publicId: v.publicId || '' } : EMPTY_IMAGE);

/** Replaces null / partial image values with a clean `{ url, publicId }`. */
function normalize(section, value) {
  if (section === 'hero' || section === 'about') {
    const out = { ...value };
    if ('image' in out) out.image = img(out.image);
    if (section === 'about' && Array.isArray(out.atmosphere)) {
      out.atmosphere = out.atmosphere.map(img).filter((i) => i.url).slice(0, 6);
    }
    return out;
  }
  if (section === 'collections') {
    const out = { ...value };
    ['women', 'men'].forEach((k) => {
      if (out[k] && typeof out[k] === 'object') out[k] = { ...out[k], image: img(out[k].image) };
    });
    return out;
  }
  if (section === 'team') return value.map((m) => ({ ...m, photo: img(m.photo) }));
  return value;
}

/** GET /api/content — public */
export const getContent = asyncHandler(async (req, res) => {
  res.json(await SiteContent.getSingleton());
});

/** PUT /api/content — admin. Body may contain any subset of sections. */
export const updateContent = asyncHandler(async (req, res) => {
  const doc = await SiteContent.getSingleton();
  const before = collectImageIds(doc);
  const body = req.body || {};
  const changed = [];

  OBJECT_SECTIONS.forEach((section) => {
    if (body[section] && typeof body[section] === 'object') {
      const current = doc[section]?.toObject ? doc[section].toObject() : doc[section] || {};
      doc.set(section, { ...current, ...normalize(section, body[section]) });
      changed.push(section);
    }
  });

  ARRAY_SECTIONS.forEach((section) => {
    if (Array.isArray(body[section])) {
      doc.set(section, normalize(section, body[section]));
      changed.push(section);
    }
  });

  await doc.save();

  const after = collectImageIds(doc);
  before.forEach((id) => !after.has(id) && removeImage(id));
  changed.forEach((s) => logActivity('updated', 'Website content', SECTION_LABELS[s]));

  res.json(doc);
});
