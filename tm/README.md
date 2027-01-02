# tm/ — Bán hàng TTVINA (thương mại) trong web tổng

Bản sao của https://github.com/ttvn-ban-hang/ttvn-ban-hang.github.io (index.html, logo, vendor/).
Mã gốc sửa ở repo đó rồi chép sang đây; đừng sửa riêng ở đây.

- Chạy trong /tm/ thì dùng chung phiên đăng nhập web tổng (storageKey ttpc-khung-auth).
- Tài khoản web tổng (khung_staff.user_id) được quyền của tài khoản bán hàng có profiles.ma_hs = Mã HS
  (máy chủ: hàm public.app_uid() thay cho auth.uid() trong mọi quy tắc của phần bán hàng).
- Admin gắn Mã HS ở Bán hàng TTVINA › Quản trị › Tài khoản.
