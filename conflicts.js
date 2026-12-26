'use strict';

// Pure ingredient science rules, layering ranks, skin cycling templates, and starter presets.
// Zero network dependencies. Safe for both browser runtime and Node unit tests.

const CATEGORIES = [
  { id: 'cleanser',    rank: 1, en: 'Cleanser',         'zh-TW': '清潔／卸妝' },
  { id: 'toner',       rank: 2, en: 'Toner / Mist',     'zh-TW': '化妝水／機能水' },
  { id: 'exfoliant',   rank: 3, en: 'Acid / Exfoliant', 'zh-TW': '去角質／酸類' },
  { id: 'serum',       rank: 4, en: 'Serum / Essence',  'zh-TW': '精華／安瓶' },
  { id: 'spot',        rank: 5, en: 'Eye / Spot',       'zh-TW': '眼周／局部護理' },
  { id: 'moisturizer', rank: 6, en: 'Moisturizer',      'zh-TW': '乳液／凝露／乳霜' },
  { id: 'oil',         rank: 7, en: 'Facial Oil',       'zh-TW': '護膚油／封層' },
  { id: 'sunscreen',   rank: 8, en: 'Sunscreen (SPF)',  'zh-TW': '防曬（僅早間）' }
];

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

const INGREDIENTS = [
  {
    id: 'retinoid', group: 'active', bestTime: 'pm', defaultCat: 'serum', cycleTag: 'retinoid',
    en: 'Retinoids (Retinol / Retinal)', shortEn: 'Retinoid',
    'zh-TW': 'A 醇／維他命 A 衍生物', 'shortZh': 'A 醇',
    noteEn: 'Boosts cell turnover and collagen support. Start 1–2 nights/week, apply on dry skin, and wear daily SPF.',
    noteZh: '促進角質更新與膠原蛋白支持。新手建議每週 1～2 晚起步，乾臉薄擦並務必加強日間防曬。'
  },
  {
    id: 'aha', group: 'exfoliant', bestTime: 'pm', defaultCat: 'exfoliant', cycleTag: 'exfoliate',
    en: 'AHA (Glycolic / Lactic / Mandelic)', shortEn: 'AHA',
    'zh-TW': '果酸（甘醇酸／乳酸／杏仁酸）', 'shortZh': '果酸 AHA',
    noteEn: 'Water-soluble surface exfoliant for texture and dullness. Increases sun sensitivity.',
    noteZh: '水溶性表層代謝酸類，改善粗糙與暗沉；使用期間肌膚對紫外線更敏感，日間需嚴格防曬。'
  },
  {
    id: 'bha', group: 'exfoliant', bestTime: 'pm', defaultCat: 'exfoliant', cycleTag: 'exfoliate',
    en: 'BHA (Salicylic Acid)', shortEn: 'BHA',
    'zh-TW': '水楊酸（BHA）', 'shortZh': '水楊酸 BHA',
    noteEn: 'Oil-soluble exfoliant that clears pores and blackheads. Avoid layering with retinoids on the same night.',
    noteZh: '脂溶性代謝成分，深入毛孔調理粉刺與出油；建議勿與 A 醇同一晚疊擦。'
  },
  {
    id: 'pha', group: 'exfoliant', bestTime: 'both', defaultCat: 'toner', cycleTag: 'exfoliate',
    en: 'PHA (Gluconolactone)', shortEn: 'PHA',
    'zh-TW': '葡萄糖酸／多重酸（PHA）', 'shortZh': '溫和酸 PHA',
    noteEn: 'Larger-molecule gentle exfoliant with humectant properties; gentler than AHA for sensitive skin.',
    noteZh: '大分子溫和酸類並具保濕力，刺激性低於果酸，適合敏弱肌漸進代謝。'
  },
  {
    id: 'azelaic', group: 'acne', bestTime: 'both', defaultCat: 'serum', cycleTag: 'any',
    en: 'Azelaic Acid', shortEn: 'Azelaic Acid',
    'zh-TW': '杜鵑花酸（壬二酸）', 'shortZh': '杜鵑花酸',
    noteEn: 'Targets redness, post-blemish marks, and uneven tone. Generally gentler than strong AHAs.',
    noteZh: '舒緩泛紅、淡化痘印並勻亮膚色；多數膚質可早或晚使用，耐受建立前仍建議分開強酸。'
  },
  {
    id: 'vitc_laa', group: 'brighten', bestTime: 'am', defaultCat: 'serum', cycleTag: 'any',
    en: 'Pure Vitamin C (L-Ascorbic Acid)', shortEn: 'Vit C (L-AA)',
    'zh-TW': '原型維他命 C（左旋 C）', 'shortZh': '左旋維 C',
    noteEn: 'Low-pH antioxidant powerhouse for brightness and UV defense synergy. Best in AM before SPF.',
    noteZh: '低 pH 高效抗氧化劑，早間搭配防曬效果加乘；因偏酸且具活性，建議與 A 醇及強酸錯開。'
  },
  {
    id: 'vitc_deriv', group: 'brighten', bestTime: 'both', defaultCat: 'serum', cycleTag: 'any',
    en: 'Vitamin C Derivatives (SAP / AA2G)', shortEn: 'Vit C Deriv.',
    'zh-TW': '維他命 C 衍生物（溫和型）', 'shortZh': '維 C 衍生物',
    noteEn: 'Neutral-pH, gentler brightening alternatives to pure L-AA. Easy to layer for sensitive skin.',
    noteZh: '接近中性 pH 的溫和亮白型維 C，穩定度高、刺激度低，適合敏感肌日常疊擦。'
  },
  {
    id: 'bpo', group: 'acne', bestTime: 'am', defaultCat: 'spot', cycleTag: 'any',
    en: 'Benzoyl Peroxide (BPO)', shortEn: 'BPO',
    'zh-TW': '過氧化苯甲醯（抗痘點擦）', 'shortZh': 'BPO 抗痘',
    noteEn: 'Strong oxidizing spot treatment for acne. May bleach towels and oxidize retinoids or pure Vitamin C.',
    noteZh: '強氧化型抗痘殺菌成分，易漂白枕套毛巾；會氧化部分 A 醇與左旋維 C，請分時段使用。'
  },
  {
    id: 'niacinamide', group: 'repair', bestTime: 'both', defaultCat: 'serum', cycleTag: 'any',
    en: 'Niacinamide (Vitamin B3)', shortEn: 'Niacinamide',
    'zh-TW': '菸鹼醯胺（維他命 B3）', 'shortZh': '菸鹼醯胺 B3',
    noteEn: 'Versatile barrier-support, oil-balancing, and soothing ingredient. Pairs well with retinoids.',
    noteZh: '控油、提亮與修護屏障的多面手，與 A 醇及杜鵑花酸皆為極佳搭檔。'
  },
  {
    id: 'peptides', group: 'repair', bestTime: 'both', defaultCat: 'serum', cycleTag: 'any',
    en: 'Peptides (Matrixyl / Argireline)', shortEn: 'Peptides',
    'zh-TW': '胜肽（一般修護抗老型）', 'shortZh': '一般胜肽',
    noteEn: 'Firming and soothing signaling peptides. Very low-pH acids may reduce stability over time.',
    noteZh: '幫助緊緻與舒緩的信號型胜肽；搭配極低 pH 強酸時建議稍作間隔或分早晚。'
  },
  {
    id: 'copper_peptide', group: 'repair', bestTime: 'both', defaultCat: 'serum', cycleTag: 'any',
    en: 'Copper Peptides (GHK-Cu)', shortEn: 'Copper Pep.',
    'zh-TW': '藍銅胜肽（GHK-Cu）', 'shortZh': '藍銅胜肽',
    noteEn: 'Supports barrier recovery. Sensitive to strong direct acids and low-pH L-Ascorbic Acid.',
    noteZh: '修護舒緩表現優異，但銅離子易受低 pH 強酸與高濃度左旋維 C 干擾，建議錯開使用。'
  },
  {
    id: 'arbutin_txa', group: 'brighten', bestTime: 'both', defaultCat: 'serum', cycleTag: 'any',
    en: 'Alpha-Arbutin / Tranexamic Acid', shortEn: 'Arbutin / TXA',
    'zh-TW': '熊果苷／傳明酸', 'shortZh': '熊果苷／傳明酸',
    noteEn: 'Gentle tone-evening brighteners that layer smoothly with most routines and SPF.',
    noteZh: '溫和均勻膚色與改善暗沉成分，相容度極高，早晚皆可安心疊擦。'
  },
  {
    id: 'ceramide', group: 'repair', bestTime: 'both', defaultCat: 'moisturizer', cycleTag: 'any',
    en: 'Ceramides', shortEn: 'Ceramides',
    'zh-TW': '神經醯胺', 'shortZh': '神經醯胺',
    noteEn: 'Core skin-identical barrier lipids. Ideal buffer before or after retinoids and acids.',
    noteZh: '強化角質層屏障的核心脂質，是刷酸與擦 A 醇期間必備的溫和緩衝修護。'
  },
  {
    id: 'b5_cica', group: 'repair', bestTime: 'both', defaultCat: 'serum', cycleTag: 'any',
    en: 'Panthenol (B5) / Centella (Cica)', shortEn: 'B5 / Cica',
    'zh-TW': '維他命 B5／積雪草', 'shortZh': 'B5／積雪草',
    noteEn: 'Calms redness and supports hydration recovery on rest nights and sensitive days.',
    noteZh: '舒緩泛紅、安撫乾燥敏感肌，是修復夜與敏感期最安心的打底選擇。'
  },
  {
    id: 'ha', group: 'repair', bestTime: 'both', defaultCat: 'toner', cycleTag: 'any',
    en: 'Hyaluronic Acid / Glycerin', shortEn: 'HA / Glycerin',
    'zh-TW': '玻尿酸／甘油保濕', 'shortZh': '玻尿酸',
    noteEn: 'Humectants that draw hydration into skin. Apply on slightly damp skin and seal with moisturizer.',
    noteZh: '基礎抓水保濕成分，微濕肌塗抹後再以乳液或乳霜鎖水，效果更穩定。'
  },
  {
    id: 'spf', group: 'protection', bestTime: 'am', defaultCat: 'sunscreen', cycleTag: 'any',
    en: 'Broad-Spectrum Sunscreen (SPF)', shortEn: 'SPF',
    'zh-TW': '廣譜防曬（SPF / PA）', 'shortZh': '防曬 SPF',
    noteEn: 'Essential final AM step, especially when using retinoids, AHA, or BHA.',
    noteZh: '早間最後一步關鍵防護；使用 A 醇或酸類期間不可或缺。'
  }
];

const INGREDIENT_MAP = Object.fromEntries(INGREDIENTS.map(i => [i.id, i]));

const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

// Rules map: level = 'avoid' | 'caution' | 'synergy'
const INTERACTIONS = {
  [pairKey('retinoid', 'aha')]: {
    level: 'avoid',
    tip: 'cycle',
    en: 'Over-exfoliation and barrier irritation risk. Use on alternate nights (Skin Cycling).',
    'zh-TW': '雙重強力代謝易導致泛紅脫皮與屏障受損，建議改用「刷酸輪休」隔晚交替使用。'
  },
  [pairKey('retinoid', 'bha')]: {
    level: 'avoid',
    tip: 'cycle',
    en: 'High risk of dryness, peeling, and stinging. Separate onto alternate nights.',
    'zh-TW': '同時使用容易引發乾燥、脫皮與刺痛，建議錯開至不同夜晚（隔晚輪休）。'
  },
  [pairKey('retinoid', 'bpo')]: {
    level: 'avoid',
    tip: 'split',
    en: 'Benzoyl peroxide can oxidize certain retinoids and compound dryness. Keep BPO in AM and retinoid in PM.',
    'zh-TW': '過氧化苯甲醯可能氧化部分 A 醇並放大刺激乾燥，建議 BPO 改早間局部點擦、A 醇留晚間。'
  },
  [pairKey('retinoid', 'vitc_laa')]: {
    level: 'avoid',
    tip: 'split',
    en: 'Low-pH L-Ascorbic Acid stacked with retinoids raises irritation risk. Classic split: Vit C in AM, Retinoid in PM.',
    'zh-TW': '低 pH 左旋維 C 與 A 醇疊擦刺激度較高，最經典做法為「早 C 晚 A」分開早晚。'
  },
  [pairKey('aha', 'bha')]: {
    level: 'avoid',
    tip: 'cycle',
    en: 'Stacking two separate acid products increases over-exfoliation risk. Alternate nights unless formulated together.',
    'zh-TW': '疊擦兩瓶獨立酸類容易過度去角質，非複合配方建議分開不同夜晚使用。'
  },
  [pairKey('aha', 'vitc_laa')]: {
    level: 'avoid',
    tip: 'split',
    en: 'Double low-pH exposure increases stinging and redness. Keep Vit C for AM and AHA for PM.',
    'zh-TW': '兩者皆屬低 pH 活性成分，同擦易刺激敏感，建議維 C 放早間、果酸放晚間。'
  },
  [pairKey('bha', 'vitc_laa')]: {
    level: 'avoid',
    tip: 'split',
    en: 'Stacking low-pH exfoliating acids with pure Vitamin C can irritate and dry the barrier. Split AM / PM.',
    'zh-TW': '低 pH 水楊酸與左旋維 C 疊擦易乾燥刺激，建議早 C 晚酸分時段使用。'
  },
  [pairKey('bpo', 'vitc_laa')]: {
    level: 'avoid',
    tip: 'cycle',
    en: 'Strong oxidizer BPO can degrade pure Vitamin C before it absorbs. Use on separate times or days.',
    'zh-TW': '過氧化苯甲醯具強氧化性，可能降低左旋維 C 活性，請避開同一時段疊擦。'
  },
  [pairKey('copper_peptide', 'vitc_laa')]: {
    level: 'avoid',
    tip: 'split',
    en: 'Low pH can destabilize copper peptides and oxidize Vitamin C. Split into AM and PM routines.',
    'zh-TW': '低 pH 左旋維 C 與銅離子易互相干擾穩定度，建議早晚分開發揮各自最佳效果。'
  },
  [pairKey('copper_peptide', 'aha')]: {
    level: 'avoid',
    tip: 'split',
    en: 'Strong direct acids can reduce copper peptide stability. Apply on separate times or nights.',
    'zh-TW': '強酸性環境易降低藍銅胜肽活性與穩定性，建議早晚或隔晚錯開使用。'
  },
  [pairKey('copper_peptide', 'bha')]: {
    level: 'avoid',
    tip: 'split',
    en: 'Low-pH salicylic acid may interfere with copper peptide stability. Separate into different routines.',
    'zh-TW': '低 pH 水楊酸環境易影響藍銅胜肽表現，建議避開同晚疊擦。'
  },
  [pairKey('retinoid', 'pha')]: {
    level: 'caution',
    tip: 'wait',
    en: 'PHA is milder than AHA, though sensitive skin may still feel tightness. Alternate nights if reactive.',
    'zh-TW': 'PHA 雖較溫和，敏感肌同晚疊擦 A 醇仍可能緊繃；若容易泛紅建議隔晚錯開。'
  },
  [pairKey('retinoid', 'azelaic')]: {
    level: 'caution',
    tip: 'wait',
    en: 'Tolerant skin can pair them, but beginners may experience itching or dryness. Introduce slowly.',
    'zh-TW': '耐受肌可並用，但初期可能出現微癢或乾燥，建議先單獨建立耐受或分開早晚。'
  },
  [pairKey('aha', 'bpo')]: {
    level: 'caution',
    tip: 'split',
    en: 'Combined dryness risk. Consider using BPO as a brief AM spot step and AHA on separate PM nights.',
    'zh-TW': '乾燥脫皮風險增加，建議 BPO 改早間局部點擦，果酸則留在晚間輪休夜。'
  },
  [pairKey('bha', 'bpo')]: {
    level: 'caution',
    tip: 'split',
    en: 'Effective for stubborn acne but can be very drying. Space out and reinforce ceramide moisturizer.',
    'zh-TW': '抗痘力強但乾燥感明顯，建議分時段局部使用並搭配神經醯胺加強保濕。'
  },
  [pairKey('aha', 'azelaic')]: {
    level: 'caution',
    tip: 'wait',
    en: 'Layered exfoliating/acid steps may tingle on sensitive skin. Start slowly or split AM / PM.',
    'zh-TW': '雙重酸類作用對敏感肌較易有刺癢感，建議分早晚或隔晚循序使用。'
  },
  [pairKey('bha', 'azelaic')]: {
    level: 'caution',
    tip: 'wait',
    en: 'Generally manageable for oily skin, but watch for dryness around nose and mouth corners.',
    'zh-TW': '偏油肌多能耐受，但鼻翼與嘴角容易乾燥，建議觀察膚況或分開早晚。'
  },
  [pairKey('aha', 'pha')]: {
    level: 'caution',
    tip: 'wait',
    en: 'Redundant exfoliation. One acid step per routine is usually enough for healthy barrier turnover.',
    'zh-TW': '屬於重複去角質步驟，單次保養保留一種酸類即可降低屏障負擔。'
  },
  [pairKey('bha', 'pha')]: {
    level: 'caution',
    tip: 'wait',
    en: 'Extra exfoliating load. Keep watch for tightness or redness and simplify if needed.',
    'zh-TW': '疊加去角質可能增加緊繃感，若膚況偏乾建議保留其一即可。'
  },
  [pairKey('bpo', 'azelaic')]: {
    level: 'caution',
    tip: 'split',
    en: 'Dryness can stack when applied over the same area. Alternate AM / PM or keep to targeted spots.',
    'zh-TW': '同處疊擦易乾燥脫屑，建議局部點擦或錯開早晚時段。'
  },
  [pairKey('vitc_laa', 'niacinamide')]: {
    level: 'caution',
    tip: 'wait',
    en: 'Modern formulas are generally fine together, though high concentrations at low pH may cause brief flushing in sensitive skin. Wait a few minutes between layers.',
    'zh-TW': '現代配方多半穩定可疊擦，但極少數敏感肌於高濃度低 pH 下可能短暫潮紅；可間隔數分鐘上臉。'
  },
  [pairKey('peptides', 'aha')]: {
    level: 'caution',
    tip: 'split',
    en: 'Very low-pH direct acids may gradually reduce peptide activity. Separate AM / PM if maximizing peptide benefits.',
    'zh-TW': '極低 pH 酸類可能稍微影響部分胜肽穩定度，想發揮完整效能可分早晚使用。'
  },
  [pairKey('peptides', 'bha')]: {
    level: 'caution',
    tip: 'split',
    en: 'Low-pH salicylic acid may weaken peptide stability. Waiting 10–15 minutes or splitting AM / PM helps.',
    'zh-TW': '低 pH 環境可能降低胜肽活性，建議間隔 10～15 分鐘或改為早晚錯開。'
  },
  [pairKey('peptides', 'vitc_laa')]: {
    level: 'caution',
    tip: 'wait',
    en: 'Pure L-AA has a low pH; consider waiting a few minutes or pairing peptides with gentler Vitamin C derivatives.',
    'zh-TW': '左旋維 C 偏低 pH，若在意胜肽穩定度，可間隔數分鐘或改搭溫和型維 C 衍生物。'
  },
  [pairKey('copper_peptide', 'retinoid')]: {
    level: 'caution',
    tip: 'wait',
    en: 'Often better spaced out (morning copper peptide, evening retinoid) to minimize irritation and keep formulas stable.',
    'zh-TW': '建議早間使用藍銅胜肽、晚間使用 A 醇，降低刺激並維持配方穩定。'
  },
  // Synergies
  [pairKey('vitc_laa', 'spf')]: {
    level: 'synergy',
    en: 'Gold-standard morning duo: antioxidant Vitamin C helps boost UV protection alongside broad-spectrum SPF.',
    'zh-TW': '黃金早間搭檔：左旋維 C 抗氧化與防曬相輔相成，日間防護更完整。'
  },
  [pairKey('vitc_deriv', 'spf')]: {
    level: 'synergy',
    en: 'Gentle antioxidant brightening paired with daily UV defense.',
    'zh-TW': '溫和亮白抗氧化搭配日間防曬，幫助穩定明亮膚況。'
  },
  [pairKey('retinoid', 'ceramide')]: {
    level: 'synergy',
    en: 'Ideal buffer partner: ceramides strengthen the barrier and ease dryness during retinoid acclimation.',
    'zh-TW': 'A 醇最佳神隊友：神經醯胺補強屏障，有效減緩建立耐受期的乾燥脫皮。'
  },
  [pairKey('retinoid', 'niacinamide')]: {
    level: 'synergy',
    en: 'Supportive pairing that helps calm redness and improve tolerance to retinoids.',
    'zh-TW': '經典穩膚搭檔：菸鹼醯胺舒緩修護，能提升肌膚對 A 醇的耐受度。'
  },
  [pairKey('retinoid', 'b5_cica')]: {
    level: 'synergy',
    en: 'Soothing hydration helps counteract potential retinoid flakiness.',
    'zh-TW': '溫和舒緩與補水，能降低 A 醇後期的緊繃不適。'
  },
  [pairKey('bha', 'niacinamide')]: {
    level: 'synergy',
    en: 'Balances oil production and calms pores alongside salicylic acid.',
    'zh-TW': '調理油脂與舒緩毛孔，非常適合混合與偏油肌。'
  },
  [pairKey('azelaic', 'niacinamide')]: {
    level: 'synergy',
    en: 'Complementary calm-and-brighten pair for redness and uneven marks.',
    'zh-TW': '溫和舒緩泛紅並勻亮暗沉痘印的互補組合。'
  },
  [pairKey('aha', 'ceramide')]: {
    level: 'synergy',
    en: 'Sealing exfoliated skin with ceramides helps maintain barrier resilience.',
    'zh-TW': '酸類代謝後搭配神經醯胺鎖水，維持屏障健康不緊繃。'
  },
  [pairKey('arbutin_txa', 'niacinamide')]: {
    level: 'synergy',
    en: 'Multi-pathway brightening duo with low irritation risk.',
    'zh-TW': '低刺激的多重亮白組合，穩定改善膚色不均。'
  },
  [pairKey('arbutin_txa', 'spf')]: {
    level: 'synergy',
    en: 'Protects brightening progress by blocking daily UV-triggered pigmentation.',
    'zh-TW': '防曬可守住淡斑亮白成果，避免紫外線再次刺激色素沉澱。'
  },
  [pairKey('b5_cica', 'ha')]: {
    level: 'synergy',
    en: 'Core recovery-night hydration and calming pair.',
    'zh-TW': '修復夜的核心保濕舒緩搭檔，敏弱期也能安心使用。'
  }
};

function getPairInteraction(a, b) {
  if (!a || !b || a === b) return { level: 'same' };
  const rule = INTERACTIONS[pairKey(a, b)];
  if (rule) return rule;
  return {
    level: 'safe',
    en: 'Generally compatible in the same routine. Still layer thin-to-thick and watch your skin comfort.',
    'zh-TW': '一般情況下可安全同擦。仍建議維持由薄至厚上臉，並依自身膚況調整。'
  };
}

const CYCLE_TEMPLATES = {
  classic4: {
    id: 'classic4',
    pattern: ['exfoliate', 'retinoid', 'recovery', 'recovery'],
    en: 'Classic 4-Night Cycle',
    'zh-TW': '經典 4 晚循環',
    descEn: 'Exfoliate → Retinoid → Recovery → Recovery. Balanced starting point for most skin types.',
    descZh: '酸類代謝 → A 醇修護 → 修護保濕 → 修護保濕，最適合多數膚質的黃金平衡。'
  },
  gentle5: {
    id: 'gentle5',
    pattern: ['exfoliate', 'recovery', 'retinoid', 'recovery', 'recovery'],
    en: 'Gentle 5-Night Cycle',
    'zh-TW': '敏感溫和 5 晚循環',
    descEn: 'Adds an extra recovery buffer between acids and retinoids for sensitive or beginner skin.',
    descZh: '酸類與 A 醇之間多插一晚緩衝修護，專為敏感肌或剛入門新手設計。'
  },
  active3: {
    id: 'active3',
    pattern: ['exfoliate', 'retinoid', 'recovery'],
    en: 'Active 3-Night Cycle',
    'zh-TW': '進階 3 晚循環',
    descEn: 'Exfoliate → Retinoid → Recovery. Only for skin already acclimated to both actives.',
    descZh: '酸類代謝 → A 醇修護 → 修護保濕，適合已建立穩定耐受的進階使用者。'
  }
};

const NIGHT_TYPES = {
  exfoliate: {
    id: 'exfoliate',
    en: 'Exfoliation Night',
    'zh-TW': '酸類代謝夜',
    shortEn: 'Acid',
    shortZh: '酸類',
    tipEn: 'Use AHA / BHA / PHA gently after cleansing, then seal with barrier moisturizer. Skip retinoids tonight.',
    tipZh: '潔面後薄擦果酸／水楊酸／溫和酸，再加強保濕鎖水；今晚略過 A 醇。'
  },
  retinoid: {
    id: 'retinoid',
    en: 'Retinoid Night',
    'zh-TW': 'A 醇修護夜',
    shortEn: 'Retinoid',
    shortZh: 'A 醇',
    tipEn: 'Apply retinoid on dry skin and buffer with ceramides or B5. Skip direct acids tonight.',
    tipZh: '臉部乾爽後薄擦 A 醇，搭配神經醯胺或 B5 緩衝；今晚略過強酸。'
  },
  recovery: {
    id: 'recovery',
    en: 'Recovery Night',
    'zh-TW': '修護保濕夜',
    shortEn: 'Recovery',
    shortZh: '修護',
    tipEn: 'Pause exfoliants and retinoids. Focus on hydration, ceramides, B5, and soothing barrier care.',
    tipZh: '暫停酸類與 A 醇，專心做好玻尿酸、神經醯胺、B5／積雪草的屏障修護。'
  },
  free: {
    id: 'free',
    en: 'Custom Night',
    'zh-TW': '自由搭配夜',
    shortEn: 'Custom',
    shortZh: '自由',
    tipEn: 'Follow your active evening steps while watching live conflict checks.',
    tipZh: '依目前晚間清單執行，並參考即時成分衝突提示。'
  }
};

function makePresets() {
  return {
    starter: {
      id: 'starter',
      en: 'Classic C + A (with Demo Conflict)',
      'zh-TW': '經典早 C 晚 A（含衝突示範）',
      descEn: 'Shows AM Vitamin C + SPF and a PM BHA + Retinoid overlap so you can test one-tap fixing immediately.',
      descZh: '內建早間左旋維 C＋防曬，以及晚間「水楊酸＋A 醇」疊擦示範，打開就能體驗一鍵排解衝突。',
      cycleId: 'classic4',
      steps: [
        { id: 's1', name: 'Gentle Gel Cleanser', nameZh: '溫和胺基酸潔面', time: 'both', category: 'cleanser', ingredients: [], enabled: true, note: '' },
        { id: 's2', name: 'Vitamin C 15% Serum', nameZh: '左旋維他命 C 精華', time: 'am', category: 'serum', ingredients: ['vitc_laa'], enabled: true, note: '' },
        { id: 's3', name: 'Hyaluronic Acid Gel', nameZh: '玻尿酸保濕精華', time: 'am', category: 'serum', ingredients: ['ha', 'b5_cica'], enabled: true, note: '' },
        { id: 's4', name: 'Broad-Spectrum SPF 50+', nameZh: '清爽廣譜防曬 SPF 50+', time: 'am', category: 'sunscreen', ingredients: ['spf'], enabled: true, note: '' },
        { id: 's5', name: 'Salicylic Acid 2% BHA', nameZh: '水楊酸 2% 精華液', time: 'pm', category: 'exfoliant', ingredients: ['bha'], enabled: true, note: '' },
        { id: 's6', name: 'Retinol 0.3% Serum', nameZh: 'A 醇 0.3% 修護精華', time: 'pm', category: 'serum', ingredients: ['retinoid'], enabled: true, note: '' },
        { id: 's7', name: 'Ceramide Barrier Cream', nameZh: '神經醯胺修護乳霜', time: 'pm', category: 'moisturizer', ingredients: ['ceramide', 'niacinamide'], enabled: true, note: '' }
      ]
    },
    acne: {
      id: 'acne',
      en: 'Blemish & Pore Care',
      'zh-TW': '粉刺痘痘調理',
      descEn: 'Balanced AM niacinamide + BPO spot care + SPF, paired with alternating PM BHA and repair.',
      descZh: '早間菸鹼醯胺＋局部 BPO 抗痘＋防曬，晚間以水楊酸與屏障修護交替。',
      cycleId: 'gentle5',
      steps: [
        { id: 'a1', name: 'Low-pH Foaming Cleanser', nameZh: '溫和弱酸潔面', time: 'both', category: 'cleanser', ingredients: [], enabled: true, note: '' },
        { id: 'a2', name: 'Niacinamide 5% Serum', nameZh: '菸鹼醯胺 B3 控油精華', time: 'am', category: 'serum', ingredients: ['niacinamide'], enabled: true, note: '' },
        { id: 'a3', name: 'Benzoyl Peroxide 2.5% Spot', nameZh: 'BPO 2.5% 局部抗痘', time: 'am', category: 'spot', ingredients: ['bpo'], enabled: true, note: '' },
        { id: 'a4', name: 'Oil-Free Sunscreen SPF 50', nameZh: '清爽不致粉刺防曬 SPF 50', time: 'am', category: 'sunscreen', ingredients: ['spf'], enabled: true, note: '' },
        { id: 'a5', name: 'Salicylic Acid 2% Liquid', nameZh: '水楊酸 2% 調理液', time: 'pm', category: 'exfoliant', ingredients: ['bha'], enabled: true, note: '' },
        { id: 'a6', name: 'Cica + B5 Soothing Gel', nameZh: '積雪草 B5 舒緩凝露', time: 'pm', category: 'moisturizer', ingredients: ['b5_cica', 'ceramide'], enabled: true, note: '' }
      ]
    },
    gentle: {
      id: 'gentle',
      en: 'Minimal Barrier Repair',
      'zh-TW': '敏感肌精簡修護',
      descEn: 'Ultra-gentle fragrance-free core with zero harsh acids — ideal when your barrier feels irritated.',
      descZh: '零酸類極簡修護配方，適合換季泛紅、術後或剛經歷過度清潔時使用。',
      cycleId: 'gentle5',
      steps: [
        { id: 'g1', name: 'Milky Gentle Cleanser', nameZh: '溫和舒緩潔面乳', time: 'both', category: 'cleanser', ingredients: [], enabled: true, note: '' },
        { id: 'g2', name: 'Hydrating Toner', nameZh: '無香精保濕化妝水', time: 'both', category: 'toner', ingredients: ['ha'], enabled: true, note: '' },
        { id: 'g3', name: 'Panthenol B5 + Cica Serum', nameZh: 'B5 積雪草修護精華', time: 'both', category: 'serum', ingredients: ['b5_cica'], enabled: true, note: '' },
        { id: 'g4', name: 'Ceramide Rich Cream', nameZh: '神經醯胺滋潤霜', time: 'both', category: 'moisturizer', ingredients: ['ceramide'], enabled: true, note: '' },
        { id: 'g5', name: 'Mineral Sunscreen SPF 50', nameZh: '物理溫和防曬 SPF 50', time: 'am', category: 'sunscreen', ingredients: ['spf'], enabled: true, note: '' }
      ]
    },
    blank: {
      id: 'blank',
      en: 'Start Blank',
      'zh-TW': '從空白開始',
      descEn: 'Clear all steps and build your personal AM / PM routine from scratch.',
      descZh: '清空所有步驟，從零建立你的專屬早晚保養流程。',
      cycleId: 'classic4',
      steps: []
    }
  };
}

function stepMatchesNight(step, nightType) {
  if (!step || !step.enabled) return false;
  if (nightType === 'free') return true;
  const ings = step.ingredients || [];
  const hasRetinoid = ings.includes('retinoid');
  const hasExfoliant = ings.includes('aha') || ings.includes('bha') || ings.includes('pha');
  if (nightType === 'exfoliate') return !hasRetinoid;
  if (nightType === 'retinoid') return !hasExfoliant;
  if (nightType === 'recovery') return !hasRetinoid && !hasExfoliant;
  return true;
}

// Analyze active steps in a given slot ('am' | 'pm').
function analyzeRoutine(steps, slot) {
  const active = steps.filter(s => s && s.enabled && (s.time === slot || s.time === 'both'));
  const avoid = [];
  const caution = [];
  const synergy = [];
  const tips = [];
  const flaggedIds = new Set();

  // Cross-step pairwise interactions (different bottles only)
  const seenPairs = new Set();
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const sA = active[i];
      const sB = active[j];
      for (const ingA of (sA.ingredients || [])) {
        for (const ingB of (sB.ingredients || [])) {
          if (ingA === ingB) continue;
          const rule = INTERACTIONS[pairKey(ingA, ingB)];
          if (!rule) continue;
          const dedup = `${sA.id}:${sB.id}:${pairKey(ingA, ingB)}`;
          if (seenPairs.has(dedup)) continue;
          seenPairs.add(dedup);
          const item = {
            level: rule.level,
            tip: rule.tip || '',
            stepA: sA,
            stepB: sB,
            ingA,
            ingB,
            en: rule.en,
            'zh-TW': rule['zh-TW']
          };
          if (rule.level === 'avoid') {
            avoid.push(item);
            flaggedIds.add(sA.id);
            flaggedIds.add(sB.id);
          } else if (rule.level === 'caution') {
            caution.push(item);
          } else if (rule.level === 'synergy') {
            synergy.push(item);
          }
        }
      }
    }
  }

  // Context warnings (sunscreen, AM retinoid, PM sunscreen)
  const allIngs = new Set(active.flatMap(s => s.ingredients || []));
  const hasSPF = allIngs.has('spf') || active.some(s => s.category === 'sunscreen');
  const hasPhotosensitive = allIngs.has('retinoid') || allIngs.has('aha') || allIngs.has('bha');
  if (slot === 'am') {
    for (const s of active) {
      if ((s.ingredients || []).includes('retinoid')) {
        tips.push({
          kind: 'amRetinoid',
          severity: 'caution',
          stepId: s.id,
          en: `"${s.name}" contains retinoid in AM. Retinoids degrade in light and raise UV sensitivity — move to PM.`,
          'zh-TW': `「${s.name}」含 A 醇，放在早間易受光照影響穩定度並增加光敏感，建議移至晚間。`
        });
      }
    }
    if (hasPhotosensitive && !hasSPF) {
      tips.push({
        kind: 'missingSpf',
        severity: 'avoid',
        en: 'You have acids or retinoids in your morning routine without SPF. Add broad-spectrum sunscreen last.',
        'zh-TW': '早間清單含酸類或 A 醇卻未排入防曬 SPF，容易增加光老化與反黑風險，請於最後一步補上防曬。'
      });
    } else if (steps.some(s => s && s.enabled && (s.time === 'pm' || s.time === 'both') &&
        (s.ingredients || []).some(id => id === 'retinoid' || id === 'aha' || id === 'bha')) && !hasSPF) {
      tips.push({
        kind: 'pmActiveNoSpf',
        severity: 'caution',
        en: 'Your PM routine uses retinoids or acids, so daytime SPF is strongly recommended in AM.',
        'zh-TW': '晚間有使用 A 醇或酸類，強烈建議在早間最後一步加上廣譜防曬 SPF。'
      });
    }
  } else if (slot === 'pm') {
    for (const s of active) {
      if (s.category === 'sunscreen' || (s.ingredients || []).includes('spf')) {
        tips.push({
          kind: 'pmSpf',
          severity: 'caution',
          stepId: s.id,
          en: `"${s.name}" is sunscreen in PM. Move it to AM unless you are heading outdoors at sunrise.`,
          'zh-TW': `「${s.name}」為防曬步驟，一般晚間不需使用，可移至早間最後一步。`
        });
      }
    }
  }

  // Layering order check (thin -> thick)
  let orderIssues = 0;
  for (let i = 1; i < active.length; i++) {
    const prevRank = CATEGORY_MAP[active[i - 1].category]?.rank ?? 4;
    const curRank = CATEGORY_MAP[active[i].category]?.rank ?? 4;
    if (curRank < prevRank) orderIssues++;
  }

  return { active, avoid, caution, synergy, tips, orderIssues, flaggedIds };
}

function sortStepsByLayer(steps) {
  return [...steps].sort((a, b) => {
    const rA = CATEGORY_MAP[a.category]?.rank ?? 4;
    const rB = CATEGORY_MAP[b.category]?.rank ?? 4;
    return rA - rB;
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    CATEGORIES, CATEGORY_MAP, INGREDIENTS, INGREDIENT_MAP,
    INTERACTIONS, CYCLE_TEMPLATES, NIGHT_TYPES,
    getPairInteraction, makePresets, stepMatchesNight,
    analyzeRoutine, sortStepsByLayer
  };
}
