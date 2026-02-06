const STORAGE_KEY = "bookCatalogData.v1";

const dom = {
  addForm: document.getElementById("addForm"),
  tbody: document.getElementById("bookTbody"),
  empty: document.getElementById("emptyState"),
  search: document.getElementById("searchInput"),
  filter: document.getElementById("filterCategory"),
  selectAll: document.getElementById("selectAll"),
  bulkDelete: document.getElementById("bulkDelete"),
  bulkMove: document.getElementById("bulkMove"),
  moveModal: document.getElementById("moveModal"),
  moveInput: document.getElementById("moveCategoryInput"),
  moveCancel: document.getElementById("moveCancel"),
  moveConfirm: document.getElementById("moveConfirm"),
  statSummary: document.getElementById("statSummary"),
  statSelected: document.getElementById("statSelected"),
  statSelectedWrap: document.getElementById("statSelectedWrap"),
  seedDemo: document.getElementById("seedDemo"),
  shelfGrid: document.getElementById("shelfGrid"),
  shelfEmpty: document.getElementById("shelfEmpty"),
  shelfSearch: document.getElementById("shelfSearch"),
  shelfFilter: document.getElementById("shelfFilter"),
  editModal: document.getElementById("editModal"),
  editForm: document.getElementById("editForm"),
  editCancel: document.getElementById("editCancel"),
  editCoverPreview: document.getElementById("editCoverPreview"),
  removeCover: document.getElementById("removeCover"),
  categorySelectAdd: document.getElementById("categorySelectAdd"),
  categorySelectEdit: document.getElementById("categorySelectEdit"),
  addCategoryAdd: document.getElementById("addCategoryAdd"),
  addCategoryEdit: document.getElementById("addCategoryEdit"),
  exportData: document.getElementById("exportData"),
  importFile: document.getElementById("importFile"),
  addBookOpen: document.getElementById("addBookOpen"),
  addModal: document.getElementById("addModal"),
  addCancel: document.getElementById("addCancel"),
  themeToggle: document.getElementById("themeToggle")
};

let state = loadState();
let selection = new Set();

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { books: [] };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed.books) return { books: [] };
    parsed.books = parsed.books.map((b) => ({
      ...b,
      isbn: normalizeIsbn(b.isbn)
    }));
    return parsed;
  } catch {
    return { books: [] };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function normalize(text) {
  return String(text || "").trim();
}

function normalizeIsbn(text) {
  return normalize(text).replace(/-/g, "").replace(/\s+/g, "");
}

function getCategories() {
  const categories = new Set();
  state.books.forEach((b) => {
    if (b.category) categories.add(b.category);
  });
  return Array.from(categories).sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
}

function updateStats() {
  const total = state.books.length;
  const cats = getCategories().length;
  if (dom.statSummary) {
    dom.statSummary.textContent = `总数 ${total} 册 · ${cats} 个分类`;
  }
  dom.statSelected.textContent = selection.size;
  if (dom.statSelectedWrap) {
    dom.statSelectedWrap.style.display = selection.size > 0 ? "block" : "none";
  }
}

function updateCategoryOptions() {
  const categories = getCategories();
  dom.filter.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "";
  allOpt.textContent = "全部分类";
  dom.filter.appendChild(allOpt);
  categories.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = c;
    dom.filter.appendChild(opt);
  });

  const shelfAll = document.createElement("option");
  shelfAll.value = "";
  shelfAll.textContent = "全部分类";
  dom.shelfFilter.innerHTML = "";
  dom.shelfFilter.appendChild(shelfAll);
  categories.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = c;
    dom.shelfFilter.appendChild(opt);
  });

  const addSelect = dom.categorySelectAdd;
  const editSelect = dom.categorySelectEdit;
  [addSelect, editSelect].forEach((sel) => {
    if (!sel) return;
    sel.innerHTML = "";
    const noneOpt = document.createElement("option");
    noneOpt.value = "";
    noneOpt.textContent = "未分类";
    sel.appendChild(noneOpt);
    categories.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      sel.appendChild(opt);
    });
  });

  // no datalist
}

function formatDate(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function render() {
  const query = normalize(dom.search.value).toLowerCase();
  const filter = dom.filter.value;
  const shelfQuery = normalize(dom.shelfSearch.value).toLowerCase();
  const shelfFilter = dom.shelfFilter.value;

  dom.tbody.innerHTML = "";
  const filtered = state.books.filter((b) => {
    const hay = `${b.title} ${b.author} ${b.isbn}`.toLowerCase();
    const matchesQuery = !query || hay.includes(query);
    const matchesCategory = !filter || b.category === filter;
    return matchesQuery && matchesCategory;
  });

  const shelfFiltered = state.books.filter((b) => {
    const hay = `${b.title} ${b.author} ${b.isbn}`.toLowerCase();
    const matchesQuery = !shelfQuery || hay.includes(shelfQuery);
    const matchesCategory = !shelfFilter || b.category === shelfFilter;
    return matchesQuery && matchesCategory;
  });

  renderShelf(shelfFiltered);

  if (filtered.length === 0) {
    dom.empty.style.display = "block";
  } else {
    dom.empty.style.display = "none";
  }

  filtered.forEach((b) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td data-label="选择"><input type="checkbox" data-id="${b.id}" ${selection.has(b.id) ? "checked" : ""}></td>
      <td data-label="封面">${renderThumb(b)}</td>
      <td data-label="书名"><span class="cell-value title">${escapeHtml(b.title)}</span></td>
      <td data-label="作者"><span class="cell-value author">${escapeHtml(b.author)}</span></td>
      <td data-label="ISBN"><span class="cell-value">${escapeHtml(b.isbn || "-")}</span></td>
      <td data-label="分类"><span class="cell-value">${escapeHtml(b.category || "-")}</span></td>
      <td data-label="备注"><span class="cell-value">${escapeHtml(b.note || "-")}</span></td>
      <td data-label="添加时间"><span class="cell-value">${formatDate(b.createdAt)}</span></td>
      <td data-label="操作">
        <button class="ghost" data-edit="${b.id}">
          <svg class="icon" viewBox="0 0 24 24"><path d="M4 20l4-1 10-10-3-3L5 16l-1 4z"/><path d="M13 6l3 3"/></svg>
          编辑
        </button>
        <button class="ghost danger ${selection.has(b.id) ? "" : "hidden"}" data-del="${b.id}">
          <svg class="icon" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M7 6l1 14h8l1-14"/></svg>
          删除
        </button>
      </td>
    `;
    dom.tbody.appendChild(tr);
  });

  const allVisibleIds = filtered.map((b) => b.id);
  dom.selectAll.checked = allVisibleIds.length > 0 && allVisibleIds.every((id) => selection.has(id));
  updateStats();
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function renderThumb(book) {
  if (book.cover) {
    return `<img class="thumb" src="${book.cover}" alt="">`;
  }
  const title = escapeHtml(book.title || "");
  const short = title.slice(0, 4) || "-";
  return `<div class="thumb" style="display:grid;place-items:center;font-size:11px;color:#5b5b5b;">${short}</div>`;
}

function renderShelf(list) {
  dom.shelfGrid.innerHTML = "";
  if (list.length === 0) {
    dom.shelfEmpty.style.display = "block";
    return;
  }
  dom.shelfEmpty.style.display = "none";
  list.forEach((b) => {
    const card = document.createElement("div");
    card.className = `book-card ${selection.has(b.id) ? "book-selected" : ""}`;
    card.setAttribute("data-id", b.id);
    card.innerHTML = `
      <div class="book-cover">${b.cover ? `<img src="${b.cover}" alt="">` : escapeHtml(b.title || "-")}</div>
      <div class="book-title">${escapeHtml(b.title)}</div>
      <div class="book-meta">
        <span>${escapeHtml(b.author || "-")}</span>
        <span>${escapeHtml(b.category || "-")}</span>
      </div>
    `;
    dom.shelfGrid.appendChild(card);
  });
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function addBook(book) {
  state.books.unshift(book);
  saveState();
  updateCategoryOptions();
  render();
}

function removeBooks(ids) {
  state.books = state.books.filter((b) => !ids.includes(b.id));
  ids.forEach((id) => selection.delete(id));
  saveState();
  updateCategoryOptions();
  render();
}

function updateBook(id, updates) {
  const book = state.books.find((b) => b.id === id);
  if (!book) return;
  Object.assign(book, updates);
  saveState();
  updateCategoryOptions();
  render();
}

function openMoveModal() {
  dom.moveInput.value = "";
  dom.moveModal.classList.remove("hidden");
  dom.moveInput.focus();
}

function closeMoveModal() {
  dom.moveModal.classList.add("hidden");
}

function openAddModal() {
  dom.addForm.reset();
  dom.addModal.classList.remove("hidden");
}

function closeAddModal() {
  dom.addModal.classList.add("hidden");
}

let editingId = null;
let editingCoverRemoved = false;

function openEditModal(book) {
  editingId = book.id;
  editingCoverRemoved = false;
  dom.editForm.elements["title"].value = book.title || "";
  dom.editForm.elements["author"].value = book.author || "";
  dom.editForm.elements["isbn"].value = book.isbn || "";
  dom.editForm.elements["categorySelect"].value = book.category || "";
  dom.editForm.elements["note"].value = book.note || "";
  dom.editForm.elements["cover"].value = "";
  if (book.cover) {
    dom.editCoverPreview.innerHTML = `<img src="${book.cover}" alt="">`;
    dom.removeCover.style.display = "inline-flex";
  } else {
    dom.editCoverPreview.textContent = "无封面";
    dom.removeCover.style.display = "none";
  }
  dom.editModal.classList.remove("hidden");
}

function closeEditModal() {
  dom.editModal.classList.add("hidden");
  editingId = null;
}

function seedDemo() {
  const now = Date.now();
  const demo = [
    { title: "人类简史", author: "尤瓦尔·赫拉利", isbn: "9787508684032", category: "工具书", note: "历史/人类" },
    { title: "三体", author: "刘慈欣", isbn: "9787536692930", category: "小说", note: "科幻" },
    { title: "建筑摄影集", author: "杉本博司", isbn: "", category: "写真书", note: "视觉" },
    { title: "国家地理", author: "N/A", isbn: "", category: "杂志", note: "期刊" }
  ];
  demo.forEach((item, idx) => {
    addBook({
      id: crypto.randomUUID(),
      title: item.title,
      author: item.author,
      isbn: item.isbn,
      category: item.category,
      note: item.note,
      createdAt: now - idx * 60000
    });
  });
}

function exportToFile() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    books: state.books
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const date = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}`;
  a.href = url;
  a.download = `book-catalog_${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function importFromFile(file) {
  if (!file) return;
  const text = await file.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    alert("导入失败：不是有效的 JSON 文件。");
    return;
  }
  if (!data || !Array.isArray(data.books)) {
    alert("导入失败：文件格式不正确。");
    return;
  }
  if (!confirm("导入会覆盖当前数据，确定继续吗？")) return;
  const sanitized = data.books
    .filter((b) => b && b.title && b.author)
    .map((b) => ({
      id: b.id || crypto.randomUUID(),
      title: normalize(b.title),
      author: normalize(b.author),
      isbn: normalizeIsbn(b.isbn),
      category: normalize(b.category),
      note: normalize(b.note),
      cover: b.cover || "",
      createdAt: b.createdAt || Date.now()
    }));
  state.books = sanitized;
  selection.clear();
  saveState();
  updateCategoryOptions();
  render();
  alert("导入完成。");
}

// Event bindings

dom.addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = new FormData(dom.addForm);
  const title = normalize(form.get("title"));
  const author = normalize(form.get("author"));
  const isbn = normalizeIsbn(form.get("isbn"));
  const category = normalize(form.get("categorySelect"));
  const note = normalize(form.get("note"));
  const fileInput = dom.addForm.elements["cover"];
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  const cover = await readFileAsDataURL(file);

  if (!title || !author) return;

  addBook({
    id: crypto.randomUUID(),
    title,
    author,
    isbn,
    category,
    note,
    cover,
    createdAt: Date.now()
  });

  dom.addForm.reset();
  closeAddModal();
});

dom.tbody.addEventListener("click", (e) => {
  const editId = e.target.getAttribute("data-edit");
  const delId = e.target.getAttribute("data-del");
  if (delId) {
    if (!confirm("确定删除这本书吗？")) return;
    removeBooks([delId]);
    return;
  }
  if (editId) {
    const book = state.books.find((b) => b.id === editId);
    if (!book) return;
    openEditModal(book);
  }
});

dom.tbody.addEventListener("change", (e) => {
  if (e.target.type !== "checkbox") return;
  const id = e.target.getAttribute("data-id");
  if (!id) return;
  if (e.target.checked) selection.add(id); else selection.delete(id);
  updateStats();
});

dom.shelfGrid.addEventListener("click", (e) => {
  const card = e.target.closest(".book-card");
  if (!card) return;
  const id = card.getAttribute("data-id");
  if (!id) return;
  if (selection.has(id)) selection.delete(id); else selection.add(id);
  render();
});

dom.selectAll.addEventListener("change", () => {
  const check = dom.selectAll.checked;
  const rows = dom.tbody.querySelectorAll("input[type=checkbox][data-id]");
  rows.forEach((cb) => {
    cb.checked = check;
    const id = cb.getAttribute("data-id");
    if (check) selection.add(id); else selection.delete(id);
  });
  updateStats();
});

dom.search.addEventListener("input", render);
dom.filter.addEventListener("change", render);
dom.shelfSearch.addEventListener("input", render);
dom.shelfFilter.addEventListener("change", render);

dom.bulkDelete.addEventListener("click", () => {
  if (selection.size === 0) return alert("请先选择书籍。");
  if (!confirm("确定要批量删除吗？")) return;
  removeBooks(Array.from(selection));
});

dom.bulkMove.addEventListener("click", () => {
  if (selection.size === 0) return alert("请先选择书籍。");
  openMoveModal();
});

dom.moveCancel.addEventListener("click", closeMoveModal);

dom.moveConfirm.addEventListener("click", () => {
  const category = normalize(dom.moveInput.value);
  const ids = Array.from(selection);
  ids.forEach((id) => updateBook(id, { category }));
  closeMoveModal();
});

dom.editCancel.addEventListener("click", closeEditModal);
dom.addCancel.addEventListener("click", closeAddModal);
dom.addBookOpen.addEventListener("click", openAddModal);

dom.removeCover.addEventListener("click", () => {
  editingCoverRemoved = true;
  dom.editCoverPreview.textContent = "无封面";
  dom.removeCover.style.display = "none";
});

function promptNewCategory(defaultValue = "") {
  const name = prompt("请输入新的分类名称", defaultValue);
  if (name === null) return "";
  return normalize(name);
}

dom.addCategoryAdd.addEventListener("click", () => {
  const name = promptNewCategory();
  if (!name) return;
  const opt = new Option(name, name, true, true);
  dom.categorySelectAdd.add(opt);
});

dom.addCategoryEdit.addEventListener("click", () => {
  const name = promptNewCategory();
  if (!name) return;
  const opt = new Option(name, name, true, true);
  dom.categorySelectEdit.add(opt);
});

dom.editForm.elements["cover"].addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const preview = await readFileAsDataURL(file);
  dom.editCoverPreview.innerHTML = `<img src="${preview}" alt="">`;
  dom.removeCover.style.display = "inline-flex";
  editingCoverRemoved = false;
});

dom.editForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!editingId) return;
  const form = new FormData(dom.editForm);
  const title = normalize(form.get("title"));
  const author = normalize(form.get("author"));
  const isbn = normalizeIsbn(form.get("isbn"));
  const category = normalize(form.get("categorySelect"));
  const note = normalize(form.get("note"));
  const fileInput = dom.editForm.elements["cover"];
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  const cover = file ? await readFileAsDataURL(file) : null;

  if (!title || !author) return;

  const updates = { title, author, isbn, category, note };
  if (cover !== null) updates.cover = cover;
  if (editingCoverRemoved) updates.cover = "";
  updateBook(editingId, updates);
  closeEditModal();
});

dom.seedDemo.addEventListener("click", seedDemo);

dom.exportData.addEventListener("click", exportToFile);

dom.importFile.addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  await importFromFile(file);
  e.target.value = "";
});

const THEME_KEY = "bookCatalogTheme";
const sunIcon = `<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>`;
const moonIcon = `<svg class="icon" viewBox="0 0 24 24"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`;

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  if (dom.themeToggle) {
    dom.themeToggle.innerHTML = theme === "dark" ? sunIcon : moonIcon;
  }
  localStorage.setItem(THEME_KEY, theme);
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) {
    applyTheme(saved);
    return;
  }
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark ? "dark" : "light");
}

if (dom.themeToggle) {
  dom.themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

document.querySelectorAll("[data-toggle]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const id = btn.getAttribute("data-toggle");
    const section = document.getElementById(id);
    if (!section) return;
    const panel = section.closest(".collapsible");
    if (!panel) return;
    const isOpen = panel.getAttribute("data-open") !== "false";
    panel.setAttribute("data-open", isOpen ? "false" : "true");
    const label = btn.querySelector(".label");
    if (label) label.textContent = isOpen ? "展开" : "收起";
  });
});

document.querySelectorAll(".panel-head.toggle").forEach((head) => {
  head.addEventListener("click", (e) => {
    if (e.target.matches("input, select, button")) return;
    const targetId = head.getAttribute("data-target");
    const panel = head.closest(".collapsible");
    const btn = head.querySelector(`[data-toggle="${targetId}"]`);
    if (!panel || !btn) return;
    btn.click();
  });
});

// init
updateCategoryOptions();
render();
initTheme();

// Mobile: collapse list by default
if (window.matchMedia("(max-width: 640px)").matches) {
  const listPanel = document.getElementById("listPanel");
  const listToggle = document.querySelector('[data-toggle="listSection"]');
  if (listPanel && listToggle) {
    listPanel.setAttribute("data-open", "false");
    const label = listToggle.querySelector(".label");
    if (label) label.textContent = "展开";
  }
}
