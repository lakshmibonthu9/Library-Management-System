// Simple frontend-only library system using localStorage
(function(){
  // Helpers
  function qs(id){return document.getElementById(id)}
  function el(tag, cls){const e=document.createElement(tag); if(cls)e.className=cls; return e}

  // Initial data
  function initData(){
    if(!localStorage.getItem('users')){
      const users = [
        {username:'admin',password:'admin',role:'admin',name:'Administrator'},
        {username:'student1',password:'pass',role:'student',name:'Student One'}
      ];
      localStorage.setItem('users',JSON.stringify(users));
    }
    if(!localStorage.getItem('books')){
      const sample = [
        {id:1,title:'Clean Code',author:'Robert C. Martin',isbn:'9780132350884',issued:false},
        {id:2,title:'JavaScript: The Good Parts',author:'Douglas Crockford',isbn:'9780596517748',issued:false}
      ];
      localStorage.setItem('books',JSON.stringify(sample));
    }
    if(!localStorage.getItem('transactions')) localStorage.setItem('transactions',JSON.stringify([]));
  }

  // State
  let currentUser = null;

  // DOM refs
  const loginSection = qs('login-section');
  const adminSection = qs('admin-section');
  const studentSection = qs('student-section');
  const loginMsg = qs('login-msg');

  // Auth
  function login(){
    const role = qs('role-select').value;
    const u = qs('username').value.trim();
    const p = qs('password').value;
    const users = JSON.parse(localStorage.getItem('users')||'[]');
    const found = users.find(x=>x.username===u && x.password===p && x.role===role);
    if(!found){ loginMsg.textContent='Invalid credentials for selected role.'; return; }
    currentUser = found; localStorage.setItem('currentUser',JSON.stringify(found));
    loginMsg.textContent='';
    if(role==='admin') showAdmin(); else showStudent();
  }

  function logout(){ currentUser=null; localStorage.removeItem('currentUser'); showLogin(); }

  // UI switches
  function showLogin(){ loginSection.classList.remove('hidden'); adminSection.classList.add('hidden'); studentSection.classList.add('hidden'); renderLoginPrefill(); }
  function showAdmin(){ loginSection.classList.add('hidden'); adminSection.classList.remove('hidden'); studentSection.classList.add('hidden'); renderAdminBooks(); renderReports(); }
  function showStudent(){ loginSection.classList.add('hidden'); adminSection.classList.add('hidden'); studentSection.classList.remove('hidden'); renderStudentBooks(); renderMyIssued(); }

  function renderLoginPrefill(){
    const u = JSON.parse(localStorage.getItem('currentUser')||'null');
    if(u){ qs('username').value=u.username; qs('role-select').value=u.role; }
  }

  // Book CRUD (admin)
  function getBooks(){ return JSON.parse(localStorage.getItem('books')||'[]'); }
  function saveBooks(b){ localStorage.setItem('books',JSON.stringify(b)); }

  function addBook(){
    const title=qs('book-title').value.trim(); const author=qs('book-author').value.trim(); const isbn=qs('book-isbn').value.trim();
    if(!title||!author||!isbn) return alert('Fill all fields');
    const books=getBooks(); const id=(books.length?Math.max(...books.map(b=>b.id))+1:1);
    books.push({id,title,author,isbn,issued:false}); saveBooks(books);
    qs('book-title').value=''; qs('book-author').value=''; qs('book-isbn').value=''; renderAdminBooks();
  }

  function deleteBook(id){ if(!confirm('Delete this book?')) return; let books=getBooks(); books=books.filter(b=>b.id!==id); saveBooks(books); renderAdminBooks(); renderStudentBooks(); renderReports(); }

  function toggleIssueStatus(id, issuedTo){
    const books=getBooks(); const book=books.find(b=>b.id===id); if(!book) return;
    book.issued = !book.issued;
    saveBooks(books);
  }

  // Transactions: issue/return
  function issueBookToUser(bookId, username){
    const books=getBooks(); const book=books.find(b=>b.id===bookId); if(!book||book.issued) return alert('Book not available');
    book.issued=true; saveBooks(books);
    const tx=JSON.parse(localStorage.getItem('transactions')||'[]');
    tx.push({bookId,username,issuedAt:new Date().toISOString(),returnedAt:null});
    localStorage.setItem('transactions',JSON.stringify(tx)); renderStudentBooks(); renderMyIssued(); renderAdminBooks(); renderReports();
  }

  function returnBook(bookId){
    const books=getBooks(); const book=books.find(b=>b.id===bookId); if(!book) return;
    book.issued=false; saveBooks(books);
    const tx=JSON.parse(localStorage.getItem('transactions')||'[]');
    const last = [...tx].reverse().find(t=>t.bookId===bookId && !t.returnedAt);
    if(last) last.returnedAt=new Date().toISOString();
    localStorage.setItem('transactions',JSON.stringify(tx)); renderMyIssued(); renderStudentBooks(); renderAdminBooks(); renderReports();
  }

  // Renderers
  function renderAdminBooks(){
    const container = qs('admin-books'); container.innerHTML='';
    const q = qs('admin-search').value.trim().toLowerCase();
    const books=getBooks().filter(b=>!q||b.title.toLowerCase().includes(q)||b.author.toLowerCase().includes(q)||b.isbn.toLowerCase().includes(q));
    books.forEach(b=>{
      const item=el('div','book-item');
      const meta=el('div','book-meta'); meta.innerHTML=`<strong>${b.title}</strong> <div class="small">${b.author} • ISBN: ${b.isbn}</div>`;
      const actions=el('div');
      const del=el('button'); del.textContent='Delete'; del.className='secondary'; del.onclick=()=>deleteBook(b.id);
      const issuedFlag = b.issued? 'Issued':'Available';
      const flag = el('div'); flag.textContent=issuedFlag; flag.style.marginRight='8px';
      actions.appendChild(flag); actions.appendChild(del);
      item.appendChild(meta); item.appendChild(actions); container.appendChild(item);
    });
  }

  function renderStudentBooks(){
    const container = qs('student-books'); container.innerHTML='';
    const q = qs('student-search').value.trim().toLowerCase();
    const books=getBooks().filter(b=>!q||b.title.toLowerCase().includes(q)||b.author.toLowerCase().includes(q)||b.isbn.toLowerCase().includes(q));
    const username = (JSON.parse(localStorage.getItem('currentUser')||'null')||{}).username;
    books.forEach(b=>{
      const item=el('div','book-item');
      const meta=el('div','book-meta'); meta.innerHTML=`<strong>${b.title}</strong> <div class="small">${b.author} • ISBN: ${b.isbn}</div>`;
      const actions=el('div');
      if(b.issued){
        const disabled = el('div'); disabled.textContent='Not available'; actions.appendChild(disabled);
      } else {
        const issue = el('button'); issue.textContent='Issue'; issue.onclick=()=>{ if(confirm('Issue this book?')) issueBookToUser(b.id, username); };
        actions.appendChild(issue);
      }
      item.appendChild(meta); item.appendChild(actions); container.appendChild(item);
    });
  }

  function renderMyIssued(){
    const container = qs('my-issued'); container.innerHTML='';
    const username = (JSON.parse(localStorage.getItem('currentUser')||'null')||{}).username;
    const tx = JSON.parse(localStorage.getItem('transactions')||'[]').filter(t=>t.username===username);
    if(!tx.length) container.textContent='No issued books.';
    tx.forEach(t=>{
      const b = getBooks().find(x=>x.id===t.bookId) || {title:'(deleted)'};
      const item=el('div','book-item');
      const meta=el('div','book-meta'); meta.innerHTML=`<strong>${b.title}</strong> <div class="small">Issued: ${new Date(t.issuedAt).toLocaleString()}</div>`;
      const actions=el('div');
      if(!t.returnedAt){ const ret=el('button'); ret.textContent='Return'; ret.onclick=()=>{ if(confirm('Return book?')) returnBook(t.bookId); }; actions.appendChild(ret); }
      else { const done=el('div'); done.textContent='Returned'; actions.appendChild(done); }
      item.appendChild(meta); item.appendChild(actions); container.appendChild(item);
    });
  }

  function renderReports(){
    const container = qs('admin-reports'); container.innerHTML='';
    const books=getBooks(); const total=books.length; const issued=books.filter(b=>b.issued).length; const available=total-issued;
    const tx = JSON.parse(localStorage.getItem('transactions')||'[]');
    const activeUsers = [...new Set(tx.map(t=>t.username))].length;
    container.innerHTML = `<div class="small">Total books: ${total} • Issued: ${issued} • Available: ${available} • Users who borrowed: ${activeUsers}</div>`;
  }

  // Events
  function setup(){
    initData();
    const stored = JSON.parse(localStorage.getItem('currentUser')||'null'); if(stored) { currentUser=stored; if(stored.role==='admin') showAdmin(); else showStudent(); } else showLogin();

    qs('login-btn').addEventListener('click',login);
    qs('logout-admin').addEventListener('click',logout);
    qs('logout-student').addEventListener('click',logout);
    qs('add-book-btn').addEventListener('click',addBook);
    qs('admin-search').addEventListener('input',renderAdminBooks);
    qs('student-search').addEventListener('input',renderStudentBooks);
  }

  // Start
  document.addEventListener('DOMContentLoaded',setup);
})();
