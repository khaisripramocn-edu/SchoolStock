let currentUser = null;

// โหลด dropdown ผู้เบิก จาก LocalStorage
function loadBorrowersDropdown() {
    let borrowers = JSON.parse(localStorage.getItem('borrowers')) || ["Admin","ครูสมชาย","ครูสายรุ้ง","นักเรียน1","นักเรียน2"];
    localStorage.setItem('borrowers', JSON.stringify(borrowers));

    const select = document.getElementById('borrower-name');
    select.innerHTML = '<option value="">-- เลือกผู้เบิก --</option>';
    borrowers.forEach(b=> {
        const opt = document.createElement('option');
        opt.value = b; opt.textContent = b;
        select.appendChild(opt);
    });
}

// โหลดตารางผู้เบิก
function loadBorrowerTable() {
    const borrowers = JSON.parse(localStorage.getItem('borrowers')) || [];
    const tbody = document.querySelector('#borrower-table tbody');
    tbody.innerHTML = '';
    borrowers.forEach((b,index)=>{
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${b}</td><td><button class="btn btn-sm btn-danger" onclick="deleteBorrower(${index})">ลบ</button></td>`;
        tbody.appendChild(tr);
    });
}

// ลบผู้เบิก
function deleteBorrower(index){
    let borrowers = JSON.parse(localStorage.getItem('borrowers')) || [];
    borrowers.splice(index,1);
    localStorage.setItem('borrowers', JSON.stringify(borrowers));
    loadBorrowersDropdown();
    loadBorrowerTable();
}

document.addEventListener('DOMContentLoaded', () => {
    loadBorrowersDropdown();
    loadBorrowerTable();

    document.getElementById('set-borrower').addEventListener('click', ()=>{
        const name = document.getElementById('borrower-name').value.trim();
        if(!name) { alert("กรุณาเลือกผู้เบิก"); return; }
        currentUser = { username: name };
        document.getElementById('user-section').style.display='block';

        if(name.toLowerCase() === 'admin') {
            document.getElementById('admin-section').style.display='block';
            loadAllBorrows();
        } else {
            document.getElementById('admin-section').style.display='none';
        }

        loadBorrowTable();
        loadStockTable();
    });

    // ฟอร์มเบิก
    document.getElementById('borrow-btn').addEventListener('click', borrowItem);
    document.getElementById('equip-name').addEventListener('input', checkStockBadge);

    // สต็อก
    document.getElementById('stock-add-btn').addEventListener('click', addStock);

    // Export
    document.getElementById('export-pdf').addEventListener('click', exportPDF);
    document.getElementById('export-excel').addEventListener('click', exportExcel);

    // เพิ่มผู้เบิกใหม่
    document.getElementById('add-borrower-btn').addEventListener('click', addBorrower);
});

// เพิ่มผู้เบิกใหม่
function addBorrower(){
    const name = document.getElementById('new-borrower').value.trim();
    if(!name){ alert("กรุณากรอกชื่อผู้เบิก"); return; }
    let borrowers = JSON.parse(localStorage.getItem('borrowers')) || [];
    if(!borrowers.includes(name)) borrowers.push(name);
    localStorage.setItem('borrowers', JSON.stringify(borrowers));
    document.getElementById('new-borrower').value='';
    loadBorrowersDropdown();
    loadBorrowerTable();
}

// ตรวจสอบ Badge สีแดง และแจ้งเตือน
function checkStockBadge(){
    const name = document.getElementById('equip-name').value.trim();
    const stocks = JSON.parse(localStorage.getItem('stocks')) || [];
    const stock = stocks.find(s=>s.name===name);
    const badge = document.getElementById('stock-badge');
    if(stock && stock.qty <= 5){
        badge.style.display='inline-block';
        alert(`อุปกรณ์ "${stock.name}" ใกล้หมด! คงเหลือ ${stock.qty} ชิ้น`);
    } else {
        badge.style.display='none';
    }
}

// --- Borrow item ---
function borrowItem(){
    if(!currentUser) { alert("กรุณาเลือกผู้เบิกก่อน"); return; }

    const name = document.getElementById('equip-name').value.trim();
    const qty = parseInt(document.getElementById('equip-qty').value);
    if(!name || !qty) { alert("กรุณากรอกข้อมูลให้ครบ"); return; }

    const stocks = JSON.parse(localStorage.getItem('stocks')) || [];
    const stock = stocks.find(s=>s.name===name);
    if(!stock){ alert("ไม่พบอุปกรณ์ในสต็อก"); return; }
    if(qty > stock.qty){ alert(`จำนวนเบิกเกินสต็อก (${stock.qty} ชิ้น)`); return; }

    stock.qty -= qty;
    localStorage.setItem('stocks', JSON.stringify(stocks));
    loadStockTable();

    const borrows = JSON.parse(localStorage.getItem('borrows')) || [];
    const date = new Date().toLocaleDateString('th-TH');
    borrows.push({user: currentUser.username, name, qty, date});
    localStorage.setItem('borrows', JSON.stringify(borrows));
    loadBorrowTable();

    document.getElementById('equip-name').value='';
    document.getElementById('equip-qty').value='';
    document.getElementById('stock-badge').style.display='none';
}

// --- Load borrow table ---
function loadBorrowTable(){
    if(!currentUser) return;
    const borrows = JSON.parse(localStorage.getItem('borrows')) || [];
    const tbody = document.querySelector('#borrow-table tbody');
    tbody.innerHTML = '';
    borrows.filter(b=>b.user===currentUser.username).forEach(b=>{
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${b.name}</td><td>${b.qty}</td><td>${b.date}</td>`;
        tbody.appendChild(tr);
    });
}

// --- Export PDF ---
function exportPDF(){
    if(!currentUser) return;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({unit:'pt', format:'a4'});
    const borrows = JSON.parse(localStorage.getItem('borrows')) || [];
    const myBorrows = borrows.filter(b=>b.user===currentUser.username);
    doc.setFontSize(16);
    doc.text(`รายการเบิกอุปกรณ์ของ ${currentUser.username}`, 40, 40);
    doc.setFontSize(12);
    let y=70;
    myBorrows.forEach(b=>{
        doc.text(`${b.date} - ${b.name} จำนวน ${b.qty}`, 40, y);
        y+=20;
        if(y>750){doc.addPage(); y=40;}
    });
    doc.save(`รายการเบิก_${currentUser.username}.pdf`);
}

// --- Export Excel ---
function exportExcel(){
    if(!currentUser) return;
    const borrows = JSON.parse(localStorage.getItem('borrows')) || [];
    const myBorrows = borrows.filter(b=>b.user===currentUser.username);
    const ws = XLSX.utils.json_to_sheet(myBorrows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "BorrowList");
    XLSX.writeFile(wb, `รายการเบิก_${currentUser.username}.xlsx`);
}

// --- Admin stock management ---
function addStock(){
    const name = document.getElementById('stock-name').value.trim();
    const qty = parseInt(document.getElementById('stock-qty').value);
    if(!name || !qty){ alert("กรอกข้อมูลให้ครบ"); return;}
    const stocks = JSON.parse(localStorage.getItem('stocks')) || [];
    const exist = stocks.find(s=>s.name===name);
    if(exist){ exist.qty = qty; }
    else{ stocks.push({name, qty}); }
    localStorage.setItem('stocks', JSON.stringify(stocks));
    loadStockTable();

    document.getElementById('stock-name').value='';
    document.getElementById('stock-qty').value='';
}

function loadStockTable(){
    const stocks = JSON.parse(localStorage.getItem('stocks')) || [];
    const tbody = document.querySelector('#stock-table tbody');
    tbody.innerHTML='';
    stocks.forEach((s,index)=>{
        const tr=document.createElement('tr');
        const warning = s.qty<=5 ? 'text-danger fw-bold' : '';
        tr.innerHTML = `<td>${s.name}</td><td class="${warning}">${s.qty}</td><td><button class="btn btn-sm btn-danger" onclick="deleteStock(${index})">ลบ</button></td>`;
        tbody.appendChild(tr);
    });
}

// ลบสต็อก
function deleteStock(index){
    const stocks = JSON.parse(localStorage.getItem('stocks')) || [];
    stocks.splice(index,1);
    localStorage.setItem('stocks', JSON.stringify(stocks));
    loadStockTable();
}

// --- Admin ดูประวัติการเบิกทั้งหมด ---
function loadAllBorrows(){
    const borrows = JSON.parse(localStorage.getItem('borrows')) || [];
    const tableExists = document.querySelector('#all-borrows-table');
    if(tableExists) tableExists.remove();

    const section = document.createElement('div');
    section.className = 'card mt-4 shadow';
    section.innerHTML = `
      <div class="card-header bg-secondary text-white">ประวัติการเบิกทั้งหมด (Admin)</div>
      <div class="card-body table-responsive">
        <table class="table table-striped table-bordered" id="all-borrows-table">
          <thead class="table-primary">
            <tr><th>ผู้เบิก</th><th>อุปกรณ์</th><th>จำนวน</th><th>วันที่</th></tr>
          </thead>
          <tbody>
            ${borrows.map(b=>`<tr><td>${b.user}</td><td>${b.name}</td><td>${b.qty}</td><td>${b.date}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
    document.querySelector('.container').appendChild(section);
}
