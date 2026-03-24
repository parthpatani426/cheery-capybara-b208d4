/* =========================================
   🚀 HIGH-PERFORMANCE DOCUMENT ENGINE
   Supports: PDF (large + images), DOCX
   Optimized for: 50–200+ pages
========================================= */

/* ============================
   GLOBAL STATE
============================ */

let pdfDoc = null;
let currentFile = null;
let scale = 1;
let pageCache = new Map();
let observer = null;

/* ============================
   MAIN ENTRY (CALL THIS)
   👉 use this instead of your old viewFile()
============================ */

async function openDocument(file) {
  currentFile = file;
  pageCache.clear();

  const ext = file.name.split('.').pop().toLowerCase();

  if (ext === 'pdf') {
    await openPDF(file);
  } else if (ext === 'docx') {
    await openDOCX(file);
  } else {
    renderFallback(file);
  }
}

/* ============================
   📄 PDF ENGINE (FAST + LAZY)
============================ */

async function openPDF(file) {
  const buffer = await file.arrayBuffer();

  pdfDoc = await pdfjsLib.getDocument({
    data: buffer,
    disableAutoFetch: false,
    disableStream: false
  }).promise;

  renderPDFPages();
}

/* Render placeholders only */
function renderPDFPages() {
  const container = document.getElementById('modalContent');
  container.innerHTML = '';

  for (let i = 1; i <= pdfDoc.numPages; i++) {

    const placeholder = document.createElement('canvas');
    placeholder.dataset.page = i;
    placeholder.style.minHeight = '200px';
    placeholder.style.background = '#f3f4f6';
    placeholder.style.borderRadius = '12px';
    placeholder.style.marginBottom = '1rem';

    container.appendChild(placeholder);

    observePage(placeholder, i);
  }
}

/* Lazy loading using IntersectionObserver */
function observePage(canvas, pageNum) {

  if (!observer) {
    observer = new IntersectionObserver(handleIntersect, {
      rootMargin: '200px'
    });
  }

  canvas.dataset.page = pageNum;
  observer.observe(canvas);
}

/* Handle visible pages */
async function handleIntersect(entries) {

  for (const entry of entries) {

    if (!entry.isIntersecting) continue;

    const canvas = entry.target;
    const pageNum = parseInt(canvas.dataset.page);

    observer.unobserve(canvas);

    /* Use cache if available */
    if (pageCache.has(pageNum)) {
      canvas.replaceWith(pageCache.get(pageNum));
      continue;
    }

    const page = await pdfDoc.getPage(pageNum);

    const viewport = page.getViewport({
      scale: window.devicePixelRatio * scale
    });

    const newCanvas = document.createElement('canvas');
    const ctx = newCanvas.getContext('2d');

    newCanvas.width = viewport.width;
    newCanvas.height = viewport.height;

    await page.render({
      canvasContext: ctx,
      viewport
    }).promise;

    /* Save to cache */
    pageCache.set(pageNum, newCanvas);

    /* Memory control (IMPORTANT) */
    if (pageCache.size > 20) {
      pageCache.clear();
    }

    canvas.replaceWith(newCanvas);

    /* Prefetch next pages (speed boost) */
    if (pageNum + 1 <= pdfDoc.numPages) pdfDoc.getPage(pageNum + 1);
    if (pageNum + 2 <= pdfDoc.numPages) pdfDoc.getPage(pageNum + 2);
  }
}

/* ============================
   📄 DOCX ENGINE (NO FREEZE)
============================ */

async function openDOCX(file) {
  const buffer = await file.arrayBuffer();

  const result = await mammoth.convertToHtml({
    arrayBuffer: buffer
  });

  const container = document.getElementById('modalContent');
  container.innerHTML = '';

  const temp = document.createElement('div');
  temp.innerHTML = result.value;

  const children = Array.from(temp.children);

  let index = 0;

  /* Chunk rendering to avoid freeze */
  function renderChunk() {
    const chunk = children.slice(index, index + 10);

    chunk.forEach(el => container.appendChild(el));

    index += 10;

    if (index < children.length) {
      requestIdleCallback(renderChunk);
    }
  }

  renderChunk();
}

/* ============================
   FALLBACK VIEW (OTHER FILES)
============================ */

function renderFallback(file) {
  const container = document.getElementById('modalContent');

  container.innerHTML = `
    <iframe src="${URL.createObjectURL(file)}"
      style="width:100%;height:100%;border:none;">
    </iframe>
  `;
}

/* ============================
   🔍 ZOOM CONTROLS
============================ */

function zoomIn() {
  scale += 0.2;
  refreshPDF();
}

function zoomOut() {
  scale = Math.max(0.5, scale - 0.2);
  refreshPDF();
}

function refreshPDF() {
  if (!pdfDoc) return;

  pageCache.clear();
  renderPDFPages();
}

/* ============================
   🧠 TEXT EXTRACTION (OPTIONAL)
============================ */

async function extractTextFromPDF(pageNum) {
  if (!pdfDoc) return '';

  const page = await pdfDoc.getPage(pageNum);
  const content = await page.getTextContent();

  return content.items.map(i => i.str).join(' ');
}

/* ============================
   🧹 CLEANUP (IMPORTANT)
============================ */

function cleanupDocument() {
  if (pdfDoc) {
    pdfDoc.destroy();
    pdfDoc = null;
  }

  pageCache.clear();

  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

