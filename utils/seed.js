/**
 * Seeds the database with an admin account and sample content.
 *
 *   npm run seed          → creates the admin (if missing) and fills EMPTY collections
 *   npm run seed:fresh    → wipes services, portfolio, testimonials, content & activity first
 *
 * Sample photos are Unsplash links — replace them with the salon's own photography
 * from the admin dashboard.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Admin from '../models/Admin.js';
import Service from '../models/Service.js';
import PortfolioItem from '../models/PortfolioItem.js';
import Testimonial from '../models/Testimonial.js';
import SiteContent from '../models/SiteContent.js';
import Activity from '../models/Activity.js';

const u = (id, w = 1400) => ({
  url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`,
  publicId: '',
});

const services = [
  {
    title: 'Signature Cut & Style',
    audience: 'women',
    category: 'Hair',
    description: 'A precision cut tailored to your face shape and lifestyle, finished with a luxurious blow-dry.',
    image: u('photo-1522337360788-8b13dee7a37e'),
    order: 1,
  },
  {
    title: 'Colour & Balayage',
    audience: 'women',
    category: 'Hair',
    description: 'Hand-painted, sun-kissed colour and rich glosses using gentle, bond-protecting formulas.',
    image: u('photo-1562322140-8baeececf3df'),
    order: 2,
  },
  {
    title: 'Bridal Makeup',
    audience: 'women',
    category: 'Bridal',
    description: 'Long-wearing, luminous makeup for your day — including a relaxed trial session beforehand.',
    image: u('photo-1487412947147-5cebf100ffc2'),
    order: 3,
  },
  {
    title: 'Editorial Makeup',
    audience: 'women',
    category: 'Makeup',
    description: 'From soft glam to bold evening looks, created with professional, skin-loving products.',
    image: u('photo-1516975080664-ed2fc6a32937'),
    order: 4,
  },
  {
    title: 'Luxury Manicure',
    audience: 'women',
    category: 'Nails',
    description: 'Meticulous cuticle care, shaping and a flawless gel or classic finish in curated shades.',
    image: u('photo-1604654894610-df63bc536371'),
    order: 5,
  },
  {
    title: 'Radiance Facial',
    audience: 'unisex',
    category: 'Skincare',
    description: 'A restorative facial with deep cleansing, gentle exfoliation and a glow-boosting mask.',
    image: u('photo-1570172619644-dfd03ed5d881'),
    order: 6,
  },
];

const portfolio = [
  { title: 'Soft Honey Balayage', category: 'hair', image: u('photo-1595476108010-b4d1f102b1b1'), isFeatured: true },
  { title: 'Golden Hour Glow', category: 'makeup', image: u('photo-1487412947147-5cebf100ffc2'), isFeatured: true },
  { title: 'Blush Minimal Nails', category: 'nails', image: u('photo-1604654894610-df63bc536371'), isFeatured: true },
  { title: 'Hydration Ritual', category: 'skincare', image: u('photo-1570172619644-dfd03ed5d881'), isFeatured: true },
  { title: 'Bridal Transformation', category: 'transformations', image: u('photo-1519699047748-de8e457a634e'), isFeatured: true },
  { title: 'Effortless Waves', category: 'hair', image: u('photo-1522337360788-8b13dee7a37e'), isFeatured: true },
  { title: 'Rich Brunette Gloss', category: 'hair', image: u('photo-1562322140-8baeececf3df') },
  { title: 'Evening Soft Glam', category: 'makeup', image: u('photo-1516975080664-ed2fc6a32937') },
  { title: 'Nude Gel Set', category: 'nails', image: u('photo-1607779097040-26e80aa78e66') },
  { title: 'Clean Skin Edit', category: 'skincare', image: u('photo-1616394584738-fc6e612e71b9') },
  { title: 'Colour Correction', category: 'transformations', image: u('photo-1580618672591-eb180b1a973f') },
  { title: 'Natural Portrait', category: 'makeup', image: u('photo-1534528741775-53994a69daeb') },
].map((p) => ({ description: '', audience: p.category === 'skincare' ? 'unisex' : 'women', ...p }));

// Men's / barber collection
const menServices = [
  {
    title: 'Precision Cut & Fade',
    category: 'Barber',
    audience: 'men',
    description: 'Skin, taper or classic fade with scissor-finished texture on top — tailored to your head shape and style.',
    image: u('photo-1503951914875-452162b0f3f1'),
    order: 7,
  },
  {
    title: 'Hot Towel Shave',
    category: 'Beard & Shave',
    audience: 'men',
    description: 'A traditional straight-razor shave with hot towels, pre-shave oil and a cooling balm finish.',
    image: u('photo-1599351431202-1e0f0137899a'),
    order: 8,
  },
  {
    title: 'Beard Sculpt & Line-Up',
    category: 'Beard & Shave',
    audience: 'men',
    description: 'Shaping, trimming and crisp razor line-ups to keep your beard sharp and well-groomed.',
    image: u('photo-1621605815971-fbc98d665033'),
    order: 9,
  },
  {
    title: "Gentleman's Grooming",
    category: 'Grooming',
    audience: 'men',
    description: 'Cut, beard tidy, deep-cleansing facial and scalp massage — the complete reset.',
    image: u('photo-1585747860715-2ba37e788b70'),
    order: 10,
  },
];

const menPortfolio = [
  { title: 'Clean Skin Fade', category: 'barber', image: u('photo-1622286342621-4bd786c2447c'), isFeatured: true },
  { title: 'Textured Crop', category: 'barber', image: u('photo-1517832606299-7ae9b720a186') },
  { title: 'Sculpted Beard', category: 'beard', image: u('photo-1621605815971-fbc98d665033'), isFeatured: true },
  { title: 'Classic Hot Towel Shave', category: 'beard', image: u('photo-1599351431202-1e0f0137899a') },
  { title: 'Modern Taper', category: 'barber', image: u('photo-1503951914875-452162b0f3f1') },
  { title: 'Barber Studio', category: 'barber', image: u('photo-1585747860715-2ba37e788b70') },
].map((p) => ({ description: '', audience: 'men', ...p }));

const testimonials = [
  {
    name: 'Amelia R.',
    role: 'Bridal client',
    message:
      'From the trial to the big day, the AURA team made me feel completely at ease. My makeup lasted all night and I have never felt more like myself.',
    rating: 5,
    photo: u('photo-1544005313-94ddf0286df2', 300),
  },
  {
    name: 'Sofia M.',
    role: 'Colour client',
    message:
      'I came in with damaged hair and left with the softest, most beautiful balayage. They really listen — and the space is so calming.',
    rating: 5,
    photo: u('photo-1438761681033-6461ffad8d80', 300),
  },
  {
    name: 'Grace L.',
    role: 'Regular guest',
    message:
      'My monthly facial at AURA is the highlight of my calendar. Honest advice, gentle hands and visible results every time.',
    rating: 5,
    photo: u('photo-1494790108377-be9c29b29330', 300),
  },
  {
    name: 'Daniel K.',
    role: 'Barber client',
    message:
      'Best fade I have had in years — sharp, clean and exactly what I asked for. The hot towel shave is a must.',
    rating: 5,
    photo: u('photo-1507003211169-0a1dd7228f2d', 300),
  },
];

const collectionImages = {
  women: u('photo-1522337360788-8b13dee7a37e', 1400),
  men: u('photo-1503951914875-452162b0f3f1', 1400),
};

const content = {
  hero: { image: u('photo-1487412947147-5cebf100ffc2', 1800) },
  collections: { women: { image: collectionImages.women }, men: { image: collectionImages.men } },
  about: {
    image: u('photo-1560066984-138dadb4c035', 1600),
    atmosphere: [
      u('photo-1560066984-138dadb4c035'),
      u('photo-1521590832167-7bcbfaa6381f'),
      u('photo-1600948836101-f9ffda59d250'),
    ],
  },
  team: [
    { name: 'Isabelle Hart', role: 'Founder & Creative Director', bio: 'Colour specialist with an editorial background.', photo: u('photo-1531123897727-8f129e1688ce', 800) },
    { name: 'Nadia Okafor', role: 'Lead Makeup Artist', bio: 'Bridal and editorial makeup for every skin tone.', photo: u('photo-1508214751196-bcfd4ca60f91', 800) },
    { name: 'Clara Bennett', role: 'Skin Therapist', bio: 'Results-driven facials with a gentle touch.', photo: u('photo-1500840216050-6ffa99d75160', 800) },
    { name: 'Marcus Reid', role: 'Master Barber', bio: 'Fades, line-ups and classic straight-razor shaves.', photo: u('photo-1506794778202-cad84cf45f1d', 800) },
  ],
};

async function seed() {
  const fresh = process.argv.includes('--fresh');
  await connectDB();

  if (fresh) {
    await Promise.all([
      Service.deleteMany({}),
      PortfolioItem.deleteMany({}),
      Testimonial.deleteMany({}),
      SiteContent.deleteMany({}),
      Activity.deleteMany({}),
    ]);
    console.log('• Cleared existing content');
  }

  // Admin
  const email = (process.env.ADMIN_EMAIL || 'admin@aurasalon.com').toLowerCase();
  if (await Admin.exists({ email })) {
    console.log(`• Admin ${email} already exists (password unchanged)`);
  } else {
    const password = process.env.ADMIN_PASSWORD;
    if (!password || password.length < 8) {
      throw new Error('Set ADMIN_PASSWORD (min 8 characters) in .env before seeding');
    }
    await Admin.create({ name: process.env.ADMIN_NAME || 'Salon Admin', email, password });
    console.log(`✓ Created admin ${email}`);
  }

  const fillIfEmpty = async (Model, docs, label) => {
    if (await Model.estimatedDocumentCount()) return console.log(`• ${label}: already has data, skipped`);
    await Model.insertMany(docs);
    console.log(`✓ ${label}: inserted ${docs.length}`);
  };

  await fillIfEmpty(Service, [...services, ...menServices], 'Services');
  await fillIfEmpty(PortfolioItem, [...portfolio, ...menPortfolio], 'Portfolio');

  // Upgrade older databases: add the men's / barber collection if it is missing
  if (!(await Service.exists({ audience: 'men' }))) {
    await Service.insertMany(menServices);
    console.log(`✓ Services: added ${menServices.length} barber services`);
  }
  if (!(await PortfolioItem.exists({ audience: 'men' }))) {
    await PortfolioItem.insertMany(menPortfolio);
    console.log(`✓ Portfolio: added ${menPortfolio.length} barber images`);
  }
  await fillIfEmpty(Testimonial, testimonials, 'Testimonials');

  const existing = await SiteContent.findOne();
  if (existing) {
    let touched = false;
    ['women', 'men'].forEach((k) => {
      if (!existing.collections?.[k]?.image?.url) {
        existing.set(`collections.${k}.image`, collectionImages[k]);
        touched = true;
      }
    });
    if (existing.hero?.eyebrow === 'AURA Beauty Salon') {
      existing.set('hero.eyebrow', 'AURA Beauty Salon & Barber');
      touched = true;
    }
    if (touched) await existing.save();
    console.log(touched ? '✓ Site content: added collection images' : '• Site content: already exists, skipped');
  } else {
    await SiteContent.create(content);
    console.log('✓ Site content: created');
  }

  await Activity.create({ action: 'created', entity: 'Website', title: 'Initial content seeded' });
}

seed()
  .then(() => console.log('\nDone. Start the API with `npm run dev`.'))
  .catch((err) => {
    console.error('✗ Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
