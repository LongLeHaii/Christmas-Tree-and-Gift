/*
  FILE LỜI CHÚC: chỉ cần sửa file này, lưu lại rồi tải lại trang (F5).

  Cách viết:
  - Chỉ sửa chữ nằm giữa hai dấu ` `. Giữ nguyên dấu ` và dấu phẩy ở cuối.
  - Được xuống dòng thoải mái, và dùng được cả dấu ' và ".
  - Không dùng dấu ` bên trong lời chúc.
*/

// ===== CÁC HỘP QUÀ: mỗi khối { ... } là một hộp, theo thứ tự từ trái sang phải =====
//   ten     : người nhận, thiệp sẽ ghi "Gửi ...,". Để trống thì ghi "Giáng sinh vui vẻ!"
//   anh     : tên file ảnh trong folder Picture. Để trống thì không có ảnh
//   loiChuc : lời chúc riêng. Để trống thì lấy ngẫu nhiên một câu ở danh sách bên dưới
window.GIFTS = [
  {
    ten: `bạn`,
    anh: `nguoi-tuyet.png`,
    loiChuc: ``,
  },
  {
    ten: `cả nhà`,
    anh: `ngoi-nha-tuyet.png`,
    loiChuc: ``,
  },
  {
    ten: `người thương`,
    anh: `ong-gia-noel.png`,
    loiChuc: ``,
  },
];

// ===== LỜI CHÚC NGẪU NHIÊN: dùng cho hộp để trống loiChuc =====
window.WISHES = [
  `Chúc bạn một mùa Giáng sinh ấm áp bên những người mình thương.`,
  `Mong năm mới mang đến cho bạn thật nhiều sức khỏe, tiếng cười và những chuyến đi đáng nhớ.`,
  `Chúc bạn đêm nay ngủ ngon, sáng mai thức dậy thấy quà ở đầu giường.`,
  `Mong mọi điều bạn âm thầm cố gắng suốt năm qua sẽ sớm được đền đáp.`,
  `Chúc bạn luôn có một nơi để về, một người để nhớ và một cốc ca cao nóng trên tay.`,
  `Cảm ơn bạn vì đã có mặt trong năm nay. Chúc bạn Giáng sinh an lành!`,
];
