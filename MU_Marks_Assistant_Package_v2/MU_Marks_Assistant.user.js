// ==UserScript==
// @name         MU Marks Assistant - Dynamic Component Selector
// @namespace    local.mu.marks.assistant
// @version      0.2.5
// @description  Scan the MU marks page, select a dynamically detected class/component, match marks by enrolment number, preview, and save only after confirmation.
// @include      /^https:\/\/academic\.marwadiuniversity\.ac\.in:553\/ExamMarksEntry\.aspx(?:[?#].*)?$/
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  if (!/\/ExamMarksEntry\.aspx$/i.test(location.pathname)) return;
  if (window.__muMarksAssistantLoadedV2) return;
  window.__muMarksAssistantLoadedV2 = true;

  const INPUT_KEY = 'muMarksAssistant.input.v2';
  const CONTEXT_KEY = 'muMarksAssistant.activeExamContext.v2';
  const SELECTED_CONTEXT_KEY = 'muMarksAssistant.selectedExamContext.v2';
  const PENDING_OPEN_KEY = 'muMarksAssistant.pendingOpen.v2';
  const PENDING_SAVE_KEY = 'muMarksAssistant.pendingSave.v2';
  const HOST_ID = 'mu-marks-assistant-host';

  const host = document.createElement('div');
  host.id = HOST_ID;
  document.body.appendChild(host);
  const ui = host.attachShadow({ mode: 'open' });

  ui.innerHTML = `
    <style>
      :host { all: initial; }
      * { box-sizing: border-box; }
      .launcher { position:fixed; right:16px; bottom:16px; z-index:2147483000; width:450px; max-width:calc(100vw - 24px); color:#172033; font:14px/1.45 Arial,sans-serif; }
      .panel { background:#fff; border:1px solid #cbd5e1; border-radius:12px; box-shadow:0 12px 38px rgba(15,23,42,.22); overflow:hidden; }
      .head { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px; background:#12365a; color:#fff; font-weight:700; }
      .head small { display:block; color:#dbeafe; font-size:11px; font-weight:400; }
      button { cursor:pointer; border:0; border-radius:7px; padding:9px 12px; font:600 12px Arial,sans-serif; }
      button:disabled { opacity:.45; cursor:not-allowed; }
      .collapse { background:rgba(255,255,255,.16); color:#fff; padding:5px 9px; }
      .body { padding:13px; max-height:calc(100vh - 100px); overflow:auto; }
      .hint { color:#475569; font-size:12px; margin:0 0 9px; }
      .sectionhead { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:12px 0 7px; }
      .sectionhead strong { font-size:13px; }
      .sectionhead small { display:block; color:#64748b; font-size:10px; font-weight:400; }
      .tiny { background:#e2e8f0; color:#172033; padding:6px 8px; }
      .component-list { max-height:220px; overflow:auto; border:1px solid #dbe3ed; border-radius:8px; background:#f8fafc; }
      .empty { padding:12px; color:#64748b; font-size:12px; }
      .component-option { display:flex; gap:9px; align-items:flex-start; padding:9px 10px; border-bottom:1px solid #e2e8f0; cursor:pointer; background:#fff; }
      .component-option:last-child { border-bottom:0; }
      .component-option:hover { background:#f1f7fc; }
      .component-option input { margin:3px 0 0; flex:0 0 auto; }
      .option-main { min-width:0; flex:1; }
      .option-title { display:block; font-size:12px; font-weight:700; color:#172033; }
      .option-sub { display:block; margin-top:2px; color:#64748b; font-size:10px; overflow-wrap:anywhere; }
      .primary { width:100%; margin-top:9px; background:#1769aa; color:#fff; }
      .secondary { background:#e2e8f0; color:#172033; }
      label.field-label { display:block; font-weight:700; margin:9px 0 5px; font-size:12px; }
      textarea { display:block; width:100%; min-height:112px; resize:vertical; border:1px solid #cbd5e1; border-radius:7px; padding:9px; font:12px/1.45 Consolas,monospace; color:#111827; background:#fff; }
      input[type=file] { min-width:0; max-width:100%; font-size:11px; }
      input[type=number], input[type=text] { border:1px solid #cbd5e1; border-radius:6px; padding:7px; font:12px Arial,sans-serif; color:#111827; background:#fff; }
      .row { display:flex; align-items:center; gap:8px; margin-top:8px; }
      .row .grow { flex:1; min-width:0; }
      .maxline { display:flex; align-items:center; gap:8px; }
      .maxline input { width:90px; }
      .muted { color:#64748b; font-size:10px; }
      .status { margin-top:10px; padding:8px 9px; border-radius:7px; background:#f1f5f9; color:#334155; font-size:11px; white-space:pre-wrap; overflow-wrap:anywhere; }
      .status.good { background:#ecfdf5; color:#065f46; }
      .status.warn { background:#fffbeb; color:#92400e; }
      .status.bad { background:#fef2f2; color:#991b1b; }
      .foot { margin-top:8px; color:#64748b; font-size:10px; }
      .creator-credit { margin-top:12px; padding-top:9px; border-top:1px solid #e2e8f0; color:#64748b; text-align:center; font-size:10px; letter-spacing:.15px; }
      .creator-credit strong { color:#334155; font-weight:700; }
      .divider { height:1px; background:#e2e8f0; margin:13px 0; }
      .modal { position:fixed; inset:0; z-index:2147483001; display:flex; align-items:center; justify-content:center; padding:14px; background:rgba(15,23,42,.62); color:#172033; font:14px/1.45 Arial,sans-serif; }
      .modal[hidden] { display:none; }
      .card { width:min(920px,calc(100vw - 24px)); max-height:calc(100vh - 26px); display:flex; flex-direction:column; background:#fff; border-radius:12px; box-shadow:0 18px 60px rgba(0,0,0,.3); overflow:hidden; }
      .modalhead { display:flex; justify-content:space-between; align-items:center; padding:13px 16px; background:#12365a; color:#fff; font-weight:700; }
      .modalbody { padding:14px 16px; overflow:auto; }
      .summary { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px; }
      .metric { padding:8px 11px; background:#f1f5f9; border-radius:8px; min-width:105px; }
      .metric b { display:block; font-size:19px; }
      .metric span { display:block; color:#64748b; font-size:10px; }
      .context { font-size:11px; color:#475569; margin-bottom:10px; }
      .tablewrap { overflow:auto; border:1px solid #e2e8f0; border-radius:8px; }
      table { width:100%; border-collapse:collapse; font-size:11px; }
      th,td { padding:8px; border-bottom:1px solid #e2e8f0; text-align:left; white-space:nowrap; }
      th { position:sticky; top:0; background:#f8fafc; z-index:1; }
      td input { width:90px; }
      .alert { padding:9px 10px; border-radius:7px; margin:9px 0; font-size:11px; white-space:pre-wrap; }
      .alert.warn { background:#fffbeb; color:#92400e; }
      .alert.bad { background:#fef2f2; color:#991b1b; }
      .overwrite { display:flex; gap:8px; align-items:flex-start; margin:12px 0; font-size:11px; color:#334155; }
      .actions { display:flex; justify-content:flex-end; gap:8px; padding:12px 16px; border-top:1px solid #e2e8f0; }
      .save { background:#15803d; color:#fff; }
      @media(max-width:520px) { .launcher { right:7px; bottom:7px; width:calc(100vw - 14px); } .modal { padding:5px; } .card { width:100%; max-height:calc(100vh - 10px); } }
    </style>
    <div class="launcher">
      <section class="panel">
        <div class="head">
          <div>MU Marks Assistant<small>Dynamic class/component detection | Created by Niraj Bhagchandani</small></div>
          <button class="collapse" id="collapse" type="button">_</button>
        </div>
        <div class="body" id="mainBody">
          <p class="hint">The assistant scans the current page and lists every detected class/exam component. Select exactly one component before preparing marks.</p>
          <div class="sectionhead">
            <div><strong>1. Detected class &amp; components</strong><small id="componentCount">Scanning page...</small></div>
            <button class="tiny" id="rescan" type="button">Rescan page</button>
          </div>
          <div class="component-list" id="componentList"><div class="empty">Scanning the page for examination rows...</div></div>
          <button class="primary" id="openSelected" type="button" disabled>Open selected component / Get Student</button>
          <div class="divider"></div>
          <strong style="font-size:13px">2. Provide marks for the selected component</strong>
          <p class="hint" style="margin-top:5px">Keep the CSV format unchanged: Enrollment No,Marks. You can also paste the same two columns from Excel.</p>
          <label class="field-label" for="marksData">Enrolment No. and Marks</label>
          <textarea id="marksData" spellcheck="false" placeholder="Enrollment No,Marks&#10;ENR001,18&#10;ENR002,21&#10;ENR003,ABSENT"></textarea>
          <div class="row">
            <div class="grow"><input id="csvFile" type="file" accept=".csv,.txt,text/csv,text/plain"></div>
            <button class="secondary" id="clear" type="button">Clear</button>
          </div>
          <label class="field-label" for="maxMarks">Maximum marks for this component</label>
          <div class="maxline"><input id="maxMarks" type="number" min="1" step="1" placeholder="e.g. 25"><span class="muted" id="contextInfo">Read from selected component when available</span></div>
          <button class="primary" id="preview" type="button">Preview &amp; Match Students</button>
          <div class="status" id="status" role="status">Ready. Select a class/component above, then open it to load its student list.</div>
          <div class="foot">CSV format is unchanged. Input stays in this browser tab. The script does not handle your portal login or password.</div>
          <div class="row"><button class="secondary" id="diagnostics" type="button">Copy form diagnostics</button></div>
          <div class="creator-credit">Created by <strong>Niraj Bhagchandani</strong></div>
        </div>
      </section>
    </div>
    <div class="modal" id="review" hidden>
      <section class="card" role="dialog" aria-modal="true" aria-labelledby="reviewTitle">
        <div class="modalhead"><span id="reviewTitle">Review marks before saving</span><button class="collapse" id="closeReview" type="button">Close</button></div>
        <div class="modalbody">
          <div class="summary" id="summary"></div>
          <div class="context" id="examContext"></div>
          <div id="alerts"></div>
          <div class="tablewrap">
            <table>
              <thead><tr><th>Enrolment No.</th><th>Current marks</th><th>Proposed marks</th><th>Result</th></tr></thead>
              <tbody id="reviewRows"></tbody>
            </table>
          </div>
          <label class="overwrite"><input id="overwrite" type="checkbox"> Allow overwriting marks that are already entered with a different value.</label>
          <div class="muted">Students in the selected portal component without matching input records will be left unchanged. Input records belonging to other classes/components will be ignored and reported. The original portal Save All button is used only after confirmation.</div>
        </div>
        <div class="actions"><button class="secondary" id="cancelReview" type="button">Cancel</button><button class="save" id="confirmSave" type="button">Confirm, Fill &amp; Save All</button></div>
      </section>
    </div>
  `;

  const $ = (selector) => ui.querySelector(selector);
  const inputArea = $('#marksData');
  const statusBox = $('#status');
  const maxInput = $('#maxMarks');
  let currentPlan = null;
  let detectedOptions = [];
  let selectedOption = null;
  let scanTimer = null;
  let autoPreviewTimer = null;

  function setStatus(message, type) {
    statusBox.textContent = message;
    statusBox.className = 'status' + (type ? ' ' + type : '');
  }

  function safeSessionGet(key) { try { return sessionStorage.getItem(key); } catch (_) { return null; } }
  function safeSessionSet(key, value) { try { sessionStorage.setItem(key, value); } catch (_) { /* storage may be disabled */ } }
  function safeSessionRemove(key) { try { sessionStorage.removeItem(key); } catch (_) { /* ignore */ } }

  function isVisible(element) {
    if (!element || !element.isConnected) return false;
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
  }

  function normId(value) {
    return String(value == null ? '' : value).replace(/^\uFEFF/, '').trim().replace(/\s+/g, '').toUpperCase();
  }

  function readRowValue(row, suffix) {
    if (!row) return '';
    const element = row.querySelector('[id$="' + suffix + '"]');
    if (!element) return '';
    if (element.value !== undefined && element.value !== '') return String(element.value).trim();
    return String(element.textContent || '').trim();
  }

  function makeContext(button) {
    const row = button && button.closest('tr');
    if (!row) return null;
    const context = {
      academicYear: readRowValue(row, 'lblAcademicYear'),
      stream: readRowValue(row, 'lblStreamShortName'),
      university: readRowValue(row, 'lblUniversity'),
      semester: readRowValue(row, 'HFSemesterID') || readRowValue(row, 'lblSemesterID'),
      className: readRowValue(row, 'lblClassID'),
      subject: readRowValue(row, 'lblSubjectShortName'),
      subjectCode: readRowValue(row, 'lblGTUSubjectCode'),
      examType: readRowValue(row, 'lblExamType'),
      part: readRowValue(row, 'lblPartName'),
      date: readRowValue(row, 'lblDateOfExamDisp'),
      streamId: readRowValue(row, 'HFStreamID'),
      semesterId: readRowValue(row, 'HFSemesterID'),
      examTypeId: readRowValue(row, 'HFExamTypeId'),
      subjectId: readRowValue(row, 'HFSubjectID'),
      partId: readRowValue(row, 'HFPart'),
      maxMarks: readRowValue(row, 'HFTotMarks'),
      minMarks: readRowValue(row, 'HFMinMarks'),
      buttonId: button.id || '',
      rowId: row.id || ''
    };
    context.signature = [context.academicYear, context.streamId, context.semesterId, context.examTypeId, context.subjectId, context.partId, context.className, context.subjectCode, context.date].join('|');
    return context;
  }

  function formatComponent(context) {
    const className = context.className || 'Class not labelled';
    const component = context.examType || 'Exam component not labelled';
    const subject = [context.subject, context.subjectCode ? '(' + context.subjectCode + ')' : ''].filter(Boolean).join(' ');
    return { title: className + ' | ' + component, subtitle: [subject, context.semester ? 'Semester ' + context.semester : '', context.part, context.date ? 'Date ' + context.date : '', context.maxMarks ? 'Max ' + context.maxMarks : ''].filter(Boolean).join(' · ') };
  }

  function getStoredContext() {
    try { return JSON.parse(safeSessionGet(CONTEXT_KEY) || '{}'); } catch (_) { return {}; }
  }

  function getSelectedContext() {
    try { return JSON.parse(safeSessionGet(SELECTED_CONTEXT_KEY) || safeSessionGet(CONTEXT_KEY) || '{}'); } catch (_) { return getStoredContext(); }
  }

  function scanComponents() {
    const buttons = Array.from(document.querySelectorAll('input[id*="btnViewStudent"],button[id*="btnViewStudent"]'));
    const options = [];
    const seen = new Set();
    buttons.forEach((button) => {
      if (!isVisible(button)) return;
      const context = makeContext(button);
      if (!context || !context.examTypeId || !context.subjectId) return;
      const key = context.signature;
      if (seen.has(key)) return;
      seen.add(key);
      options.push({ button, context });
    });
    detectedOptions = options;
    renderComponentOptions();
    return options;
  }

  function renderComponentOptions() {
    const list = $('#componentList');
    list.replaceChildren();
    $('#componentCount').textContent = detectedOptions.length + ' component option(s) detected from this page';

    if (!detectedOptions.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'No examination component rows were detected. Make sure you are on MU Exam Marks Entry and the subject list has loaded, then click Rescan page.';
      list.appendChild(empty);
      selectedOption = null;
      $('#openSelected').disabled = true;
      return;
    }

    const stored = getSelectedContext();
    let restored = false;
    detectedOptions.forEach((option, index) => {
      const label = document.createElement('label');
      label.className = 'component-option';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'muMarksComponent';
      radio.value = String(index);
      const textWrap = document.createElement('span');
      textWrap.className = 'option-main';
      const title = document.createElement('span');
      title.className = 'option-title';
      const subtitle = document.createElement('span');
      subtitle.className = 'option-sub';
      const formatted = formatComponent(option.context);
      title.textContent = formatted.title;
      subtitle.textContent = formatted.subtitle;
      textWrap.append(title, subtitle);
      label.append(radio, textWrap);
      list.appendChild(label);

      if (stored.signature && stored.signature === option.context.signature) {
        radio.checked = true;
        selectedOption = option;
        restored = true;
        updateSelectedContext(option.context);
      }
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        selectedOption = option;
        safeSessionSet(SELECTED_CONTEXT_KEY, JSON.stringify(option.context));
        updateSelectedContext(option.context);
        setStatus('Selected: ' + formatted.title + '. Upload/paste marks, then click Open selected component if its student list is not already open.', 'good');
        $('#openSelected').disabled = false;
      });
    });

    if (!restored) {
      selectedOption = null;
      $('#openSelected').disabled = true;
      $('#contextInfo').textContent = 'Choose a radio option above';
    } else {
      $('#openSelected').disabled = false;
    }
  }

  function updateSelectedContext(context) {
    if (context.maxMarks && /^\d+$/.test(String(context.maxMarks))) maxInput.value = context.maxMarks;
    $('#contextInfo').textContent = [context.className, context.examType].filter(Boolean).join(' / ') || 'Selected component';
  }

  $('#rescan').addEventListener('click', () => {
    scanComponents();
    setStatus('Page scan completed. Select the exact class and component from the radio list.', detectedOptions.length ? 'good' : 'warn');
  });

  $('#openSelected').addEventListener('click', () => {
    if (!selectedOption || !selectedOption.button || !selectedOption.button.isConnected) {
      scanComponents();
      setStatus('Select a detected component first. If the list is outdated, click Rescan page.', 'bad');
      return;
    }
    if (!inputArea.value.trim()) {
      setStatus('Paste or upload your CSV marks before opening the selected component.', 'warn');
      return;
    }
    safeSessionSet(INPUT_KEY, inputArea.value);
    const currentPopup = getMarksContainer();
    if (currentPopup && isVisible(currentPopup)) {
      setStatus('A marks/student popup is already open. Close that popup using the university portal close control first, then select and open the next class/component. This prevents mixing two component rosters.', 'warn');
      return;
    }
    safeSessionSet(CONTEXT_KEY, JSON.stringify(selectedOption.context));
    safeSessionSet(SELECTED_CONTEXT_KEY, JSON.stringify(selectedOption.context));
    safeSessionSet(PENDING_OPEN_KEY, JSON.stringify({ signature: selectedOption.context.signature, requestedAt: new Date().toISOString() }));
    setStatus('Opening ' + formatComponent(selectedOption.context).title + ' through the portal Get Student control. The page may refresh or update its student popup.', 'good');
    selectedOption.button.click();
  });

  // Capture manually clicked Get Student buttons too, so the assistant follows the actual selected portal component.
  document.addEventListener('click', function (event) {
    const button = event.target && event.target.closest ? event.target.closest('input[id*="btnViewStudent"],button[id*="btnViewStudent"]') : null;
    if (!button) return;
    const context = makeContext(button);
    if (!context) return;
    safeSessionSet(CONTEXT_KEY, JSON.stringify(context));
    safeSessionSet(SELECTED_CONTEXT_KEY, JSON.stringify(context));
    safeSessionSet(PENDING_OPEN_KEY, JSON.stringify({ signature: context.signature, requestedAt: new Date().toISOString() }));
    updateSelectedContext(context);
  }, true);

  function parseDelimited(text, delimiter) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') {
        if (quoted && text[i + 1] === '"') { field += '"'; i++; }
        else { quoted = !quoted; }
      } else if (ch === delimiter && !quoted) {
        row.push(field); field = '';
      } else if ((ch === '\n' || ch === '\r') && !quoted) {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some((cell) => String(cell).trim() !== '')) rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    row.push(field);
    if (row.some((cell) => String(cell).trim() !== '')) rows.push(row);
    return rows;
  }

  function parseMark(value) {
    const raw = String(value == null ? '' : value).trim();
    if (/^(ABSENT|AB|A)$/i.test(raw) || raw === '-1') return { ok: true, value: -1, label: 'ABSENT' };
    if (!/^\d+$/.test(raw)) return { ok: false, error: 'Marks must be a whole number or ABSENT.' };
    const number = Number(raw);
    if (!Number.isSafeInteger(number)) return { ok: false, error: 'Marks value is not a valid integer.' };
    return { ok: true, value: number, label: String(number) };
  }

  function parseInput(raw) {
    const cleaned = String(raw || '').replace(/^\uFEFF/, '').trim();
    if (!cleaned) return { records: [], errors: ['Paste marks or upload a CSV file first.'] };
    let delimiter = '\t';
    if (!cleaned.includes('\t')) delimiter = cleaned.includes(',') ? ',' : (cleaned.includes(';') ? ';' : null);
    let rows;
    if (delimiter) {
      rows = parseDelimited(cleaned, delimiter);
    } else {
      rows = cleaned.split(/\r?\n/).filter(Boolean).map((line) => {
        const match = line.trim().match(/^(\S+)\s+(.+)$/);
        return match ? [match[1], match[2]] : [line.trim()];
      });
    }

    const errors = [];
    const records = [];
    const seen = new Set();
    rows.forEach((row, index) => {
      if (index === 0 && row.length >= 2 && /enrol|enroll|roll|registration|student\s*(id|no|number)/i.test(row[0]) && /mark|score/i.test(row[1])) return;
      if (row.length < 2) { errors.push('Line ' + (index + 1) + ': expected two columns (Enrolment No. and Marks).'); return; }
      const enrolment = normId(row[0]);
      const mark = parseMark(row[1]);
      if (!enrolment) { errors.push('Line ' + (index + 1) + ': enrolment number is blank.'); return; }
      if (!mark.ok) { errors.push('Line ' + (index + 1) + ' (' + enrolment + '): ' + mark.error); return; }
      if (seen.has(enrolment)) { errors.push('Duplicate enrolment number in input: ' + enrolment + '. Keep only one row for this student.'); return; }
      seen.add(enrolment);
      records.push({ enrolment, mark: mark.value, proposed: mark.value, inputLine: index + 1 });
    });
    if (!records.length && !errors.length) errors.push('No valid student records were found.');
    return { records, errors };
  }

  let savedInput = safeSessionGet(INPUT_KEY);
  if (savedInput) inputArea.value = savedInput;
  inputArea.addEventListener('input', () => {
    safeSessionSet(INPUT_KEY, inputArea.value);
    scheduleAutoPreview();
  });

  $('#csvFile').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      inputArea.value = await file.text();
      safeSessionSet(INPUT_KEY, inputArea.value);
      setStatus('Loaded ' + file.name + '. The CSV format remains Enrollment No,Marks. Click Preview & Match Students when the selected component student list is open.', 'good');
      scheduleAutoPreview();
    } catch (error) { setStatus('Could not read this file: ' + error.message, 'bad'); }
  });

  $('#clear').addEventListener('click', () => {
    inputArea.value = '';
    $('#csvFile').value = '';
    safeSessionRemove(INPUT_KEY);
    safeSessionRemove(PENDING_OPEN_KEY);
    setStatus('Marks input cleared from this browser tab.', 'good');
  });

  $('#collapse').addEventListener('click', () => {
    const body = $('#mainBody');
    body.hidden = !body.hidden;
    $('#collapse').textContent = body.hidden ? '+' : '_';
  });

  function getMarksContainer() {
    const exact = document.getElementById('ctl00_ContentPlaceHolder1_divPopUpMarks');
    if (exact) return exact;
    const candidates = Array.from(document.querySelectorAll('.PopUp'));
    return candidates.find((element) => /Save All/i.test(element.textContent || '')) || null;
  }

  function directCells(row) { return Array.from(row.children).filter((child) => /^(TD|TH)$/i.test(child.tagName)); }

  function cellMatchesId(cell, target) {
    const value = normId(cell.textContent);
    if (value === target) return true;
    const tokens = value.match(/[A-Z0-9][A-Z0-9._/-]{3,}/g) || [];
    return tokens.some((token) => normId(token) === target);
  }

  function markFieldForRow(row) {
    const fields = Array.from(row.querySelectorAll('input,textarea')).filter((field) => {
      const type = String(field.type || '').toLowerCase();
      if (['hidden','checkbox','radio','button','submit','reset','file','image','password'].includes(type)) return false;
      if (field.disabled || field.readOnly) return false;
      return isVisible(field);
    });
    const preferred = fields.filter((field) => /mark|score|obtain|obtained/i.test((field.id || '') + ' ' + (field.name || '')));
    if (preferred.length === 1) return { field: preferred[0], reason: 'mark-named field' };
    if (preferred.length > 1) return { error: 'More than one mark-like field was found in this student row.' };
    if (fields.length === 1) return { field: fields[0], reason: 'only editable field in row' };
    if (!fields.length) return { error: 'No visible editable marks field was found in this student row.' };
    return { error: 'Multiple editable fields were found and none could be identified safely as the marks field.' };
  }

  function findStudentTable(records) {
    const container = getMarksContainer();
    if (!container) return { error: 'The portal marks popup was not found. Open the selected component with Get Student first.' };
    if (!isVisible(container)) return { error: 'The marks popup is not visible. Wait for the selected component student list to load.' };
    const tables = Array.from(container.querySelectorAll('table')).filter((table) => table.querySelectorAll('tr').length > 1);
    if (!tables.length) return { error: 'No student table was found inside the marks popup. Copy form diagnostics so the generated student-table fields can be configured.' };
    const ids = new Set(records.map((record) => record.enrolment));
    const scored = tables.map((table) => {
      const rows = Array.from(table.querySelectorAll('tr')).filter((row) => directCells(row).some((cell) => cell.tagName === 'TD'));
      const hits = [];
      rows.forEach((row) => {
        const cells = directCells(row).filter((cell) => cell.tagName === 'TD');
        const matched = [];
        cells.forEach((cell) => ids.forEach((id) => { if (cellMatchesId(cell, id)) matched.push(id); }));
        if (matched.length) hits.push({ row, ids: Array.from(new Set(matched)) });
      });
      return { table, rows, hits, score: hits.length };
    }).sort((a, b) => b.score - a.score);
    if (!scored[0] || scored[0].score === 0) return { error: 'The marks popup is present, but no enrolment number from your CSV was found in its student table. Check the numbers or share form diagnostics.' };
    if (scored[1] && scored[1].score === scored[0].score) return { error: 'More than one table appears to contain the supplied enrolment numbers. The assistant stopped to avoid choosing the wrong table.' };
    return { container, ...scored[0] };
  }

  function currentMarkValue(field) { return String(field.value == null ? '' : field.value).trim(); }
  function getContext() { return getStoredContext(); }

  function findSaveButton() {
    const exact = document.getElementById('ctl00_ContentPlaceHolder1_btnSaveAll');
    if (exact && isVisible(exact)) return exact;
    const candidates = Array.from(document.querySelectorAll('input[type="submit"],button')).filter((button) => /Save All/i.test(button.value || button.textContent || '') && isVisible(button));
    return candidates.length === 1 ? candidates[0] : null;
  }

  function buildPlan() {
    const parsed = parseInput(inputArea.value);
    if (parsed.errors.length) return { errors: parsed.errors };
    const context = getContext();
    const selectedContext = getSelectedContext();
    if (!context.signature) return { errors: ['No active examination component has been opened. Select a radio option and click Open selected component / Get Student first.'] };
    if (selectedContext.signature && selectedContext.signature !== context.signature) return { errors: ['The selected radio option does not match the currently opened student list. Click Open selected component / Get Student for the selected class/component, then preview again.'] };
    const pendingLaunch = safeSessionGet(PENDING_OPEN_KEY);
    if (pendingLaunch) return { errors: ['The selected component is still loading. Wait until its student list appears; the assistant will open the preview when it detects the completed page update.'] };
    const maxValue = String(maxInput.value || context.maxMarks || '').trim();
    const maxMarks = /^\d+$/.test(maxValue) ? Number(maxValue) : NaN;
    if (!Number.isSafeInteger(maxMarks) || maxMarks <= 0) return { errors: ['Maximum marks could not be read from the selected component. Enter the correct maximum marks before continuing.'] };
    const dataMap = new Map(parsed.records.map((record) => [record.enrolment, record]));
    const found = findStudentTable(parsed.records);
    if (found.error) return { errors: [found.error] };

    const rowHits = new Map();
    found.hits.forEach((hit) => hit.ids.forEach((id) => {
      if (!rowHits.has(id)) rowHits.set(id, []);
      rowHits.get(id).push(hit.row);
    }));

    const matches = [];
    const unmatchedInput = [];
    const errors = [];
    parsed.records.forEach((record) => {
      const rows = rowHits.get(record.enrolment) || [];
      if (!rows.length) { unmatchedInput.push(record.enrolment); return; }
      if (rows.length > 1) { errors.push('Enrolment number appears in more than one portal row: ' + record.enrolment + '.'); return; }
      const row = rows[0];
      const fieldResult = markFieldForRow(row);
      if (fieldResult.error) { errors.push(record.enrolment + ': ' + fieldResult.error); return; }
      if (record.mark > maxMarks) { errors.push(record.enrolment + ': ' + record.mark + ' exceeds maximum marks ' + maxMarks + '.'); return; }
      matches.push({ enrolment:record.enrolment, mark:record.mark, proposed:record.mark, row, field:fieldResult.field, fieldReason:fieldResult.reason, existing:currentMarkValue(fieldResult.field) });
    });

    if (!matches.length) errors.push('No students could be matched in the selected component. Nothing will be entered or saved.');
    const saveButton = findSaveButton();
    if (!saveButton) errors.push('The original Save All button is not visible. Nothing will be entered or saved.');
    const matchedRows = new Set(matches.map((match) => match.row));
    return {
      errors, records:parsed.records, matches, unmatchedInput,
      portalRows:found.rows.length,
      portalUnmatched:Math.max(0, found.rows.length - matchedRows.size),
      maxMarks, context, saveButton, table:found.table
    };
  }

  function addMetric(parent, number, label) {
    const box = document.createElement('div'); box.className = 'metric';
    const b = document.createElement('b'); b.textContent = String(number);
    const span = document.createElement('span'); span.textContent = label;
    box.append(b, span); parent.appendChild(box);
  }

  function validatePlanEdits() {
    if (!currentPlan) return false;
    const overwrite = $('#overwrite').checked;
    const problems = [];
    currentPlan.matches.forEach((match) => {
      const parsed = parseMark(match.proposed);
      if (!parsed.ok) problems.push(match.enrolment + ': ' + parsed.error);
      else if (parsed.value > currentPlan.maxMarks) {
        problems.push(match.enrolment + ': marks exceed maximum ' + currentPlan.maxMarks + '.');
      }
      else if (parsed.value < -1) {
        problems.push(match.enrolment + ': invalid negative marks.');
      }
      else {
        match.mark = parsed.value;
        if (match.existing !== '' && match.existing !== String(parsed.value) && !overwrite) problems.push(match.enrolment + ': already has marks (' + match.existing + '). Enable overwrite only if you intend to replace them.');
        if (!match.field.isConnected || !match.row.isConnected) problems.push(match.enrolment + ': portal row changed after preview. Run preview again.');
      }
    });
    const alerts = $('#alerts'); alerts.replaceChildren();
    if (currentPlan.portalUnmatched > 0) {
      const warning = document.createElement('div'); warning.className = 'alert warn';
      warning.textContent = currentPlan.portalUnmatched + ' portal row(s) have no matching CSV record. They will be left unchanged.'; alerts.appendChild(warning);
    }
    if (currentPlan.unmatchedInput.length) {
      const warning = document.createElement('div'); warning.className = 'alert warn';
      warning.textContent = currentPlan.unmatchedInput.length + ' CSV record(s) do not belong to the currently selected component roster and will be ignored: ' + currentPlan.unmatchedInput.join(', '); alerts.appendChild(warning);
    }
    if (problems.length) {
      const error = document.createElement('div'); error.className = 'alert bad'; error.textContent = problems.join('\n'); alerts.appendChild(error);
    }
    $('#confirmSave').disabled = problems.length > 0 || !currentPlan.matches.length || currentPlan.errors.length > 0;
    return problems.length === 0 && currentPlan.errors.length === 0;
  }

  function showReview(plan) {
    currentPlan = plan;
    $('#summary').replaceChildren();
    addMetric($('#summary'), plan.matches.length, 'Matched students');
    addMetric($('#summary'), plan.records.length, 'CSV records');
    addMetric($('#summary'), plan.unmatchedInput.length, 'Other-component records');
    addMetric($('#summary'), plan.portalUnmatched, 'Portal rows left unchanged');
    const context = plan.context || {};
    const details = [
      context.academicYear ? 'Academic year: ' + context.academicYear : '',
      context.stream ? 'Stream: ' + context.stream : '',
      context.subjectCode ? 'Subject code: ' + context.subjectCode : '',
      context.subject ? 'Subject: ' + context.subject : '',
      context.className ? 'Class: ' + context.className : '',
      context.semester ? 'Semester: ' + context.semester : '',
      context.examType ? 'Component: ' + context.examType : '',
      context.part ? 'Part: ' + context.part : '',
      'Maximum marks: ' + plan.maxMarks
    ].filter(Boolean);
    $('#examContext').textContent = details.join(' | ');
    $('#reviewRows').replaceChildren();
    plan.matches.forEach((match) => {
      const tr = document.createElement('tr');
      const idCell = document.createElement('td'); idCell.textContent = match.enrolment;
      const currentCell = document.createElement('td'); currentCell.textContent = match.existing === '' ? '(blank)' : match.existing;
      const proposedCell = document.createElement('td');
      const edit = document.createElement('input'); edit.type = 'text'; edit.value = match.mark === -1 ? 'ABSENT' : String(match.mark);
      edit.setAttribute('aria-label', 'Marks for ' + match.enrolment);
      edit.addEventListener('input', () => { match.proposed = edit.value; validatePlanEdits(); });
      proposedCell.appendChild(edit);
      const resultCell = document.createElement('td'); resultCell.textContent = match.mark === -1 ? 'Absent' : 'Ready';
      tr.append(idCell, currentCell, proposedCell, resultCell); $('#reviewRows').appendChild(tr);
    });
    $('#overwrite').checked = false;
    $('#overwrite').onchange = validatePlanEdits;
    $('#alerts').replaceChildren();
    if (plan.errors.length) {
      const error = document.createElement('div'); error.className = 'alert bad'; error.textContent = plan.errors.join('\n'); $('#alerts').appendChild(error);
    }
    $('#confirmSave').disabled = plan.errors.length > 0 || !plan.matches.length;
    $('#review').hidden = false;
    if (!plan.errors.length) validatePlanEdits();
  }

  function previewAndReview(source) {
    const plan = buildPlan();
    if (plan.errors && !plan.matches) {
      setStatus(plan.errors.join('\n'), 'bad');
      return false;
    }
    showReview(plan);
    if (plan.errors.length) setStatus('Preview opened with validation errors. Nothing can be saved until they are resolved.', 'bad');
    else {
      setStatus('Preview ready. Verify the selected class/component and every proposed mark before confirming.', 'good');
    }
    if (source === 'auto' && plan.errors.length) safeSessionRemove(PENDING_OPEN_KEY);
    return !plan.errors.length;
  }

  $('#preview').addEventListener('click', () => previewAndReview('manual'));
  function closeReview() { $('#review').hidden = true; }
  $('#closeReview').addEventListener('click', closeReview);
  $('#cancelReview').addEventListener('click', closeReview);

  function dispatchFieldEvents(field) {
    field.dispatchEvent(new Event('input', { bubbles:true }));
    field.dispatchEvent(new Event('change', { bubbles:true }));
    field.dispatchEvent(new Event('keyup', { bubbles:true }));
    field.dispatchEvent(new Event('blur', { bubbles:true }));
  }

  $('#confirmSave').addEventListener('click', () => {
    if (!currentPlan || !validatePlanEdits()) return;
    const saveButton = findSaveButton();
    if (!saveButton) { setStatus('Save All is no longer visible. No save action was performed.', 'bad'); closeReview(); return; }
    const overwrite = $('#overwrite').checked;
    for (const match of currentPlan.matches) {
      if (!match.field.isConnected || !match.row.isConnected) {
        setStatus('The student table changed after preview. Nothing was saved. Run Preview & Match Students again.', 'bad'); closeReview(); return;
      }
      const current = currentMarkValue(match.field);
      if (current !== '' && current !== String(match.mark) && !overwrite) {
        setStatus('Existing marks changed after preview. Nothing was saved. Preview again or explicitly allow overwriting.', 'bad'); closeReview(); return;
      }
    }
    try {
      currentPlan.matches.forEach((match) => {
        match.field.value = match.mark === -1 ? '-1' : String(match.mark);
        const checkboxes = Array.from(match.row.querySelectorAll('input[type="checkbox"]'));
        const absentNamed = checkboxes.filter((checkbox) => /absent/i.test((checkbox.id || '') + ' ' + (checkbox.name || '')));
        const absentBox = absentNamed.length === 1 ? absentNamed[0] : (checkboxes.length === 1 ? checkboxes[0] : null);
        if (absentBox) absentBox.checked = match.mark === -1;
        dispatchFieldEvents(match.field);
        if (absentBox) absentBox.dispatchEvent(new Event('change', { bubbles:true }));
      });
      const failed = currentPlan.matches.filter((match) => currentMarkValue(match.field) !== (match.mark === -1 ? '-1' : String(match.mark)));
      if (failed.length) { setStatus('Some values could not be verified in the page. Save was NOT clicked. Review the fields manually.', 'bad'); closeReview(); return; }
      safeSessionSet(PENDING_SAVE_KEY, JSON.stringify({ submittedAt:new Date().toISOString(), count:currentPlan.matches.length, enrolments:currentPlan.matches.map((match) => match.enrolment), context:currentPlan.context }));
      closeReview();
      setStatus('Marks populated and verified in the selected component. The portal Save All control is being clicked now. Verify the portal response before leaving.', 'good');
      saveButton.click();
    } catch (error) {
      setStatus('The page prevented the save action: ' + error.message + '. Check the form manually; success is not assumed.', 'bad');
    }
  });

  function buildDiagnostics() {
    const lines = [];
    lines.push('MU Marks Assistant diagnostics v0.2.5');
    lines.push('Page: ' + location.pathname);
    const buttons = Array.from(document.querySelectorAll('input[id*="btnViewStudent"],button[id*="btnViewStudent"]')).filter(isVisible);
    lines.push('Detected visible component buttons: ' + buttons.length);
    buttons.forEach((button, index) => {
      const context = makeContext(button) || {};
      lines.push('Component ' + (index + 1) + ': class=' + (context.className || '') + '; subject=' + (context.subject || '') + '; subjectCode=' + (context.subjectCode || '') + '; exam=' + (context.examType || '') + '; part=' + (context.part || '') + '; max=' + (context.maxMarks || '') + '; buttonId=' + (button.id || ''));
    });
    const container = getMarksContainer();
    const tables = container ? Array.from(container.querySelectorAll('table')) : [];
    lines.push('Marks popup found: ' + Boolean(container));
    lines.push('Marks popup visible: ' + Boolean(container && isVisible(container)));
    lines.push('Tables inside marks popup: ' + tables.length);
    tables.forEach((table, index) => {
      const rows = Array.from(table.querySelectorAll('tr'));
      lines.push('Student table ' + (index + 1) + ': id=' + (table.id || '(none)') + ', rows=' + rows.length);
      const header = rows.find((row) => row.querySelector('th'));
      if (header) lines.push('  Headers: ' + directCells(header).map((cell) => cell.textContent.trim().replace(/\s+/g, ' ')).join(' | '));
      const sample = rows.find((row) => row.querySelector('input,textarea'));
      if (sample) {
        const fields = Array.from(sample.querySelectorAll('input,textarea')).map((field) => 'type=' + (field.type || field.tagName) + ', id=' + (field.id || '(none)') + ', name=' + (field.name || '(none)'));
        lines.push('  Sample row editable fields: ' + (fields.join(' | ') || '(none)'));
        lines.push('  Sample row cell count: ' + directCells(sample).length);
      }
    });
    const save = document.getElementById('ctl00_ContentPlaceHolder1_btnSaveAll');
    lines.push('Save All found: ' + Boolean(save));
    lines.push('Save All visible: ' + Boolean(save && isVisible(save)));
    return lines.join('\n');
  }

  $('#diagnostics').addEventListener('click', async () => {
    const report = buildDiagnostics();
    try { await navigator.clipboard.writeText(report); setStatus('Page/form diagnostics copied. It includes component labels and field structure, not the CSV marks.', 'good'); }
    catch (_) { setStatus(report, 'warn'); }
  });

  function scheduleAutoPreview() {
    const pendingRaw = safeSessionGet(PENDING_OPEN_KEY);
    if (!pendingRaw || !inputArea.value.trim()) return;
    let pending;
    try { pending = JSON.parse(pendingRaw); } catch (_) { return; }
    const active = getStoredContext();
    if (!active.signature || active.signature !== pending.signature) return;
    if (autoPreviewTimer) clearTimeout(autoPreviewTimer);
    autoPreviewTimer = setTimeout(() => {
      const container = getMarksContainer();
      const hasStudentTable = Boolean(container && isVisible(container) && Array.from(container.querySelectorAll('table')).some((table) => table.querySelectorAll('tr').length > 1));
      if (!hasStudentTable) return;
      safeSessionRemove(PENDING_OPEN_KEY);
      setStatus('Selected component student list detected. Preparing the enrolment-number match preview...', 'good');
      previewAndReview('auto');
    }, 450);
  }

  // Restore component options and data after a full postback; rescan after ASP.NET UpdatePanel changes too.
  scanComponents();
  const pendingSave = safeSessionGet(PENDING_SAVE_KEY);
  if (pendingSave) {
    try {
      const details = JSON.parse(pendingSave);
      const ctx = details.context || {};
      const name = [ctx.className, ctx.examType, ctx.subjectCode].filter(Boolean).join(' / ');
      setStatus('A Save All request was submitted for ' + details.count + ' student(s)' + (name ? ' in ' + name : '') + '. Verify the university portal response and saved marks before leaving this page.', 'warn');
      safeSessionRemove(PENDING_SAVE_KEY);
    } catch (_) {
      setStatus('A previous Save All request was submitted. Verify the portal response before continuing.', 'warn');
      safeSessionRemove(PENDING_SAVE_KEY);
    }
  }

  const pendingOpen = safeSessionGet(PENDING_OPEN_KEY);
  if (pendingOpen) {
    const context = getStoredContext();
    if (context && context.signature) {
      const formatted = formatComponent(context);
      setStatus('Waiting for the student list for ' + formatted.title + '. If the portal popup is visible, the match preview will open automatically. Otherwise wait for loading and click Preview & Match Students.', 'warn');
    }
    scheduleAutoPreview();
  }

  const observer = new MutationObserver(() => {
    if (!document.getElementById(HOST_ID)) document.body.appendChild(host);
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      const oldSignature = selectedOption && selectedOption.context ? selectedOption.context.signature : '';
      scanComponents();
      if (oldSignature && !selectedOption) {
        const found = detectedOptions.find((option) => option.context.signature === oldSignature);
        if (found) {
          selectedOption = found;
          const radio = ui.querySelector('input[name="muMarksComponent"][value="' + detectedOptions.indexOf(found) + '"]');
          if (radio) radio.checked = true;
          $('#openSelected').disabled = false;
        }
      }
      scheduleAutoPreview();
    }, 300);
  });
  observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['style','class'] });

  // ASP.NET AJAX partial postbacks (UpdatePanel) complete through PageRequestManager.
  // Waiting for endRequest ensures we inspect the newly rendered component roster, not the previous one.
  try {
    const aspNetAjax = window['Sys'];
    if (aspNetAjax && aspNetAjax.WebForms && aspNetAjax.WebForms.PageRequestManager) {
      aspNetAjax.WebForms.PageRequestManager.getInstance().add_endRequest(() => {
        scanComponents();
        scheduleAutoPreview();
      });
    }
  } catch (_) { /* full-page postbacks are handled by the startup check */ }

  // Avoid retaining an old pending launch after the user manually dismisses the marks dialog.
  document.addEventListener('click', (event) => {
    const close = event.target && event.target.closest ? event.target.closest('[id*="lnkCloseMarks"]') : null;
    if (close) safeSessionRemove(PENDING_OPEN_KEY);
  }, true);
})();
