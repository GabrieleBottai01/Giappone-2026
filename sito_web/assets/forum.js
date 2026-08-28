/* ════════════════════════════════════════════════════════════════
   FORUM — Firebase (Firestore real-time + Storage + Anonymous Auth)
   ────────────────────────────────────────────────────────────────
   • Posts live in Firestore, real-time sync across all visitors
   • Images uploaded to Firebase Storage (public read, owner write)
   • Anonymous Auth gives each visitor a stable UID so they can
     delete only their own posts
   • UI strings fully i18n (picked up via window.tGet + window.getCurrentLang)
   • Seeds (sample posts) shown only while the Firestore collection
     is empty — disappear as soon as someone posts something real
   ════════════════════════════════════════════════════════════════ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import {
  getFirestore, collection, query, orderBy, onSnapshot,
  addDoc, deleteDoc, doc, updateDoc, arrayUnion, arrayRemove,
  serverTimestamp, Timestamp
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import {
  getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-storage.js";
import {
  getAuth, signInAnonymously, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

// ══════════════════ FIREBASE INIT ══════════════════
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);
const auth = getAuth(app);

let currentUid = null;
let currentPosts = [];       // live-synced from Firestore
let unsubscribePosts = null; // cleanup fn for snapshot listener
let stagedImageFile = null;  // raw File object (uploaded on submit)
let stagedImageDataUrl = null; // for preview only

// ══════════════════ i18n helper ══════════════════
function t(key, fallback) {
  if (typeof window.tGet === 'function') {
    return window.tGet(key, window.getCurrentLang ? window.getCurrentLang() : 'it');
  }
  return fallback !== undefined ? fallback : key;
}

const CATEGORIES = {
  question: { i18n: 'forum.cat.question', class: 'cat-question' },
  tip:      { i18n: 'forum.cat.tip',      class: 'cat-tip' },
  story:    { i18n: 'forum.cat.story',    class: 'cat-story' },
  photo:    { i18n: 'forum.cat.photo',    class: 'cat-photo' }
};

// ══════════════════ HELPERS ══════════════════
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

function getInitials(name) {
  return name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

function avatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const palette = ['#bc002d', '#8b0000', '#d4af37', '#e6c659', '#ec407a', '#5a8a3a', '#3a5a9a', '#9a3a6a'];
  return palette[Math.abs(hash) % palette.length];
}

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return t('forum.time.now');
  if (s < 3600) return Math.floor(s / 60) + ' ' + t('forum.time.m_ago');
  if (s < 86400) return Math.floor(s / 3600) + ' ' + t('forum.time.h_ago');
  const d = Math.floor(s / 86400);
  if (d < 30) return d + ' ' + t('forum.time.d_ago');
  return new Date(ts).toLocaleDateString(window.getCurrentLang ? window.getCurrentLang() : 'it');
}

// ══════════════════ SEED POSTS (shown while collection is empty) ══════════════════
function getSeedPosts() {
  const now = Date.now();
  return [
    { id: '__seed-1', isSeed: true, name: t('forum.seed.1.name'), category: 'tip',
      title: t('forum.seed.1.title'), body: t('forum.seed.1.body'),
      image: null, timestamp: now - 86400000 * 3, likedBy: [], likes: 12 },
    { id: '__seed-2', isSeed: true, name: t('forum.seed.2.name'), category: 'question',
      title: t('forum.seed.2.title'), body: t('forum.seed.2.body'),
      image: null, timestamp: now - 86400000 * 1, likedBy: [], likes: 4 },
    { id: '__seed-3', isSeed: true, name: t('forum.seed.3.name'), category: 'story',
      title: t('forum.seed.3.title'), body: t('forum.seed.3.body'),
      image: null, timestamp: now - 86400000 * 5, likedBy: [], likes: 27 }
  ];
}

// ══════════════════ IMAGE HANDLING ══════════════════
function readImageAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Shrink client-side to keep storage costs and upload time low
async function shrinkImageToBlob(file, maxWidth = 1400, quality = 0.85) {
  const dataUrl = await readImageAsDataURL(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height / width) * maxWidth);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      canvas.toBlob(blob => resolve(blob), 'image/jpeg', quality);
    };
    img.src = dataUrl;
  });
}

async function uploadImage(file) {
  const blob = await shrinkImageToBlob(file);
  const filename = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
  const ref = storageRef(storage, `posts/${currentUid}/${filename}`);
  await uploadBytes(ref, blob, { contentType: 'image/jpeg' });
  const url = await getDownloadURL(ref);
  return { url, path: ref.fullPath };
}

// ══════════════════ FIRESTORE OPERATIONS ══════════════════
function startPostsSubscription() {
  if (unsubscribePosts) unsubscribePosts();
  const q = query(collection(db, 'posts'), orderBy('timestamp', 'desc'));
  unsubscribePosts = onSnapshot(q, snapshot => {
    const posts = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      posts.push({
        id: docSnap.id,
        uid: data.uid,
        name: data.name,
        category: data.category,
        title: data.title,
        body: data.body,
        image: data.imageUrl || null,
        imagePath: data.imagePath || null,
        timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toMillis() : (data.timestamp || Date.now()),
        likedBy: data.likedBy || [],
        likes: (data.likedBy || []).length
      });
    });
    currentPosts = posts;
    render();
  }, err => {
    console.error('[forum] posts subscription error', err);
    showConnectionError();
  });
}

async function createPost({ name, category, title, body }) {
  if (!currentUid) throw new Error('not_authenticated');
  let imageUrl = null, imagePath = null;
  if (stagedImageFile) {
    try {
      const up = await uploadImage(stagedImageFile);
      imageUrl = up.url; imagePath = up.path;
    } catch (e) {
      console.error('[forum] image upload failed', e);
      alert(t('forum.alert.upload_failed'));
      throw e;
    }
  }
  await addDoc(collection(db, 'posts'), {
    uid: currentUid,
    name, category, title, body,
    imageUrl, imagePath,
    likedBy: [],
    timestamp: serverTimestamp()
  });
}

async function deletePostById(id, imagePath) {
  await deleteDoc(doc(db, 'posts', id));
  if (imagePath) {
    try {
      await deleteObject(storageRef(storage, imagePath));
    } catch (e) {
      // Non-fatal: image already deleted or no longer exists
      console.warn('[forum] image delete skipped', e);
    }
  }
}

async function toggleLike(id, currentLikedBy) {
  const postRef = doc(db, 'posts', id);
  if (currentLikedBy.includes(currentUid)) {
    await updateDoc(postRef, { likedBy: arrayRemove(currentUid) });
  } else {
    await updateDoc(postRef, { likedBy: arrayUnion(currentUid) });
  }
}

// ══════════════════ RENDERING ══════════════════
function renderPost(p) {
  const liked = currentUid ? (p.likedBy || []).includes(currentUid) : false;
  const cat = CATEGORIES[p.category] || CATEGORIES.question;
  const catLabel = t(cat.i18n);
  const deleteTooltip = t('forum.delete.tooltip');
  // Only show delete button if this user owns the post (and it's not a seed)
  const canDelete = !p.isSeed && currentUid && p.uid === currentUid;
  const deleteBtn = canDelete ? `
    <button type="button" class="forum-delete" data-delete="${p.id}" data-image-path="${p.imagePath || ''}" aria-label="${escapeHtml(deleteTooltip)}" title="${escapeHtml(deleteTooltip)}">
      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>
    </button>` : '';
  return `
    <article class="forum-post reveal glass rounded-2xl border border-black/5 dark:border-white/10 overflow-hidden">
      <div class="p-5 md:p-6">
        <div class="flex items-start gap-3 mb-3">
          <div class="forum-avatar" style="background: ${avatarColor(p.name)}">${escapeHtml(getInitials(p.name))}</div>
          <div class="flex-1 min-w-0">
            <div class="flex items-baseline gap-2 flex-wrap">
              <span class="font-bold">${escapeHtml(p.name)}</span>
              <span class="text-xs text-jp-ink/50 dark:text-jp-washi/50">${escapeHtml(timeAgo(p.timestamp))}</span>
              <span class="forum-badge ${cat.class}">${escapeHtml(catLabel)}</span>
            </div>
          </div>
          ${deleteBtn}
        </div>
        <h3 class="font-display font-bold text-lg md:text-xl mb-2">${escapeHtml(p.title)}</h3>
        <p class="text-sm leading-relaxed whitespace-pre-line text-jp-ink/80 dark:text-jp-washi/80">${escapeHtml(p.body)}</p>
        ${p.image ? `<img src="${p.image}" alt="" loading="lazy" class="mt-4 rounded-xl max-h-96 w-full object-cover border border-black/5 dark:border-white/10">` : ''}
      </div>
      <div class="px-5 md:px-6 py-3 border-t border-black/5 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] flex items-center gap-4 text-sm">
        <button type="button" class="forum-like ${liked ? 'liked' : ''}" data-like="${p.id}" ${p.isSeed ? 'data-seed="1"' : ''}>
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.18L12 21z"/></svg>
          <span>${p.likes || 0}</span>
        </button>
      </div>
    </article>`;
}

function render() {
  const list = document.getElementById('posts-list');
  const empty = document.getElementById('posts-empty');
  if (!list) return;

  // Use real posts if any exist; otherwise fall back to seeds
  const feed = currentPosts.length > 0 ? currentPosts : getSeedPosts();
  const filter = document.querySelector('.filter-tab.active')?.dataset.filter || 'all';
  const filtered = filter === 'all' ? feed : feed.filter(p => p.category === filter);

  if (filtered.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    // Already ordered by timestamp desc (Firestore); but re-sort for safety
    filtered.sort((a, b) => b.timestamp - a.timestamp);
    list.innerHTML = filtered.map(renderPost).join('');
    // Posts carry the .reveal class: register them with the scroll observer,
    // otherwise they stay at opacity 0 and are never shown.
    window.observeReveals?.(list);
  }

  // Stats
  const statPosts = document.getElementById('stat-posts');
  const statAuthors = document.getElementById('stat-authors');
  if (statPosts) statPosts.textContent = feed.length;
  if (statAuthors) {
    const authors = new Set(feed.map(p => (p.uid || p.id)));
    statAuthors.textContent = authors.size;
  }
}

// ══════════════════ CONNECTION STATUS ══════════════════
function setConnectionStatus(state) {
  const dot = document.getElementById('connection-dot');
  const label = document.getElementById('connection-label');
  if (!dot || !label) return;
  if (state === 'live') {
    dot.className = 'connection-dot live';
    label.textContent = t('forum.status.live');
  } else if (state === 'connecting') {
    dot.className = 'connection-dot connecting';
    label.textContent = t('forum.status.connecting');
  } else {
    dot.className = 'connection-dot error';
    label.textContent = t('forum.status.error');
  }
}

function showConnectionError() {
  setConnectionStatus('error');
}

// ══════════════════ UI WIRING ══════════════════
function setupForm() {
  const form = document.getElementById('post-form');
  const submitBtn = form.querySelector('button[type="submit"]');
  const imageInput = document.getElementById('post-image');
  const imageName = document.getElementById('image-name');
  const imagePreview = document.getElementById('image-preview');
  const imageClear = document.getElementById('image-clear');
  const bodyTextarea = document.getElementById('post-body');
  const bodyCount = document.getElementById('body-count');

  bodyTextarea.addEventListener('input', () => {
    bodyCount.textContent = bodyTextarea.value.length;
  });

  imageInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      alert(t('forum.alert.too_large'));
      imageInput.value = '';
      return;
    }
    stagedImageFile = file;
    stagedImageDataUrl = await readImageAsDataURL(file);
    imageName.textContent = file.name;
    imagePreview.src = stagedImageDataUrl;
    imagePreview.classList.remove('hidden');
    imageClear.classList.remove('hidden');
  });

  imageClear.addEventListener('click', () => {
    stagedImageFile = null;
    stagedImageDataUrl = null;
    imageInput.value = '';
    imageName.textContent = '';
    imagePreview.classList.add('hidden');
    imageClear.classList.add('hidden');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUid) {
      alert(t('forum.alert.not_ready'));
      return;
    }
    const name = document.getElementById('post-name').value.trim();
    const category = document.getElementById('post-category').value;
    const title = document.getElementById('post-title').value.trim();
    const body = bodyTextarea.value.trim();
    if (!name || !title || !body) return;

    submitBtn.disabled = true;
    const originalLabel = submitBtn.innerHTML;
    submitBtn.innerHTML = `<span>${escapeHtml(t('forum.submitting'))}…</span>`;

    try {
      await createPost({ name, category, title, body });
      localStorage.setItem('giappone_forum_name', name);
      form.reset();
      bodyCount.textContent = '0';
      stagedImageFile = null;
      stagedImageDataUrl = null;
      imageName.textContent = '';
      imagePreview.classList.add('hidden');
      imageClear.classList.add('hidden');
      document.getElementById('posts-list').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      console.error('[forum] publish failed', err);
      alert(t('forum.alert.publish_failed'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalLabel;
    }
  });

  // Remember name across sessions
  const savedName = localStorage.getItem('giappone_forum_name');
  if (savedName) document.getElementById('post-name').value = savedName;
}

function setupFilters() {
  document.querySelectorAll('.filter-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render();
    });
  });
}

function setupDelegation() {
  document.getElementById('posts-list').addEventListener('click', async (e) => {
    const likeBtn = e.target.closest('[data-like]');
    const deleteBtn = e.target.closest('[data-delete]');

    if (likeBtn) {
      const id = likeBtn.dataset.like;
      const isSeed = likeBtn.dataset.seed === '1';
      if (isSeed) return; // seeds can't be liked (they vanish when real posts arrive)
      if (!currentUid) return;
      const post = currentPosts.find(p => p.id === id);
      if (!post) return;
      try {
        await toggleLike(id, post.likedBy || []);
      } catch (err) {
        console.error('[forum] like failed', err);
      }
    }

    if (deleteBtn) {
      const id = deleteBtn.dataset.delete;
      const imagePath = deleteBtn.dataset.imagePath || null;
      if (!confirm(t('forum.delete.confirm'))) return;
      try {
        await deletePostById(id, imagePath);
      } catch (err) {
        console.error('[forum] delete failed', err);
        alert(t('forum.alert.delete_failed'));
      }
    }
  });
}

// ══════════════════ BOOTSTRAP ══════════════════
function bootstrap() {
  if (!document.getElementById('post-form')) return; // not on forum page

  setConnectionStatus('connecting');
  setupForm();
  setupFilters();
  setupDelegation();
  render(); // show seeds immediately while auth/firestore spin up

  // Anonymous auth — stable UID per browser
  signInAnonymously(auth).catch(err => {
    console.error('[forum] anonymous auth failed', err);
    showConnectionError();
  });

  onAuthStateChanged(auth, (user) => {
    if (user) {
      currentUid = user.uid;
      startPostsSubscription();
      setConnectionStatus('live');
    } else {
      currentUid = null;
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

// Re-render on language switch (categories, time labels, seed posts)
document.addEventListener('i18n:applied', () => {
  if (document.getElementById('posts-list')) {
    // Status label also needs re-translation
    const dot = document.getElementById('connection-dot');
    if (dot) {
      if (dot.classList.contains('live')) setConnectionStatus('live');
      else if (dot.classList.contains('connecting')) setConnectionStatus('connecting');
      else if (dot.classList.contains('error')) setConnectionStatus('error');
    }
    render();
  }
});
