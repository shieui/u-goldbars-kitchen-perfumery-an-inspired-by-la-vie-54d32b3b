// Kitchen Perfumery: an inspired-by La Vie Est Belle recipe built only
// from its public notes. Original blend, not the proprietary formula.
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const MAX_CHARS = 800;

// Revision: every ingredient in grams a kitchen scale can weigh (0.5 g
// steps), grouped top / heart / base exactly as the public notes run.
// Sweet gourmand base leads, florals carry the middle, fruit only lifts.
type Layer = { name: string; items: [string, number][] };
const layers: Layer[] = [
  { name: 'Top', items: [['blackcurrant accord', 1.0], ['pear accord', 1.5]] },
  {
    name: 'Heart',
    items: [['iris accord', 2.0], ['jasmine accord', 2.0], ['orange blossom accord', 1.5]],
  },
  {
    name: 'Base',
    items: [
      ['praline accord', 2.5],
      ['vanilla accord', 3.0],
      ['patchouli accord', 1.0],
      ['tonka bean accord', 1.5],
    ],
  },
];
const carrierGrams = 84.0; // perfumer's alcohol; 16 g accords = 16% strength

const accordGrams = layers.flatMap((l) => l.items).reduce((sum, [, g]) => sum + g, 0);
const totalGrams = accordGrams + carrierGrams;

const layerLine = (l: Layer) =>
  `${l.name}: ` + l.items.map(([n, g]) => `${n} ${g.toFixed(1)} g`).join(', ') + '.';

const draft = [
  `Inspired-by La Vie Est Belle (original blend from its public notes), ${totalGrams.toFixed(1)} g bottle:`,
  ...layers.map(layerLine),
  `Carrier: perfumer's alcohol ${carrierGrams.toFixed(1)} g.`,
  'Mix: put a clean glass bottle on a kitchen scale, tare it, and weigh in base, then heart, then top accords, taring between each; pour in the alcohol, cap, shake 30 seconds.',
  'Macerate: rest dark and cool 14 days, shaking gently daily; smell on a paper strip on days 7 and 14.',
  'Patch test: dab one drop on your inner elbow, wait 24 hours, and do not use it if it irritates.',
].join('\n');

function check(text: string): string {
  if (text.length > MAX_CHARS) throw new Error(`recipe over ${MAX_CHARS} chars: ${text.length}`);
  // Every public note must actually be worked, not just claimed.
  const notes = [
    'blackcurrant', 'pear', 'iris', 'jasmine', 'orange blossom',
    'praline', 'vanilla', 'patchouli', 'tonka',
  ];
  for (const note of notes) {
    if (!text.toLowerCase().includes(note)) throw new Error(`missing note: ${note}`);
  }
  // The printed grams must add up to the bottle size a beginner mixes.
  // Ingredient amounts end with a comma or period; the "100.0 g bottle"
  // headline does not, so it stays out of the sum.
  const printed = [...text.matchAll(/(\d+\.\d) g[,.]/g)].map((m) => Number(m[1]));
  const summed = printed.reduce((a, b) => a + b, 0);
  if (Math.abs(summed - totalGrams) > 0.001) {
    throw new Error(`grams sum to ${summed}, expected ${totalGrams}`);
  }
  // Safety note closes the recipe, with nothing after it.
  const lastLine = text.trimEnd().split('\n').at(-1) ?? '';
  if (!lastLine.startsWith('Patch test:')) throw new Error('patch-test note must end the recipe');
  return text;
}

const out = process.env.OUTPUT_PATH ?? '/output/entry.txt';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, check(draft) + '\n', 'utf8');
chmodSync(out, 0o644);
