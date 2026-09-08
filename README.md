# ShopVN — Website bán quần áo

Website thương mại điện tử tĩnh, viết bằng **HTML + CSS + JavaScript thuần (ES Modules)**.
Không cần build, không framework. Firebase chỉ dùng cho đăng nhập/đăng ký.

---

## Chạy dự án

Site dùng ES Modules và `fetch()`, nên **phải mở qua một máy chủ web** — mở trực tiếp
bằng `file://` sẽ bị trình duyệt chặn.

Chọn một trong các cách sau:

```bash
# 1. Có Node.js
npm start                      # mở http://localhost:5173

# 2. Có Python
python -m http.server 5173

# 3. VS Code
#    cài extension "Live Server" -> chuột phải index.html -> Open with Live Server
```

---

## Cấu trúc thư mục

```
.
├── index.html              # Trang chủ
├── shop.html               # Danh sách sản phẩm (lọc / sắp xếp / phân trang)
├── product.html            # Chi tiết sản phẩm  (?id=prod-01)
├── cart.html               # Giỏ hàng
├── checkout.html           # Thanh toán
├── order-success.html      # Xác nhận đơn hàng
├── orders.html             # Đơn hàng của tôi (tra cứu, mua lại)
├── wishlist.html           # Sản phẩm yêu thích
├── compare.html            # So sánh sản phẩm
├── login.html / register.html
├── about.html              # Giới thiệu + các chính sách
├── 404.html                # Trang không tìm thấy
│
├── data/
│   └── products.json       # Nguồn dữ liệu DUY NHẤT của sản phẩm
│
├── assets/
│   ├── css/
│   │   ├── base.css        # Design token (màu, khoảng cách, font), reset
│   │   ├── components.css  # Nút, thẻ sản phẩm, form, toast, modal, lightbox…
│   │   ├── layout.css      # Header, nav, search, footer, breadcrumb, rail
│   │   └── pages.css       # Bố cục riêng của từng trang
│   │
│   └── js/
│       ├── app.js              # Điểm vào chung cho mọi trang
│       ├── core/               # Tiện ích không phụ thuộc nghiệp vụ
│       │   ├── dom.js          #   $, $$, escapeHtml, delegate, trapFocus…
│       │   ├── format.js       #   Định dạng tiền, ngày, bỏ dấu tiếng Việt
│       │   ├── storage.js      #   localStorage an toàn (bọc try/catch)
│       │   ├── store.js        #   Store nhỏ có subscribe + đồng bộ đa tab
│       │   └── toast.js        #   Thông báo thay cho alert()
│       ├── data/
│       │   └── catalog.js      # Tải, lập chỉ mục, lọc và sắp xếp sản phẩm
│       ├── features/           # Nghiệp vụ
│       │   ├── cart.js         #   Giỏ hàng, phí ship, mã giảm giá
│       │   ├── wishlist.js     #   Danh sách yêu thích
│       │   ├── compare.js      #   So sánh (tối đa 4 sản phẩm)
│       │   ├── reviews.js      #   Đánh giá & nhận xét
│       │   ├── theme.js        #   Giao diện sáng / tối
│       │   ├── firebase.js     #   Khởi tạo Firebase (nạp trễ)
│       │   └── auth.js         #   Đăng nhập / đăng ký / đăng xuất
│       ├── components/         # Thành phần giao diện tái sử dụng
│       │   ├── header.js  footer.js  cart-drawer.js  compare-bar.js
│       │   ├── product-card.js  quick-view.js  lightbox.js  rail.js
│       └── pages/              # Mỗi trang một module, nạp theo yêu cầu
│           ├── home.js  shop.js  product.js  cart.js
│           ├── checkout.js  order-success.js  orders.js
│           ├── wishlist.js  compare.js  about.js
│           └── login.js  register.js
│
├── tests/                  # Test (chỉ dùng khi phát triển)
└── img/                    # Hình ảnh
```

Mỗi trang HTML chỉ chứa phần khung; header và footer do
`assets/js/components/` dựng nên, còn nội dung sản phẩm được render từ
`data/products.json`.

Trang nào chạy module nào được xác định bởi thuộc tính trên thẻ `body`:

```html
<body data-page="shop">
```

`app.js` đọc giá trị đó rồi `import()` đúng module — người dùng vào trang giỏ hàng
không phải tải mã của bộ lọc cửa hàng.

---

## Màu sắc & giao diện

Toàn bộ màu nằm trong các biến CSS ở đầu [assets/css/base.css](assets/css/base.css).
Muốn đổi tông màu cả site, chỉ cần sửa thang `--brand-*` ở một chỗ.

Màu chủ đạo giữ đúng màu teal gốc của dự án:

```css
--brand-600: hsl(176, 88%, 27%);   /* chính là --first-color cũ, #088179 */
```

Các màu chữ và viền cũng lấy từ bản cũ (`--title-color`, `--text-color`,
`--border-color-alt`). Thang `--brand-50 … --brand-900` được dựng quanh màu teal đó
để có đủ sắc độ cho nền, viền và trạng thái hover.

**Giao diện mặc định là sáng.** Site không tự chuyển sang tối theo cài đặt hệ điều hành;
chỉ khi người dùng bấm nút mặt trăng trên header thì mới chuyển, và lựa chọn đó được ghi nhớ.
Nếu muốn site tự đổi theo hệ điều hành, sửa `DEFAULT_THEME` trong
[assets/js/features/theme.js](assets/js/features/theme.js) và đoạn script nhỏ trong `<head>`
của các file HTML.

Bảng màu đã được kiểm tra tương phản theo WCAG: chữ thường đạt AA trở lên
(chữ chính 16:1, chữ phụ 7.2:1, chữ trắng trên nút teal 4.7:1).

---

## Tính năng

**Mua sắm**
- Lọc theo danh mục, thương hiệu, **màu sắc**, khoảng giá, đánh giá, còn hàng, đang giảm giá
- Sắp xếp theo giá, tên, đánh giá, mức giảm — có phân trang
- Toàn bộ bộ lọc lưu trong URL, có thể chia sẻ link và dùng nút Back
- Tìm kiếm tức thì trên header, **gõ không dấu vẫn ra kết quả** (`ao so mi` → `Áo sơ mi`)
- Xem nhanh (quick view) ngay trên danh sách
- **Phóng to ảnh** sản phẩm toàn màn hình, chuyển ảnh bằng phím mũi tên
- Sản phẩm liên quan và "đã xem gần đây"

**So sánh**
- Chọn tối đa 4 sản phẩm từ bất kỳ danh sách nào
- Thanh so sánh nổi ở cuối trang, theo bạn qua mọi trang
- Bảng so sánh giá, đánh giá, tồn kho, màu, size, thông số — **tự tô đậm ô tốt nhất**
  của mỗi dòng (giá rẻ nhất, đánh giá cao nhất, giảm nhiều nhất)

**Đánh giá**
- Chấm sao và viết nhận xét ngay trên trang sản phẩm
- Biểu đồ phân bố số sao, điểm trung bình cập nhật ngay
- Nhận xét mới được gộp với điểm nền của sản phẩm nên một đánh giá không làm
  lệch hẳn trung bình của sản phẩm đã có hàng trăm lượt chấm

**Giỏ hàng & đặt hàng**
- Giỏ hàng trượt ngang mở từ mọi trang, đồng bộ tức thì giữa các tab
- Chọn màu / kích cỡ — mỗi biến thể là một dòng riêng
- Giới hạn theo tồn kho
- Mã giảm giá: `CHAOBAN` (-10%), `FREESHIP`, `SALE50K` (đơn từ 300.000 đ)
- Miễn phí vận chuyển cho đơn từ 500.000 đ
- Form giao hàng có kiểm tra hợp lệ (số điện thoại VN, email), 3 hình thức thanh toán
- Sinh mã đơn hàng và trang xác nhận

**Sau khi đặt hàng**
- Trang **Đơn hàng của tôi**: xem lại toàn bộ đơn đã đặt, trạng thái, chi tiết giao hàng
- Tra cứu theo mã đơn, tên người nhận hoặc tên sản phẩm
- **Mua lại**: nạp lại toàn bộ sản phẩm của đơn cũ vào giỏ, bỏ qua món đã hết hàng

**Khác**
- Danh sách yêu thích
- Giao diện sáng / tối, ghi nhớ lựa chọn
- Trang 404 có ô tìm kiếm
- Responsive, có menu di động
- Bàn phím dùng được: skip link, bẫy focus trong modal, nhãn ARIA

---

## Dữ liệu sản phẩm

Tất cả nằm trong `data/products.json` — hiện có **50 sản phẩm** thuộc 5 danh mục và
23 thương hiệu. Thêm sản phẩm mới = thêm một object:

```json
{
  "id": "prod-51",
  "slug": "ao-thun-basic",
  "name": "Áo thun basic",
  "category": "quan-ao",
  "brand": "ShopVN",
  "price": 199000,
  "oldPrice": 259000,
  "rating": 4.5,
  "reviewCount": 12,
  "stock": 30,
  "sku": "SVN-0051",
  "tags": ["new", "featured"],
  "colors": [{ "name": "Trắng", "hex": "#f4f4f2" }],
  "sizes": ["S", "M", "L"],
  "images": ["img/ao-thun-1.jpg", "img/ao-thun-2.jpg"],
  "description": "Mô tả sản phẩm.",
  "highlights": ["Điểm nổi bật 1", "Điểm nổi bật 2"]
}
```

Sản phẩm sẽ tự xuất hiện ở trang chủ, cửa hàng, tìm kiếm, bộ lọc màu và có trang
chi tiết tại `product.html?id=prod-51` — **không cần sửa file HTML nào**.

Danh mục hợp lệ: `quan-ao`, `giay-dep`, `tui-xach`, `mu-khan`, `phu-kien`.
Thẻ hợp lệ: `featured`, `new`, `popular`, `selling`, `trendy`, `hot`, `deals`.

Đặt `"stock": 0` để sản phẩm hiển thị là **Hết hàng** (nút thêm vào giỏ bị khoá,
và sản phẩm bị loại khi lọc "Chỉ hiện hàng còn").

Các con số trên trang chủ và trang giới thiệu (số sản phẩm, số thương hiệu, điểm
đánh giá trung bình) được tính từ chính file này, không cần sửa tay.

---

## Firebase

Chỉ dùng cho **đăng nhập / đăng ký**. Sản phẩm đọc từ file JSON local, nên site
vẫn chạy đầy đủ ngay cả khi Firebase không kết nối được (khi đó phần tài khoản
im lặng chuyển về trạng thái khách).

Cấu hình nằm trong `assets/js/features/firebase.js`.

> `apiKey` của Firebase Web **không phải là bí mật** — nó là mã định danh dự án và
> bắt buộc phải có trong mã phía client. Thứ thực sự bảo vệ dữ liệu là
> **Security Rules**.

Rules tối thiểu nên đặt cho Realtime Database:

```json
{
  "rules": {
    "Users": {
      "$uid": {
        ".read":  "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid",
        "role":   { ".write": false }
      }
    },
    "Orders": {
      "$uid": {
        ".read":  "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    }
  }
}
```

Dòng `"role": { ".write": false }` là quan trọng: nó chặn việc client tự nâng
quyền cho mình. Việc cấp quyền admin phải làm từ Firebase Console.

---

## Dữ liệu lưu trên trình duyệt

Giỏ hàng, yêu thích, so sánh, đánh giá, lịch sử đơn hàng và lựa chọn giao diện đều
lưu trong `localStorage` với tiền tố `shopvn:`. Nghĩa là chúng **theo từng trình duyệt**,
không đồng bộ giữa các máy — đúng với phạm vi một dự án tĩnh không có backend.

---

## Test

```bash
npm install     # chỉ cài jsdom, dùng cho test
npm test
```

Bốn bộ test, 174 phép kiểm tra:

| Bộ | Nội dung |
|---|---|
| `tests/logic.test.mjs`  | Định dạng giá, lọc/sắp xếp, giá và mã giảm giá, tồn kho, so sánh, đánh giá |
| `tests/pages.test.mjs`  | Render và tương tác trên cả 13 trang (jsdom) |
| `tests/cart.test.mjs`   | Trang giỏ hàng với dữ liệu có sẵn — chạy riêng tiến trình |
| `tests/orders.test.mjs` | Trang đơn hàng với dữ liệu có sẵn — chạy riêng tiến trình |

Test **không cần thiết để chạy website**; site vẫn là HTML/CSS/JS tĩnh.

---

## Những gì đã thay đổi so với bản cũ

**Tổ chức lại**

| | Trước | Sau |
|---|---|---|
| Trang chi tiết | 25 file `details*.html` gần giống hệt nhau (~380 KB) | 1 file `product.html?id=` |
| `index.html` | 2.400 dòng, 91 KB, HTML sản phẩm viết tay | 250 dòng khung, render từ dữ liệu |
| Header / footer | Copy-paste ở mọi trang, đã lệch nhau | 1 template dùng chung |
| Dữ liệu sản phẩm | 3 nguồn mâu thuẫn (2 file HTML + Firebase) | 1 nguồn `data/products.json` |
| CSS | 1 file 1.043 dòng | 4 file theo tầng, có design token |
| Thư viện ngoài | Swiper + SweetAlert2 qua CDN | Bỏ cả hai (dùng CSS scroll-snap và toast tự viết) |

**Sửa lỗi**

- Giỏ hàng định danh sản phẩm bằng **tên** → đổi sang `id` + biến thể; hai sản phẩm
  trùng tên không còn bị gộp
- Giá lưu dưới dạng chuỗi `"280.000 VND"` rồi parse lại bằng regex ở mọi màn hình
  → lưu số nguyên, chỉ định dạng khi hiển thị
- Giỏ hàng, badge trên header và bảng tổng tiền tính riêng nên có thể lệch nhau
  → cùng đọc từ một store
- `cart.html` đánh dấu tab "Cart" đang mở nhưng lại trỏ tới `account.html` (không tồn tại)
- Link nội bộ mở tab mới bằng `target="_blank"`
- HTML dựng bằng nối chuỗi và `onclick="...('${name}')"` — tên sản phẩm chứa dấu
  nháy là hỏng trang → escape toàn bộ, gắn sự kiện bằng event delegation
- Ô tìm kiếm, wishlist, quick view, compare, bộ lọc, sắp xếp trước đây **chỉ là hình trang trí**
- Không có nút mở menu trên di động (có `#nav-menu` nhưng không có JS)
- `@media` viết lồng sai bên trong `:root`
- Truy cập `localStorage` không bọc try/catch → hỏng trang ở chế độ ẩn danh
- Thanh đo độ mạnh mật khẩu không hiện vạch nào khi mật khẩu yếu, nhìn giống ô trống
- Modal xem nhanh gắn thêm listener mỗi lần mở → mở lần hai thêm hàng hai lần
- Nút cam dùng chữ trắng, tương phản chỉ 2.36:1 → đổi sang chữ đậm (6.8:1)

**Bảo mật**

- `register.html` cũ có `<select id="role">` với lựa chọn **"admin"** và ghi thẳng
  giá trị đó vào database — bất kỳ ai cũng có thể tự cấp quyền admin cho mình.
  Đã bỏ hoàn toàn ô chọn quyền; đăng ký luôn ghi `role: "user"`.

**Bổ sung**

- Giỏ hàng trượt, danh sách yêu thích, trang xác nhận đơn hàng
- Form thanh toán thật (trước đây chỉ hiện lại giỏ hàng và một ảnh QR)
- Trang đơn hàng của tôi, so sánh sản phẩm, đánh giá & nhận xét, lọc theo màu,
  phóng to ảnh, trang 404
- Giao diện tối, tìm kiếm gợi ý, mã giảm giá, phân trang, sản phẩm liên quan
- Bộ test tự động

---

Đồ án môn Nhập môn Công nghệ thông tin — Đào Duy Anh.
