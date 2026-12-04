import asyncHandler, { httpError } from '../utils/asyncHandler.js';
import { removeImage } from '../utils/storage.js';
import { logActivity } from '../utils/activity.js';
import { emptyImage } from '../models/imageSchema.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pick = (obj, keys) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

/**
 * Builds standard REST handlers for a content model.
 *
 * @param {import('mongoose').Model} Model
 * @param {object}   opts
 * @param {string}   opts.entity        Human label used in the activity feed
 * @param {string[]} opts.fields        Whitelisted writable fields
 * @param {string}   opts.imageField    Field holding the { url, publicId } image
 * @param {string}   opts.toggleField   Boolean field flipped by PATCH /:id/toggle
 * @param {string}   opts.titleField    Field used as the item's display name
 * @param {object}   opts.publicFilter  Filter applied to the public listing
 * @param {object}   opts.sort
 * @param {string[]} opts.searchFields
 */
export default function createCrud(Model, opts) {
  const {
    entity,
    fields,
    imageField = 'image',
    toggleField,
    titleField = 'title',
    publicFilter = {},
    sort = { createdAt: -1 },
    searchFields = [titleField],
  } = opts;

  const hasPath = (p) => Boolean(Model.schema.path(p));

  const clean = (body) => {
    const data = pick(body, fields);
    if (imageField in data && !data[imageField]) data[imageField] = emptyImage();
    return data;
  };

  const findOr404 = async (id) => {
    const doc = await Model.findById(id);
    if (!doc) throw httpError(404, `${entity} not found`);
    return doc;
  };

  // Public: "men" also returns unisex items (and older items saved before audience existed).
  const audiencePublic = (value) =>
    ['women', 'men'].includes(value) && hasPath('audience') ? { audience: { $in: [value, 'unisex', null] } } : {};
  // Admin: exact match, treating missing as unisex.
  const audienceExact = (value) => {
    if (!hasPath('audience') || !value) return {};
    if (value === 'unisex') return { audience: { $in: ['unisex', null] } };
    return ['women', 'men'].includes(value) ? { audience: value } : {};
  };

  /** GET /  — public, only published/visible items. Supports ?category, ?audience, ?featured, ?limit */
  const listPublic = asyncHandler(async (req, res) => {
    const filter = { ...publicFilter, ...audiencePublic(String(req.query.audience || '')) };
    if (req.query.category && hasPath('category')) filter.category = String(req.query.category);
    if (req.query.featured === 'true' && hasPath('isFeatured')) filter.isFeatured = true;
    const limit = Math.min(parseInt(req.query.limit, 10) || 0, 100);

    let query = Model.find(filter).sort(sort);
    if (limit) query = query.limit(limit);
    res.json(await query.lean());
  });

  /** GET /all — admin, every item. Supports ?search, ?category, ?audience */
  const listAll = asyncHandler(async (req, res) => {
    const filter = { ...audienceExact(String(req.query.audience || '')) };
    if (req.query.category && hasPath('category')) filter.category = String(req.query.category);
    if (req.query.search) {
      const rx = new RegExp(escapeRegex(String(req.query.search).slice(0, 100)), 'i');
      filter.$or = searchFields.map((f) => ({ [f]: rx }));
    }
    res.json(await Model.find(filter).sort(sort).lean());
  });

  const getOne = asyncHandler(async (req, res) => {
    res.json(await findOr404(req.params.id));
  });

  const create = asyncHandler(async (req, res) => {
    const doc = await Model.create(clean(req.body));
    logActivity('created', entity, doc[titleField]);
    res.status(201).json(doc);
  });

  const update = asyncHandler(async (req, res) => {
    const doc = await findOr404(req.params.id);
    const oldImageId = doc[imageField]?.publicId;

    doc.set(clean(req.body));
    await doc.save();

    if (oldImageId && oldImageId !== doc[imageField]?.publicId) removeImage(oldImageId);
    logActivity('updated', entity, doc[titleField]);
    res.json(doc);
  });

  const remove = asyncHandler(async (req, res) => {
    const doc = await findOr404(req.params.id);
    await doc.deleteOne();
    removeImage(doc[imageField]?.publicId);
    logActivity('deleted', entity, doc[titleField]);
    res.json({ message: `${entity} deleted`, id: doc._id });
  });

  const toggle = asyncHandler(async (req, res) => {
    if (!toggleField) throw httpError(400, 'Toggle not supported');
    const doc = await findOr404(req.params.id);
    doc[toggleField] = !doc[toggleField];
    await doc.save();
    logActivity('updated', entity, doc[titleField]);
    res.json(doc);
  });

  return { listPublic, listAll, getOne, create, update, remove, toggle };
}
