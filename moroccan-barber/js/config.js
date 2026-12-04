// Shop data for the demo. Barber names, photos, bios and working days are
// PLACEHOLDERS until the real team is confirmed. Phone and hours come from a
// public directory listing and still need checking with the shop.

export const SHOP = {
  name: 'Moroccan Barber',
  arabic: 'الحلاق المغربي',
  phoneDisplay: '072 231 0794',
  phoneIntl: '27722310794',
  address: 'Shop 29, Jackal Creek Corner',
  area: 'Cnr Boundary Rd & Aureole Ave, North Riding',
  // day index 0 = Sunday: [open hour, close hour]
  hours: { 0: [8, 15], 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [8, 17] },
  avgCutMins: 25,
};

export const photo = (id, w = 900) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

export const SERVICES = [
  { id: 'gents',      name: 'Gents Cut',            ar: 'قصة رجالية',          price: 150, mins: 30 },
  { id: 'kids',       name: 'Kids Cut (under 12)',  ar: 'قصة أطفال',           price: 130, mins: 30 },
  { id: 'pension',    name: 'Pensioner Cut',        ar: 'قصة المتقاعدين',      price: 130, mins: 30 },
  { id: 'face',       name: 'Face Shave',           ar: 'حلاقة الوجه',          price: 120, mins: 30 },
  { id: 'beard',      name: 'Beard Trim',           ar: 'تهذيب اللحية',         price: 50,  mins: 15 },
  { id: 'head',       name: 'Head Shave',           ar: 'حلاقة الرأس',          price: 120, mins: 30 },
  { id: 'wax',        name: 'Waxing',               ar: 'إزالة الشعر بالشمع',   price: 80,  priceTo: 200, mins: 15 },
  { id: 'thread',     name: 'Threading',            ar: 'إزالة الشعر بالخيط',   price: 80,  priceTo: 200, mins: 15 },
  { id: 'colour',     name: 'Colour',               ar: 'صبغة',                price: 200, priceTo: 800, mins: 60 },
  { id: 'highlights', name: 'Highlights',           ar: 'خصلات',               price: 250, mins: 60 },
];

export const priceLabel = s => s.priceTo ? `R${s.price} to R${s.priceTo}` : `R${s.price}`;

export const BARBERS = [
  {
    id: 'lwazi', name: 'Lwazi', title: 'Skin fades & waves',
    specialties: ['Skin fades', '360 waves', 'Tapers', 'Line-ups'],
    days: [1, 2, 3, 4, 5, 6], start: 8, end: 18,
    photo: '1648389824823-483ec5ca228a', pos: '50% 20%',
    bio: 'Lwazi is the one the regulars queue for on a Saturday. Clean skin fades, waves that sit right for weeks, and a line-up you can set your watch to.',
    signature: { name: 'Mid skin fade with a sharp line-up', note: 'Blended from skin to length in one smooth pass, finished with a razor edge.' },
    work: [
      ['1612214070475-1e73f478188c', '360 waves'],
      ['1580692475474-180b19911970', 'Waves & line-up'],
      ['1686671805337-7d8aa64b965f', 'Clipper fade'],
      ['1659093728055-45f8275166d9', 'Low taper'],
    ],
  },
  {
    id: 'thabo', name: 'Thabo', title: 'Beards & hot towel shaves',
    specialties: ['Beard sculpting', 'Hot towel shave', 'Razor line-ups'],
    days: [0, 2, 3, 4, 5, 6], start: 8, end: 18,
    photo: '1605980776566-0486c3ac7617', pos: '50% 18%',
    bio: 'Thabo treats a beard like a cut. He shapes it to your face, sharpens the cheek line and finishes with a hot towel that makes Monday feel far away.',
    signature: { name: 'Beard sculpt & hot towel', note: 'Shape, line, hot towel, balm. Thirty minutes you will want to book again.' },
    work: [
      ['1587064712555-6e206484699b', 'Beard & fade'],
      ['1717089256239-dc2ed4d9dfc6', 'Razor line-up'],
      ['1612214070442-3c806a722f0b', 'Full beard shape'],
      ['1584119164246-461d43e9bab3', 'Sculpted beard'],
    ],
  },
  {
    id: 'kagiso', name: 'Kagiso', title: 'High-tops & designs',
    specialties: ['High-tops', 'Parts & designs', 'Sponge twists'],
    days: [1, 2, 3, 4, 5, 6], start: 9, end: 18,
    photo: '1783715209395-33682fcebb19', pos: '50% 20%',
    bio: 'If you want a cut nobody else in the room has, sit in Kagiso\'s chair. High-tops, hard parts and freehand designs, done neat.',
    signature: { name: 'High-top with a hard part', note: 'Flat on top, faded on the sides, a part cut in clean with the trimmer.' },
    work: [
      ['1744636574936-9b3de5c85d0d', 'High-top & part'],
      ['1744636547816-dcb483f60f46', 'High-top fade'],
      ['1567894340315-735d7c361db0', 'Sponge top taper'],
      ['1767392060677-bb61631f538d', 'Curly top'],
    ],
  },
  {
    id: 'sibusiso', name: 'Sibusiso', title: 'Kids, pensioners & classics',
    specialties: ['Kids cuts', 'Pensioner cuts', 'Classic short back & sides'],
    days: [0, 3, 4, 5, 6], start: 8, end: 17,
    photo: '1784651989032-b55410f21e52', pos: '50% 22%',
    bio: 'Patient with first haircuts and gentle with grandpa. Sibusiso is the calmest chair in the shop and the kids ask for him by name.',
    signature: { name: 'The classic gents cut', note: 'Short back and sides, tidy on top, neat neckline. Never out of style.' },
    work: [
      ['1653758265969-b048bb0b328a', 'Short back & sides'],
      ['1512864084360-7c0c4d0a0845', 'Edge-up'],
      ['1759300063434-482e4d65f9bf', 'Fresh and happy'],
      ['1522529599102-193c0d76b5b6', 'Weekend ready'],
    ],
  },
  {
    id: 'hamza', name: 'Hamza', title: 'Scissor cuts, colour & threading',
    specialties: ['Scissor cuts', 'Colour & highlights', 'Threading'],
    days: [0, 1, 2, 4, 5], start: 8, end: 18,
    photo: '1579689680976-3783e5698339', pos: '50% 18%',
    bio: 'Hamza brings the old Moroccan school to the shop: scissor work by hand, colour that blends the grey away and brows tidied with thread.',
    signature: { name: 'Scissor cut & brow thread', note: 'Shaped by hand with scissors and comb, brows finished with thread.' },
    work: [
      ['1730164530106-a052510750df', 'Scissor texture'],
      ['1733995471047-62a3bb52b657', 'Comb & scissor'],
      ['1654155427842-a4a249bf693e', 'Fresh out the chair'],
      ['1621605815971-fbc98d665033', 'The kit'],
    ],
  },
];

export const barberById = id => BARBERS.find(b => b.id === id);
export const serviceById = id => SERVICES.find(s => s.id === id);
