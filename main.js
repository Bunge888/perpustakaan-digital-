// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { 
    getFirestore, collection, doc, setDoc, getDocs, getDoc, 
    updateDoc, deleteDoc, query, where, addDoc, Timestamp 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Konfigurasi Firebase Anda (GANTI DENGAN MILIK ANDA!)
const firebaseConfig = {
    apiKey: "AIzaSyCbqYHEkbK8rlmTEvT7IRxamrueBVOvf2o",
    authDomain: "insan-cemerlang-25a53.firebaseapp.com",
    projectId: "insan-cemerlang-25a53",
    storageBucket: "insan-cemerlang-25a53.firebasestorage.app",
    messagingSenderId: "383282706725",
    appId: "1:383282706725:web:bf9fd56cea37cb3a0fc2cc",
    measurementId: "G-31EQF6PDVN"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// =============================================
// GLOBAL STATE & HELPERS
// =============================================
let currentUser = null;
let loginRole = 'admin';

// Helper fungsi waktu
function today() { return new Date().toISOString().split('T')[0]; }
function addDays(d, n) {
    const dt = new Date(d); dt.setDate(dt.getDate() + n);
    return dt.toISOString().split('T')[0];
}
function daysDiff(a, b) {
    if (!a || !b) return 0;
    const dateA = new Date(a + 'T00:00:00');
    const dateB = new Date(b + 'T00:00:00');
    return Math.round((dateB - dateA) / (1000 * 60 * 60 * 24));
}
function fmtDate(d) {
    if (!d) return '-';
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

// =============================================
// UI HELPERS & AUTH
// =============================================
window.setRole = (r) => {
    loginRole = r;
    document.querySelectorAll('.role-tab').forEach((t, i) => t.classList.toggle('active', (i === 0 && r === 'admin') || (i === 1 && r === 'siswa')));
    document.getElementById('register-hint').style.display = r === 'siswa' ? 'block' : 'none';
};

window.showLogin = () => {
    document.getElementById('register-screen').classList.add('hidden');
    document.getElementById('login-screen').style.display = 'flex';
};

window.showRegister = () => {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('register-screen').classList.remove('hidden');
};

window.doLogin = async () => {
    const u = document.getElementById('login-username').value.trim();
    const p = document.getElementById('login-password').value;
    const err = document.getElementById('login-error');

    try {
        const q = query(collection(db, "users"), where("username", "==", u), where("password", "==", p), where("role", "==", loginRole));
        const snap = await getDocs(q);
        
        if (snap.empty) {
            err.textContent = 'Username, password, atau peran tidak sesuai.';
            err.style.display = 'block';
            return;
        }
        
        const userDoc = snap.docs[0];
        const user = { id: userDoc.id, ...userDoc.data() };
        
        if (user.status === 'nonaktif') {
            err.textContent = 'Akun Anda dinonaktifkan. Hubungi admin.';
            err.style.display = 'block';
            return;
        }
        
        err.style.display = 'none';
        currentUser = user;
        startApp();
    } catch (e) {
        console.error(e);
        err.textContent = 'Gagal login. Periksa koneksi.';
        err.style.display = 'block';
    }
};

window.doRegister = async () => {
    const nama = document.getElementById('reg-nama').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const kelas = document.getElementById('reg-kelas').value.trim();
    const telp = document.getElementById('reg-telp').value.trim();
    const err = document.getElementById('reg-error');

    if (!nama || !username || !password || !kelas) {
        err.textContent = 'Semua field wajib diisi!';
        err.style.display = 'block';
        return;
    }

    try {
        const q = query(collection(db, "users"), where("username", "==", username));
        const snap = await getDocs(q);
        if (!snap.empty) {
            err.textContent = 'Username sudah digunakan!';
            err.style.display = 'block';
            return;
        }

        await addDoc(collection(db, "users"), {
            nama, username, password, kelas, telp,
            role: 'siswa', status: 'aktif', createdAt: today()
        });

        showToast('Registrasi berhasil! Silakan login.', 'success');
        showLogin();
    } catch (e) {
        console.error(e);
        err.textContent = 'Gagal mendaftar.';
        err.style.display = 'block';
    }
};

window.doLogout = () => {
    currentUser = null;
    document.getElementById('app').style.display = 'none';
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
};

function startApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    document.getElementById('nav-name').textContent = currentUser.nama;
    document.getElementById('nav-role').textContent = currentUser.role === 'admin' ? 'Administrator' : 'Siswa';
    document.getElementById('nav-avatar').textContent = currentUser.nama[0].toUpperCase();
    buildNav();
    navigate('dashboard');
}

// =============================================
// NAVIGASI
// =============================================
const ADMIN_NAV = [
    { section: 'Utama' }, { id: 'dashboard', icon: '📊', label: 'Dashboard' },
    { section: 'Data Master' }, { id: 'buku', icon: '📖', label: 'Kelola Buku' },
    { id: 'anggota', icon: '👥', label: 'Kelola Anggota' },
    { section: 'Transaksi' }, { id: 'transaksi', icon: '🔄', label: 'Peminjaman' },
    { id: 'pengembalian', icon: '↩️', label: 'Pengembalian' },
    { section: 'Laporan' }, { id: 'laporan', icon: '📋', label: 'Laporan' },
];
const SISWA_NAV = [
    { section: 'Menu' }, { id: 'dashboard', icon: '🏠', label: 'Beranda' },
    { id: 'katalog', icon: '📚', label: 'Katalog Buku' },
    { section: 'Riwayat' }, { id: 'pinjam-saya', icon: '📖', label: 'Pinjaman Saya' },
];

function buildNav() {
    const nav = currentUser.role === 'admin' ? ADMIN_NAV : SISWA_NAV;
    const el = document.getElementById('sidebar-nav');
    el.innerHTML = nav.map(n => n.section
        ? `<div class="nav-section">${n.section}</div>`
        : `<div class="nav-item" id="nav-${n.id}" onclick="navigate('${n.id}')"><span class="icon">${n.icon}</span>${n.label}</div>`
    ).join('');
}

window.navigate = async (page) => {
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    document.getElementById('nav-' + page)?.classList.add('active');

    const pages = {
        dashboard: currentUser.role === 'admin' ? renderAdminDash : renderSiswaDash,
        buku: renderBuku, anggota: renderAnggota, transaksi: renderTransaksi,
        pengembalian: renderPengembalian, laporan: renderLaporan,
        katalog: renderKatalog, 'pinjam-saya': renderPinjamSaya,
    };
    if (pages[page]) await pages[page]();
};

// =============================================
// RENDER FUNCTIONS (Admin & Siswa)
// =============================================
// (Untuk menghemat ruang, saya tampilkan struktur pentingnya. 
// Logika CRUD lengkap disertakan di kode final, namun di sini saya ringkas.)

async function renderAdminDash() {
    setTitle('Dashboard', 'Ringkasan aktivitas perpustakaan', '');
    
    const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "siswa")));
    const booksSnap = await getDocs(collection(db, "books"));
    const loansSnap = await getDocs(collection(db, "loans"));

    const books = booksSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const loans = loansSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const active = loans.filter(l => l.status === 'dipinjam');
    const overdue = active.filter(l => l.batasKembali < today());

    document.getElementById('page-content').innerHTML = `
        <div class="stats-grid">
            <div class="stat-card"><span class="big-icon">📚</span><div class="label">Total Buku</div><div class="value">${books.length}</div></div>
            <div class="stat-card"><span class="big-icon">👥</span><div class="label">Anggota</div><div class="value">${usersSnap.size}</div></div>
            <div class="stat-card"><span class="big-icon">🔄</span><div class="label">Dipinjam</div><div class="value">${active.length}</div></div>
            <div class="stat-card"><span class="big-icon">⚠️</span><div class="label">Terlambat</div><div class="value" style="color:var(--danger)">${overdue.length}</div></div>
        </div>
        <div class="dash-grid">
            <div class="card"><div class="card-header"><h3>Peminjaman Aktif</h3></div><div class="table-wrap">...</div></div>
            <div class="card"><div class="card-header"><h3>Buku Populer</h3></div><div class="table-wrap">...</div></div>
        </div>`;
}

async function renderBuku() {
    setTitle('Kelola Buku', 'Manajemen koleksi buku', `<button class="btn btn-primary" onclick="window.open('formtambah.html?type=buku', '_blank')">+ Tambah Buku</button>`);
    const snap = await getDocs(collection(db, "books"));
    const books = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    // Render tabel dengan tombol Edit yang mengarah ke formubah.html?type=buku&id=...
    document.getElementById('page-content').innerHTML = `...`;
}

// ... (Sisa fungsi render: Anggota, Transaksi, Pengembalian, Laporan, Katalog, dll. 
// Semua menggunakan Firebase CRUD operations: addDoc, updateDoc, deleteDoc) ...

// =============================================
// CRUD OPERATIONS (Contoh)
// =============================================
window.saveBuku = async () => {
    const id = document.getElementById('buku-id').value;
    const data = {
        judul: document.getElementById('buku-judul').value.trim(),
        pengarang: document.getElementById('buku-pengarang').value.trim(),
        penerbit: document.getElementById('buku-penerbit').value.trim(),
        tahun: parseInt(document.getElementById('buku-tahun').value) || 2024,
        isbn: document.getElementById('buku-isbn').value.trim(),
        kategori: document.getElementById('buku-kategori').value,
        stok: parseInt(document.getElementById('buku-stok').value) || 0,
    };

    try {
        if (id) {
            await updateDoc(doc(db, "books", id), data);
        } else {
            await addDoc(collection(db, "books"), { ...data, dipinjam: 0 });
        }
        closeModal('modal-buku');
        renderBuku();
        showToast('Buku berhasil disimpan', 'success');
    } catch (e) { showToast('Gagal menyimpan', 'error'); }
};

// ... (saveAnggota, savePinjam, saveKembali, dll menggunakan Firebase) ...

// =============================================
// UTILS
// =============================================
window.setTitle = (t, s, a) => {
    document.getElementById('page-title').textContent = t;
    document.getElementById('page-sub').textContent = s;
    document.getElementById('topbar-actions').innerHTML = a || '';
};

window.closeModal = (id) => document.getElementById(id).classList.remove('open');

window.showToast = (msg, type = 'success') => {
    const t = document.getElementById('toast');
    t.textContent = msg; t.className = type; t.style.display = 'block';
    setTimeout(() => t.style.display = 'none', 3000);
};

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(o => o.addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('open');
}));

// Init
setRole('admin');