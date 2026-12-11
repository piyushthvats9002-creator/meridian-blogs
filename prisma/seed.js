/**
 * Idempotent database seed script for Meridian.
 *
 * All demo articles, metrics, comments, bookmarks, daily facts, and AI usage logs
 * are explicitly flagged `isSample: true` so they can be identified in the UI and
 * removed cleanly from the Admin Dashboard once real editorial content is published.
 */

import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { extractTextFromTiptap } from '../src/lib/preprocess.js';
import { calculateReadingStats } from '../src/lib/reading-time.js';
import { computeTrendingScores } from '../src/lib/trending.js';

const prisma = new PrismaClient();

const CATEGORIES = [
  { slug: 'science', name: 'Science', description: 'Foundational research, biology, earth sciences, and the scientific method.', icon: 'FlaskConical', accentColor: '#0284c7', isSpecialTopic: false, sortOrder: 1 },
  { slug: 'physics', name: 'Physics', description: 'Quantum mechanics, relativity, thermodynamics, and fundamental forces.', icon: 'Atom', accentColor: '#4f46e5', isSpecialTopic: false, sortOrder: 2 },
  { slug: 'chemistry', name: 'Chemistry', description: 'Molecular architecture, materials science, catalysis, and reaction dynamics.', icon: 'TestTube2', accentColor: '#0d9488', isSpecialTopic: false, sortOrder: 3 },
  { slug: 'mathematics', name: 'Mathematics', description: 'Number theory, probability, geometry, and mathematical reasoning.', icon: 'Sigma', accentColor: '#7c3aed', isSpecialTopic: false, sortOrder: 4 },
  { slug: 'technology', name: 'Technology', description: 'Computing systems, semiconductors, open-source software, and engineering.', icon: 'Cpu', accentColor: '#2563eb', isSpecialTopic: false, sortOrder: 5 },
  { slug: 'artificial-intelligence', name: 'Artificial Intelligence', description: 'Machine learning architectures, interpretability, safety, and real-world systems.', icon: 'Sparkles', accentColor: '#9333ea', isSpecialTopic: true, sortOrder: 6 },
  { slug: 'history', name: 'History', description: 'Civilizations, turning points, archival discoveries, and long-run historical patterns.', icon: 'Landmark', accentColor: '#b45309', isSpecialTopic: false, sortOrder: 7 },
  { slug: 'politics', name: 'Politics', description: 'Governance, constitutional institutions, geopolitics, and public policy.', icon: 'Scale', accentColor: '#dc2626', isSpecialTopic: false, sortOrder: 8 },
  { slug: 'economics', name: 'Economics', description: 'Macroeconomics, trade systems, monetary policy, and development.', icon: 'TrendingUp', accentColor: '#059669', isSpecialTopic: false, sortOrder: 9 },
  { slug: 'space-and-astronomy', name: 'Space and Astronomy', description: 'Cosmology, exoplanets, orbital missions, and observational astronomy.', icon: 'Telescope', accentColor: '#1d4ed8', isSpecialTopic: true, sortOrder: 10 },
  { slug: 'environment', name: 'Environment', description: 'Climate systems, biodiversity, renewable grids, and ecological resilience.', icon: 'Leaf', accentColor: '#16a34a', isSpecialTopic: true, sortOrder: 11 },
  { slug: 'education', name: 'Education', description: 'Cognitive pedagogy, learning science, curricula, and research literacy.', icon: 'GraduationCap', accentColor: '#ea580c', isSpecialTopic: false, sortOrder: 12 },
  { slug: 'business', name: 'Business', description: 'Strategy, industrial ecosystems, supply chains, and organizational design.', icon: 'Briefcase', accentColor: '#334155', isSpecialTopic: false, sortOrder: 13 },
  { slug: 'psychology', name: 'Psychology', description: 'Decision science, memory, attention, and behavioral research.', icon: 'Brain', accentColor: '#db2777', isSpecialTopic: false, sortOrder: 14 },
  { slug: 'general-knowledge', name: 'General Knowledge', description: 'Cross-disciplinary explainers, reference guides, and everyday phenomena.', icon: 'Compass', accentColor: '#0891b2', isSpecialTopic: false, sortOrder: 15 },
  { slug: 'philosophy-and-society', name: 'Philosophy and Society', description: 'Epistemology, ethics of emerging technology, and civic discourse.', icon: 'BookOpen', accentColor: '#6d28d9', isSpecialTopic: true, sortOrder: 16 },
];

const TAGS = [
  'cosmology', 'infrared-astronomy', 'jwst', 'quantum-mechanics', 'entanglement',
  'large-language-models', 'interpretability', 'ancient-trade', 'silk-road',
  'inflation', 'central-banking', 'cognitive-bias', 'attention', 'climate-tech',
  'data-analysis', 'semiconductors', 'history-of-science', 'epistemology',
];

const SHOWCASE_JWST_CONTENT = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Roughly 380,000 years after the Big Bang, the universe cooled enough for protons and electrons to combine into neutral hydrogen, releasing the cosmic microwave background. What followed was a vast, starless epoch known as the Cosmic Dark Ages. ',
        },
        {
          type: 'text',
          marks: [{ type: 'underline' }],
          text: 'The James Webb Space Telescope (JWST) was engineered specifically to peer through the cosmic dust and cosmological redshift of those earliest luminous eras.',
        },
      ],
    },
    {
      type: 'calloutBox',
      attrs: {
        variant: 'definition',
        title: 'Cosmological Redshift (z)',
      },
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'As space itself expands over billions of years, light emitted by distant galaxies stretches toward longer, redder wavelengths. Ultraviolet and visible starlight from the first galaxies arrives at Earth shifted deep into the near- and mid-infrared spectrum.',
            },
          ],
        },
      ],
    },
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Why Infrared Optics Change Everything' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Unlike the Hubble Space Telescope, which observes primarily in ultraviolet and optical wavelengths, JWST operates from 0.6 to 28.5 micrometers. ',
        },
        {
          type: 'text',
          marks: [{ type: 'highlight' }],
          text: 'Infrared light penetrates dense molecular clouds where stars and planetary systems are actively born, turning opaque dust pillars into transparent laboratories.',
        },
      ],
    },
    {
      type: 'calloutBox',
      attrs: {
        variant: 'statistics',
        title: 'Observatory Engineering Benchmarks',
      },
      content: [
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Primary mirror diameter: 6.5 meters across 18 gold-coated beryllium hexagonal segments.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Orbit: Sun-Earth Lagrange Point L2, approximately 1.5 million kilometers from Earth.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Operating temperature: Below 50 Kelvin (-223 °C) on the cold side, shielded by a 5-layer Kapton sunshield.' }] }] },
          ],
        },
      ],
    },
    {
      type: 'image',
      attrs: {
        src: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1400&q=80',
        alt: 'Deep-space nebula dust clouds illuminated by young star clusters',
        caption: 'Sample illustration: Deep-field star-forming regions reveal structure across multiple wavelengths.',
      },
    },
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Four Instruments Working in Concert' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'JWST pairs its segmented primary mirror with four complementary scientific instruments inside the Integrated Science Instrument Module (ISIM), balancing wide-field imaging against high-resolution spectroscopy.',
        },
      ],
    },
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Instrument' }] }] },
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Wavelength Range' }] }] },
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Primary Scientific Role' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'NIRCam' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '0.6 – 5.0 μm' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Primary near-infrared imager and wavefront sensor' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'NIRSpec' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '0.6 – 5.0 μm' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Multi-object spectroscopy for up to 100 galaxies simultaneously' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'MIRI' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '4.9 – 28.8 μm' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Actively cooled mid-infrared camera and spectrograph (~7 K)' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'FGS / NIRISS' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '0.6 – 5.0 μm' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Precision pointing plus exoplanet transit spectroscopy' }] }] },
          ],
        },
      ],
    },
    {
      type: 'calloutBox',
      attrs: {
        variant: 'did_you_know',
        title: 'Why the Mirrors Are Coated in Gold',
      },
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'A microscopically thin layer of vapor-deposited gold (~100 nanometers thick, roughly 48 grams total across all 18 segments) reflects roughly 98% of infrared light—far outperforming aluminum or silver in the infrared band.',
            },
          ],
        },
      ],
    },
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Computing Observed Redshifted Wavelengths' }],
    },
    {
      type: 'heading',
      attrs: { level: 3 },
      content: [{ type: 'text', text: 'A Minimal Python Utility for Spectral Lines' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Astronomers confirm galaxy distances by measuring where known atomic emission lines—such as Hydrogen Lyman-alpha (121.6 nm)—appear in NIRSpec spectra:',
        },
      ],
    },
    {
      type: 'codeBlock',
      attrs: { language: 'python' },
      content: [
        {
          type: 'text',
          text: 'def observed_wavelength_microns(rest_wavelength_nm, redshift_z):\n    """Convert a rest-frame spectral line (nm) to observed wavelength (microns)."""\n    observed_nm = rest_wavelength_nm * (1.0 + redshift_z)\n    return round(observed_nm / 1000.0, 4)\n\n# Lyman-alpha at z = 14 shifts from UV (0.1216 um) into NIRCam/NIRSpec (~1.824 um)\nprint(observed_wavelength_microns(121.6, 14.0))',
        },
      ],
    },
    {
      type: 'calloutBox',
      attrs: {
        variant: 'research_finding',
        title: 'Unexpectedly Bright Early Galaxies',
      },
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Spectroscopic confirmations from JWST surveys such as JADES have verified luminous galaxies existing less than 300 million years after the Big Bang (z > 14), prompting astrophysicists to refine models of early star-formation efficiency and dust clearing.',
            },
          ],
        },
      ],
    },
    {
      type: 'calloutBox',
      attrs: {
        variant: 'warning',
        title: 'Reading Headlines Carefully: Photometric vs. Spectroscopic Redshift',
      },
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Initial galaxy distance claims based solely on broad-band color filters (photometric redshifts) are provisional and occasionally turn out to be dusty closer galaxies. Always verify whether a record-breaking distance has been confirmed via spectroscopy.',
            },
          ],
        },
      ],
    },
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Looking Ahead: Exoplanet Atmospheres and Cosmic Dawn' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Beyond deep-field cosmology, JWST routinely dissects starlight filtered through exoplanet atmospheres, identifying water vapor, carbon dioxide, methane, and sulfur dioxide with unprecedented signal-to-noise precision.',
        },
      ],
    },
    {
      type: 'calloutBox',
      attrs: {
        variant: 'key_takeaways',
        title: 'Key Takeaways',
      },
      content: [
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Cosmological expansion shifts early ultraviolet starlight into infrared wavelengths that JWST is built to capture.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Passive sunshield cooling at L2 plus MIRI active cryocooling prevent the telescope’s own heat from blinding its detectors.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Spectroscopic confirmation remains the gold standard for verifying record-distance early galaxies.' }] }] },
          ],
        },
      ],
    },
  ],
};

function makeSimpleDoc(intro, heading, body, factTitle, factBody, takeaway) {
  return {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: intro }] },
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: heading }] },
      { type: 'paragraph', content: [{ type: 'text', text: body }] },
      {
        type: 'calloutBox',
        attrs: { variant: 'highlighted_fact', title: factTitle },
        content: [{ type: 'paragraph', content: [{ type: 'text', text: factBody }] }],
      },
      {
        type: 'calloutBox',
        attrs: { variant: 'key_takeaways', title: 'Key Takeaways' },
        content: [
          {
            type: 'bulletList',
            content: [
              { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: takeaway }] }] },
            ],
          },
        ],
      },
    ],
  };
}

const SAMPLE_ARTICLES = [
  {
    slug: 'how-jwst-decodes-the-early-universe',
    title: 'How the James Webb Space Telescope Decodes the Early Universe',
    subtitle: 'Inside infrared optics, cosmological redshift, and the spectroscopy reshaping our view of Cosmic Dawn.',
    excerpt: 'An engineering and astrophysics walkthrough of how JWST captures stretched light from the earliest confirmed galaxies and analyzes distant exoplanet atmospheres.',
    categorySlug: 'space-and-astronomy',
    tagSlugs: ['cosmology', 'infrared-astronomy', 'jwst', 'history-of-science'],
    coverImageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80',
    coverImageAlt: 'Deep view of Earth and glowing starfields from orbit',
    coverCaption: 'Sample cover photo: Observational astronomy bridges orbital engineering and cosmological physics.',
    contentJson: SHOWCASE_JWST_CONTENT,
    isFeatured: true,
    isEditorsPick: true,
    daysAgo: 1,
    metrics: { views: 4820, uniqueViews: 3910, likesCount: 412, bookmarksCount: 289, commentsCount: 3, engagedReads: 2640 },
    referencesJson: [
      { title: 'NASA — James Webb Space Telescope Mission Overview', url: 'https://science.nasa.gov/mission/webb/', publisher: 'NASA', year: '2025' },
      { title: 'Space Telescope Science Institute — JWST Instruments', url: 'https://www.stsci.edu/jwst/instrumentation', publisher: 'STScI', year: '2025' },
    ],
    glossaryJson: [
      { term: 'Cosmological Redshift', definition: 'Stretching of light wavelengths caused by the metric expansion of space over cosmological distances.' },
      { term: 'Lagrange Point L2', definition: 'A gravitational balance point ~1.5 million km beyond Earth opposite the Sun, allowing stable sunshielding.' },
      { term: 'Spectroscopy', definition: 'Splitting incoming light by wavelength to measure chemical composition, velocity, and exact redshift.' },
    ],
    timelineJson: [
      { year: '1996', title: 'Next Generation Space Telescope Proposal', description: 'An international committee formally proposes an infrared successor to Hubble.' },
      { year: '2021', title: 'Ariane 5 Launch (Dec 25)', description: 'JWST launches from French Guiana with precision trajectory extending fuel life.' },
      { year: '2022', title: 'First Deep Field Released (Jul 11)', description: 'SMACS 0723 demonstrates gravitational lensing and deep infrared sensitivity.' },
      { year: '2024', title: 'Spectroscopic Confirmations Beyond z = 14', description: 'JADES observations verify galaxies forming less than 300 million years post-Big Bang.' },
    ],
  },
  {
    slug: 'mechanistic-interpretability-inside-neural-networks',
    title: 'Inside the Black Box: How Mechanistic Interpretability Maps AI Circuits',
    subtitle: 'Why sparse autoencoders and feature circuits are turning neural networks from opaque predictors into inspectable systems.',
    excerpt: 'Explore how AI researchers reverse-engineer transformer activations into human-interpretable concepts to improve safety and reliability.',
    categorySlug: 'artificial-intelligence',
    tagSlugs: ['large-language-models', 'interpretability', 'data-analysis'],
    coverImageUrl: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1600&q=80',
    coverImageAlt: 'Abstract neural network visualization in cool blue tones',
    coverCaption: 'Sample cover photo: Mapping internal activations helps diagnose model errors before deployment.',
    contentJson: makeSimpleDoc(
      'Modern transformer models store far more concepts than they have individual neurons, packing features in overlapping linear directions—a phenomenon called superposition.',
      'From Polysemantic Neurons to Sparse Features',
      'Rather than reading single neurons that fire for unrelated topics, researchers train sparse autoencoders to decompose hidden activations into cleaner, monosemantic directions that correspond to concrete concepts, syntax patterns, or factual domains.',
      'Why Superposition Happens',
      'In high-dimensional vector spaces, a network can fit exponentially more nearly-orthogonal directions than dimensions, trading a tiny amount of interference for vastly higher representational capacity.',
      'Mechanistic interpretability aims to move AI evaluation from behavioral guesswork toward verifiable internal diagnostics.'
    ),
    isFeatured: true,
    isEditorsPick: true,
    daysAgo: 2,
    metrics: { views: 3650, uniqueViews: 3010, likesCount: 318, bookmarksCount: 245, commentsCount: 1, engagedReads: 2100 },
    referencesJson: [
      { title: 'Transformer Circuits Thread', url: 'https://transformer-circuits.pub/', publisher: 'Anthropic Research', year: '2024' },
    ],
    glossaryJson: [
      { term: 'Superposition', definition: 'Representing more independent features than available neuron dimensions via nearly orthogonal directions.' },
      { term: 'Polysemanticity', definition: 'When a single artificial neuron activates for multiple unrelated human concepts.' },
    ],
    timelineJson: null,
  },
  {
    slug: 'bell-inequalities-and-quantum-nonlocality',
    title: 'Bell Inequalities Explained Without Mysticism: What Entanglement Really Proves',
    subtitle: 'Separating rigorous quantum correlations from pop-science myths about faster-than-light signaling.',
    excerpt: 'A clear first-principles tour of Einstein-Podolsky-Rosen, John Bell’s 1964 theorem, and why local hidden variables cannot reproduce quantum statistics.',
    categorySlug: 'physics',
    tagSlugs: ['quantum-mechanics', 'entanglement', 'history-of-science'],
    coverImageUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1600&q=80',
    coverImageAlt: 'Mathematical and geometric wave interference pattern',
    coverCaption: 'Sample cover photo: Quantum correlations obey strict statistical bounds tested in precision optics labs.',
    contentJson: makeSimpleDoc(
      'Quantum entanglement is frequently misdescribed as instantaneous communication across space. In reality, entanglement obeys the no-signaling theorem while violating classical local-realism bounds.',
      'John Bell’s Testable Inequality',
      'In 1964, physicist John Stewart Bell transformed a philosophical debate between Einstein and Bohr into a concrete statistical inequality. Experiments by Clauser, Aspect, and Zeilinger later confirmed that nature violates Bell’s inequality, ruling out local hidden-variable theories.',
      'No-Communication Guarantee',
      'Even when two entangled photons display perfect correlation across kilometers, each observer sees purely random local outcomes until they compare records via a classical, sub-light-speed channel.',
      'Entanglement reveals non-classical correlations, not faster-than-light messaging, and underpins quantum key distribution.'
    ),
    isFeatured: false,
    isEditorsPick: true,
    daysAgo: 4,
    metrics: { views: 2940, uniqueViews: 2480, likesCount: 274, bookmarksCount: 198, commentsCount: 1, engagedReads: 1750 },
    referencesJson: [
      { title: 'The Nobel Prize in Physics 2022 — Popular Information', url: 'https://www.nobelprize.org/prizes/physics/2022/popular-information/', publisher: 'Nobel Prize Outreach', year: '2022' },
    ],
    glossaryJson: [
      { term: 'Local Realism', definition: 'The classical assumption that physical properties exist prior to measurement and influences cannot travel faster than light.' },
    ],
    timelineJson: null,
  },
  {
    slug: 'maritime-monsoon-networks-indian-ocean-trade',
    title: 'Winds of Commerce: How Monsoon Cycles Built the Ancient Indian Ocean Economy',
    subtitle: 'Long before modern container shipping, predictable seasonal winds connected East Africa, Arabia, India, and Southeast Asia.',
    excerpt: 'Discover how seasonal wind reversals shaped port cities, shipbuilding, navigational astronomy, and cultural exchange across two millennia.',
    categorySlug: 'history',
    tagSlugs: ['ancient-trade', 'silk-road'],
    coverImageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80',
    coverImageAlt: 'Open ocean horizon illuminated by warm sunlight',
    coverCaption: 'Sample cover photo: Predictable seasonal winds turned the Indian Ocean into a reliable maritime highway.',
    contentJson: makeSimpleDoc(
      'While overland caravans along the Silk Road capture popular imagination, maritime routes across the Indian Ocean carried far heavier bulk goods—spices, textiles, ceramics, timber, and metals—at lower transport cost.',
      'The Clockwork of the Southwest and Northeast Monsoons',
      'Sailors timed outbound voyages from Arabian and East African harbors during the southwest summer monsoon and returned smoothly with the northeast winter monsoon, giving rise to cosmopolitan merchant quarters in ports from Muziris and Calicut to Kilwa and Malacca.',
      'Navigational Precision',
      'Indian Ocean navigators used the kamal—a simple wooden rectangle and knotted string—to measure the altitude of Polaris and maintain constant latitude across open water.',
      'Environmental rhythms directly structured pre-modern trade calendars, diplomacy, and urban architecture across littoral Asia and Africa.'
    ),
    isFeatured: false,
    isEditorsPick: false,
    daysAgo: 6,
    metrics: { views: 2110, uniqueViews: 1790, likesCount: 165, bookmarksCount: 132, commentsCount: 0, engagedReads: 1290 },
    referencesJson: [
      { title: 'UNESCO Silk Roads Programme — Maritime Routes', url: 'https://en.unesco.org/silkroad/', publisher: 'UNESCO', year: '2024' },
    ],
    glossaryJson: [
      { term: 'Kamal', definition: 'A celestial navigation instrument using a small card and knotted cord to determine latitude by star altitude.' },
    ],
    timelineJson: [
      { year: '1st Century CE', title: 'Periplus of the Erythraean Sea', description: 'Greek merchant handbook documents monsoon timings and thriving western Indian ports.' },
      { year: '9th–14th Century', title: 'Chola & Guild Maritime Expansion', description: 'South Indian merchant guilds expand trade corridors linking the Bay of Bengal and Southeast Asia.' },
      { year: '15th Century', title: 'Peak Cosmopolitan Entrepôts', description: 'Calicut, Aden, Hormuz, and Malacca operate as interconnected free-trade hubs.' },
    ],
  },
  {
    slug: 'why-central-banks-watch-core-inflation',
    title: 'Headline vs. Core Inflation: Why Policymakers Look Past Volatile Prices',
    subtitle: 'Understanding the monetary transmission mechanism, supply shocks, and why interest rates move slower than grocery bills.',
    excerpt: 'A practical economics breakdown of consumer price indices, sticky services inflation, and the trade-offs central banks face.',
    categorySlug: 'economics',
    tagSlugs: ['inflation', 'central-banking', 'data-analysis'],
    coverImageUrl: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1600&q=80',
    coverImageAlt: 'Clean financial data visualization display',
    coverCaption: 'Sample cover photo: Monetary policy reacts to persistent price trends rather than short-lived commodity swings.',
    contentJson: makeSimpleDoc(
      'Households experience headline inflation directly at the fuel pump and supermarket, yet central banks often emphasize core inflation—which strips out volatile food and energy prices.',
      'Why Strip Out Food and Energy?',
      'Excluding food and energy does not mean policymakers ignore household budgets. Rather, interest rate hikes cannot quickly grow more crops or drill more oil; core indices isolate broad demand-driven pressures that monetary policy can actually influence over a 12-to-18-month lag.',
      'The Expectation Anchor',
      'When businesses and workers expect stable long-run inflation, temporary supply spikes fade without triggering a self-reinforcing wage-price spiral.',
      'Tracking both headline and core inflation together clarifies whether price pressure stems from a temporary shock or entrenched demand.'
    ),
    isFeatured: false,
    isEditorsPick: false,
    daysAgo: 8,
    metrics: { views: 1840, uniqueViews: 1510, likesCount: 142, bookmarksCount: 118, commentsCount: 0, engagedReads: 1020 },
    referencesJson: [
      { title: 'IMF — Inflation: Prices on the Rise', url: 'https://www.imf.org/en/Publications/fandd/issues/Series/Back-to-Basics/Inflation', publisher: 'International Monetary Fund', year: '2024' },
    ],
    glossaryJson: [
      { term: 'Core Inflation', definition: 'Price index change excluding volatile food and energy categories to measure underlying trend inflation.' },
    ],
    timelineJson: null,
  },
  {
    slug: 'cognitive-architecture-of-deep-reading',
    title: 'The Cognitive Architecture of Deep Reading in an Age of Skimming',
    subtitle: 'What neuroscience reveals about working memory, attention residue, and how layout design shapes comprehension.',
    excerpt: 'Examine why line length, whitespace, and structured pauses measurably improve retention during long-form digital reading.',
    categorySlug: 'psychology',
    tagSlugs: ['cognitive-bias', 'attention', 'epistemology'],
    coverImageUrl: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1600&q=80',
    coverImageAlt: 'Open notebook and reading desk in natural light',
    coverCaption: 'Sample cover photo: Calm typography reduces extraneous cognitive load and strengthens comprehension.',
    contentJson: makeSimpleDoc(
      'Reading is not an evolutionary instinct like speech; the brain repurposes visual and language circuits into a fragile network that adapts directly to the medium we read on.',
      'Attention Residue and Visual Hierarchy',
      'Cluttered sidebars, popups, and overly wide text columns force extra eye saccades and micro-interruptions. Keeping line lengths near 60–75 characters and separating conceptual chunks with clear subheadings preserves working memory for critical evaluation.',
      'Retrieval Beats Passive Highlighting',
      'Cognitive psychology consistently finds that pausing to ask a question or summarize a section in your own words yields far higher retention than re-reading passively.',
      'Editorial typography and active questioning tools reinforce each other to support genuine understanding.'
    ),
    isFeatured: false,
    isEditorsPick: true,
    daysAgo: 3,
    metrics: { views: 2560, uniqueViews: 2190, likesCount: 231, bookmarksCount: 204, commentsCount: 1, engagedReads: 1680 },
    referencesJson: [
      { title: 'APA — Cognitive Load and Digital Reading Research', url: 'https://www.apa.org/', publisher: 'American Psychological Association', year: '2024' },
    ],
    glossaryJson: [
      { term: 'Attention Residue', definition: 'Cognitive persistence of a prior task or distraction that degrades performance on the current focus.' },
    ],
    timelineJson: null,
  },
];

async function main() {
  console.log('Seeding Meridian database with clearly labeled sample records...');

  // 1. Seed Categories
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        accentColor: cat.accentColor,
        isSpecialTopic: cat.isSpecialTopic,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
    categoryMap.set(cat.slug, saved);
  }

  // 2. Seed Tags
  const tagMap = new Map();
  for (const slug of TAGS) {
    const name = slug
      .split('-')
      .map((part) => (part === 'jwst' ? 'JWST' : part[0].toUpperCase() + part.slice(1)))
      .join(' ');
    const saved = await prisma.tag.upsert({
      where: { slug },
      update: { name },
      create: { slug, name },
    });
    tagMap.set(slug, saved);
  }

  // 3. Seed Admin & Sample Reader Users
  const adminEmail = process.env.ADMIN_SEED_EMAIL || 'admin@meridian.local';
  const adminName = process.env.ADMIN_SEED_NAME || 'Chief Editor';

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN', name: adminName, emailVerified: true },
    create: {
      email: adminEmail,
      name: adminName,
      role: 'ADMIN',
      emailVerified: true,
      bio: 'Founding editor and sole author of original Meridian essays and analytical reports.',
      isSample: false,
    },
  });

  const sampleReader = await prisma.user.upsert({
    where: { email: 'sample.reader@meridian.local' },
    update: {},
    create: {
      email: 'sample.reader@meridian.local',
      name: 'Sample Reader Account',
      role: 'USER',
      emailVerified: true,
      bio: 'Demo reader account used to illustrate comments, bookmarks, and notification preferences.',
      isSample: true,
    },
  });

  // 4. Seed Sample Articles, Metrics, Comments, Bookmarks
  const now = new Date();
  const createdArticles = [];

  for (const item of SAMPLE_ARTICLES) {
    const category = categoryMap.get(item.categorySlug);
    const contentText = extractTextFromTiptap(item.contentJson);
    const { wordCount, readingTimeMin } = calculateReadingStats(contentText);
    const publishedAt = new Date(now.getTime() - item.daysAgo * 24 * 60 * 60 * 1000);

    const article = await prisma.article.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        subtitle: item.subtitle,
        excerpt: item.excerpt,
        contentJson: item.contentJson,
        contentText,
        coverImageUrl: item.coverImageUrl,
        coverImageAlt: item.coverImageAlt,
        coverCaption: item.coverCaption,
        wordCount,
        readingTimeMin,
        referencesJson: item.referencesJson,
        glossaryJson: item.glossaryJson,
        timelineJson: item.timelineJson,
        isFeatured: item.isFeatured,
        isEditorsPick: item.isEditorsPick,
        isSample: true,
      },
      create: {
        slug: item.slug,
        title: item.title,
        subtitle: item.subtitle,
        excerpt: item.excerpt,
        contentJson: item.contentJson,
        contentText,
        coverImageUrl: item.coverImageUrl,
        coverImageAlt: item.coverImageAlt,
        coverCaption: item.coverCaption,
        status: 'PUBLISHED',
        isFeatured: item.isFeatured,
        isEditorsPick: item.isEditorsPick,
        isSample: true,
        language: 'en',
        wordCount,
        readingTimeMin,
        referencesJson: item.referencesJson,
        glossaryJson: item.glossaryJson,
        timelineJson: item.timelineJson,
        publishedAt,
        authorId: adminUser.id,
        categoryId: category.id,
      },
    });

    createdArticles.push(article);

    for (const tagSlug of item.tagSlugs) {
      const tag = tagMap.get(tagSlug);
      if (tag) {
        await prisma.articleTag.upsert({
          where: { articleId_tagId: { articleId: article.id, tagId: tag.id } },
          update: {},
          create: { articleId: article.id, tagId: tag.id },
        });
      }
    }

    const scores = computeTrendingScores({
      ...item.metrics,
      publishedAt,
      now,
    });

    await prisma.articleMetric.upsert({
      where: { articleId: article.id },
      update: {
        ...item.metrics,
        trendingScoreDaily: scores.dailyScore,
        trendingScoreWeekly: scores.weeklyScore,
        isSample: true,
      },
      create: {
        articleId: article.id,
        ...item.metrics,
        trendingScoreDaily: scores.dailyScore,
        trendingScoreWeekly: scores.weeklyScore,
        isSample: true,
      },
    });
  }

  // 5. Seed Sample Comments (idempotent check)
  const showcaseArticle = createdArticles[0];
  const existingSampleComments = await prisma.comment.count({ where: { isSample: true } });
  if (existingSampleComments === 0 && showcaseArticle) {
    const parentComment = await prisma.comment.create({
      data: {
        articleId: showcaseArticle.id,
        userId: sampleReader.id,
        body: '[Sample Discussion] The distinction between photometric and spectroscopic redshifts is super helpful—especially when reading early galaxy headlines.',
        isSample: true,
      },
    });
    await prisma.comment.create({
      data: {
        articleId: showcaseArticle.id,
        userId: adminUser.id,
        parentId: parentComment.id,
        body: '[Sample Editor Reply] Glad that stood out! Spectroscopy takes much more telescope time, which is why initial photometry always publishes first.',
        isSample: true,
      },
    });
  }

  // 6. Seed Sample Bookmark & Notification Preference
  if (showcaseArticle) {
    await prisma.bookmark.upsert({
      where: { userId_articleId: { userId: sampleReader.id, articleId: showcaseArticle.id } },
      update: {},
      create: {
        userId: sampleReader.id,
        articleId: showcaseArticle.id,
        isSample: true,
      },
    });
  }

  await prisma.notificationPreference.upsert({
    where: { email: sampleReader.email },
    update: {},
    create: {
      userId: sampleReader.id,
      email: sampleReader.email,
      isVerified: true,
      unsubscribeToken: crypto.randomBytes(24).toString('hex'),
      frequency: 'WEEKLY',
      notifyNewPosts: true,
      notifySpecialTopics: true,
      notifyWeeklyTrend: true,
      notifyFeatured: true,
      followedCategories: ['space-and-astronomy', 'artificial-intelligence', 'physics'],
      isSample: true,
    },
  });

  // 7. Seed Daily Interesting Facts
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const spaceCat = categoryMap.get('space-and-astronomy');
  const physicsCat = categoryMap.get('physics');

  if (spaceCat) {
    await prisma.dailyFact.upsert({
      where: { displayDate: todayUtc },
      update: {},
      create: {
        factText: 'Light leaving the Sun takes roughly 8 minutes and 20 seconds to reach Earth, whereas infrared light captured by JWST from the earliest galaxies has traveled over 13.4 billion years.',
        sourceLabel: 'NASA Science',
        sourceUrl: 'https://science.nasa.gov/mission/webb/',
        displayDate: todayUtc,
        categoryId: spaceCat.id,
        isSample: true,
      },
    });
  }

  if (physicsCat) {
    const yesterdayUtc = new Date(todayUtc.getTime() - 24 * 60 * 60 * 1000);
    await prisma.dailyFact.upsert({
      where: { displayDate: yesterdayUtc },
      update: {},
      create: {
        factText: 'GPS satellites must correct for both Special Relativity (slowing satellite clocks by ~7 microseconds/day) and General Relativity (speeding them up by ~45 microseconds/day), yielding a net +38 microsecond daily offset.',
        sourceLabel: 'NIST / Physics Reference',
        sourceUrl: 'https://www.nist.gov/',
        displayDate: yesterdayUtc,
        categoryId: physicsCat.id,
        isSample: true,
      },
    });
  }

  // 8. Seed Sample AI Usage Logs (clearly flagged isSample: true for Admin Analytics preview)
  const existingAiLogs = await prisma.aiUsageLog.count({ where: { isSample: true } });
  if (existingAiLogs === 0) {
    await prisma.aiUsageLog.createMany({
      data: [
        { feature: 'SUMMARIZE', provider: 'gemini', model: 'gemini-2.5-flash', promptTokens: 1450, completionTokens: 320, cached: false, success: true, latencyMs: 1120, isSample: true },
        { feature: 'SUMMARIZE', provider: 'cache', model: 'db-cache', promptTokens: 0, completionTokens: 0, cached: true, success: true, latencyMs: 18, isSample: true },
        { feature: 'ASK_AI', provider: 'gemini', model: 'gemini-2.5-flash', promptTokens: 1620, completionTokens: 290, cached: false, success: true, latencyMs: 1340, isSample: true },
        { feature: 'DEEP_ANALYSIS', provider: 'gemini', model: 'gemini-2.5-flash', promptTokens: 210, completionTokens: 1480, cached: false, success: true, latencyMs: 3180, isSample: true },
      ],
    });
  }

  console.log(
    `Seed complete: ${CATEGORIES.length} categories, ${TAGS.length} tags, ${createdArticles.length} sample articles.`
  );
  console.log(
    `Note: To sign in as Admin (${adminEmail}), register via /sign-up with that email or set password via Better Auth, then verify role='ADMIN' in the users table.`
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
