/**
 * footer.js — the site footer, rendered from one template.
 *
 * Previously ~120 lines of identical footer markup were pasted into every
 * page, and had already drifted (dead `href=""` links everywhere).
 */

const YEAR = new Date().getFullYear();

const LINK_COLUMNS = [
  {
    title: 'Thông tin',
    links: [
      { label: 'Về chúng tôi', href: 'about.html' },
      { label: 'Chính sách giao hàng', href: 'about.html#giao-hang' },
      { label: 'Chính sách đổi trả', href: 'about.html#doi-tra' },
      { label: 'Bảo mật thông tin', href: 'about.html#bao-mat' },
      { label: 'Điều khoản sử dụng', href: 'about.html#dieu-khoan' },
    ],
  },
  {
    title: 'Tài khoản',
    links: [
      { label: 'Đăng nhập', href: 'login.html' },
      { label: 'Đăng ký', href: 'register.html' },
      { label: 'Giỏ hàng', href: 'cart.html' },
      { label: 'Sản phẩm yêu thích', href: 'wishlist.html' },
      { label: 'Đơn hàng của tôi', href: 'orders.html' },
      { label: 'So sánh sản phẩm', href: 'compare.html' },
    ],
  },
];

const SOCIALS = [
  { label: 'Facebook', icon: 'fa-facebook-f', href: 'https://facebook.com' },
  { label: 'Instagram', icon: 'fa-instagram', href: 'https://instagram.com' },
  { label: 'X (Twitter)', icon: 'fa-x-twitter', href: 'https://x.com' },
  { label: 'YouTube', icon: 'fa-youtube', href: 'https://youtube.com' },
  { label: 'Pinterest', icon: 'fa-pinterest-p', href: 'https://pinterest.com' },
];

export function renderFooter(mount) {
  if (!mount) return;

  mount.outerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer__grid">
          <div>
            <a class="footer__logo" href="index.html">
              <img src="img/logo3.png" alt="ShopVN" width="140" height="42">
            </a>
            <p class="footer__text"><strong>Địa chỉ:</strong> 227 Nguyễn Văn Cừ, Phường 4, Quận 5, TP.HCM</p>
            <p class="footer__text"><strong>Điện thoại:</strong>
              <a href="tel:+84943192824">(+84) 943 192 824</a></p>
            <p class="footer__text"><strong>Email:</strong>
              <a href="mailto:hotro@shopvn.example">hotro@shopvn.example</a></p>
            <p class="footer__text"><strong>Giờ làm việc:</strong> 10:00 – 18:00, Thứ 2 – Thứ 7</p>

            <div class="footer__social">
              ${SOCIALS.map(
                (social) => `
                <a href="${social.href}" target="_blank" rel="noopener noreferrer"
                   aria-label="${social.label}">
                  <i class="fa-brands ${social.icon}" aria-hidden="true"></i>
                </a>`
              ).join('')}
            </div>
          </div>

          ${LINK_COLUMNS.map(
            (column) => `
            <div>
              <h3 class="footer__title">${column.title}</h3>
              <ul class="footer__links">
                ${column.links
                  .map((link) => `<li><a href="${link.href}">${link.label}</a></li>`)
                  .join('')}
              </ul>
            </div>`
          ).join('')}

          <div>
            <h3 class="footer__title">Thanh toán an toàn</h3>
            <p class="footer__text">Chúng tôi hỗ trợ COD, chuyển khoản ngân hàng và ví điện tử.</p>
            <img class="footer__payments" src="img/payment-method.png"
                 alt="Các phương thức thanh toán được hỗ trợ" loading="lazy">
          </div>
        </div>

        <div class="footer__bottom">
          <span>&copy; ${YEAR} ShopVN — Đồ án website bán quần áo.</span>
          <span>Thiết kế &amp; phát triển bởi Đào Duy Anh</span>
        </div>
      </div>
    </footer>
  `;
}
