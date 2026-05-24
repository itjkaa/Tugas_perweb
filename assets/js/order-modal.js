document.querySelectorAll("#orderModal").forEach((modal) => {
  modal.innerHTML = `
    <div class="modal-dialog">
      <div class="modal-head">
        <div>
          <h2>Form Pesanan</h2>
          <div id="modalProduct" class="muted"></div>
        </div>
        <button class="icon-btn" type="button" data-close aria-label="Tutup">×</button>
      </div>
      <form id="orderForm" class="order-form">
        <div class="field"><label for="customerName">Nama</label><input id="customerName" name="name" required placeholder="Nama lengkap"></div>
        <div class="field"><label for="customerPhone">Nomor HP</label><input id="customerPhone" name="phone" required placeholder="08xxxxxxxxxx"></div>
        <div class="field"><label for="province">Provinsi</label><select id="province" name="province" required></select></div>
        <div class="field"><label for="regency">Kabupaten/Kota</label><select id="regency" name="regency" required></select></div>
        <div class="field"><label for="district">Kecamatan</label><select id="district" name="district" required></select></div>
        <div class="field"><label for="village">Desa/Kelurahan</label><select id="village" name="village" required></select></div>
        <div class="field full"><label for="address">Alamat Detail</label><textarea id="address" name="address" required placeholder="Nama jalan, nomor rumah, patokan"></textarea></div>
        <div class="field"><label for="size">Ukuran</label><select id="size" name="size" required></select></div>
        <div class="field"><label for="color">Warna</label><select id="color" name="color" required></select></div>
        <div class="field"><label for="qty">Jumlah</label><input id="qty" name="qty" type="number" min="1" value="1" required></div>
        <div class="field"><label for="payment">Pembayaran</label><select id="payment" name="payment" required><option>COD</option><option>Transfer Manual</option><option>Payment Link Mayar.id</option></select></div>
        <div class="field full"><label for="note">Catatan</label><textarea id="note" name="note" placeholder="Opsional"></textarea></div>
        <div class="field full"><button class="btn green" type="submit">Kirim ke WhatsApp</button></div>
      </form>
    </div>
  `;
});
