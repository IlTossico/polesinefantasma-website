// Sveltia e Playwright sono installati in una cartella temporanea, non nel progetto.
// Il backend test-repo salva soltanto nell’OPFS del browser: nessun commit o accesso GitHub.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');

const repo = path.resolve(__dirname, '..');
const tools = process.env.PF_CMS_TOOLS || path.join(os.tmpdir(), 'polesinefantasma-browser-tools');
const { chromium } = require(path.join(tools, 'node_modules/playwright'));
const pkg = path.join(tools, 'node_modules/@sveltia/cms');
assert.equal(JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'))).version, '5.1.0');
const build = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'polesinefantasma-cms-check'));
const artifacts = path.join(os.tmpdir(), 'polesinefantasma-cms-tests');
fs.mkdirSync(artifacts, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const walk = dir => fs.readdirSync(path.join(repo, dir), { withFileTypes: true }).flatMap(item =>
  item.isDirectory() ? walk(`${dir}/${item.name}`) : [`${dir}/${item.name}`]);
const files = [...walk('content'), ...walk('assets/images'), ...walk('static/images'), 'data/archivio.json'];
if (fs.existsSync(path.join(repo, 'data/home.json'))) files.push('data/home.json');
const originalArchive = JSON.parse(fs.readFileSync(path.join(repo, 'data/archivio.json'), 'utf8'));
const errors = [];
let seed = false;
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__seed/manifest.json') {
    res.setHeader('content-type', 'application/json');
    return res.end(JSON.stringify({ files }));
  }
  const seeding = url.startsWith('/__seed/');
  const fixture = url.startsWith('/__site/');
  const relative = seeding ? url.slice(8) : fixture ? url.slice(8) : url.slice(1);
  if (seeding && !files.includes(relative)) { res.statusCode = 404; return res.end(); }
  const root = seeding ? repo : fixture ? path.join(artifacts, 'site') : build;
  let file = path.resolve(root, relative || '.');
  if (!file.startsWith(`${root}${path.sep}`) && file !== root) { res.statusCode = 403; return res.end(); }
  if (url.endsWith('/')) file = path.join(file, 'index.html');
  fs.readFile(file, (error, body) => {
    res.statusCode = error ? 404 : 200;
    res.setHeader('content-type', mime[path.extname(file)] || 'application/octet-stream');
    if (error) return res.end('Not found');
    if (seed && url === '/admin/') body = Buffer.from(body.toString().replace('</head>', '<link rel="cms-seed-url" href="/__seed/manifest.json"></head>'));
    if (seed && url === '/admin/config.js') body = Buffer.from(body.toString().replace(/backend: \{[\s\S]*?\n  \},/, "backend: { name: 'test-repo' },"));
    res.end(body);
  });
});

function assertSubset(expected, actual, label = '') {
  if (Array.isArray(expected)) {
    assert.equal(actual.length, expected.length, label);
    expected.forEach((value, i) => assertSubset(value, actual[i], `${label}[${i}]`));
  } else if (expected && typeof expected === 'object') {
    for (const [key, value] of Object.entries(expected)) assertSubset(value, actual[key], `${label}.${key}`);
  } else assert.deepEqual(actual, expected, label);
}

async function readOPFS(page, file) {
  return page.evaluate(async name => {
    let handle = await (await navigator.storage.getDirectory()).getDirectoryHandle('sveltia-cms-test');
    const parts = name.split('/');
    for (const part of parts.slice(0, -1)) handle = await handle.getDirectoryHandle(part);
    return (await (await handle.getFileHandle(parts.at(-1))).getFile()).text();
  }, file);
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const base = `http://127.0.0.1:${server.address().port}/admin/`;
  try {
    const context = await browser.newContext({ locale: 'it-IT', viewport: { width: 1440, height: 1000 } });
    await context.route('https://unpkg.com/**', async route => {
      const url = decodeURIComponent(route.request().url());
      let file;
      if (url.includes('/@sveltia/cms@5.1.0/')) file = path.join(pkg, url.split('/@sveltia/cms@5.1.0/')[1]);
      // Solo controllo disponibilità aggiornamenti: non carica codice da una versione nuova.
      else if (url.endsWith('/@sveltia/cms/package.json')) file = path.join(pkg, 'package.json');
      else if (url.includes('/immutable@5.2.1/')) file = path.join(tools, 'node_modules/immutable', url.split('/immutable@5.2.1/')[1]);
      else if (url.includes('/@sveltia/ui@0.97.0/')) file = path.join(tools, 'node_modules/@sveltia/ui', url.split('/@sveltia/ui@0.97.0/')[1]);
      else if (url.includes('/@shikijs/langs@4.6.0/')) file = path.join(tools, 'node_modules/@shikijs/langs', url.split('/@shikijs/langs@4.6.0/')[1]);
      else if (url.includes('/@shikijs/themes@4.6.0/')) file = path.join(tools, 'node_modules/@shikijs/themes', url.split('/@shikijs/themes@4.6.0/')[1]);
      else { errors.push(`CDN non previsto: ${url}`); return route.abort(); }
      await route.fulfill({ path: file, contentType: mime[path.extname(file)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
    });
    await context.route('https://api.github.com/**', route => { errors.push('Richiesta GitHub imprevista'); return route.abort(); });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    // Login reale configurato, senza tentare OAuth o inviare credenziali.
    await page.goto(base);
    await page.getByRole('button', { name: /Accedi con.*GitHub/ }).waitFor();
    assert.equal(await page.getByText(/configurazione non valida/i).count(), 0);
    assert(await page.evaluate(() => typeof CMS.getFieldType('pf-gallery').control === 'function' && typeof CMS.getFieldType('pf-reference').control === 'function'));
    console.log('PASS avvio admin, italiano, configurazione GitHub e versione fissata');
    const unavailable = await context.newPage();
    await unavailable.route('https://unpkg.com/immutable@5.2.1/**', route => route.abort());
    await unavailable.goto(base);
    await unavailable.getByRole('alert').filter({ hasText: 'Impossibile avviare l’amministrazione' }).waitFor();
    assert.equal(await unavailable.getByRole('button', { name: /Accedi con.*GitHub/ }).count(), 0);
    await unavailable.close();
    console.log('PASS controlli personalizzati registrati prima del login e avvio bloccato se manca il modulo di validazione');
    seed = true;
    await page.reload();
    await page.getByRole('button', { name: 'Avvia Demo', exact: true }).click();
    await page.getByRole('button', { name: 'Inizia', exact: true }).click();
    await page.getByText('Come Nicolo vorrebbe la sua auto', { exact: true }).dblclick();
    await page.waitForFunction(() => [...document.querySelectorAll('input')].some(input => input.value === 'Come Nicolo vorrebbe la sua auto'));
    const titleID = await page.locator('input').evaluateAll(inputs => inputs.find(input => input.value === 'Come Nicolo vorrebbe la sua auto').id);
    await page.locator(`#${titleID}`).fill('Verifica round-trip TOML');
    await page.locator(`#${titleID}`).evaluate(input => {
      for (let node = input.parentElement; node; node = node.parentElement) {
        if (node.scrollHeight > node.clientHeight && getComputedStyle(node).overflowY === 'auto') {
          node.scrollTop = node.scrollHeight;
          break;
        }
      }
    });
    const bodyEditor = page.getByRole('textbox', { name: 'Testo Markdown', exact: true });
    await bodyEditor.scrollIntoViewIfNeeded();
    const originalBody = await bodyEditor.inputValue();
    const editedBody = `${originalBody.trimEnd()}\n\nParagrafo aggiunto nella verifica CMS.`;
    await bodyEditor.fill(editedBody);
    await page.getByRole('button', { name: 'Salva', exact: true }).click();
    await page.waitForURL('**/#/collections/articoli');
    const article = await readOPFS(page, 'content/articoli/test_pages_cms.md');
    assert(article.startsWith('+++'));
    assert(article.includes('Verifica round-trip TOML'));
    assert(article.includes('## Fonti e riferimenti {.article-sources}'));
    assert.equal(article.split('+++').slice(2).join('+++').trim(), editedBody.trim());
    fs.writeFileSync(path.join(artifacts, 'article-roundtrip.md'), article);
    console.log('PASS salvataggio nativo articolo TOML e conservazione Markdown Hugo');

    await page.goto(`${base}#/collections/archivio/entries/catalogo`);
    await page.getByRole('button', { name: 'Espandi', exact: true }).first().click();
    await page.waitForFunction(() => [...document.querySelectorAll('input')].filter(input => input.value === 'ciabatta').length === 2);
    const ids = await page.locator('input').evaluateAll(inputs => inputs.filter(input => input.value === 'ciabatta').map(input => input.id));
    assert.equal(ids.length, 2);
    assert(await page.getByText('Adria — adria', { exact: true }).isVisible());
    await page.locator(`#${ids[0]}`).fill('test1');
    await page.getByRole('button', { name: 'Salva', exact: true }).click();
    await page.getByText(/Archivio non salvato:/).waitFor();
    assert.deepEqual(JSON.parse(await readOPFS(page, 'data/archivio.json')), originalArchive);
    const dismiss = page.getByRole('button', { name: /^(Chiudi|OK)$/ });
    if (await dismiss.count()) await dismiss.first().click();
    await page.locator(`#${ids[0]}`).fill('ciabatta');
    await page.locator(`#${ids[1]}`).fill('Ciabatta verifica CMS');
    await page.getByRole('button', { name: 'Salva', exact: true }).click();
    await page.waitForURL('**/#/collections/archivio');
    const catalog = JSON.parse(await readOPFS(page, 'data/archivio.json'));
    const expected = structuredClone(originalArchive);
    expected.luoghi.find(place => place.id === 'ciabatta').title = 'Ciabatta verifica CMS';
    assertSubset(expected, catalog);
    for (const gallery of catalog.gallerie) assert.deepEqual(gallery.images, originalArchive.gallerie.find(item => item.id === gallery.id).images);
    fs.writeFileSync(path.join(artifacts, 'archive-roundtrip.json'), JSON.stringify(catalog, null, 2));
    console.log('PASS catalogo: selettore territoriale, rifiuto ID duplicati, conservazione dati e metadati preesistenti');

    await page.goto(`${base}#/collections/archivio/entries/catalogo`);
    const galleries = page.locator('[data-key-path="gallerie"]');
    await galleries.scrollIntoViewIfNeeded();
    await galleries.getByRole('button', { name: 'Espandi tutto', exact: true }).click();
    await page.mouse.move(700, 600);
    await page.mouse.wheel(0, 650);
    const photos = page.locator('[data-key-path="gallerie.0.images"]');
    await photos.getByRole('button', { name: 'Aggiungi fotografie (selezione multipla)', exact: true }).click();
    const encoded = await page.evaluate(() => ['#e64141', '#35a162'].map(color => {
      const canvas = document.createElement('canvas');
      canvas.width = 32; canvas.height = 24;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = color; ctx.fillRect(0, 0, 32, 24);
      return canvas.toDataURL('image/webp').split(',')[1];
    }));
    await page.locator('input[type="file"][multiple][accept="image/webp"]').last().setInputFiles(encoded.map((buffer, i) => ({
      name: `cms-prova-${i + 1}.webp`, mimeType: 'image/webp', buffer: Buffer.from(buffer, 'base64'),
    })));
    await page.getByRole('button', { name: 'Inserisci', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-key-path="gallerie.0.images"]')?.querySelectorAll('details').length === 6);
    assert.equal(await photos.locator('details[open]').count(), 0);
    await photos.getByRole('button', { name: 'Sposta in alto la fotografia 6', exact: true }).click();
    await photos.getByRole('button', { name: 'Sposta in basso la fotografia 5', exact: true }).click();
    const details = photos.locator('details').last();
    await details.locator('summary').click();
    await details.getByRole('textbox', { name: 'Testo alternativo', exact: true }).fill('Testo alternativo nuovo');
    await details.getByRole('textbox', { name: 'Didascalia', exact: true }).fill('Didascalia nuova');
    await details.getByRole('textbox', { name: 'Crediti dello scatto', exact: true }).fill('Autore prova');
    await page.getByRole('button', { name: 'Salva', exact: true }).focus();
    await page.screenshot({ path: path.join(artifacts, 'gallery-editor-desktop.png') });
    await page.getByRole('button', { name: 'Salva', exact: true }).click();
    await page.waitForURL('**/#/collections/archivio');
    const withPhotos = JSON.parse(await readOPFS(page, 'data/archivio.json'));
    assert.equal(withPhotos.gallerie[0].images.length, originalArchive.gallerie[0].images.length + 2);
    for (const [i, photo] of withPhotos.gallerie[0].images.slice(-2).entries()) {
      assert(!photo.src.startsWith('blob:'));
      assert.equal(photo.alt, i ? 'Testo alternativo nuovo' : '');
      assert.equal(photo.caption, i ? 'Didascalia nuova' : '');
      assert.equal(photo.credits, i ? 'Autore prova' : '');
      const name = photo.src.replace(/^\//, '');
      const exists = await page.evaluate(async file => {
        let handle = await (await navigator.storage.getDirectory()).getDirectoryHandle('sveltia-cms-test');
        const parts = file.split('/');
        for (const part of parts.slice(0, -1)) handle = await handle.getDirectoryHandle(part);
        return (await (await handle.getFileHandle(parts.at(-1))).getFile()).size;
      }, `assets/${name}`);
      assert(exists > 0);
      fs.writeFileSync(path.join(artifacts, `cms-prova-${i + 1}.webp`), Buffer.from(encoded[i], 'base64'));
    }
    fs.writeFileSync(path.join(artifacts, 'archive-photos.json'), JSON.stringify(withPhotos, null, 2));
    console.log('PASS caricamento multiplo nativo, riordino, dettagli facoltativi modificabili e blob risolti');

    await page.goto(`${base}#/collections/pagine/entries/crediti`);
    await page.locator('[data-key-path="title"] input').fill('Crediti verifica CMS');
    await page.locator('[data-key-path="title"] input').evaluate(input => {
      for (let node = input.parentElement; node; node = node.parentElement) {
        if (node.scrollHeight > node.clientHeight && getComputedStyle(node).overflowY === 'auto') {
          node.scrollTop = node.scrollHeight;
          break;
        }
      }
    });
    const creditsEditor = page.getByRole('textbox', { name: 'Testo Markdown', exact: true });
    await creditsEditor.scrollIntoViewIfNeeded();
    const editedCredits = `${(await creditsEditor.inputValue()).trimEnd()}\n\nParagrafo di verifica CMS.`;
    await creditsEditor.fill(editedCredits);
    await page.getByRole('button', { name: 'Salva', exact: true }).click();
    await page.waitForURL('**/#/collections/pagine');
    const credits = await readOPFS(page, 'content/crediti.md');
    assert(credits.startsWith('+++'));
    assert(credits.includes('{{< crediti-stemmi >}}'));
    assert.equal(credits.split('+++').slice(2).join('+++').trim(), editedCredits.trim());
    fs.writeFileSync(path.join(artifacts, 'credits-roundtrip.md'), credits);

    await page.goto(`${base}#/collections/home/entries/testi`);
    await page.locator('[data-key-path="about.title"] input').fill('Chi sono verifica CMS');
    await page.getByRole('button', { name: 'Salva', exact: true }).click();
    await page.waitForURL('**/#/collections/home');
    const home = JSON.parse(await readOPFS(page, 'data/home.json'));
    const originalHome = JSON.parse(fs.readFileSync(path.join(repo, 'data/home.json'), 'utf8'));
    originalHome.about.title = 'Chi sono verifica CMS';
    assert.deepEqual(home, originalHome);
    fs.writeFileSync(path.join(artifacts, 'home-roundtrip.json'), JSON.stringify(home, null, 2));

    await page.goto(`${base}#/collections/hero/entries/didascalie`);
    await page.waitForFunction(() => [...document.querySelectorAll('input')].some(input => input.value === 'Ex Concessionario M. Fabbris'));
    const captionInputID = await page.locator('input').evaluateAll(inputs => inputs.find(input => input.value === 'Ex Concessionario M. Fabbris').id);
    await page.locator(`#${captionInputID}`).fill('Fabbris verifica CMS');
    await page.getByRole('button', { name: 'Salva', exact: true }).click();
    await page.waitForURL('**/#/collections/hero');
    const captions = JSON.parse(await readOPFS(page, 'assets/images/hero/captions.json'));
    const expectedCaptions = JSON.parse(fs.readFileSync(path.join(repo, 'assets/images/hero/captions.json'), 'utf8'));
    expectedCaptions['images/hero/dji_0973-copia.webp'] = 'Fabbris verifica CMS';
    assert.deepEqual(captions, expectedCaptions);
    console.log('PASS pagine statiche, shortcode, testi Home e dizionario didascalie hero');
    assert.deepEqual(errors, []);
    await page.screenshot({ path: path.join(artifacts, 'admin.png') });
    await context.close();
    if (fs.existsSync(path.join(artifacts, 'site/index.html'))) {
      for (const mobile of [false, true]) {
        const publicContext = await browser.newContext({ viewport: mobile ? { width: 393, height: 852 } : { width: 1440, height: 900 }, isMobile: mobile, hasTouch: mobile });
        const view = await publicContext.newPage();
        const requested = [];
        view.on('request', request => requested.push(request.url()));
        await view.goto(base.replace('/admin/', '/esplora/rovigo/fabbris/fotografie-fabbris/'));
        const originals = await view.locator('[data-gallery-image]').evaluateAll(links => links.map(link => link.href));
        assert(originals.every(url => !requested.includes(url)), 'Originale caricato prima dell’apertura');
        await view.locator('[data-gallery-image]').first().click();
        await view.locator('.pol-lightbox img').evaluate(image => image.decode());
        assert(requested.includes(originals[0]));
        assert(!requested.includes(originals[1]));
        await view.keyboard.press('Escape');
        await view.waitForFunction(() => !document.querySelector('.pol-lightbox img').hasAttribute('src'));
        await view.goto(base.replace('/admin/', '/__site/esplora/rovigo/fabbris/fotografie-fabbris/'));
        const meta = await view.locator('[data-gallery-image]').evaluateAll(links => links.map(link => ({ ...link.dataset })));
        await view.locator('[data-gallery-image]').first().click();
        for (const viewport of mobile ? [{ width: 393, height: 852 }, { width: 852, height: 393 }] : [{ width: 1440, height: 900 }, { width: 900, height: 600 }]) {
          await view.setViewportSize(viewport);
          for (let index = 0; index < meta.length; index++) {
            await view.locator('.pol-lightbox img').evaluate(image => image.decode());
            const data = meta[index];
            assert.equal(await view.locator('.pol-lightbox img').getAttribute('alt'), data.alt);
            assert.equal(await view.locator('.pol-lightbox figcaption').innerText(), [`${index + 1} / ${meta.length}`, data.caption, data.credits, data.galleryCredits].filter(Boolean).join(' — '));
            const bounds = await view.locator('.pol-lightbox').evaluate(dialog => {
              const image = dialog.querySelector('img'), rect = image.getBoundingClientRect(), caption = dialog.querySelector('figcaption').getBoundingClientRect();
              return { width: rect.width, height: rect.height, bottom: caption.bottom, viewport: innerHeight, fit: getComputedStyle(image).objectFit };
            });
            assert(bounds.width > 100 && bounds.height > 100 && bounds.bottom <= bounds.viewport);
            assert.equal(bounds.fit, 'contain');
            await view.locator('[data-next]').click();
          }
        }
        if (mobile) {
          const session = await publicContext.newCDPSession(view);
          const box = await view.locator('.pol-lightbox img').boundingBox();
          const x = box.x + box.width * .7, y = box.y + box.height * .5;
          await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          for (let step = 1; step <= 5; step++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - step * 25, y }] });
          await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          assert((await view.locator('.pol-lightbox figcaption').innerText()).startsWith('2 /'));
        }
        await view.locator('[data-close]').click();
        await view.waitForFunction(() => !document.querySelector('.pol-lightbox img').hasAttribute('src'));
        console.log(`PASS lightbox ${mobile ? 'mobile + swipe' : 'desktop'}: rotazione, metadati separati, contatore e caricamento su richiesta`);
        await publicContext.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; }).finally(() => {
  if (process.env.PF_CMS_KEEP_ARTIFACTS !== '1') fs.rmSync(artifacts, { recursive: true, force: true });
});
