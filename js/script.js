/* ═══════════════════════════════════════════════════════════
   HDIMS – Shared JavaScript
   Handles: Auth, LocalStorage, Utilities, Helpers
═══════════════════════════════════════════════════════════ */
const API = "https://hdims-user-dashboard.up.railway.app";
'use strict';

// ── STORAGE KEYS ──────────────────────────────────────────
const KEYS = {
  USERS:   'hdims_users',
  SESSION: 'hdims_session',
  FOLDERS: 'hdims_folders',
  FILES:   'hdims_files',
};

// ── STORAGE HELPERS ────────────────────────────────────────
const Store = {
  get(key) {
    try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; }
  },
  set(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  },
  push(key, item) {
    const arr = Store.get(key) || [];
    arr.push(item);
    Store.set(key, arr);
    return arr;
  },
  update(key, predicate, updater) {
    const arr = Store.get(key) || [];
    const idx = arr.findIndex(predicate);
    if (idx !== -1) {
      arr[idx] = { ...arr[idx], ...updater(arr[idx]) };
      Store.set(key, arr);
    }
    return arr;
  },
  remove(key, predicate) {
    const arr = (Store.get(key) || []).filter(x => !predicate(x));
    Store.set(key, arr);
    return arr;
  },
};

const Auth = {
  register(name, email, password) {
    return fetch(`${API}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, email, password })
    }).then(res => res.json());
  },

  login(email, password) {
    return fetch(`${API}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    }).then(res => res.json());
  },

  logout() {
    localStorage.removeItem("user");
    window.location.href = "index.html";
  },

  session() {
    return JSON.parse(localStorage.getItem("user"));
  },

  require() {
    const s = this.session();
    if (!s) {
      window.location.href = "index.html";
      return null;
    }
    return s;
  }
};

const Folders = {
  getAll(userId) {
    return fetch(`${API}/folders/${userId}`)
      .then(res => res.json());
  },

  create(userId, name, relation, color) {
    return fetch(`${API}/folders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ user_id: userId, name, relation, color })
    }).then(res => res.text());
  }
};

const Files = {

  getByFolder(folderId) {
    return fetch(`${API}/files/${folderId}`)
      .then(res => res.json());
  },

  upload(file, userId, folderId, note) {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("user_id", userId);
    formData.append("folder_id", folderId);
    formData.append("note", note);

    return fetch(`${API}/upload`, {
      method: "POST",
      body: formData
    }).then(res => res.text());
  }

};


// ── UTILITIES ──────────────────────────────────────────────
function uid()      { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
function now()      { return Date.now(); }
function todayStr() { return new Date().toISOString().slice(0, 10); }

function fmtDate(d) {
  if (!d) return '';
  // Handle both ISO date strings and timestamps
  const dt = typeof d === 'number' ? new Date(d) : new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function fmtSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

// Returns SVG icon HTML for file type
function fileIconSVG(type) {
  if (!type) return { html: svgDoc(), cls: 'other' };
  if (type.includes('pdf'))   return { html: svgPDF(),   cls: 'pdf' };
  if (type.includes('image')) return { html: svgImg(),   cls: 'img' };
  if (type.includes('word') || type.includes('doc') || type.includes('text'))
    return { html: svgDoc(), cls: 'doc' };
  return { html: svgDoc(), cls: 'other' };
}

// Returns emoji for relation (kept for compatibility)
function folderEmoji(relation) {
  const map = {
    self: '🧑', mother: '👩', father: '👨', child: '👶',
    grandmother: '👵', grandfather: '👴', wife: '👰',
    husband: '🤵', sibling: '🧑', other: '👤'
  };
  return map[(relation || '').toLowerCase()] || '👤';
}

function initials(name) {
  return (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

// Folder color map
const FOLDER_COLORS = {
  blue:   { fill: '#DBEAFE', stroke: '#93C5FD', accent: '#1A56DB' },
  pink:   { fill: '#FCE7F3', stroke: '#F9A8D4', accent: '#DB2777' },
  green:  { fill: '#D1FAE5', stroke: '#6EE7B7', accent: '#059669' },
  orange: { fill: '#FEF3C7', stroke: '#FCD34D', accent: '#D97706' },
  purple: { fill: '#EDE9FE', stroke: '#C4B5FD', accent: '#7C3AED' },
  teal:   { fill: '#CCFBF1', stroke: '#5EEAD4', accent: '#0D9488' },
};

function folderSVG(color) {
  const c = FOLDER_COLORS[color] || FOLDER_COLORS.blue;
  return `<svg viewBox="0 0 60 56" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="10" width="60" height="46" rx="6" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2"/>
    <path d="M0 18C0 14.686 2.686 12 6 12H22L26 18H54C57.314 18 60 20.686 60 24V50C60 53.314 57.314 56 54 56H6C2.686 56 0 53.314 0 50V18Z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2"/>
    <rect x="0" y="12" width="24" height="8" rx="4" fill="${c.accent}" opacity="0.7"/>
  </svg>`;
}

// ── SVG ICONS ──────────────────────────────────────────────
function svgPDF() { return `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`; }
function svgImg() { return `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`; }
function svgDoc() { return `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`; }
function svgUpload() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`; }
function svgFolder() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`; }
function svgSearch() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`; }
function svgChevronRight() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>`; }
function svgEdit() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`; }
function svgTrash() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`; }
function svgEye() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`; }
function svgCross() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`; }
function svgDots() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>`; }
function svgPlus() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`; }
function svgDownload() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`; }
function svgMedical() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`; }
function svgShield() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`; }
function svgCross2() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>`; }
function svgUser() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`; }
function svgLock() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`; }
function svgLogout() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`; }
function svgHome() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`; }
function svgSettings() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`; }
function svgCalendar() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`; }
function svgUsers() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`; }

// ── LOGO HTML (reused) ─────────────────────────────────────
function logoHTML(size = 'normal') {
  const iconSize  = size === 'large' ? '52px' : '40px';
  const svgSize   = size === 'large' ? '28px' : '22px';
  const brandSize = size === 'large' ? '20px' : '17px';
  const subSize   = size === 'large' ? '11px' : '10px';
  return `
    <div class="nav-logo-icon" style="width:${iconSize};height:${iconSize};">
      <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" style="width:${svgSize};height:${svgSize};">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <path d="M12 8v8M8 12h8" stroke-width="2.5"/>
      </svg>
    </div>
    <div class="nav-logo-text">
      <span class="brand" style="font-size:${brandSize};">HDIMS</span>
      <span class="tagline" style="font-size:${subSize};">Health Data Information & Management System</span>
    </div>`;
}

// ── TOAST ──────────────────────────────────────────────────
function showToast(msg, type = '', duration = 3200) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.className = 'toast' + (type ? ' ' + type : '');
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), duration);
}

// ── MODAL ──────────────────────────────────────────────────
function openModal(id)  { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('open');
});

// ── NAV ────────────────────────────────────────────────────
function buildNav(activePage) {
  const s = Auth.session();
  if (!s) return;
  const nav = document.getElementById('mainNav');
  if (!nav) return;
  const links = [
    { page: 'dashboard', label: 'Dashboard',       svg: svgHome() },
    { page: 'folders',   label: 'Family Folders',  svg: svgFolder() },
    { page: 'upload',    label: 'Upload File',      svg: svgUpload() },
    { page: 'settings',  label: 'Settings',         svg: svgSettings() },
  ];
  nav.innerHTML = links.map(l =>
    `<button class="nav-link${activePage === l.page ? ' active' : ''}"
      onclick="window.location.href='${l.page}.html'" data-page="${l.page}">
      ${l.svg} ${l.label}
    </button>`
  ).join('') +
  `<button class="nav-link logout" onclick="Auth.logout()">${svgLogout()} Logout</button>`;
}

function buildAvatar() {
  const s = Auth.session();
  if (!s) return;
  const el = document.getElementById('navAvatar');
  if (el) { el.textContent = initials(s.name); el.title = s.name; }
}

// ── SEED DEFAULT DATA ──────────────────────────────────────
function _seedDefaultFolders(userId, name) {
  const defaults = [
    { name: 'Self',   relation: 'self',   color: 'blue' },
    { name: 'Mother', relation: 'mother', color: 'pink' },
    { name: 'Father', relation: 'father', color: 'teal' },
  ];
  defaults.forEach(d => Folders.create(userId, d.name, d.relation, d.color));
}

// ── FORM VALIDATION ────────────────────────────────────────
function showFieldError(inputId, msg) {
  const input = document.getElementById(inputId);
  const err   = document.getElementById(inputId + 'Error');
  if (input) input.classList.add('error');
  if (err)   { err.textContent = msg; err.classList.add('show'); }
}
function clearFieldError(inputId) {
  const input = document.getElementById(inputId);
  const err   = document.getElementById(inputId + 'Error');
  if (input) input.classList.remove('error');
  if (err)   err.classList.remove('show');
}
function clearAllErrors() {
  document.querySelectorAll('.form-input.error').forEach(el => el.classList.remove('error'));
  document.querySelectorAll('.form-error.show').forEach(el => el.classList.remove('show'));
}

// ── EXPOSE GLOBALS ─────────────────────────────────────────
window.Auth = Auth;
window.Folders = Folders;
window.Files = Files;
window.Store = Store;
window.KEYS = KEYS;
window.showToast = showToast;
window.openModal = openModal;
window.closeModal = closeModal;
window.uid = uid;
window.fmtDate = fmtDate;
window.fmtSize = fmtSize;
window.fileIconSVG = fileIconSVG;
window.folderEmoji = folderEmoji;
window.folderSVG = folderSVG;
window.initials = initials;
window.todayStr = todayStr;
window.buildNav = buildNav;
window.buildAvatar = buildAvatar;
window.showFieldError = showFieldError;
window.clearFieldError = clearFieldError;
window.clearAllErrors = clearAllErrors;
window.logoHTML = logoHTML;
window.FOLDER_COLORS = FOLDER_COLORS;
// SVG helpers
window.svgPDF = svgPDF; window.svgImg = svgImg; window.svgDoc = svgDoc;
window.svgUpload = svgUpload; window.svgFolder = svgFolder;
window.svgSearch = svgSearch; window.svgChevronRight = svgChevronRight;
window.svgEdit = svgEdit; window.svgTrash = svgTrash;
window.svgEye = svgEye; window.svgCross = svgCross;
window.svgDots = svgDots; window.svgPlus = svgPlus;
window.svgDownload = svgDownload; window.svgMedical = svgMedical;
window.svgShield = svgShield; window.svgCross2 = svgCross2;
window.svgUser = svgUser; window.svgLock = svgLock;
window.svgLogout = svgLogout; window.svgHome = svgHome;
window.svgSettings = svgSettings; window.svgCalendar = svgCalendar;
window.svgUsers = svgUsers;
