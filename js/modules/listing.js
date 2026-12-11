/* ListingPro business module: local e-commerce listing copy generator.
   Flow: enter product details → pick platform/tone/language → Gemini BYOK generates
   title + bullets + description → preview A/B variants → save locally → export CSV/txt.
   v1 is a pure copy generator (no keyword database, no publishing to marketplaces).
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }.
   Manual and AI limits are soft (localStorage, resettable by clearing storage). */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'listing',
  title: 'Listing',
  order: 70,
  async init(ctx) {
    const api = makeListing(ctx.config, ctx);
    ctx.listing = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makeListing(config, ctx) {
  const cfg = config || {};
  const manualLimit = makeLimit({ prefix: cfg.limitPrefix || 'listingpro_manual_', max: cfg.manualMax || 5 });
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'listingpro_ai_', max: 20 });

  const PLATFORMS = ['Amazon', 'Etsy', 'Shopify website'];
  const TONES = ['Professional', 'Playful', 'Premium', 'Minimal'];
  const LANGUAGES = ['English', 'German', 'French', 'Spanish'];

  const LISTING_PROMPT = 'You are an e-commerce copywriter. Given product details, platform, tone and language, write a listing title, 4-6 benefit bullets and a 60-120 word description. Respond with JSON only: {"title":"...","bullets":["..."],"description":"..."}. Write in the requested language. JSON only.';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function nowIso() { return new Date().toISOString(); }
  function featuresText(features) { return String(features || '').split('\n').map((s) => s.trim()).filter(Boolean); }

  function mockData(input) {
    const feats = featuresText(input.features);
    const name = input.product || 'Your product';
    const lang = input.language || 'English';
    const title = lang === 'English' ? name + ' — ' + (input.audience || 'Everyday') + ' favorite' : name;
    return {
      title,
      bullets: feats.length ? feats.slice(0, 5) : ['Easy to use', 'Built to last', 'Great value', 'Thoughtful design'],
      description: 'Meet ' + name + '. ' + (feats[0] || 'Made for ' + (input.audience || 'everyday use')) + '. ' +
        (lang === 'English' ? 'Designed with ' + (input.tone || 'Professional').toLowerCase() + ' care for ' + (input.audience || 'you') + '.' :
          'Crafted for ' + (input.audience || 'you') + '.')
    };
  }

  async function list() {
    const rows = await ctx.db.getAll('listings');
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function add(rec) {
    if (!ctx.pro.isPro() && !manualLimit.canUse()) {
      return { ok: false, error: 'Manual listing limit reached for this month (up to ' + manualLimit.max + '). Pro removes the limit.' };
    }
    rec = Object.assign({ source: 'manual', createdAt: nowIso(), updatedAt: nowIso() }, rec);
    const id = await ctx.db.add('listings', rec);
    manualLimit.recordUsage();
    return { ok: true, id };
  }

  async function remove(id) { return ctx.db.remove('listings', id); }

  async function generate(input, opts) {
    opts = opts || {};
    if (!ctx.pro.isPro() && !aiLimit.canUse()) {
      return { ok: false, error: 'AI listing limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit.' };
    }
    if (opts.mock) {
      aiLimit.recordUsage();
      return { ok: true, data: mockData(input) };
    }
    const key = (ctx.settings && ctx.settings.getKey()) || '';
    const inputText = LISTING_PROMPT +
      '\n\nProduct: ' + (input.product || '') + '\nFeatures: ' + (input.features || '') +
      '\nAudience: ' + (input.audience || '') + '\nPlatform: ' + (input.platform || 'Amazon') +
      '\nTone: ' + (input.tone || 'Professional') + '\nLanguage: ' + (input.language || 'English');
    const r = await ctx.gemini.extract(inputText, { apiKey: key, provider: 'gemini' });
    if (!r.ok) return r;
    const data = r.data || {};
    if (!data.title || !data.description) return { ok: false, error: 'Generation did not return a valid listing. Try again.' };
    const bullets = Array.isArray(data.bullets) ? data.bullets : [];
    aiLimit.recordUsage();
    return { ok: true, data: { title: data.title, bullets, description: data.description } };
  }

  async function saveGenerated(input, data) {
    const rec = {
      product: input.product || '',
      platform: input.platform || 'Amazon',
      tone: input.tone || 'Professional',
      language: input.language || 'English',
      audience: input.audience || '',
      features: input.features || '',
      title: data.title || '',
      bullets: (data.bullets || []).join('\n'),
      description: data.description || '',
      source: 'ai',
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    const id = await ctx.db.add('listings', rec);
    return { ok: true, id };
  }

  function toText(rec) {
    return 'Product: ' + (rec.product || '') + '\nPlatform: ' + (rec.platform || '') +
      '\nTone: ' + (rec.tone || '') + '\nLanguage: ' + (rec.language || '') +
      '\n\nTitle: ' + (rec.title || '') + '\n\nBullets:\n' + (rec.bullets || '') +
      '\n\nDescription:\n' + (rec.description || '');
  }

  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function render(el) {
    el.innerHTML =
      '<div class="panel narrow">' +
        '<h2>Listing copy studio</h2>' +
        '<div class="row between"><p class="muted small" data-x="limits"></p>' +
        '<button class="ghost" data-x="upgrade">Upgrade to Pro ($24)</button></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Product details</h3>' +
        '<label><span>Product name</span><input data-x="product" placeholder="Insulated Water Bottle" /></label>' +
        '<label><span>Features (one per line)</span><textarea data-x="features" rows="4" placeholder="Keeps drinks cold 24h&#10;Leak-proof lid&#10;BPA-free steel"></textarea></label>' +
        '<div class="grid2">' +
          '<label><span>Target audience</span><input data-x="audience" placeholder="Outdoor commuters" /></label>' +
          '<label><span>Platform</span><select data-x="platform">' +
            PLATFORMS.map((p) => '<option>' + p + '</option>').join('') + '</select></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label><span>Tone</span><select data-x="tone">' +
            TONES.map((t) => '<option>' + t + '</option>').join('') + '</select></label>' +
          '<label><span>Language</span><select data-x="language">' +
            LANGUAGES.map((l) => '<option>' + l + '</option>').join('') + '</select></label>' +
        '</div>' +
        '<div class="row"><button class="primary" data-x="gen">Generate AI listing</button>' +
        '<button class="ghost" data-x="saveManual">Save manual listing</button>' +
        '<label class="inline"><input data-x="mock" type="checkbox" /> Mock (offline test)</label></div>' +
        '<p class="muted small" data-x="status">Enter product details, then Generate. AI uses your own key (Settings). We are not in the middle.</p>' +
      '</div>' +
      '<div class="panel narrow" data-x="previewBox" hidden>' +
        '<div class="row between"><h3 data-x="previewTitle">Preview</h3>' +
        '<div><button class="ghost" data-x="save">Save this variant</button>' +
        '<button class="ghost" data-x="copy">Copy</button>' +
        '<button class="ghost" data-x="exportOne">Export .txt</button></div></div>' +
        '<pre data-x="preview" class="muted small"></pre>' +
      '</div>' +
      '<div class="panel narrow"><h3>Saved listings</h3>' +
        '<div class="row"><button class="ghost" data-x="exportAll">Export all as .txt</button></div>' +
        '<div data-x="list"></div></div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const upgradeBtn = el.querySelector('[data-x="upgrade"]');
    if (upgradeBtn) upgradeBtn.addEventListener('click', () => ctx.pro && ctx.pro.openCheckout());
    let lastGen = null;
    const renderLimits = () => {
      q('limits').textContent = 'Free limits this month — manual: ' + manualLimit.remaining() + '/' + manualLimit.max +
        ' · AI: ' + aiLimit.remaining() + '/' + aiLimit.max + '.';
    };
    const readInput = () => ({
      product: q('product').value.trim(),
      features: q('features').value,
      audience: q('audience').value.trim(),
      platform: q('platform').value,
      tone: q('tone').value,
      language: q('language').value
    });
    const renderList = async () => {
      const rows = await list();
      const box = q('list');
      if (!rows.length) { box.innerHTML = '<p class="empty">No listings yet. Generate or save one above.</p>'; return; }
      box.innerHTML = '<div class="table-wrap"><table class="mini"><thead><tr>' +
        '<th>Product</th><th>Platform</th><th>Tone</th><th>Title</th><th></th></tr></thead><tbody>' +
        rows.map((r) => '<tr><td>' + esc(r.product) + '</td><td>' + esc(r.platform) + '</td><td>' + esc(r.tone) + '</td>' +
          '<td>' + esc(r.title) + '</td>' +
          '<td><button class="btn-inline danger" data-del="' + r.id + '">Delete</button></td></tr>').join('') +
        '</tbody></table></div>';
      box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Delete this listing?')) return;
        await remove(Number(b.dataset.del)); renderList();
      }));
    };
    const showPreview = (title, text) => {
      q('previewBox').hidden = false;
      q('previewTitle').textContent = title;
      q('preview').textContent = text;
    };

    q('gen').addEventListener('click', async () => {
      const input = readInput();
      if (!input.product) { q('status').textContent = 'Enter a product name first.'; return; }
      const mock = q('mock').checked;
      q('status').textContent = mock ? 'Generating (mock)...' : 'Generating…';
      const r = await generate(input, { mock });
      if (!r.ok) { q('status').textContent = r.error; return; }
      lastGen = { input, data: r.data };
      const text = 'Title: ' + r.data.title + '\n\nBullets:\n' + (r.data.bullets || []).map((b) => '- ' + b).join('\n') +
        '\n\nDescription:\n' + r.data.description;
      showPreview('Preview — ' + input.product + ' (' + input.tone + ')', text);
      q('status').textContent = 'Variant ready. Save it, generate an A/B variant, or copy.';
      renderLimits();
    });
    q('save').addEventListener('click', async () => {
      if (!lastGen) return;
      const res = await saveGenerated(lastGen.input, lastGen.data);
      if (!res.ok) { q('status').textContent = res.error; return; }
      q('status').textContent = 'Variant saved.';
      renderList();
    });
    q('saveManual').addEventListener('click', async () => {
      const input = readInput();
      if (!input.product) { q('status').textContent = 'Enter a product name first.'; return; }
      const rec = {
        product: input.product, platform: input.platform, tone: input.tone, language: input.language,
        audience: input.audience, features: input.features, title: q('product').value.trim(),
        bullets: '', description: ''
      };
      const res = await add(rec);
      if (!res.ok) { q('status').textContent = res.error; return; }
      q('status').textContent = 'Manual listing saved.';
      renderLimits(); renderList();
    });
    q('copy').addEventListener('click', () => {
      if (!lastGen) return;
      if (navigator.clipboard) navigator.clipboard.writeText(q('preview').textContent);
      q('status').textContent = 'Copied to clipboard.';
    });
    q('exportOne').addEventListener('click', () => {
      if (!lastGen) return;
      download('listing-draft.txt', q('preview').textContent, 'text/plain');
    });
    q('exportAll').addEventListener('click', async () => {
      const rows = await list();
      if (!rows.length) { q('status').textContent = 'No listings to export.'; return; }
      const txt = rows.map(toText).join('\n\n---\n\n');
      download('listingpro-listings.txt', txt, 'text/plain');
      q('status').textContent = 'Exported ' + rows.length + ' listings.';
    });
    renderLimits();
    renderList();
  }

  return { list, add, remove, generate, saveGenerated, toText, render, PLATFORMS, TONES, LANGUAGES };
}
