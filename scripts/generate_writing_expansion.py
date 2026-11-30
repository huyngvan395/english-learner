# -*- coding: utf-8 -*-
"""Expand Writing Translation (+20 passages -> 50 total: 17 Basic, 17 Intermediate, 16 Advanced)
and create public/data/writing/ielts_writing.json (16 IELTS prompts: 8 Task 1 + 8 Task 2).
Preserves 100% of existing Writing prompt IDs byte-for-byte, and updates writing-meta.json.
"""
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WRITING_DIR = ROOT / "public" / "data" / "writing"


def tr(
    pid: str,
    diff: str,
    title: str,
    category: str,
    passage: str,
    instructions: str,
    checklist: list[str],
    hints: list[tuple[str, str, str]],
    w_min: int,
    w_max: int,
    mins: int,
) -> dict:
    return {
        "id": pid,
        "mode": "translation",
        "difficulty": diff,
        "title": title,
        "category": category,
        "sourceLanguage": "vi",
        "passage": passage,
        "instructions": instructions,
        "checklist": checklist,
        "vocabHints": [
            {"phrase": p, "pos": pos, "meaningVi": m} for p, pos, m in hints
        ],
        "recommendedWords": {"min": w_min, "max": w_max},
        "recommendedMinutes": mins,
    }


def ielts(
    pid: str,
    task: str,
    subtype: str,
    diff: str,
    title: str,
    category: str,
    passage: str,
    instructions: str,
    outline: list[str],
    checklist: list[str],
    hints: list[tuple[str, str, str]],
    data_table: dict | None = None,
) -> dict:
    is_t1 = task == "task1"
    item = {
        "id": pid,
        "mode": "ielts",
        "ieltsTask": task,
        "ieltsSubtype": subtype,
        "difficulty": diff,
        "title": title,
        "category": category,
        "sourceLanguage": "en",
        "passage": passage,
        "instructions": instructions,
        "outlineHints": outline,
        "checklist": checklist,
        "vocabHints": [
            {"phrase": p, "pos": pos, "meaningVi": m} for p, pos, m in hints
        ],
        "recommendedWords": {"min": 150, "max": 210} if is_t1 else {"min": 250, "max": 320},
        "recommendedMinutes": 20 if is_t1 else 40,
    }
    if data_table is not None:
        item["dataTable"] = data_table
    return item


# ==================== +7 TRANSLATION BASIC (wr-tr-b11 .. b17) ====================
NEW_TR_BASIC = [
    tr(
        "wr-tr-b11", "Cơ bản",
        "Đặt phòng khách sạn & hỏi dịch vụ đưa đón sân bay",
        "Du lịch & Dịch vụ",
        "Xin chào bộ phận lễ tân, tôi muốn đặt một phòng đôi có cửa sổ nhìn ra biển cho hai đêm, từ ngày 14 đến ngày 16 tháng Bảy. Tôi sẽ bay tới sân bay địa phương vào lúc 3 giờ chiều ngày 14 và muốn biết khách sạn có cung cấp xe đưa đón sân bay miễn phí không. Ngoài ra, xin vui lòng cho biết giá phòng đã bao gồm bữa sáng tự chọn hay chưa. Cảm ơn quý khách sạn rất nhiều.",
        "Dịch đoạn hội thoại đặt phòng sang tiếng Anh giao tiếp lịch sự, dùng cấu trúc yêu cầu lịch sự ('I would like to...', 'Could you please let me know...').",
        [
            "Nêu rõ yêu cầu đặt 1 phòng đôi view biển cho 2 đêm (14–16/7)",
            "Thông báo giờ hạ cánh (3:00 P.M. ngày 14) và hỏi về xe đưa đón sân bay miễn phí",
            "Hỏi xem giá phòng đã bao gồm bữa sáng tự chọn (buffet breakfast) chưa",
            "Giữ giọng văn lịch sự, tự nhiên khi liên hệ lễ tân khách sạn",
        ],
        [
            ("double room with an ocean view", "phrase", "phòng đôi hướng biển"),
            ("complimentary airport shuttle", "phrase", "xe đưa đón sân bay miễn phí"),
            ("check-in / stay for two nights", "phrase", "lưu trú hai đêm"),
            ("be included in the room rate", "phrase", "đã bao gồm trong giá phòng"),
            ("buffet breakfast", "n", "bữa sáng tự chọn"),
            ("front desk / reception", "n", "bộ phận lễ tân"),
        ],
        55, 85, 8,
    ),
    tr(
        "wr-tr-b12", "Cơ bản",
        "Xin nghỉ ốm một ngày & bàn giao công việc ngắn",
        "Giao tiếp công sở",
        "Chào chị Lan, sáng nay em bị cảm lạnh khá nặng và hơi sốt nên không thể tới văn phòng làm việc được. Em xin phép nghỉ ốm một ngày hôm nay để đi khám bác sĩ và nghỉ ngơi. Toàn bộ bảng báo giá cho khách hàng Minh Khang em đã lưu sẵn trong thư mục chung trên Google Drive, và anh Hùng sẽ hỗ trợ kiểm tra giúp nếu khách cần gấp. Em sẽ đọc tin nhắn khi thấy khỏe hơn và quay lại làm việc vào ngày mai.",
        "Dịch tin nhắn/email xin nghỉ ốm sang tiếng Anh công sở tự nhiên, rõ ràng và có trách nhiệm bàn giao công việc.",
        [
            "Trình bày lý do xin nghỉ ốm (cảm lạnh nặng, hơi sốt) nên không thể đến văn phòng",
            "Xin phép nghỉ 1 ngày hôm nay để đi khám và nghỉ ngơi",
            "Thông báo vị trí lưu bảng báo giá (thư mục chung Google Drive) và người hỗ trợ tạm (Hùng)",
            "Cam kết phản hồi khi khỏe hơn và đi làm lại vào ngày mai",
        ],
        [
            ("come down with a bad cold", "phrase", "bị cảm lạnh khá nặng"),
            ("take a sick day", "phrase", "xin nghỉ ốm một ngày"),
            ("price quotation", "n", "bảng báo giá"),
            ("shared folder", "n", "thư mục chung"),
            ("cover for me / assist if urgent", "phrase", "hỗ trợ thay nếu cần gấp"),
            ("return to work tomorrow", "phrase", "quay lại làm việc vào ngày mai"),
        ],
        60, 95, 8,
    ),
    tr(
        "wr-tr-b13", "Cơ bản",
        "Chia sẻ thói quen tự học tiếng Anh mỗi sáng",
        "Học tập & Phát triển bản thân",
        "Mỗi buổi sáng, tôi thức dậy sớm hơn ba mươi phút để luyện tiếng Anh trước khi đi làm. Tôi thường nghe một đoạn podcast ngắn trong lúc pha cà phê, sau đó ghi chú lại khoảng năm từ vựng hoặc cụm từ mới vào sổ tay. Nhờ duy trì thói quen đơn giản này suốt sáu tháng qua, khả năng nghe hiểu và phát âm của tôi đã tiến bộ rõ rệt. Tôi tin rằng học đều đặn mỗi ngày hiệu quả hơn nhiều so với việc học dồn vào cuối tuần.",
        "Dịch đoạn văn chia sẻ thói quen học tập sang tiếng Anh mạch lạc, chia đúng thì hiện tại đơn cho thói quen và hiện tại hoàn thành cho kết quả đạt được.",
        [
            "Nêu thói quen dậy sớm hơn 30 phút mỗi sáng để học tiếng Anh trước giờ làm",
            "Mô tả 2 hoạt động cụ thể: nghe podcast lúc pha cà phê và ghi chép 5 từ/cụm mới",
            "Dùng thì Hiện tại hoàn thành cho kết quả tiến bộ rõ rệt sau 6 tháng duy trì",
            "Nêu nhận định: học đều đặn mỗi ngày hiệu quả hơn học dồn vào cuối tuần",
        ],
        [
            ("wake up thirty minutes earlier", "phrase", "thức dậy sớm hơn 30 phút"),
            ("jot down new vocabulary", "phrase", "ghi chú nhanh từ vựng mới"),
            ("maintain a simple habit", "phrase", "duy trì một thói quen đơn giản"),
            ("improve noticeably", "phrase", "tiến bộ rõ rệt"),
            ("listening comprehension", "n", "khả năng nghe hiểu"),
            ("cram on weekends", "phrase", "học dồn vào cuối tuần"),
        ],
        65, 100, 9,
    ),
    tr(
        "wr-tr-b14", "Cơ bản",
        "Nhờ bộ phận IT sửa lỗi máy in & Wi-Fi văn phòng",
        "Công nghệ văn phòng",
        "Chào đội hỗ trợ IT, chiếc máy in ở tầng ba văn phòng chúng tôi đang báo lỗi kẹt giấy liên tục từ sáng nay và không thể in tài liệu cuộc họp được. Ngoài ra, tín hiệu Wi-Fi tại phòng họp số hai cũng rất yếu và hay bị ngắt kết nối giữa chừng. Mong các bạn có thể ghé kiểm tra giúp chúng tôi trước 2 giờ chiều nay vì nhóm có buổi gặp khách hàng lúc 3 giờ. Cảm ơn đội hỗ trợ nhiều nhé.",
        "Dịch tin nhắn báo lỗi kỹ thuật cho phòng IT bằng câu tiếng Anh gọn gàng, lịch sự và chính xác từ vựng thiết bị văn phòng.",
        [
            "Báo sự cố máy in tầng 3 bị kẹt giấy liên tục từ sáng nên không in được tài liệu họp",
            "Báo thêm lỗi Wi-Fi yếu và hay mất kết nối tại phòng họp số 2",
            "Đề nghị đội IT kiểm tra trước 2:00 P.M. vì có buổi gặp khách lúc 3:00 P.M.",
            "Dùng văn phong đồng nghiệp lịch sự, rõ ràng",
        ],
        [
            ("paper jam error", "n", "lỗi kẹt giấy"),
            ("keep disconnecting", "phrase", "liên tục bị ngắt kết nối"),
            ("weak Wi-Fi signal", "phrase", "tín hiệu Wi-Fi yếu"),
            ("stop by and take a look", "phrase", "ghé qua kiểm tra giúp"),
            ("client meeting", "n", "buổi gặp khách hàng"),
            ("print meeting handouts", "phrase", "in tài liệu cuộc họp"),
        ],
        60, 95, 8,
    ),
    tr(
        "wr-tr-b15", "Cơ bản",
        "Mời đồng nghiệp tham dự tiệc chia tay thành viên trong nhóm",
        "Giao tiếp công sở",
        "Chào mọi người, thứ Sáu tuần này là ngày làm việc cuối cùng của Minh tại công ty trước khi bạn ấy chuyển sang Singapore làm việc. Để cảm ơn những đóng góp nhiệt tình của Minh trong suốt ba năm qua, phòng mình sẽ tổ chức một bữa tiệc tối thân mật tại nhà hàng Hoa Sen vào lúc 6 giờ 30 tối thứ Sáu. Mong mọi người xác nhận tham dự trước trưa thứ Tư để mình đặt bàn trước nhé.",
        "Dịch thông báo mời tiệc chia tay sang tiếng Anh tự nhiên, ấm áp và đúng ngữ cảnh đồng nghiệp thân thiện.",
        [
            "Thông báo thứ Sáu tuần này là ngày làm việc cuối của Minh trước khi sang Singapore",
            "Nêu mục đích bữa tiệc: cảm ơn đóng góp của Minh trong 3 năm qua",
            "Ghi đầy đủ thời gian (6:30 P.M. thứ Sáu) và địa điểm (nhà hàng Hoa Sen)",
            "Nhờ mọi người xác nhận tham dự trước trưa thứ Tư để đặt bàn",
        ],
        [
            ("farewell dinner", "n", "bữa tiệc tối chia tay"),
            ("relocate to Singapore", "phrase", "chuyển công tác sang Singapore"),
            ("dedicated contributions", "phrase", "những đóng góp nhiệt tình"),
            ("cozy / casual gathering", "phrase", "buổi tụ họp thân mật"),
            ("confirm your attendance", "phrase", "xác nhận tham dự"),
            ("book a table in advance", "phrase", "đặt bàn trước"),
        ],
        60, 95, 8,
    ),
    tr(
        "wr-tr-b16", "Cơ bản",
        "Hỏi đổi lịch hẹn khám nha khoa qua điện thoại/tin nhắn",
        "Đời sống & Giao tiếp",
        "Xin chào phòng khám Nha khoa An Tâm, tôi tên là Nam và tôi có lịch hẹn lấy cao răng vào lúc 10 giờ sáng thứ Bảy tuần này. Tuy nhiên, tôi vừa có một chuyến công tác đột xuất ở Đà Nẵng vào cuối tuần nên không thể đến đúng hẹn được. Xin hỏi phòng khám có thể dời lịch hẹn của tôi sang chiều thứ Ba tuần sau, khoảng sau 4 giờ chiều được không? Xin cảm ơn và mong sớm nhận được phản hồi.",
        "Dịch tin nhắn xin dời lịch hẹn sang tiếng Anh lịch sự, chính xác cụm từ đặt/dời lịch hẹn.",
        [
            "Giới thiệu tên và thông tin lịch hẹn hiện tại (lấy cao răng lúc 10:00 sáng thứ Bảy)",
            "Nêu lý do không thể đến (chuyến công tác đột xuất tại Đà Nẵng vào cuối tuần)",
            "Đề nghị dời lịch sang chiều thứ Ba tuần sau (sau 4:00 P.M.)",
            "Kết thúc lịch sự mong sớm nhận phản hồi",
        ],
        [
            ("dental cleaning appointment", "n", "lịch hẹn lấy cao răng"),
            ("unexpected business trip", "phrase", "chuyến công tác đột xuất"),
            ("make it to the appointment", "phrase", "đến đúng lịch hẹn"),
            ("reschedule my appointment", "phrase", "dời lịch hẹn của tôi"),
            ("next Tuesday afternoon", "phrase", "chiều thứ Ba tuần sau"),
            ("look forward to your reply", "phrase", "mong sớm nhận được phản hồi"),
        ],
        60, 95, 8,
    ),
    tr(
        "wr-tr-b17", "Cơ bản",
        "Viết đánh giá tích cực cho một ứng dụng học tập mới",
        "Công nghệ & Học tập",
        "Tôi đã sử dụng ứng dụng học từ vựng này được hơn hai tháng và thực sự rất hài lòng với giao diện gọn gàng, dễ dùng của nó. Tính năng nhắc ôn tập hàng ngày giúp tôi nhớ từ lâu hơn mà không cảm thấy áp lực. Đặc biệt, phần phát âm mẫu rất rõ ràng và có ví dụ sát với tình huống công việc thực tế. Tôi chỉ mong bản cập nhật tới sẽ bổ sung thêm chế độ học ngoại tuyến khi đi máy bay.",
        "Dịch bài đánh giá ứng dụng sang tiếng Anh tự nhiên, kết hợp khen ngợi cụ thể và góp ý xây dựng lịch sự.",
        [
            "Nêu thời gian sử dụng (hơn 2 tháng) và sự hài lòng về giao diện gọn gàng, dễ dùng",
            "Khen tính năng nhắc ôn tập hàng ngày giúp nhớ lâu mà không áp lực",
            "Nêu điểm cộng về phát âm mẫu rõ ràng và ví dụ sát thực tế công việc",
            "Đề xuất bổ sung chế độ học ngoại tuyến (offline mode) cho bản cập nhật tới",
        ],
        [
            ("clean and user-friendly interface", "phrase", "giao diện gọn gàng, dễ dùng"),
            ("daily review reminder", "phrase", "tính năng nhắc ôn tập hàng ngày"),
            ("retain vocabulary longer", "phrase", "nhớ từ vựng lâu hơn"),
            ("realistic workplace examples", "phrase", "ví dụ sát tình huống công việc thực tế"),
            ("offline study mode", "phrase", "chế độ học ngoại tuyến"),
            ("upcoming update", "n", "bản cập nhật tới"),
        ],
        65, 100, 9,
    ),
]

# ==================== +7 TRANSLATION INTERMEDIATE (wr-tr-m11 .. m17) ====================
NEW_TR_INTERMEDIATE = [
    tr(
        "wr-tr-m11", "Trung bình",
        "Đề xuất áp dụng mô hình làm việc kết hợp (Hybrid Work)",
        "Quản trị & Công sở",
        "Sau giai đoạn thử nghiệm kéo dài ba tháng, mô hình làm việc kết hợp ba ngày tại văn phòng và hai ngày làm việc từ xa đã mang lại nhiều tín hiệu tích cực cho đội ngũ thiết kế. Thời gian di chuyển giảm giúp nhân viên tập trung sâu hơn vào các đầu việc sáng tạo, đồng thời mức độ hài lòng trong công việc cũng tăng đáng kể. Tuy nhiên, để tránh gián đoạn trao đổi giữa các bộ phận, chúng tôi đề xuất quy định thứ Ba và thứ Năm là hai ngày cố định toàn đội có mặt tại văn phòng để họp tiến độ và đánh giá sản phẩm trực tiếp.",
        "Dịch bản đề xuất công sở sang tiếng Anh chuyên nghiệp, sử dụng mạch chuyển ý mượt mà giữa kết quả thí điểm và giải pháp phối hợp nhóm.",
        [
            "Nêu kết quả tích cực sau 3 tháng thử nghiệm mô hình hybrid (3 ngày văn phòng / 2 ngày từ xa)",
            "Chỉ ra 2 lợi ích: giảm thời gian di chuyển giúp tập trung sáng tạo & tăng mức độ hài lòng",
            "Đề xuất giải pháp tránh gián đoạn trao đổi: chốt thứ Ba & thứ Năm là ngày họp trực tiếp",
            "Dùng từ nối học thuật/công sở ('Following...', 'However...', 'in order to...') tự nhiên",
        ],
        [
            ("three-month pilot period", "phrase", "giai đoạn thử nghiệm ba tháng"),
            ("hybrid work model", "n", "mô hình làm việc kết hợp"),
            ("reduced commute time", "phrase", "thời gian di chuyển giảm"),
            ("job satisfaction", "n", "mức độ hài lòng trong công việc"),
            ("prevent communication gaps", "phrase", "tránh gián đoạn trao đổi"),
            ("in-person progress reviews", "phrase", "họp đánh giá tiến độ trực tiếp"),
        ],
        90, 130, 12,
    ),
    tr(
        "wr-tr-m12", "Trung bình",
        "Mở đầu bài thuyết trình ra mắt tính năng ứng dụng mới",
        "Thuyết trình & Công nghệ",
        "Chào mừng quý đối tác và anh chị đồng nghiệp đã có mặt trong buổi giới thiệu sản phẩm hôm nay. Trong suốt năm qua, chúng tôi đã lắng nghe hàng nghìn phản hồi từ người dùng doanh nghiệp về nhu cầu tự động hóa quy trình lập hóa đơn và theo dõi công nợ. Chính vì vậy, hôm nay tôi rất hào hứng được giới thiệu phiên bản SmartLedger 3.0 — giải pháp giúp rút ngắn thời gian xử lý chứng từ tới sáu mươi phần trăm nhờ công nghệ nhận diện ký tự thông minh. Trong mười lăm phút tới, chúng ta sẽ cùng xem bản demo trực tiếp và thảo luận về lộ trình triển khai cho từng quy mô doanh nghiệp.",
        "Dịch lời mở đầu bài thuyết trình sang tiếng Anh thương mại truyền cảm hứng, ngắn gọn, có nhịp điệu nói tự nhiên trước khán giả.",
        [
            "Chào mừng đối tác và đồng nghiệp tham dự buổi giới thiệu sản phẩm",
            "Nêu bối cảnh lắng nghe hàng nghìn phản hồi về tự động hóa hóa đơn và theo dõi công nợ",
            "Giới thiệu SmartLedger 3.0 giúp rút ngắn 60% thời gian xử lý nhờ nhận diện ký tự thông minh",
            "Nêu lộ trình 15 phút tiếp theo: xem demo trực tiếp và thảo luận kế hoạch triển khai",
        ],
        [
            ("automate invoicing workflows", "phrase", "tự động hóa quy trình lập hóa đơn"),
            ("track accounts receivable", "phrase", "theo dõi công nợ"),
            ("cut processing time by 60%", "phrase", "rút ngắn 60% thời gian xử lý"),
            ("optical character recognition", "n", "công nghệ nhận diện ký tự"),
            ("walk through a live demo", "phrase", "xem bản demo trực tiếp"),
            ("rollout roadmap", "n", "lộ trình triển khai"),
        ],
        95, 135, 12,
    ),
    tr(
        "wr-tr-m13", "Trung bình",
        "Khiếu nại hãng hàng không về thất lạc hành lý trong chuyến công tác",
        "Du lịch & Khiếu nại",
        "Kính gửi Bộ phận Chăm sóc Khách hàng, tôi viết thư này để phản ánh về việc chiếc vali ký gửi của tôi bị thất lạc trên chuyến bay VN218 từ Hà Nội đi Tokyo vào ngày 10 tháng Mười. Dù tôi đã điền đầy đủ biên bản khai báo tại sân bay Narita ngay khi hạ cánh, đến nay đã hơn 48 giờ tôi vẫn chưa nhận được bất kỳ cập nhật nào về vị trí hành lý. Vì trong vali có toàn bộ trang phục công sở và tài liệu phục vụ hội nghị ngày mai, tôi buộc phải mua sắm các vật dụng thiết yếu thay thế. Đề nghị quý hãng ưu tiên truy tìm hành lý khẩn cấp và hướng dẫn thủ tục bồi hoàn các chi phí phát sinh này.",
        "Dịch thư khiếu nại sang tiếng Anh trang trọng, dứt khoát nhưng lịch sự, đúng văn phong khách hàng doanh nhân.",
        [
            "Nêu rõ mã chuyến bay VN218 (Hà Nội – Tokyo, 10/10) và tình trạng thất lạc hành lý ký gửi",
            "Phản ánh việc đã khai báo tại sân bay Narita nhưng sau 48 giờ vẫn chưa có cập nhật",
            "Giải thích tác động: trang phục & tài liệu hội nghị ở trong vali nên phải mua đồ thay thế",
            "Yêu cầu hãng ưu tiên truy tìm gấp và hướng dẫn hoàn trả chi phí phát sinh",
        ],
        [
            ("checked baggage / luggage", "n", "hành lý ký gửi"),
            ("file a missing-baggage report", "phrase", "điền biên bản khai báo thất lạc"),
            ("receive no status update", "phrase", "chưa nhận được cập nhật tình trạng"),
            ("essential replacement items", "phrase", "các vật dụng thiết yếu thay thế"),
            ("prioritize locating my suitcase", "phrase", "ưu tiên truy tìm vali của tôi"),
            ("reimbursement procedure", "n", "thủ tục bồi hoàn chi phí"),
        ],
        95, 140, 12,
    ),
    tr(
        "wr-tr-m14", "Trung bình",
        "Thông báo chuyển đổi dữ liệu sang hệ thống lưu trữ đám mây mới",
        "Công nghệ & Vận hành",
        "Nhằm nâng cao mức độ bảo mật và khả năng truy cập từ xa cho toàn công ty, phòng Công nghệ Thông tin sẽ tiến hành chuyển toàn bộ dữ liệu dự án từ máy chủ nội bộ sang nền tảng đám mây CloudVault vào cuối tuần này. Quá trình di chuyển dữ liệu bắt đầu lúc 10 giờ tối thứ Sáu và dự kiến hoàn tất trước 6 giờ sáng Chủ Nhật. Trong thời gian này, nhân viên sẽ tạm thời không thể chỉnh sửa các tệp dùng chung. Trước khi tan làm ngày thứ Sáu, vui lòng sao lưu mọi bản nháp quan trọng trên máy cá nhân và đăng xuất khỏi phần mềm quản lý tài liệu.",
        "Dịch thông báo kỹ thuật nội bộ sang tiếng Anh mạch lạc, rõ ràng mốc thời gian và các bước nhân viên cần thực hiện.",
        [
            "Nêu mục tiêu nâng cao bảo mật và truy cập từ xa khi chuyển sang nền tảng CloudVault",
            "Ghi rõ khung thời gian chuyển đổi (10:00 P.M. thứ Sáu → trước 6:00 A.M. Chủ Nhật)",
            "Cảnh báo tạm thời không thể chỉnh sửa các tệp dùng chung trong thời gian di chuyển",
            "Nhắc nhân viên sao lưu bản nháp quan trọng và đăng xuất trước khi tan làm thứ Sáu",
        ],
        [
            ("migrate project data", "phrase", "chuyển đổi dữ liệu dự án"),
            ("on-premise / local server", "n", "máy chủ nội bộ"),
            ("cloud storage platform", "n", "nền tảng lưu trữ đám mây"),
            ("temporarily unavailable for editing", "phrase", "tạm thời không thể chỉnh sửa"),
            ("back up critical drafts", "phrase", "sao lưu các bản nháp quan trọng"),
            ("log out of the system", "phrase", "đăng xuất khỏi hệ thống"),
        ],
        90, 130, 12,
    ),
    tr(
        "wr-tr-m15", "Trung bình",
        "Đàm phán điều chỉnh thời hạn giao hàng & chiết khấu với nhà cung cấp",
        "Thương mại & Đàm phán",
        "Cảm ơn anh đã gửi bảng báo giá chi tiết cho đơn hàng 5.000 bộ bao bì giấy thân thiện môi trường của công ty chúng tôi. Chúng tôi rất ấn tượng với chất lượng mẫu thử và mong muốn hợp tác lâu dài cùng quý công ty cho cả năm tài chính tới. Tuy nhiên, do chiến dịch bán hàng mùa lễ hội năm nay khởi động sớm hơn dự kiến, chúng tôi cần nhận đợt giao hàng đầu tiên gồm 2.000 bộ chậm nhất vào ngày 15 tháng Mười Một. Nếu quý công ty có thể đáp ứng tiến độ này và xem xét mức chiết khấu 5% cho đơn đặt hàng số lượng lớn, chúng tôi sẵn sàng ký hợp đồng ngay trong tuần này.",
        "Dịch email đàm phán B2B sang tiếng Anh lịch sự, khéo léo kết hợp lời khen mẫu thử với điều kiện tiến độ và chiết khấu.",
        [
            "Cảm ơn báo giá cho 5.000 bộ bao bì thân thiện môi trường và khen chất lượng mẫu thử",
            "Bày tỏ mong muốn hợp tác lâu dài trong năm tài chính tới",
            "Yêu cầu đợt giao đầu 2.000 bộ chậm nhất ngày 15/11 vì chiến dịch lễ hội bắt đầu sớm",
            "Đề xuất chiết khấu 5% cho đơn số lượng lớn đổi lại cam kết ký hợp đồng ngay trong tuần",
        ],
        [
            ("eco-friendly paper packaging", "n", "bao bì giấy thân thiện môi trường"),
            ("upcoming fiscal year", "n", "năm tài chính tới"),
            ("initial shipment / first batch", "n", "đợt giao hàng đầu tiên"),
            ("meet this delivery timeline", "phrase", "đáp ứng tiến độ giao hàng này"),
            ("bulk order discount", "n", "chiết khấu đơn hàng số lượng lớn"),
            ("finalize / sign the contract", "phrase", "ký kết hợp đồng"),
        ],
        95, 140, 12,
    ),
    tr(
        "wr-tr-m16", "Trung bình",
        "Tóm tắt kết quả khảo sát mức độ hài lòng của học viên",
        "Giáo dục & Chất lượng",
        "Kết quả khảo sát sau khóa học từ hơn 320 học viên trong học kỳ vừa qua cho thấy 91% người học đánh giá cao phương pháp giảng dạy thực hành và sự tận tâm của đội ngũ giảng viên. Phần lớn học viên nhận xét rằng các bài tập tình huống sát thực tế đã giúp họ tự tin hơn hẳn khi giao tiếp bằng tiếng Anh tại nơi làm việc. Dù vậy, gần một phần tư số người tham gia phản ánh rằng thời lượng luyện nói theo cặp trên lớp vẫn còn hơi ngắn. Tiếp thu ý kiến này, trung tâm sẽ điều chỉnh giáo trình từ tháng sau để tăng thêm mười lăm phút thực hành hội thoại ở mỗi buổi học.",
        "Dịch báo cáo tóm tắt khảo sát sang tiếng Anh khách quan, kết hợp số liệu tỷ lệ phần trăm và hành động cải tiến cụ thể.",
        [
            "Nêu quy mô khảo sát (hơn 320 học viên) và tỷ lệ 91% đánh giá cao phương pháp thực hành & giảng viên",
            "Trích nhận xét tích cực: bài tập tình huống giúp tự tin giao tiếp tiếng Anh nơi công sở",
            "Chỉ ra góp ý từ gần 1/4 học viên: thời lượng luyện nói theo cặp còn hơi ngắn",
            "Nêu hành động cải tiến từ tháng sau: tăng thêm 15 phút thực hành hội thoại mỗi buổi",
        ],
        [
            ("post-course satisfaction survey", "n", "khảo sát mức độ hài lòng sau khóa học"),
            ("hands-on teaching approach", "phrase", "phương pháp giảng dạy thực hành"),
            ("real-world case studies", "n", "bài tập tình huống sát thực tế"),
            ("nearly a quarter of respondents", "phrase", "gần một phần tư người tham gia"),
            ("pair speaking practice", "phrase", "luyện nói theo cặp"),
            ("revise the curriculum", "phrase", "điều chỉnh giáo trình"),
        ],
        95, 140, 12,
    ),
    tr(
        "wr-tr-m17", "Trung bình",
        "Giới thiệu dự án du lịch sinh thái cộng đồng tới đối tác lữ hành",
        "Du lịch bền vững",
        "Nằm cách trung tâm Đà Lạt khoảng hai mươi cây số, dự án du lịch sinh thái Rừng Thông Xanh mang đến cho du khách quốc tế trải nghiệm hòa mình vào thiên nhiên nguyên sơ kết hợp tìm hiểu nông nghiệp hữu cơ địa phương. Toàn bộ khu lưu trú được xây dựng từ vật liệu gỗ tái chế và vận hành bằng điện mặt trời nhằm giảm thiểu tối đa dấu chân carbon. Đặc biệt, hai mươi phần trăm doanh thu từ các tour trải nghiệm được trích trực tiếp vào quỹ bảo tồn rừng và đào tạo nghề cho thanh niên bản địa. Chúng tôi rất mong được hợp tác với các công ty lữ hành để đưa tuyến điểm này vào hành trình khám phá Tây Nguyên năm tới.",
        "Dịch đoạn giới thiệu dự án du lịch bền vững sang tiếng Anh lôi cuốn, giàu từ vựng về môi trường và hợp tác lữ hành.",
        [
            "Giới thiệu vị trí (cách trung tâm Đà Lạt ~20km) và trải nghiệm thiên nhiên + nông nghiệp hữu cơ",
            "Nêu thiết kế xanh: gỗ tái chế, điện mặt trời nhằm giảm thiểu dấu chân carbon",
            "Trích số liệu 20% doanh thu đóng góp cho bảo tồn rừng và đào tạo nghề thanh niên bản địa",
            "Bày tỏ mong muốn hợp tác với công ty lữ hành đưa vào hành trình Tây Nguyên năm tới",
        ],
        [
            ("community-based ecotourism", "n", "du lịch sinh thái cộng đồng"),
            ("reclaimed / recycled timber", "n", "gỗ tái chế"),
            ("minimize the carbon footprint", "phrase", "giảm thiểu dấu chân carbon"),
            ("forest conservation fund", "n", "quỹ bảo tồn rừng"),
            ("vocational training for local youth", "phrase", "đào tạo nghề cho thanh niên bản địa"),
            ("tour operators / travel agencies", "n", "các công ty lữ hành"),
        ],
        95, 145, 13,
    ),
]

# ==================== +6 TRANSLATION ADVANCED (wr-tr-a11 .. a16) ====================
NEW_TR_ADVANCED = [
    tr(
        "wr-tr-a11", "Nâng cao",
        "Phân tích tác động của trí tuệ nhân tạo tạo sinh lên thị trường lao động tri thức",
        "Công nghệ & Kinh tế",
        "Sự bùng nổ của trí tuệ nhân tạo tạo sinh đang tái định hình sâu sắc cách thức vận hành của các ngành nghề tri thức, từ phân tích tài chính, lập trình phần mềm đến biên tập nội dung. Thay vì xóa sổ hoàn toàn vai trò của con người như nhiều dự báo bi quan ban đầu, công nghệ này chủ yếu đảm nhận các tác vụ lặp lại có cấu trúc, qua đó giải phóng nhân sự để tập trung vào tư duy chiến lược và phán đoán đạo đức. Tuy nhiên, khoảng cách năng suất giữa những doanh nghiệp biết tích hợp AI có bài bản với nhóm chậm thích nghi đang ngày càng nới rộng. Do đó, tái đào tạo kỹ năng số liên tục không còn là phúc lợi tùy chọn mà đã trở thành điều kiện sống còn để duy trì năng lực cạnh tranh dài hạn.",
        "Dịch bài bình luận phân tích sang tiếng Anh học thuật/kinh tế C1 sắc sảo, sử dụng cấu trúc phức, danh từ hóa và collocations chuẩn báo chí quốc tế.",
        [
            "Diễn đạt chính xác 'trí tuệ nhân tạo tạo sinh đang tái định hình sâu sắc các ngành tri thức'",
            "Trình bày sự tương phản: thay vì thay thế hoàn toàn con người, AI đảm nhận tác vụ lặp lại để giải phóng cho tư duy chiến lược",
            "Phân tích khoảng cách năng suất ngày càng nới rộng giữa doanh nghiệp tích hợp AI bài bản và nhóm chậm thích nghi",
            "Chốt luận điểm: tái đào tạo kỹ năng số liên tục là điều kiện sống còn chứ không phải phúc lợi tùy chọn",
        ],
        [
            ("generative artificial intelligence", "n", "trí tuệ nhân tạo tạo sinh"),
            ("profoundly reshape knowledge industries", "phrase", "tái định hình sâu sắc các ngành tri thức"),
            ("pessimistic forecasts", "n", "những dự báo bi quan"),
            ("widening productivity gap", "phrase", "khoảng cách năng suất ngày càng nới rộng"),
            ("continuous digital upskilling / reskilling", "phrase", "tái đào tạo kỹ năng số liên tục"),
            ("an existential imperative", "phrase", "điều kiện sống còn"),
        ],
        125, 175, 15,
    ),
    tr(
        "wr-tr-a12", "Nâng cao",
        "Chiến lược đa dạng hóa chuỗi cung ứng trước biến động địa chính trị",
        "Kinh tế & Chuỗi cung ứng",
        "Trong thập kỷ vừa qua, mô hình chuỗi cung ứng tinh gọn 'vừa kịp lúc' từng giúp các tập đoàn đa quốc gia tối ưu hóa chi phí tồn kho ở mức tối đa. Thế nhưng, hàng loạt cú sốc liên tiếp từ gián đoạn hàng hải đến rào cản thuế quan đã phơi bày tính dễ tổn thương của việc phụ thuộc quá mức vào một trung tâm sản xuất duy nhất. Trước thực tế đó, ngày càng nhiều nhà sản xuất đang chuyển dịch sang chiến lược 'đa cực hóa nguồn cung' bằng cách kết hợp các nhà cung cấp khu vực gần thị trường tiêu thụ với kho đệm chiến lược. Dù bước chuyển đổi này đòi hỏi chi phí đầu tư ban đầu không nhỏ, đây được xem là khoản bảo hiểm thiết yếu giúp doanh nghiệp đứng vững trước những biến động khó lường của thương mại toàn cầu.",
        "Dịch đoạn phân tích kinh tế thương mại sang tiếng Anh C1 sắc nét, sử dụng chuẩn thuật ngữ chuỗi cung ứng (just-in-time, vulnerability, buffer inventory).",
        [
            "Trình bày mô hình chuỗi cung ứng tinh gọn 'vừa kịp lúc' giúp tối ưu chi phí tồn kho trước đây",
            "Chỉ ra các cú sốc hàng hải & thuế quan đã phơi bày sự dễ tổn thương khi phụ thuộc một trung tâm duy nhất",
            "Diễn đạt xu hướng đa cực hóa nguồn cung kết hợp nhà cung cấp gần thị trường và kho đệm chiến lược",
            "Nhận định dù tốn chi phí đầu tư ban đầu, đây là khoản bảo hiểm thiết yếu trước biến động toàn cầu",
        ],
        [
            ("just-in-time supply chain", "n", "chuỗi cung ứng vừa kịp lúc"),
            ("expose the vulnerability of over-reliance", "phrase", "phơi bày tính dễ tổn thương của việc phụ thuộc quá mức"),
            ("maritime disruptions and tariff barriers", "phrase", "gián đoạn hàng hải và rào cản thuế quan"),
            ("diversify sourcing / nearshoring", "phrase", "đa dạng hóa nguồn cung / đưa về gần thị trường"),
            ("strategic buffer inventory", "n", "kho đệm chiến lược"),
            ("withstand global trade volatility", "phrase", "đứng vững trước biến động thương mại toàn cầu"),
        ],
        130, 180, 16,
    ),
    tr(
        "wr-tr-a13", "Nâng cao",
        "Báo cáo Ban lãnh đạo về lộ trình chuyển đổi năng lượng sạch của nhà máy",
        "ESG & Quản trị Doanh nghiệp",
        "Nhằm đáp ứng các tiêu chuẩn phát thải ngày càng nghiêm ngặt từ thị trường xuất khẩu châu Âu, ban điều hành đã phê duyệt kế hoạch giảm 45% lượng khí thải carbon tại ba nhà máy chế biến vào năm 2030. Trong giai đoạn một, chúng ta sẽ lắp đặt hệ thống điện mặt trời áp mái công suất lớn và thay thế toàn bộ lò hơi chạy dầu cũ kỹ bằng công nghệ bơm nhiệt hiệu suất cao. Song song với cải tiến kỹ thuật, bộ phận thu mua cũng sẽ đánh giá lại danh sách nhà cung cấp nguyên liệu dựa trên tính minh bạch về môi trường. Ban lãnh đạo tin rằng việc chủ động đi trước các quy định xanh không chỉ giảm thiểu rủi ro pháp lý mà còn nâng cao uy tín thương hiệu trong mắt các nhà đầu tư tổ chức.",
        "Dịch báo cáo chiến lược ESG sang tiếng Anh điều hành (executive English) súc tích, chuẩn xác thuật ngữ năng lượng và quản trị rủi ro.",
        [
            "Nêu mục tiêu giảm 45% phát thải carbon tại 3 nhà máy vào năm 2030 theo chuẩn xuất khẩu châu Âu",
            "Trình bày giai đoạn 1: điện mặt trời áp mái + thay lò hơi dầu bằng công nghệ bơm nhiệt hiệu suất cao",
            "Nêu hành động song song của bộ phận thu mua: đánh giá lại nhà cung cấp theo minh bạch môi trường",
            "Khẳng định lợi ích kép: giảm rủi ro pháp lý và nâng cao uy tín trước nhà đầu tư tổ chức",
        ],
        [
            ("stringent emissions standards", "phrase", "tiêu chuẩn phát thải nghiêm ngặt"),
            ("commercial rooftop solar arrays", "phrase", "hệ thống điện mặt trời áp mái quy mô lớn"),
            ("high-efficiency heat pumps", "n", "công nghệ bơm nhiệt hiệu suất cao"),
            ("environmental transparency", "n", "tính minh bạch về môi trường"),
            ("mitigate regulatory risks", "phrase", "giảm thiểu rủi ro pháp lý"),
            ("institutional investors", "n", "các nhà đầu tư tổ chức"),
        ],
        125, 175, 15,
    ),
    tr(
        "wr-tr-a14", "Nâng cao",
        "Thư giải trình & cam kết khắc phục sự cố bảo mật dữ liệu gửi khách hàng",
        "Quản trị khủng hoảng & Bảo mật",
        "Kính gửi Quý khách hàng, vào rạng sáng ngày 12 tháng Tám, hệ thống giám sát an ninh mạng của chúng tôi đã phát hiện một truy cập trái phép vào phân vùng lưu trữ thông tin liên hệ của một nhóm tài khoản doanh nghiệp. Ngay lập tức, đội ngũ kỹ sư đã cô lập máy chủ bị ảnh hưởng, vá triệt để lỗ hổng kỹ thuật và phối hợp cùng đơn vị kiểm toán bảo mật độc lập để điều tra toàn diện. Kết quả xác minh ban đầu khẳng định dữ liệu thanh toán và mật khẩu mã hóa hoàn toàn không bị xâm phạm. Chúng tôi thành thật xin lỗi vì sự lo lắng mà sự cố này gây ra, đồng thời triển khai xác thực đa yếu tố bắt buộc và giám sát cảnh báo miễn phí trong mười hai tháng cho toàn bộ khách hàng bị ảnh hưởng.",
        "Dịch thông cáo quản trị khủng hoảng bảo mật sang tiếng Anh C1 minh bạch, chuyên nghiệp và trấn an khách hàng hiệu quả.",
        [
            "Thông báo minh bạch thời điểm phát hiện truy cập trái phép (rạng sáng 12/8) và phạm vi dữ liệu liên hệ",
            "Nêu 3 hành động tức thì: cô lập máy chủ, vá lỗ hổng, phối hợp kiểm toán bảo mật độc lập",
            "Trấn an rõ ràng: dữ liệu thanh toán và mật khẩu mã hóa không bị xâm phạm",
            "Xin lỗi chân thành và công bố biện pháp bảo vệ (xác thực đa yếu tố bắt buộc + giám sát miễn phí 12 tháng)",
        ],
        [
            ("unauthorized access", "n", "truy cập trái phép"),
            ("isolate the affected server", "phrase", "cô lập máy chủ bị ảnh hưởng"),
            ("patch the security vulnerability", "phrase", "vá triệt để lỗ hổng bảo mật"),
            ("independent cybersecurity auditors", "phrase", "đơn vị kiểm toán bảo mật độc lập"),
            ("encrypted passwords remain uncompromised", "phrase", "mật khẩu mã hóa không bị xâm phạm"),
            ("mandatory multi-factor authentication", "n", "xác thực đa yếu tố bắt buộc"),
        ],
        130, 180, 16,
    ),
    tr(
        "wr-tr-a15", "Nâng cao",
        "Tranh luận về việc đầu tư vào giao thông công cộng thay vì mở rộng đường cao tốc",
        "Đô thị & Chính sách công",
        "Khi tốc độ đô thị hóa tại các thành phố lớn ngày càng gia tăng, việc liên tục mở rộng làn đường cho xe cá nhân hiếm khi giải quyết được tận gốc bài toán ùn tắc giao thông. Thực tế ở nhiều siêu đô thị châu Á cho thấy đường càng rộng thì lượng ô tô cá nhân lại càng tăng nhanh theo hiện tượng 'nhu cầu phát sinh', khiến tình trạng kẹt xe sớm tái diễn chỉ sau vài năm. Ngược lại, nguồn vốn công nếu được phân bổ ưu tiên cho mạng lưới tàu điện đô thị đúng giờ và hệ thống xe buýt trung chuyển thuận tiện sẽ tạo ra sức chuyên chở vượt trội, đồng thời giảm ô nhiễm không khí bền vững. Một đô thị đáng sống không được đo bằng số lượng cầu vượt mà bằng khả năng người dân di chuyển an toàn và tiết kiệm mà không phụ thuộc vào phương tiện cá nhân.",
        "Dịch bài nghị luận chính sách đô thị sang tiếng Anh học thuật C1 mạch lạc, lập luận sắc bén và dùng chính xác khái niệm quy hoạch giao thông.",
        [
            "Nêu luận điểm: mở rộng làn xe cá nhân hiếm khi giải quyết tận gốc ùn tắc khi đô thị hóa tăng",
            "Giải thích hiện tượng 'nhu cầu phát sinh' (induced demand) khiến kẹt xe tái diễn chỉ sau vài năm",
            "Đối chiếu lợi ích ưu tiên vốn công cho tàu điện đúng giờ và xe buýt trung chuyển (sức chở cao, giảm ô nhiễm)",
            "Khép lại bằng câu nhận định sắc sảo về thước đo của một đô thị đáng sống",
        ],
        [
            ("accelerated urbanization", "n", "tốc độ đô thị hóa gia tăng"),
            ("address traffic congestion at its root", "phrase", "giải quyết tận gốc bài toán ùn tắc"),
            ("induced demand", "n", "hiện tượng nhu cầu phát sinh"),
            ("punctual urban rail network", "phrase", "mạng lưới tàu điện đô thị đúng giờ"),
            ("feeder bus system", "n", "hệ thống xe buýt trung chuyển"),
            ("a livable metropolis", "n", "một đô thị đáng sống"),
        ],
        130, 180, 16,
    ),
    tr(
        "wr-tr-a16", "Nâng cao",
        "Đánh giá lợi ích và thách thức của việc học đại học trực tuyến xuyên biên giới",
        "Giáo dục Đại học",
        "Các chương trình cấp bằng trực tuyến của những trường đại học hàng đầu thế giới đang xóa nhòa rào cản địa lý, giúp người đi làm tại các quốc gia đang phát triển tiếp cận tri thức chuẩn quốc tế với mức học phí hợp lý hơn nhiều so với du học truyền thống. Không chỉ tiết kiệm chi phí sinh hoạt, hình thức đào tạo linh hoạt này còn cho phép học viên áp dụng trực tiếp kiến thức vừa học vào công việc thực tế ngay trong ngày. Tuy nhiên, việc thiếu vắng tương tác trực tiếp trong phòng thí nghiệm, mạng lưới quan hệ nghề nghiệp tự nhiên tại giảng đường và nguy cơ mất tập trung đòi hỏi người học phải có tính kỷ luật tự giác cực kỳ cao. Vì lẽ đó, nhiều chuyên gia giáo dục tin rằng tương lai của bậc đại học sẽ thuộc về các mô hình kết hợp hài hòa giữa nền tảng số và những đợt tập trung thực hành ngắn hạn.",
        "Dịch bài phân tích giáo dục bậc cao sang tiếng Anh học thuật C1 chuẩn mực, cân bằng rõ hai mặt lợi ích và thách thức.",
        [
            "Nêu lợi ích xóa rào cản địa lý và tiết kiệm học phí/sinh hoạt so với du học truyền thống",
            "Chỉ ra ưu điểm linh hoạt cho phép người đi làm áp dụng kiến thức vào công việc ngay lập tức",
            "Phân tích 3 thách thức: thiếu tương tác phòng lab, thiếu mạng lưới quan hệ trực tiếp, đòi hỏi kỷ luật tự giác cao",
            "Kết luận về xu hướng tương lai: mô hình kết hợp nền tảng số và đợt thực hành tập trung ngắn hạn",
        ],
        [
            ("dismantle geographical barriers", "phrase", "xóa nhòa rào cản địa lý"),
            ("traditional study-abroad programs", "phrase", "chương trình du học truyền thống"),
            ("apply newly acquired knowledge", "phrase", "áp dụng kiến thức vừa học"),
            ("organic professional networking", "phrase", "mạng lưới quan hệ nghề nghiệp tự nhiên"),
            ("exceptional self-discipline", "phrase", "tính kỷ luật tự giác cực kỳ cao"),
            ("short-term intensive residencies", "phrase", "các đợt tập trung thực hành ngắn hạn"),
        ],
        130, 185, 16,
    ),
]


# ==================== 16 IELTS WRITING PROMPTS (8 TASK 1 + 8 TASK 2) ====================
IELTS_PROMPTS = [
    # ---------- TASK 1 (8 prompts: 6 Academic + 2 General Training) ----------
    ielts(
        "wr-ielts-t1-01", "task1", "Task 1 • Academic Line Graph", "Trung bình",
        "IELTS Task 1 (Line Graph): Tỷ lệ sử dụng Năng lượng Tái tạo tại 4 Quốc gia (2005–2025)",
        "Năng lượng & Môi trường",
        "The line graph (summarized in the data table below) illustrates the percentage of total electricity generated from renewable sources in four countries — Germany, Spain, Japan, and Brazil — between 2005 and 2025.\n\nSummarize the information by selecting and reporting the main features, and make comparisons where relevant.",
        "Viết báo cáo học thuật IELTS Task 1 tối thiểu 150 từ trong 20 phút. Tuyệt đối KHÔNG đưa ý kiến cá nhân; tập trung vào xu hướng tổng quát (Overview), so sánh mức cao nhất/thấp nhất và tốc độ tăng trưởng nổi bật.",
        [
            "Introduction (1 câu): Paraphrase đề bài (biểu đồ so sánh tỷ trọng điện tái tạo ở 4 quốc gia giai đoạn 2005–2025).",
            "Overview (2 câu): Nêu 2 đặc điểm lớn nhất — cả 4 nước đều tăng trưởng, Brazil luôn dẫn đầu còn Đức có tốc độ bứt phá mạnh nhất.",
            "Body 1: So sánh nhóm dẫn đầu & tăng nhanh (Brazil tăng đều 68% → 84%; Đức vọt gấp hơn 4 lần từ 10% → 48%).",
            "Body 2: So sánh nhóm còn lại (Tây Ban Nha tăng ổn định 18% → 46% gần bắt kịp Đức; Nhật Bản tăng chậm nhất từ 9% → 24%).",
        ],
        [
            "Đạt tối thiểu 150 từ, chia 4 đoạn rõ ràng (Introduction, Overview, Body 1, Body 2)",
            "Có đoạn Overview nêu rõ xu hướng chung (cả 4 nước tăng; Brazil cao nhất; Đức tăng mạnh nhất)",
            "Trích dẫn chính xác số liệu mốc đầu (2005), giữa và cuối (2025) kèm so sánh đối chiếu",
            "Dùng đa dạng ngôn ngữ mô tả xu hướng tăng/tỷ lệ và thì quá khứ đơn chuẩn xác",
        ],
        [
            ("account for the largest share", "phrase", "chiếm tỷ trọng lớn nhất"),
            ("experience a fourfold surge", "phrase", "chứng kiến mức tăng gấp bốn lần"),
            ("maintain a dominant lead", "phrase", "duy trì vị thế dẫn đầu áp đảo"),
            ("by contrast / conversely", "phrase", "ngược lại"),
            ("climb steadily from ... to ...", "phrase", "tăng đều từ ... lên ..."),
            ("narrow the gap with", "phrase", "thu hẹp khoảng cách với"),
        ],
        {
            "title": "Share of Electricity Generated from Renewable Sources (%)",
            "headers": ["Country", "2005", "2010", "2015", "2020", "2025"],
            "rows": [
                ["Brazil", "68%", "72%", "75%", "80%", "84%"],
                ["Germany", "10%", "17%", "29%", "41%", "48%"],
                ["Spain", "18%", "25%", "33%", "39%", "46%"],
                ["Japan", "9%", "11%", "15%", "20%", "24%"],
            ],
        },
    ),
    ielts(
        "wr-ielts-t1-02", "task1", "Task 1 • Academic Bar Chart", "Trung bình",
        "IELTS Task 1 (Bar Chart): Chi tiêu Hộ gia đình theo 5 Hạng mục tại 3 Thành phố",
        "Kinh tế & Đời sống",
        "The bar chart (represented in the table below) compares the average percentage of monthly household income spent on five major categories — Housing, Food, Transport, Healthcare, and Leisure — in Singapore, London, and Tokyo in 2024.\n\nSummarize the information by selecting and reporting the main features, and make comparisons where relevant.",
        "Viết báo cáo IELTS Academic Task 1 (tối thiểu 150 từ). Gom nhóm thông minh theo hạng mục chi tiêu lớn nhất vs. nhỏ nhất thay vì liệt kê rời rạc từng ô.",
        [
            "Introduction: Paraphrase đề bài (so sánh tỷ trọng phân bổ thu nhập hộ gia đình hàng tháng cho 5 mục tại 3 thành phố năm 2024).",
            "Overview: Nhà ở (Housing) là khoản chi lớn nhất ở cả 3 thành phố (cao nhất tại London), trong khi Y tế & Giải trí chiếm tỷ lệ nhỏ nhất.",
            "Body 1: Phân tích 2 hạng mục chiếm tỷ trọng cao nhất (Housing: London 38%, Singapore 32%, Tokyo 29%; Food: Tokyo cao nhất 24%, Singapore 22%, London 18%).",
            "Body 2: So sánh 3 hạng mục còn lại (Transport đồng đều 12–15%; Healthcare cao hơn ở Singapore & Tokyo ~10–11% so với London 5%; Leisure cao nhất tại London 16%).",
        ],
        [
            "Đủ 150+ từ với bố cục 4 đoạn chuẩn Academic Task 1",
            "Có đoạn Overview tổng quát không chứa số liệu chi tiết rườm rà",
            "So sánh ngang giữa 3 thành phố trong cùng hạng mục thay vì chỉ liệt kê từng thành phố",
            "Dùng đúng cấu trúc so sánh phần trăm ('the proportion of', 'roughly twice as much as')",
        ],
        [
            ("allocate the highest proportion to", "phrase", "phân bổ tỷ trọng cao nhất cho"),
            ("outstrip / exceed", "v", "vượt qua"),
            ("a comparable percentage", "phrase", "một tỷ lệ tương đương"),
            ("nearly double the figure for", "phrase", "gần gấp đôi con số của"),
            ("expenditure on housing", "phrase", "chi tiêu cho nhà ở"),
            ("respectively", "adv", "tương ứng theo thứ tự"),
        ],
        {
            "title": "Average Monthly Household Spending Distribution (2024, % of Income)",
            "headers": ["Category", "London", "Singapore", "Tokyo"],
            "rows": [
                ["Housing", "38%", "32%", "29%"],
                ["Food & Groceries", "18%", "22%", "24%"],
                ["Transport", "14%", "15%", "13%"],
                ["Healthcare", "5%", "11%", "10%"],
                ["Leisure & Dining", "16%", "12%", "14%"],
                ["Savings / Other", "9%", "8%", "10%"],
            ],
        },
    ),
    ielts(
        "wr-ielts-t1-03", "task1", "Task 1 • Academic Pie Charts", "Cơ bản",
        "IELTS Task 1 (Pie Charts): Nguồn Khách tham quan Bảo tàng Quốc gia (2010 vs. 2024)",
        "Văn hóa & Du lịch",
        "The two pie charts (detailed below) compare how visitors learned about the National History Museum in 2010 and 2024, based on annual visitor surveys (total visitors: 420,000 in 2010 and 780,000 in 2024).\n\nSummarize the information by selecting and reporting the main features, and make comparisons where relevant.",
        "Viết báo cáo IELTS Academic Task 1 (150+ từ). Chú ý vừa so sánh sự dịch chuyển tỷ trọng phần trăm vừa đề cập tổng lượng khách đã tăng gần gấp đôi từ 420.000 lên 780.000.",
        [
            "Introduction: Paraphrase đề bài (hai biểu đồ tròn so sánh các kênh thông tin giúp du khách biết tới Bảo tàng năm 2010 và 2024).",
            "Overview: Tổng lượt khách tăng gần gấp đôi; kênh trực tuyến (mạng xã hội & website) bùng nổ để chiếm đa số năm 2024, còn báo in & tờ rơi lao dốc mạnh.",
            "Body 1: Phân tích nhóm tăng trưởng mạnh (Social Media tăng gấp 8 lần từ 5% → 40%; Museum Website tăng 14% → 25%).",
            "Body 2: Phân tích nhóm sụt giảm hoặc ổn định (Print Ads & Brochures giảm từ 36% → 8%; Travel Guidebooks giảm 22% → 7%; Word of Mouth giữ ổn định ~20–23%).",
        ],
        [
            "Đề cập cả thay đổi về tỷ lệ phần trăm lẫn tổng số lượt khách (420,000 → 780,000)",
            "Có Overview rõ ràng chỉ ra sự chuyển dịch từ kênh truyền thống sang kỹ thuật số",
            "So sánh tỷ lệ tăng/giảm chính xác bằng cụm phân số hoặc bội số ('eightfold increase', 'two-fifths')",
            "Không đưa ra suy đoán nguyên nhân ngoài dữ liệu cho sẵn",
        ],
        [
            ("witness a dramatic shift toward", "phrase", "chứng kiến sự chuyển dịch mạnh sang"),
            ("account for two-fifths of", "phrase", "chiếm hai phần năm (40%)"),
            ("plummet / decline sharply", "phrase", "lao dốc mạnh"),
            ("remain relatively stable", "phrase", "duy trì tương đối ổn định"),
            ("traditional print media", "phrase", "truyền thông in ấn truyền thống"),
            ("nearly double in total volume", "phrase", "tăng gần gấp đôi về tổng lượng"),
        ],
        {
            "title": "How Visitors Discovered the National History Museum (% of Visitors)",
            "headers": ["Information Channel", "2010 (420,000 visitors)", "2024 (780,000 visitors)"],
            "rows": [
                ["Social Media Platforms", "5%", "40%"],
                ["Museum Official Website", "14%", "25%"],
                ["Word of Mouth / Friends", "23%", "20%"],
                ["Print Ads & Brochures", "36%", "8%"],
                ["Travel Guidebooks", "22%", "7%"],
            ],
        },
    ),
    ielts(
        "wr-ielts-t1-04", "task1", "Task 1 • Academic Table", "Nâng cao",
        "IELTS Task 1 (Table): So sánh Hệ thống Tàu điện ngầm tại 5 Thành phố Lớn",
        "Hạ tầng & Giao thông",
        "The table below presents key statistics on underground railway networks in five major cities: London, Tokyo, Paris, Seoul, and Singapore.\n\nSummarize the information by selecting and reporting the main features, and make comparisons where relevant.",
        "Viết báo cáo IELTS Task 1 (150+ từ) cho bảng đa biến (năm khai trương, chiều dài tuyến, số nhà ga, lượng khách/năm). Gom nhóm logic thay vì đọc từng dòng rời rạc.",
        [
            "Introduction: Paraphrase đề bài (bảng cung cấp dữ liệu so sánh tuổi đời, chiều dài, số ga và lưu lượng hành khách của 5 hệ thống metro lớn).",
            "Overview: Các hệ thống lâu đời nhất (London, Paris) có quy mô tuyến/ga lớn, nhưng các mạng lưới châu Á (Tokyo, Seoul) phục vụ lượng khách cao hơn hẳn; Singapore trẻ nhất và nhỏ gọn nhất.",
            "Body 1: So sánh tuổi đời & quy mô hạ tầng (London mở sớm nhất 1863 và dài nhất 402 km; Seoul & Tokyo có độ dài 310–353 km; Paris ngắn hơn 226 km nhưng dày đặc tới 308 ga; Singapore mới nhất 1987, 230 km, 134 ga).",
            "Body 2: So sánh mật độ hành khách hàng năm (Tokyo dẫn đầu tuyệt đối 3.1 tỷ lượt, tiếp theo là Seoul 2.5 tỷ; Paris 1.5 tỷ và London 1.2 tỷ dù lâu đời; Singapore thấp nhất 0.95 tỷ).",
        ],
        [
            "Đạt 150+ từ và chia nhóm so sánh theo chỉ số (hạ tầng vs. lưu lượng hành khách)",
            "Overview nêu rõ tương quan giữa quy mô/tuổi đời và mật độ sử dụng",
            "Dùng cấu trúc so sánh nhất/hơn chính xác ('the oldest and most extensive', 'despite being significantly shorter')",
            "Giữ đúng đơn vị (kilometers, stations, billion passengers per year)",
        ],
        [
            ("the oldest and most extensive network", "phrase", "mạng lưới lâu đời và rộng lớn nhất"),
            ("annual ridership / passenger volume", "n", "lưu lượng hành khách hằng năm"),
            ("by a wide margin", "phrase", "với cách biệt rất lớn"),
            ("in stark contrast to", "phrase", "trái ngược hoàn toàn với"),
            ("compact yet heavily utilized", "phrase", "nhỏ gọn nhưng được khai thác mật độ cao"),
            ("rank first in terms of", "phrase", "đứng đầu xét về mặt"),
        ],
        {
            "title": "Comparison of Five Major Underground Railway Systems",
            "headers": ["City", "Year Opened", "Route Length (km)", "Number of Stations", "Annual Passengers (Billions)"],
            "rows": [
                ["London", "1863", "402", "272", "1.20"],
                ["Paris", "1900", "226", "308", "1.50"],
                ["Tokyo", "1927", "310", "286", "3.10"],
                ["Seoul", "1974", "353", "337", "2.50"],
                ["Singapore", "1987", "230", "134", "0.95"],
            ],
        },
    ),
    ielts(
        "wr-ielts-t1-05", "task1", "Task 1 • Academic Process Diagram", "Nâng cao",
        "IELTS Task 1 (Process): Quy trình Tái chế Chai Nhựa PET thành Sợi Vải May mặc",
        "Sản xuất & Tái chế",
        "The process below outlines the eight linear stages involved in recycling used PET plastic bottles into polyester fabric for clothing manufacturing.\n\nSummarize the information by selecting and reporting the main features, describing every stage clearly in sequence.",
        "Viết báo cáo mô tả quy trình (Process Diagram) tối thiểu 150 từ. Bắt buộc sử dụng thì Hiện tại đơn, linh hoạt thể BỊ ĐỘNG ('are sorted', 'are shredded') và từ nối trình tự (Initially, Subsequently, Once..., Finally).",
        [
            "Introduction: Paraphrase đề bài (quy trình tuyến tính gồm 8 công đoạn biến chai nhựa PET đã qua sử dụng thành sợi vải may mặc).",
            "Overview: Gồm 8 bước chia làm hai pha chính — thu gom & xử lý sơ chế (bước 1–4) và nấu chảy kéo sợi dệt vải (bước 5–8).",
            "Body 1 (Bước 1–4): Thu gom từ thùng tái chế → phân loại tự động theo màu & loại nhựa → rửa sạch, gỡ nhãn/nắp → nghiền thành mảnh nhựa nhỏ (flakes).",
            "Body 2 (Bước 5–8): Sấy khô và nung chảy mảnh nhựa ở 260°C → ép qua đầu phun tạo sợi mảnh → xe thành cuộn chỉ polyester → dệt thành cuộn vải xuất xưởng.",
        ],
        [
            "Mô tả đầy đủ cả 8 công đoạn theo đúng thứ tự, không bỏ sót bước nào",
            "Sử dụng thành thạo thể bị động thì Hiện tại đơn ('is/are + V3/ed')",
            "Dùng đa dạng từ nối trình tự ('At the initial stage', 'Following this', 'Once dried', 'In the final phase')",
            "Có đoạn Overview tóm tắt tổng số bước, điểm đầu (used PET bottles) và thành phẩm cuối (polyester fabric)",
        ],
        [
            ("a linear eight-stage process", "phrase", "một quy trình tuyến tính gồm tám công đoạn"),
            ("be sorted by color and resin type", "phrase", "được phân loại theo màu sắc và loại nhựa"),
            ("be shredded into tiny flakes", "phrase", "được nghiền nhỏ thành các mảnh nhựa"),
            ("undergo high-temperature melting", "phrase", "trải qua công đoạn nấu chảy ở nhiệt độ cao"),
            ("be extruded into fine filaments", "phrase", "được ép phun thành các sợi mảnh"),
            ("be woven into finished fabric", "phrase", "được dệt thành vải thành phẩm"),
        ],
        {
            "title": "Stages in Recycling PET Plastic Bottles into Polyester Fabric",
            "headers": ["Stage", "Process Step", "Key Mechanical / Thermal Action"],
            "rows": [
                ["1", "Collection", "Used PET bottles collected from curbside recycling bins & transported to facility"],
                ["2", "Optical Sorting", "Optical sensors separate clear PET bottles from colored plastics & caps"],
                ["3", "Washing & Stripping", "Hot water & detergent remove labels, adhesives, and food residue"],
                ["4", "Shredding", "Clean bottles are crushed and shredded into small plastic flakes"],
                ["5", "Drying & Melting", "Flakes are dried thoroughly and melted at 260°C in an industrial furnace"],
                ["6", "Extrusion", "Molten plastic is forced through tiny spinneret holes to form thin fibers"],
                ["7", "Spinning", "Cooled fibers are stretched and spun onto spools of polyester yarn"],
                ["8", "Weaving", "Yarn spools are woven on automated looms into rolls of clothing fabric"],
            ],
        },
    ),
    ielts(
        "wr-ielts-t1-06", "task1", "Task 1 • Academic Map Comparison", "Nâng cao",
        "IELTS Task 1 (Maps): Sự Thay đổi của Khu Bến cảng Harborview (2000 vs. Hiện tại)",
        "Quy hoạch Đô thị",
        "The two maps (summarized by zone below) illustrate how the Harborview Waterfront district has been redeveloped between 2000 and the present day.\n\nSummarize the information by selecting and reporting the main features, highlighting major structural additions, replacements, and preserved areas.",
        "Viết báo cáo so sánh bản đồ (Maps) tối thiểu 150 từ. Kết hợp chính xác thì Quá khứ đơn (năm 2000), Hiện tại hoàn thành bị động ('has been converted into') và phương hướng (to the north, along the waterfront).",
        [
            "Introduction: Paraphrase đề bài (hai bản đồ minh họa sự tái thiết của khu ven sông Harborview từ năm 2000 đến nay).",
            "Overview: Chuyển mình hoàn toàn từ cảng công nghiệp/kho bãi sang khu phức hợp thương mại, công viên và giải trí cho công chúng; giữ lại duy nhất ngọn hải đăng lịch sử.",
            "Body 1 (Khu Bắc & Bờ Tây): 3 kho hàng cũ bị phá bỏ để xây bảo tàng hàng hải & quảng trường đi bộ; bãi container phía Tây chuyển thành công viên ven sông có đường đạp xe.",
            "Body 2 (Khu Đông, Nam & Giao thông): Cầu tàu hàng hóa nâng cấp thành bến du thuyền & phà chở khách; tuyến đường sắt chở hàng thay bằng tuyến tàu điện nhẹ (light rail); ngọn hải đăng phía Đông Nam được bảo tồn nguyên vẹn.",
        ],
        [
            "Đủ 150+ từ với Overview chỉ rõ sự chuyển đổi chức năng (industrial port → public commercial & leisure hub)",
            "Dùng chuẩn ngôn ngữ bản đồ ('demolished', 'converted into', 'replaced by', 'remained intact')",
            "Sử dụng chính xác giới từ phương hướng (in the northern sector, along the western shoreline)",
            "Chia đúng thì Quá khứ đơn (2000) và Hiện tại hoàn thành bị động (has been transformed)",
        ],
        [
            ("undergo extensive redevelopment", "phrase", "trải qua đợt tái thiết sâu rộng"),
            ("be demolished to make way for", "phrase", "bị phá bỏ để nhường chỗ cho"),
            ("be converted into a waterfront park", "phrase", "được chuyển đổi thành công viên ven sông"),
            ("remain completely intact", "phrase", "được giữ nguyên vẹn hoàn toàn"),
            ("along the southern boundary", "phrase", "dọc theo ranh giới phía nam"),
            ("industrial-to-recreational transformation", "phrase", "sự chuyển đổi từ công nghiệp sang giải trí"),
        ],
        {
            "title": "Harborview Waterfront Zone-by-Zone Redevelopment (2000 vs. Present)",
            "headers": ["Zone / Direction", "Year 2000 Layout", "Present-Day Layout"],
            "rows": [
                ["North Waterfront", "Three brick shipping warehouses", "Maritime Museum + public pedestrian plaza"],
                ["West Shoreline", "Open-air cargo container yard", "Riverside park with cycling paths & cafés"],
                ["East Pier", "Commercial freight docking pier", "Passenger ferry terminal & yacht marina"],
                ["South Boundary", "Freight railway line & truck road", "Electric light-rail transit line & tree-lined boulevard"],
                ["Southeast Corner", "19th-century stone lighthouse", "Preserved intact as heritage landmark"],
            ],
        },
    ),
    ielts(
        "wr-ielts-t1-07", "task1", "Task 1 • General Training Formal Letter", "Cơ bản",
        "IELTS Task 1 (GT Formal Letter): Thư Phản ánh Dịch vụ Hội nghị tại Khách sạn",
        "Thư trang trọng (Formal)",
        "Your company recently held a two-day business conference at a hotel, and you were disappointed with several aspects of the service.\n\nWrite a formal letter to the hotel manager. In your letter:\n• Explain why you are writing and give details of your conference booking\n• Describe the specific problems your team experienced during the event\n• Say what action or compensation you expect the hotel to take\n\nWrite at least 150 words. You do NOT need to write any addresses. Begin your letter as follows: Dear Sir or Madam,",
        "Viết thư khiếu nại trang trọng IELTS General Training Task 1 (tối thiểu 150 từ). Đáp ứng đầy đủ cả 3 gạch đầu dòng, giữ giọng văn trang trọng, không dùng viết tắt (don't/I'm) và kết thư chuẩn 'Yours faithfully,'.",
        [
            "Opening (Dear Sir or Madam,): Nêu rõ mục đích viết thư phàn nàn về hội nghị 2 ngày của công ty (ghi rõ ngày & phòng họp).",
            "Body 1 (Vấn đề gặp phải): Nêu 2–3 sự cố cụ thể (máy chiếu/âm thanh lỗi gây trễ phiên sáng; tiệc trà trưa phục vụ muộn và thiếu suất ăn chay đã đặt trước).",
            "Body 2 (Yêu cầu xử lý): Đề nghị hoàn lại một phần phí thuê hội trường (ví dụ 25%) và rà soát quy trình kiểm tra thiết bị trước sự kiện.",
            "Closing: Mong nhận phản hồi bằng văn bản trong vòng 7 ngày làm việc + kết thư trang trọng 'Yours faithfully,'.",
        ],
        [
            "Đáp ứng trọn vẹn cả 3 yêu cầu gạch đầu dòng (mục đích & thông tin đặt phòng, sự cố cụ thể, yêu cầu khắc phục)",
            "Duy trì văn phong trang trọng nhất quán (không dùng từ viết tắt như don't/can't)",
            "Mở thư đúng 'Dear Sir or Madam,' và kết thư chuẩn 'Yours faithfully,'",
            "Đạt tối thiểu 150 từ với lập luận lịch sự nhưng dứt khoát",
        ],
        [
            ("express my formal dissatisfaction with", "phrase", "bày tỏ sự không hài lòng chính thức với"),
            ("audiovisual equipment malfunction", "phrase", "sự cố thiết bị âm thanh hình ảnh"),
            ("fall well below the standards promised", "phrase", "thấp hơn nhiều so với tiêu chuẩn đã cam kết"),
            ("request a partial refund", "phrase", "yêu cầu hoàn trả một phần chi phí"),
            ("take prompt corrective measures", "phrase", "thực hiện các biện pháp khắc phục kịp thời"),
            ("look forward to your written response", "phrase", "mong nhận phản hồi bằng văn bản"),
        ],
    ),
    ielts(
        "wr-ielts-t1-08", "task1", "Task 1 • General Training Semi-Formal Letter", "Trung bình",
        "IELTS Task 1 (GT Semi-Formal Letter): Thư Đề xuất Tổ chức Khóa Kỹ năng cho Nhóm",
        "Thư bán trang trọng (Semi-Formal)",
        "You have noticed that many colleagues in your department would benefit from a practical training course to improve their workplace skills.\n\nWrite a letter to your line manager. In your letter:\n• Explain what training course you think the department needs\n• Describe how the course would benefit both the staff and the company\n• Suggest practical arrangements for running the course without disrupting daily work\n\nWrite at least 150 words. Begin your letter as follows: Dear [Manager's Name],",
        "Viết thư bán trang trọng gửi quản lý trực tiếp (tối thiểu 150 từ). Giọng văn lịch sự, chuyên nghiệp, mang tính xây dựng và đề xuất phương án thực tế.",
        [
            "Opening (Dear Ms. Nguyen,): Nêu mục đích đề xuất một khóa đào tạo ngắn hạn hữu ích cho phòng ban (VD: kỹ năng phân tích dữ liệu hoặc thuyết trình tiếng Anh).",
            "Body 1 (Lợi ích kép): Giúp nhân viên làm việc nhanh hơn, giảm sai sót; giúp công ty nâng cao chất lượng báo cáo và giữ chân nhân tài.",
            "Body 2 (Phương án tổ chức linh hoạt): Đề xuất học vào chiều thứ Sáu (2 tiếng/tuần trong 4 tuần) hoặc chia 2 ca luân phiên để không ảnh hưởng tiến độ khách hàng.",
            "Closing: Sẵn lòng chuẩn bị báo giá từ 2 đơn vị đào tạo uy tín nếu quản lý đồng ý + 'Kind regards,'.",
        ],
        [
            "Trả lời đủ cả 3 gạch đầu dòng (tên khóa học, lợi ích cho nhân viên & công ty, phương án xếp lịch không gián đoạn công việc)",
            "Giữ văn phong bán trang trọng (lịch sự, chuyên nghiệp, có tính thuyết phục)",
            "Đạt tối thiểu 150 từ, phân đoạn mạch lạc theo từng ý đề bài",
            "Dùng từ vựng quản trị/đào tạo tự nhiên và kết thư phù hợp ('Best regards,' / 'Kind regards,')",
        ],
        [
            ("bridge a noticeable skill gap", "phrase", "lấp đầy khoảng trống kỹ năng đáng kể"),
            ("boost overall team productivity", "phrase", "nâng cao năng suất chung của cả nhóm"),
            ("without disrupting client deadlines", "phrase", "mà không làm gián đoạn tiến độ khách hàng"),
            ("split staff into two rotating groups", "phrase", "chia nhân sự thành hai nhóm luân phiên"),
            ("deliver a strong return on investment", "phrase", "mang lại hiệu quả đầu tư cao"),
            ("gather quotes from accredited providers", "phrase", "thu thập báo giá từ đơn vị đào tạo uy tín"),
        ],
    ),

    # ---------- TASK 2 (8 prompts covering all 5 official essay types) ----------
    ielts(
        "wr-ielts-t2-01", "task2", "Task 2 • Opinion (Agree/Disagree)", "Trung bình",
        "IELTS Task 2 (Opinion): Làm việc từ xa có nên trở thành mặc định cho nhân viên văn phòng?",
        "Công việc & Xã hội",
        "Advances in digital communication have made it possible for many office employees to perform their duties from home. Some people believe that remote work should become the permanent standard for all office-based roles.\n\nTo what extent do you agree or disagree with this view?\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.",
        "Viết bài luận IELTS Task 2 dạng Opinion (tối thiểu 250 từ, 40 phút). Khẳng định lập trường rõ ràng ngay trong Introduction (đồng ý một phần / không đồng ý hoàn toàn) và duy trì nhất quán đến kết bài.",
        [
            "Introduction: Paraphrase bối cảnh làm việc từ xa + nêu rõ quan điểm (ví dụ: không đồng ý áp dụng cố định cho MỌI vị trí; mô hình hybrid linh hoạt hợp lý hơn).",
            "Body 1 (Thừa nhận ưu điểm của Remote Work): Tiết kiệm thời gian đi lại, cân bằng công việc–cuộc sống, giúp công ty tuyển dụng nhân tài xuyên biên giới.",
            "Body 2 (Phản biện vì sao KHÔNG nên mặc định cho mọi vai trò): Giảm gắn kết nhóm, khó đào tạo nhân sự mới (mentorship), nguy cơ kiệt sức vì ranh giới công việc–đời sống mờ nhạt.",
            "Conclusion: Khẳng định lại quan điểm (không nên biến remote thành chuẩn bắt buộc duy nhất; nên tùy đặc thù vị trí và áp dụng hybrid).",
        ],
        [
            "Đạt tối thiểu 250 từ với cấu trúc 4 đoạn chuẩn mực (Intro, Body 1, Body 2, Conclusion)",
            "Thể hiện lập trường (position) rõ ràng và nhất quán xuyên suốt bài luận",
            "Mỗi đoạn thân bài có Topic Sentence rõ ràng, giải thích sâu và ví dụ thực tế cụ thể",
            "Sử dụng từ nối tự nhiên, đa dạng câu phức và từ vựng chủ đề Workplace Band 7.0+",
        ],
        [
            ("a one-size-fits-all mandate", "phrase", "một quy định áp dụng cứng nhắc cho mọi trường hợp"),
            ("work-life boundaries", "n", "ranh giới giữa công việc và đời sống"),
            ("spontaneous collaboration", "phrase", "sự phối hợp tự phát"),
            ("onboard and mentor junior staff", "phrase", "hội nhập và kèm cặp nhân sự mới"),
            ("hybrid arrangement", "n", "mô hình làm việc kết hợp"),
            ("alleviate commuting stress", "phrase", "giảm bớt áp lực đi lại"),
        ],
    ),
    ielts(
        "wr-ielts-t2-02", "task2", "Task 2 • Opinion (Agree/Disagree)", "Nâng cao",
        "IELTS Task 2 (Opinion): Đầu tư Ngân sách Nhà nước cho Nghệ thuật hay Y tế & Giáo dục?",
        "Chính sách công & Văn hóa",
        "Some people argue that governments should spend public money solely on essential services such as healthcare and education, rather than funding the arts such as museums, theaters, and public music festivals.\n\nTo what extent do you agree or disagree?\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.",
        "Viết bài luận IELTS Task 2 dạng Opinion (250+ từ). Lưu ý chữ 'solely' (CHỈ chi cho y tế & giáo dục) — rất dễ lập luận phản đối quan điểm cực đoan này để đạt điểm Task Response cao!",
        [
            "Introduction: Paraphrase tranh luận phân bổ ngân sách công + nêu rõ quan điểm (dù y tế & giáo dục phải là ưu tiên hàng đầu, việc cắt bỏ hoàn toàn ngân sách cho nghệ thuật là thiển cận).",
            "Body 1 (Vì sao Y tế & Giáo dục xứng đáng nhận phần lớn ngân sách): Tác động trực tiếp đến tuổi thọ, năng suất lao động và giảm bất bình đẳng xã hội.",
            "Body 2 (Vì sao vẫn cần một phần ngân sách hợp lý cho Nghệ thuật): Bảo tồn bản sắc văn hóa, nuôi dưỡng sức khỏe tinh thần và kích thích kinh tế du lịch/sáng tạo.",
            "Conclusion: Tóm lược — không nên đối lập cực đoan; chính phủ cần ưu tiên dịch vụ thiết yếu nhưng vẫn duy trì tài trợ hợp lý cho nghệ thuật.",
        ],
        [
            "Đạt 250+ từ và xử lý sắc bén từ khóa cực đoan 'solely' trong đề bài",
            "Phát triển ý cân bằng, giải thích rõ cơ chế kinh tế–xã hội của cả hai nhóm chi tiêu",
            "Sử dụng cấu trúc nhượng bộ học thuật ('While healthcare undoubtedly warrants...', 'Cutting arts funding entirely would...')",
            "Không lặp từ 'government / money / arts' nhờ paraphrase linh hoạt (state budgets, public coffers, cultural institutions)",
        ],
        [
            ("allocate public coffers / taxpayer funds", "phrase", "phân bổ ngân sách công / tiền thuế"),
            ("vital social infrastructure", "phrase", "hạ tầng xã hội thiết yếu"),
            ("preserve cultural heritage", "phrase", "bảo tồn di sản văn hóa"),
            ("foster social cohesion and well-being", "phrase", "thúc đẩy gắn kết xã hội và đời sống tinh thần"),
            ("generate tourism revenue", "phrase", "tạo ra doanh thu du lịch"),
            ("short-sighted policy", "phrase", "chính sách thiển cận"),
        ],
    ),
    ielts(
        "wr-ielts-t2-03", "task2", "Task 2 • Discussion (Both Views + Opinion)", "Trung bình",
        "IELTS Task 2 (Discussion): Giáo dục Đại học nên chú trọng Lý thuyết hay Kỹ năng Nghề nghiệp?",
        "Giáo dục & Nghề nghiệp",
        "Some people believe that the primary purpose of universities is to prepare graduates directly for specific careers. Others contend that universities should focus on broad academic knowledge and critical thinking regardless of immediate job demand.\n\nDiscuss both these views and give your own opinion.\n\nWrite at least 250 words.",
        "Viết bài luận IELTS Task 2 dạng Discussion (250+ từ). Bắt buộc phân tích công bằng CẢ HAI quan điểm và thể hiện rõ quan điểm cá nhân của bạn.",
        [
            "Introduction: Giới thiệu tranh luận về sứ mệnh của giáo dục đại học + nêu rõ quan điểm cá nhân (đại học nên kết hợp nền tảng tư duy rộng với thực hành nghề nghiệp).",
            "Body 1 (Quan điểm 1 — Đào tạo sát nghề nghiệp): Giúp sinh viên giảm thất nghiệp sau tốt nghiệp, đáp ứng nhu cầu nhân lực thực tế của doanh nghiệp, tối ưu chi phí học phí cao.",
            "Body 2 (Quan điểm 2 — Kiến thức nền tảng & tư duy phản biện + Ý kiến cá nhân): Ngành nghề thay đổi nhanh vì AI nên tư duy phản biện và khả năng tự học giúp thích nghi lâu dài hơn kỹ năng hẹp mau lỗi thời.",
            "Conclusion: Khẳng định lại sự cân bằng giữa kiến thức nền vững chắc và kỹ năng thực chiến (thực tập, dự án doanh nghiệp).",
        ],
        [
            "Thảo luận đầy đủ và công bằng cả hai quan điểm (career readiness vs. broad academic inquiry)",
            "Thể hiện rõ ràng quan điểm cá nhân (không đứng ngoài trung lập mơ hồ)",
            "Có ví dụ minh họa thuyết phục (ví dụ tốc độ lỗi thời kỹ năng kỹ thuật trong kỷ nguyên AI)",
            "Đạt 250+ từ với liên kết mạch lạc và từ vựng giáo dục học thuật",
        ],
        [
            ("vocational / career-oriented training", "phrase", "đào tạo định hướng nghề nghiệp"),
            ("graduate employability", "n", "khả năng có việc làm của sinh viên tốt nghiệp"),
            ("rapidly evolving labor market", "phrase", "thị trường lao động biến đổi nhanh chóng"),
            ("transferable analytical skills", "phrase", "kỹ năng phân tích có thể chuyển đổi liên ngành"),
            ("become obsolete quickly", "phrase", "nhanh chóng trở nên lỗi thời"),
            ("strike a balance between", "phrase", "đạt được sự cân bằng giữa"),
        ],
    ),
    ielts(
        "wr-ielts-t2-04", "task2", "Task 2 • Discussion (Both Views + Opinion)", "Nâng cao",
        "IELTS Task 2 (Discussion): Trách nhiệm Chống Biến đổi Khí hậu thuộc về Chính phủ hay Cá nhân?",
        "Môi trường & Chính sách",
        "Some people think that individual citizens can do very little to combat climate change and that only governments and major corporations have the power to make a meaningful difference. Others argue that everyday choices made by individuals are equally vital.\n\nDiscuss both these views and give your own opinion.\n\nWrite at least 250 words.",
        "Viết bài luận IELTS Task 2 dạng Discussion (250+ từ). Phân tích sâu vai trò mang tính hệ thống của Chính phủ/Doanh nghiệp và vai trò đòn bẩy thị trường/chính trị của công dân.",
        [
            "Introduction: Giới thiệu tranh luận về chủ thể chính ứng phó biến đổi khí hậu + nêu quan điểm (chính phủ & tập đoàn tạo quy mô chuyển đổi lớn nhất, nhưng hành động tập thể của cá nhân là chất xúc tác không thể thiếu).",
            "Body 1 (Vai trò quyết định của Chính phủ & Tập đoàn): Phần lớn khí thải đến từ ngành năng lượng và sản xuất nặng; chỉ luật pháp, thuế carbon và đầu tư hạ tầng xanh mới tạo thay đổi mang tính hệ thống.",
            "Body 2 (Vai trò thiết yếu của Cá nhân & Ý kiến riêng): Thói quen tiêu dùng xanh định hướng chiến lược doanh nghiệp; lá phiếu cử tri gây áp lực buộc chính trị gia ban hành chính sách khí hậu mạnh mẽ.",
            "Conclusion: Tóm gọn — hai phía bổ trợ lẫn nhau, không thể tách rời nếu muốn đạt mục tiêu phát thải ròng bằng không.",
        ],
        [
            "Phân tích thấu đáo cả 2 luồng quan điểm và chốt lập trường cá nhân rõ ràng",
            "Tránh lập luận sáo rỗng ('turn off lights'); phân tích cơ chế kinh tế/chính sách (carbon tax, consumer demand)",
            "Đạt 250+ từ, sử dụng từ vựng chủ đề Climate & Policy chuẩn Band 7.5+",
            "Đa dạng cấu trúc câu phức (câu điều kiện, mệnh đề quan hệ, đảo ngữ nhẹ)",
        ],
        [
            ("systemic / structural reform", "phrase", "cải cách mang tính hệ thống"),
            ("industrial-scale emissions", "phrase", "lượng phát thải quy mô công nghiệp"),
            ("impose carbon pricing / regulations", "phrase", "áp dụng thuế carbon / quy định phát thải"),
            ("collective consumer demand", "phrase", "nhu cầu tiêu dùng tập thể"),
            ("hold corporations accountable", "phrase", "buộc các tập đoàn chịu trách nhiệm"),
            ("net-zero targets", "n", "mục tiêu phát thải ròng bằng không"),
        ],
    ),
    ielts(
        "wr-ielts-t2-05", "task2", "Task 2 • Advantages & Disadvantages", "Trung bình",
        "IELTS Task 2 (Adv/Disadv): Xu hướng Mua sắm Trực tuyến Thay thế Cửa hàng Truyền thống",
        "Thương mại & Công nghệ",
        "In many countries, consumers are increasingly purchasing groceries, clothing, and household goods online rather than visiting physical retail stores.\n\nDo the advantages of this development outweigh the disadvantages?\n\nWrite at least 250 words.",
        "Viết bài luận dạng Advantages outweigh Disadvantages (250+ từ). Bắt buộc trả lời trực diện vế nào VƯỢT TRỘI hơn ('outweigh') chứ không chỉ liệt kê ngang nhau.",
        [
            "Introduction: Paraphrase xu hướng bùng nổ thương mại điện tử + trả lời rõ ràng (ví dụ: lợi ích vượt trội hơn nhược điểm nếu quản lý tốt bao bì và hỗ trợ tiểu thương).",
            "Body 1 (Nhược điểm đáng lưu tâm): Gây áp lực phá sản lên cửa hàng nhỏ địa phương, giảm giao tiếp cộng đồng, gia tăng rác thải bao bì & khí thải giao hàng chặng cuối.",
            "Body 2 (Lợi ích vượt trội hơn): Tiết kiệm thời gian lớn cho gia đình bận rộn, so sánh giá minh bạch, mở rộng lựa chọn cho người sống ở vùng xa/người khuyết tật, giúp doanh nghiệp nhỏ tiếp cận thị trường toàn quốc.",
            "Conclusion: Khẳng định lại lợi ích dài hạn lớn hơn bất lợi, nhất là khi dịch vụ logistics xanh phát triển.",
        ],
        [
            "Trả lời rõ ràng câu hỏi 'outweigh' ngay ở Introduction và Conclusion",
            "Trình bày cả mặt bất lợi lẫn lợi ích với phân tích sâu, đặt đoạn ủng hộ quan điểm chính ở Body 2 để tạo sức nặng",
            "Đạt 250+ từ với ví dụ sát thực tế thương mại điện tử",
            "Sử dụng chính xác các từ vựng chủ đề E-commerce & Retail",
        ],
        [
            ("brick-and-mortar retailers", "n", "các cửa hàng bán lẻ truyền thống"),
            ("unparalleled convenience", "phrase", "sự tiện lợi chưa từng có"),
            ("transparent price comparison", "phrase", "so sánh giá cả minh bạch"),
            ("excessive packaging waste", "phrase", "rác thải bao bì quá mức"),
            ("last-mile delivery emissions", "phrase", "khí thải giao hàng chặng cuối"),
            ("far outweigh the drawbacks", "phrase", "vượt trội hơn hẳn những bất lợi"),
        ],
    ),
    ielts(
        "wr-ielts-t2-06", "task2", "Task 2 • Advantages & Disadvantages", "Nâng cao",
        "IELTS Task 2 (Adv/Disadv): Sử dụng Công cụ AI trong Học tập ở Bậc Trung học & Đại học",
        "Giáo dục & AI",
        "Students at secondary schools and universities are increasingly using artificial intelligence tools to research topics, check grammar, and draft assignments.\n\nDo the advantages of using AI in education outweigh the disadvantages?\n\nWrite at least 250 words.",
        "Viết bài luận dạng Advantages outweigh Disadvantages (250+ từ). Tập trung phân tích ranh giới giữa 'học tập cá nhân hóa' và 'lệ thuộc/xói mòn tư duy độc lập'.",
        [
            "Introduction: Paraphrase sự phổ biến của AI trong trường học + khẳng định lập trường (lợi ích chỉ vượt trội khi có khung hướng dẫn sư phạm rõ ràng; nếu lạm dụng sẽ gây hại lớn, nhưng nhìn chung mặt tích cực vẫn chiếm ưu thế).",
            "Body 1 (Rủi ro/Nhược điểm): Gian lận học thuật (đạo văn/nhờ viết hộ), suy giảm kỹ năng tự phân tích và viết độc lập, nguy cơ tin vào thông tin sai lệch (hallucinations).",
            "Body 2 (Lợi ích vượt trội khi dùng đúng cách): Gia sư cá nhân hóa 24/7 giúp thu hẹp bất bình đẳng học thêm, phản hồi ngữ pháp/lập luận tức thì, rèn kỹ năng làm chủ công nghệ cần thiết cho nghề nghiệp tương lai.",
            "Conclusion: Nhấn mạnh AI là công cụ hỗ trợ vượt trội nếu nhà trường đổi mới cách đánh giá và dạy đạo đức học thuật.",
        ],
        [
            "Phân tích sắc sảo cả cơ hội và nguy cơ của AI trong giáo dục",
            "Trả lời nhất quán câu hỏi 'outweigh' xuyên suốt toàn bài",
            "Đạt 250+ từ, dùng từ vựng học thuật chính xác (academic integrity, personalized tutoring, over-reliance)",
            "Có câu chuyển đoạn mượt và ví dụ thực tế thuyết phục",
        ],
        [
            ("academic integrity", "n", "sự liêm chính học thuật"),
            ("personalized on-demand tutoring", "phrase", "gia sư cá nhân hóa theo yêu cầu"),
            ("erode independent critical thinking", "phrase", "xói mòn tư duy phản biện độc lập"),
            ("instant formative feedback", "phrase", "phản hồi sửa lỗi tức thì"),
            ("factual inaccuracies", "n", "những sai lệch về thông tin"),
            ("pedagogical guidelines", "phrase", "khung hướng dẫn sư phạm"),
        ],
    ),
    ielts(
        "wr-ielts-t2-07", "task2", "Task 2 • Problem & Solution", "Trung bình",
        "IELTS Task 2 (Problem/Solution): Tình trạng Chi phí Nhà ở Tăng vọt tại các Đô thị Lớn",
        "Đô thị hóa & Kinh tế",
        "In many major cities around the world, housing prices and rents have risen far faster than average incomes, making it difficult for young professionals and families to afford a place to live.\n\nWhat are the main causes of this problem, and what measures can governments take to address it?\n\nWrite at least 250 words.",
        "Viết bài luận dạng Cause/Problem & Solution (250+ từ). Đảm bảo mỗi giải pháp ở Body 2 gắn trực tiếp với nguyên nhân đã nêu ở Body 1!",
        [
            "Introduction: Paraphrase thực trạng giá nhà vượt xa thu nhập tại đô thị lớn + báo trước sẽ phân tích 2 nguyên nhân cốt lõi và các biện pháp can thiệp của chính phủ.",
            "Body 1 (Nguyên nhân chính): (1) Dòng người đổ về đô thị tìm việc làm tăng cầu vượt xa cung đất; (2) Hoạt động đầu cơ bất động sản & chuyển đổi căn hộ sang cho thuê ngắn hạn du lịch đẩy giá ảo.",
            "Body 2 (Giải pháp tương ứng): (1) Đẩy mạnh nhà ở xã hội & nới quy hoạch xây dựng mật độ cao gần tuyến tàu điện, đồng thời phát triển đô thị vệ tinh; (2) Đánh thuế cao bất động sản bỏ trống/đầu cơ thứ hai trở lên và siết quy định cho thuê ngắn hạn.",
            "Conclusion: Tóm gọn nguyên nhân và nhấn mạnh cần kết hợp tăng nguồn cung với điều tiết đầu cơ.",
        ],
        [
            "Trả lời cân xứng cả 2 phần câu hỏi: Nguyên nhân chính (Body 1) & Giải pháp của Chính phủ (Body 2)",
            "Giải pháp mang tính thực thi cao, liên kết trực tiếp với từng nguyên nhân đã phân tích",
            "Đạt 250+ từ với cấu trúc nhân–quả đa dạng ('stem from', 'exacerbate', 'curb speculative buying')",
            "Dùng chính xác từ vựng bất động sản & quy hoạch đô thị Band 7.0+",
        ],
        [
            ("outpace wage growth", "phrase", "tăng nhanh vượt xa tốc độ tăng lương"),
            ("speculative property investment", "phrase", "đầu tư bất động sản mang tính đầu cơ"),
            ("acute housing shortage", "phrase", "tình trạng thiếu hụt nhà ở trầm trọng"),
            ("subsidized / affordable social housing", "phrase", "nhà ở xã hội giá phải chăng"),
            ("levy higher taxes on vacant homes", "phrase", "đánh thuế cao hơn vào nhà bỏ trống"),
            ("decentralize economic hubs", "phrase", "phân tán các trung tâm kinh tế ra đô thị vệ tinh"),
        ],
    ),
    ielts(
        "wr-ielts-t2-08", "task2", "Task 2 • Two-Part Question", "Trung bình",
        "IELTS Task 2 (Two-Part Question): Con người Ngày càng Ít Gắn kết với Hàng xóm — Nguyên nhân & Tác động",
        "Xã hội & Cộng đồng",
        "In many modern cities, residents often do not know their neighbors and feel a weaker sense of community than previous generations did.\n\nWhy is this happening, and what effects does it have on individuals and society?\n\nWrite at least 250 words.",
        "Viết bài luận dạng Two-Part Question (250+ từ). Giải quyết trọn vẹn và cân xứng cả câu hỏi 1 (Why is this happening?) lẫn câu hỏi 2 (What effects does it have on individuals AND society?).",
        [
            "Introduction: Paraphrase hiện tượng cư dân đô thị ít quen biết hàng xóm hơn trước + tóm tắt nguyên nhân (lối sống bận rộn, di chuyển chỗ ở, giải trí số) và hệ lụy lên cá nhân & cộng đồng.",
            "Body 1 (Nguyên nhân — Why): (1) Áp lực công việc và thời gian đi lại dài khiến mọi người ít ở khu dân cư; (2) Tính lưu động nghề nghiệp cao (thường xuyên chuyển nhà thuê) và tương tác mạng xã hội thay thế trò chuyện trực tiếp.",
            "Body 2 (Tác động lên Cá nhân & Xã hội — Effects): Với cá nhân: gia tăng cảm giác cô đơn, thiếu hỗ trợ khẩn cấp (đặc biệt với người cao tuổi); với xã hội: suy giảm lòng tin cộng đồng, thiếu tinh thần tự giác giữ gìn an ninh và không gian chung.",
            "Conclusion: Khẳng định lại đây là hệ quả của nhịp sống hiện đại nhưng để lại tổn thất rõ rệt cho cả sức khỏe tinh thần cá nhân lẫn sự gắn kết xã hội.",
        ],
        [
            "Trả lời đầy đủ cả 2 vế câu hỏi, bao gồm cả tác động lên CÁ NHÂN lẫn XÃ HỘI ở Body 2",
            "Phát triển ý logic bằng chuỗi nguyên nhân → kết quả rõ ràng kèm ví dụ thực tế",
            "Đạt 250+ từ, chia 4 đoạn mạch lạc với câu chủ đề rõ ràng",
            "Sử dụng tốt từ vựng chủ đề Urban Community & Social Cohesion Band 7.0+",
        ],
        [
            ("a waning sense of community", "phrase", "cảm giác gắn kết cộng đồng ngày càng phai nhạt"),
            ("high residential mobility", "phrase", "tần suất chuyển đổi chỗ ở cao"),
            ("demanding work schedules", "phrase", "lịch trình làm việc dày đặc"),
            ("social isolation and loneliness", "phrase", "sự cô lập xã hội và cô đơn"),
            ("mutual support network", "phrase", "mạng lưới tương trợ lẫn nhau"),
            ("erode neighborhood trust", "phrase", "làm xói mòn lòng tin trong khu dân cư"),
        ],
    ),
]


def merge_prompts(path: Path, new_items: list[dict]) -> list[dict]:
    existing = json.loads(path.read_text(encoding="utf-8"))
    new_ids = {x["id"] for x in new_items}
    preserved = [x for x in existing if x["id"] not in new_ids]
    merged = preserved + new_items
    path.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return merged


def main() -> None:
    tb = merge_prompts(WRITING_DIR / "translation_basic.json", NEW_TR_BASIC)
    tm = merge_prompts(WRITING_DIR / "translation_intermediate.json", NEW_TR_INTERMEDIATE)
    ta = merge_prompts(WRITING_DIR / "translation_advanced.json", NEW_TR_ADVANCED)

    ielts_path = WRITING_DIR / "ielts_writing.json"
    ielts_path.write_text(json.dumps(IELTS_PROMPTS, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    emails = json.loads((WRITING_DIR / "toeic_emails.json").read_text(encoding="utf-8"))
    opinions = json.loads((WRITING_DIR / "opinion_summary.json").read_text(encoding="utf-8"))

    tr_total = len(tb) + len(tm) + len(ta)
    em_total = len(emails)
    op_total = len(opinions)
    ielts_total = len(IELTS_PROMPTS)

    meta = {
        "updatedAt": date.today().isoformat(),
        "totalPrompts": tr_total + em_total + op_total + ielts_total,
        "countsByMode": {
            "translation": tr_total,
            "toeic-email": em_total,
            "opinion": op_total,
            "ielts": ielts_total,
        },
        "batches": [
            {
                "id": "tr-basic",
                "mode": "translation",
                "difficulty": "Cơ bản",
                "label": f"Dịch đoạn văn — Cơ bản ({len(tb)} đoạn)",
                "file": "translation_basic.json",
                "count": len(tb),
            },
            {
                "id": "tr-intermediate",
                "mode": "translation",
                "difficulty": "Trung bình",
                "label": f"Dịch đoạn văn — Trung bình ({len(tm)} đoạn)",
                "file": "translation_intermediate.json",
                "count": len(tm),
            },
            {
                "id": "tr-advanced",
                "mode": "translation",
                "difficulty": "Nâng cao",
                "label": f"Dịch đoạn văn — Nâng cao ({len(ta)} đoạn)",
                "file": "translation_advanced.json",
                "count": len(ta),
            },
            {
                "id": "toeic-emails",
                "mode": "toeic-email",
                "label": f"TOEIC Writing Q6–7: Phản hồi Email ({em_total} đề)",
                "file": "toeic_emails.json",
                "count": em_total,
            },
            {
                "id": "opinion-summary",
                "mode": "opinion",
                "label": f"Quan điểm & Tóm tắt ({op_total} đề)",
                "file": "opinion_summary.json",
                "count": op_total,
            },
            {
                "id": "ielts-writing",
                "mode": "ielts",
                "label": f"IELTS Writing Task 1 & Task 2 ({ielts_total} đề)",
                "file": "ielts_writing.json",
                "count": ielts_total,
            },
        ],
    }
    (WRITING_DIR / "writing-meta.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Translation: Basic={len(tb)}, Intermediate={len(tm)}, Advanced={len(ta)}, Total={tr_total}")
    print(f"IELTS Writing: {ielts_total} (Task 1={sum(1 for x in IELTS_PROMPTS if x['ieltsTask']=='task1')}, Task 2={sum(1 for x in IELTS_PROMPTS if x['ieltsTask']=='task2')})")
    print("=== UPDATED writing-meta.json ===")
    print(json.dumps(meta, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
