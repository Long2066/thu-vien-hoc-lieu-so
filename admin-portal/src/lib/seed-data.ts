import type { LibraryDatabase } from "@/types/library";

export const SEED_DATABASE: LibraryDatabase = {
  siteConfig: {
    brandName: "Học Liệu Số",
    tagline: "Thư viện Slide & Giáo án THPT (KNTT) và Slide Đại học chuẩn học thuật",
    supportEmail: "hotro@hoclieuso.vn",
    supportZalo: "0901.234.567",
    hotline: "0901 234 567",
  },
  users: [],
  vouchers: [
    {
      code: "KNTT10",
      percent: 10,
      minOrder: 40000,
      active: true,
      description: "Giảm 10% cho đơn từ 40.000đ (Học liệu THPT KNTT & Đại học)",
    },
    {
      code: "SV20K",
      amount: 20000,
      minOrder: 80000,
      active: true,
      description: "Giảm ngay 20.000đ cho đơn từ 80.000đ",
    },
    {
      code: "CHAOBAN",
      percent: 15,
      minOrder: 0,
      active: true,
      description: "Ưu đãi 15% dành cho thành viên mới",
    },
  ],
  subjects: [
    {
      id: "sub-toan",
      name: "Toán học",
      slug: "toan-hoc",
      icon: "Calculator",
      color: "blue",
      description: "Slide trực quan đồ thị, giáo án 5512 & phiếu bài tập chuẩn KNTT",
      grades: [10, 11, 12],
      chapters: [
        {
          id: "ch-toan-10-1",
          grade: 10,
          semester: "HK1",
          name: "Chương III. Hàm số bậc hai và đồ thị",
          lessons: [
            { id: "les-toan-10-1", code: "Bài 15", name: "Hàm số" },
            { id: "les-toan-10-2", code: "Bài 16", name: "Hàm số bậc hai" },
          ],
        },
        {
          id: "ch-toan-11-1",
          grade: 11,
          semester: "HK2",
          name: "Chương IX. Đạo hàm",
          lessons: [
            { id: "les-toan-11-1", code: "Bài 31", name: "Định nghĩa và ý nghĩa của đạo hàm" },
            { id: "les-toan-11-2", code: "Bài 32", name: "Các quy tắc tính đạo hàm" },
          ],
        },
        {
          id: "ch-toan-12-1",
          grade: 12,
          semester: "HK1",
          name: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số",
          lessons: [
            { id: "les-toan-12-1", code: "Bài 1", name: "Tính đơn điệu và cực trị của hàm số" },
            { id: "les-toan-12-2", code: "Bài 2", name: "Giá trị lớn nhất và giá trị nhỏ nhất của hàm số" },
            { id: "les-toan-12-3", code: "Bài 4", name: "Khảo sát sự biến thiên và vẽ đồ thị của hàm số" },
          ],
        },
      ],
    },
    {
      id: "sub-ngu-van",
      name: "Ngữ văn",
      slug: "ngu-van",
      icon: "BookOpenText",
      color: "rose",
      description: "Slide thẩm mỹ văn học, giáo án gợi mở & phiếu đọc hiểu KNTT",
      grades: [10, 11, 12],
      chapters: [
        {
          id: "ch-van-10-1",
          grade: 10,
          semester: "HK1",
          name: "Bài 1. Sức hấp dẫn của truyện kể",
          lessons: [
            { id: "les-van-10-1", code: "Văn bản 1", name: "Truyện về các vị thần sáng tạo thế giới" },
            { id: "les-van-10-2", code: "Văn bản 2", name: "Tản Viên từ Phán sự lục" },
          ],
        },
        {
          id: "ch-van-11-1",
          grade: 11,
          semester: "HK1",
          name: "Bài 2. Cấu tứ và hình ảnh trong thơ trữ tình",
          lessons: [
            { id: "les-van-11-1", code: "Văn bản 1", name: "Nhớ đồng (Tố Hữu)" },
            { id: "les-van-11-2", code: "Văn bản 2", name: "Tràng giang (Huy Cận)" },
          ],
        },
        {
          id: "ch-van-12-1",
          grade: 12,
          semester: "HK1",
          name: "Bài 1. Khả năng lớn lao của tiểu thuyết",
          lessons: [
            { id: "les-van-12-1", code: "Văn bản 1", name: "Xuân Tóc Đỏ cứu quốc (Vũ Trọng Phụng)" },
            { id: "les-van-12-2", code: "Viết", name: "Viết bài văn nghị luận so sánh, đánh giá hai tác phẩm truyện" },
          ],
        },
      ],
    },
    {
      id: "sub-vat-ly",
      name: "Vật lý",
      slug: "vat-ly",
      icon: "Atom",
      color: "indigo",
      description: "Slide mô phỏng hiện tượng trực quan, sơ đồ lực & thí nghiệm KNTT",
      grades: [10, 11, 12],
      chapters: [
        {
          id: "ch-ly-10-1",
          grade: 10,
          semester: "HK1",
          name: "Chương II. Động học",
          lessons: [
            { id: "les-ly-10-1", code: "Bài 7", name: "Đồ thị độ dịch chuyển – thời gian" },
            { id: "les-ly-10-2", code: "Bài 9", name: "Chuyển động thẳng biến đổi đều" },
          ],
        },
        {
          id: "ch-ly-11-1",
          grade: 11,
          semester: "HK1",
          name: "Chương I. Dao động",
          lessons: [
            { id: "les-ly-11-1", code: "Bài 1", name: "Dao động điều hòa" },
            { id: "les-ly-11-2", code: "Bài 2", name: "Mô tả dao động điều hòa" },
          ],
        },
        {
          id: "ch-ly-12-1",
          grade: 12,
          semester: "HK1",
          name: "Chương I. Vật lý nhiệt",
          lessons: [
            { id: "les-ly-12-1", code: "Bài 1", name: "Cấu trúc của chất. Sự chuyển thể" },
            { id: "les-ly-12-2", code: "Bài 2", name: "Nội năng. Định luật I của nhiệt động lực học" },
          ],
        },
      ],
    },
    {
      id: "sub-hoa-hoc",
      name: "Hóa học",
      slug: "hoa-hoc",
      icon: "FlaskConical",
      color: "emerald",
      description: "Slide mô hình nguyên tử 3D, phản ứng trực quan & phiếu thực hành KNTT",
      grades: [10, 11, 12],
      chapters: [
        {
          id: "ch-hoa-10-1",
          grade: 10,
          semester: "HK1",
          name: "Chương I. Cấu tạo nguyên tử",
          lessons: [
            { id: "les-hoa-10-1", code: "Bài 2", name: "Nguyên tố hóa học" },
            { id: "les-hoa-10-2", code: "Bài 3", name: "Cấu trúc lớp vỏ electron nguyên tử" },
          ],
        },
        {
          id: "ch-hoa-12-1",
          grade: 12,
          semester: "HK1",
          name: "Chương I. Ester – Lipid",
          lessons: [
            { id: "les-hoa-12-1", code: "Bài 1", name: "Ester – Lipid" },
            { id: "les-hoa-12-2", code: "Bài 2", name: "Xà phòng và chất giặt rửa" },
          ],
        },
      ],
    },
    {
      id: "sub-tieng-anh",
      name: "Tiếng Anh",
      slug: "tieng-anh",
      icon: "Languages",
      color: "amber",
      description: "Slide Global Success tương tác, game khởi động & phiếu kỹ năng",
      grades: [10, 11, 12],
      chapters: [
        {
          id: "ch-anh-10-1",
          grade: 10,
          semester: "HK1",
          name: "Unit 1. Family Life",
          lessons: [
            { id: "les-anh-10-1", code: "Lesson 1", name: "Getting Started – Household chores" },
            { id: "les-anh-10-2", code: "Lesson 2", name: "Language – Present Simple & Continuous" },
          ],
        },
        {
          id: "ch-anh-12-1",
          grade: 12,
          semester: "HK1",
          name: "Unit 1. Life Stories We Admire",
          lessons: [
            { id: "les-anh-12-1", code: "Lesson 1", name: "Getting Started & Reading Skills" },
          ],
        },
      ],
    },
    {
      id: "sub-lich-su",
      name: "Lịch sử",
      slug: "lich-su",
      icon: "Landmark",
      color: "slate",
      description: "Slide dòng thời gian trực quan, bản đồ sự kiện & tư liệu chuẩn KNTT",
      grades: [10, 11, 12],
      chapters: [
        {
          id: "ch-su-11-1",
          grade: 11,
          semester: "HK1",
          name: "Chủ đề 1. Cách mạng tư sản và sự phát triển của chủ nghĩa tư bản",
          lessons: [
            { id: "les-su-11-1", code: "Bài 1", name: "Một số vấn đề chung về cách mạng tư sản" },
          ],
        },
        {
          id: "ch-su-12-1",
          grade: 12,
          semester: "HK1",
          name: "Chủ đề 1. Thế giới trong và sau Chiến tranh lạnh",
          lessons: [
            { id: "les-su-12-1", code: "Bài 1", name: "Liên hợp quốc" },
          ],
        },
      ],
    },
    {
      id: "sub-tin-hoc",
      name: "Tin học",
      slug: "tin-hoc",
      icon: "Cpu",
      color: "navy",
      description: "Slide sơ đồ thuật toán, Python & AI thực hành chuẩn KNTT",
      grades: [10, 11, 12],
      chapters: [
        {
          id: "ch-tin-10-1",
          grade: 10,
          semester: "HK2",
          name: "Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính",
          lessons: [
            { id: "les-tin-10-1", code: "Bài 16", name: "Ngôn ngữ lập trình bậc cao và Python" },
          ],
        },
        {
          id: "ch-tin-12-1",
          grade: 12,
          semester: "HK1",
          name: "Chủ đề 1. Máy tính và xã hội tri thức",
          lessons: [
            { id: "les-tin-12-1", code: "Bài 1", name: "Làm quen với Trí tuệ nhân tạo" },
          ],
        },
      ],
    },
    {
      id: "sub-sinh-hoc",
      name: "Sinh học",
      slug: "sinh-hoc",
      icon: "Dna",
      color: "emerald",
      description: "Slide sơ đồ tế bào, di truyền học sinh động & phiếu học tập KNTT",
      grades: [10, 11, 12],
      chapters: [
        {
          id: "ch-sinh-12-1",
          grade: 12,
          semester: "HK1",
          name: "Chương I. Di truyền phân tử",
          lessons: [
            { id: "les-sinh-12-1", code: "Bài 1", name: "DNA và cơ chế tái bản DNA" },
          ],
        },
      ],
    },
  ],
  resources: [
    {
      "id": "res-dh-triet-chuong-2",
      "slug": "slide-triet-hoc-mac-lenin-chuong-2-chu-nghia-duy-vat-bien-chung",
      "title": "Slide Triết học Mác – Lênin (Chương 2): Chủ nghĩa duy vật biện chứng",
      "shortDescription": "Bộ 24 slide thiết kế công phu: Vật chất, Ý thức, 5 hình thức vận động, chuyên đề AI & Mối quan hệ Vật chất – Ý thức.",
      "description": "Bài giảng điện tử Triết học Mác – Lênin Chương 2: Chủ nghĩa duy vật biện chứng (24 slide chuẩn 16:9 Full HD). Trình bày trực quan, thẩm mỹ cao đầy đủ các nội dung cốt lõi: Định nghĩa vật chất của Lênin, Khủng hoảng vật lý học cuối thế kỷ XIX, 5 hình thức vận động của Ph. Ăngghen, Nguồn gốc & bản chất Ý thức, phân tích mở rộng Trí tuệ nhân tạo (AI) có ý thức không, và Mối quan hệ biện chứng giữa Vật chất – Ý thức. Tải về miễn phí tệp PowerPoint (.pptx) gốc chỉnh sửa 100%.",
      "level": "dai-hoc",
      "kind": "slide",
      "formats": [
        "PPTX"
      ],
      "styleTag": "Bài giảng Đại học",
      "tags": [
        "Triết học Mác Lênin",
        "Chủ nghĩa duy vật biện chứng",
        "Chương 2",
        "Miễn phí",
        "Đại cương"
      ],
      "price": 0,
      "slideCount": 24,
      "aspectRatio": "16:9",
      "fileSize": "66.4 MB",
      "software": [
        "PowerPoint 2019+",
        "WPS Office"
      ],
      "editable": true,
      "fontIncluded": true,
      "downloads": 0,
      "rating": 5,
      "reviewCount": 0,
      "featured": true,
      "isNew": true,
      "coverImage": "/uploads/previews/triet-hoc-chuong-2/slide-1.webp",
      "coverTheme": "blue",
      "filePath": "triet-hoc-mac-lenin-chuong-2-chu-nghia-duy-vat-bien-chung.pptx",
      "highlights": [
        "24 slide thiết kế mỹ thuật cao, minh họa lịch sử & sơ đồ học thuật sắc nét",
        "Phủ trọn Chương 2: Vật chất, Vận động, Ý thức, Phép biện chứng & Lý luận nhận thức",
        "Có chuyên đề liên hệ hiện đại: Sóng điện từ, Vật chất tối & AI có ý thức không?",
        "Tải miễn phí 0đ tệp gốc PowerPoint (.pptx) chỉnh sửa hoàn toàn 100%"
      ],
      "previewSlides": [
        {
          "id": "th-c2-1",
          "imageUrl": "/uploads/previews/triet-hoc-chuong-2/slide-1.webp",
          "layout": "cover",
          "theme": "blue",
          "tag": "TRIẾT HỌC MÁC – LÊNIN · CHƯƠNG 2",
          "title": "Chủ nghĩa duy vật biện chứng"
        },
        {
          "id": "th-c2-3",
          "imageUrl": "/uploads/previews/triet-hoc-chuong-2/slide-3.webp",
          "layout": "diagram",
          "theme": "blue",
          "title": "01. Vật chất – Định nghĩa Lênin & Vận động"
        },
        {
          "id": "th-c2-5",
          "imageUrl": "/uploads/previews/triet-hoc-chuong-2/slide-5.webp",
          "layout": "diagram",
          "theme": "blue",
          "title": "Năm hình thức vận động (Ph. Ăngghen)"
        },
        {
          "id": "th-c2-8",
          "imageUrl": "/uploads/previews/triet-hoc-chuong-2/slide-8.webp",
          "layout": "diagram",
          "theme": "blue",
          "title": "Bản chất của Ý thức"
        },
        {
          "id": "th-c2-9",
          "imageUrl": "/uploads/previews/triet-hoc-chuong-2/slide-9.webp",
          "layout": "diagram",
          "theme": "blue",
          "title": "Phân tích: Trí tuệ nhân tạo (AI) có ý thức không?"
        },
        {
          "id": "th-c2-10",
          "imageUrl": "/uploads/previews/triet-hoc-chuong-2/slide-10.webp",
          "layout": "diagram",
          "theme": "blue",
          "title": "Mối quan hệ biện chứng Vật chất & Ý thức"
        }
      ],
      "createdAt": "2026-12-08T08:55:00Z",
      "updatedAt": "2026-12-08T08:55:00Z"
    }
  ],
  orders: [],
  requests: [
    {
      id: "req-1",
      level: "thpt",
      title: "Slide & Giáo án Sinh học 12 KNTT – Bài 2: Gene, quá trình truyền đạt thông tin di truyền",
      details: "Cần hình minh họa quá trình phiên mã và dịch mã trực quan có hiệu ứng từng bước.",
      contact: "gv.minhanh@gmail.com",
      createdAt: "2026-12-05T09:30:00Z",
      status: "IN_PROGRESS",
    },
  ],
};
