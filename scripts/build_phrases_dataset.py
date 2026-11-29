#!/usr/bin/env python3
"""
Build public/data/phrases.json — 520+ curated Phrasal Verbs, Idioms & TOEIC Collocations
for English Learner / TOEIC Mastery Hub.
Combines:
  1. High-frequency Shopping, Money, Everyday, Communication & Workplace Phrasal Verbs (separable & non-separable)
  2. Everyday & Business Idioms + Core Collocations
  3. Existing 136 TOEIC idioms/collocations from public/data/vocab/toeic-idioms.json
Outputs deduplicated, validated JSON to public/data/phrases.json.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Tuple

ROOT = Path(__file__).resolve().parent.parent
TOEIC_IDIOMS_PATH = ROOT / "public" / "data" / "vocab" / "toeic-idioms.json"
OUT_PATH = ROOT / "public" / "data" / "phrases.json"


def slugify(text: str) -> str:
    s = re.sub(r"\([^)]*\)", "", text.lower())
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s


# Compact tuple format for Phrasal Verbs:
# (phrase, baseVerb, particles, separable, cefr, category, [(meaningVi, exEn, exVi), ...], note)
PHRASAL_VERBS: List[Tuple[str, str, List[str], bool, str, str, List[Tuple[str, str, str]], str]] = [
    # --- SHOPPING, MONEY & EVERYDAY LIFE ---
    ("splash out", "splash", ["out"], False, "B2", "Shopping & Money", [
        ("vung tiền mua sắm, chi tiêu mạnh tay cho thứ gì đó đắt tiền", "We decided to splash out on a luxury hotel for our anniversary.", "Chúng tôi quyết định chi mạnh tay cho một khách sạn sang trọng dịp kỷ niệm."),
        ("tự thưởng cho bản thân bằng việc mua món đồ đắt giá", "Sometimes it's nice to splash out after working hard all year.", "Đôi khi thật tuyệt khi tự thưởng cho mình sau cả năm làm việc vất vả."),
    ], "Thường đi kèm 'on + danh từ' (splash out on sth), rất hay gặp trong tiếng Anh Anh & giao tiếp mua sắm."),
    ("splash out on", "splash", ["out", "on"], False, "B2", "Shopping & Money", [
        ("chi mạnh tay / vung tiền mua thứ gì đó", "She splashed out on a designer handbag with her bonus.", "Cô ấy vung tiền mua một chiếc túi xách hàng hiệu bằng tiền thưởng."),
    ], "Dạng mở rộng có giới từ 'on' đứng ngay trước món đồ được mua."),
    ("try (sth) on", "try", ["on"], True, "A2", "Shopping & Money", [
        ("mặc thử, mang thử (quần áo, giày dép) xem có vừa không", "Could I try this jacket on in a larger size?", "Tôi có thể mặc thử chiếc áo khoác này cỡ lớn hơn không?"),
    ], "Cụm động từ tách rời: tân ngữ ngắn như 'it/them/something' đặt giữa (try something on, try it on)."),
    ("set (sb) back", "set", ["back"], True, "B2", "Shopping & Money", [
        ("tiêu tốn của ai bao nhiêu tiền (thường là số tiền lớn)", "That new laptop must have set you back at least $1,500.", "Chiếc laptop mới đó hẳn đã tốn của bạn ít nhất 1.500 đô."),
        ("làm trì hoãn, kéo lùi tiến độ của dự án/kế hoạch", "The supply shortage set the project back by three weeks.", "Sự thiếu hụt nguồn cung đã làm dự án bị chậm lại ba tuần."),
    ], "Khi mang nghĩa 'tốn tiền', luôn tách rời với tân ngữ chỉ người ở giữa (set sb back + số tiền)."),
    ("pick (sth/sb) up", "pick", ["up"], True, "A2", "Daily Life", [
        ("nhặt lên; ghé mua nhanh thứ gì đó", "I need to pick up some groceries on my way home.", "Tôi cần ghé mua vài món đồ tạp hóa trên đường về nhà."),
        ("đón ai đó (bằng xe)", "I'll pick you up from the airport at 7 p.m.", "Tôi sẽ đón bạn ở sân bay lúc 7 giờ tối."),
        ("học lỏm nhanh, tiếp thu tự nhiên (ngôn ngữ, kỹ năng); khởi sắc (kinh doanh)", "Sales usually pick up during the holiday season.", "Doanh số thường tăng mạnh vào mùa lễ hội."),
    ], "Một trong những cụm động từ đa nghĩa nhất trong TOEIC và giao tiếp hàng ngày."),
    ("pay off", "pay", ["off"], True, "B2", "Work & Finance", [
        ("đem lại kết quả xứng đáng, đền đáp công sức", "All her hard work finally paid off when she got promoted.", "Mọi nỗ lực của cô ấy cuối cùng đã được đền đáp khi được thăng chức."),
        ("trả hết nợ (khoản vay, thẻ tín dụng)", "It took five years to pay off the business loan.", "Phải mất năm năm để trả hết khoản vay kinh doanh."),
    ], "Nghĩa 'trả hết nợ' có thể tách rời (pay it off); nghĩa 'đem lại kết quả tốt' không cần tân ngữ."),
    ("pay (sb) back", "pay", ["back"], True, "A2", "Shopping & Money", [
        ("trả lại tiền đã vay cho ai đó", "I'll pay you back as soon as I get my paycheck.", "Tôi sẽ trả lại tiền cho bạn ngay khi nhận lương."),
    ], "Tách rời khi dùng đại từ: pay me back, pay it back."),
    ("cut down on", "cut", ["down", "on"], False, "B1", "Daily Life & Work", [
        ("cắt giảm lượng tiêu thụ hoặc chi tiêu cho thứ gì đó", "We need to cut down on unnecessary office expenses.", "Chúng ta cần cắt giảm các chi phí văn phòng không cần thiết."),
    ], "Cụm động từ 3 thành phần không tách rời; theo sau là danh từ hoặc V-ing."),
    ("cut back on", "cut", ["back", "on"], False, "B2", "Work & Finance", [
        ("cắt giảm ngân sách, nhân sự hoặc chi tiêu", "The company had to cut back on travel budgets this quarter.", "Công ty phải cắt giảm ngân sách công tác trong quý này."),
    ], "Rất phổ biến trong TOEIC Part 5–7 chủ đề tài chính doanh nghiệp."),
    ("shop around", "shop", ["around"], False, "B1", "Shopping & Money", [
        ("đi khảo giá, so sánh chất lượng giữa nhiều cửa hàng trước khi mua", "Always shop around before signing a long-term contract.", "Hãy luôn khảo giá nhiều nơi trước khi ký hợp đồng dài hạn."),
    ], "Không tách rời; thường đi kèm 'for sth' (shop around for a better deal)."),
    ("sell out", "sell", ["out"], False, "B1", "Shopping & Money", [
        ("bán hết sạch hàng, cháy vé", "The concert tickets sold out within ten minutes.", "Vé buổi hòa nhạc đã bán hết sạch chỉ trong mười phút."),
    ], "Thường dùng ở thể bị động tính từ: 'be sold out' (đã hết hàng)."),
    ("rip (sb) off", "rip", ["off"], True, "B2", "Shopping & Money", [
        ("chặt chém giá, lừa bán đắt cho ai đó", "Tourists often get ripped off at souvenir shops near the station.", "Khách du lịch thường bị chặt chém ở các tiệm quà lưu niệm gần nhà ga."),
    ], "Thân mật; dạng danh từ 'a rip-off' nghĩa là món đồ quá đắt so với giá trị."),
    ("save up", "save", ["up"], True, "A2", "Shopping & Money", [
        ("tiết kiệm, dành dụm tiền để mua món gì đó cụ thể", "He is saving up to buy his first apartment.", "Anh ấy đang dành dụm tiền để mua căn hộ đầu tiên."),
    ], "Thường đi với 'for + danh từ' hoặc 'to + V'."),
    ("shell out", "shell", ["out"], False, "C1", "Shopping & Money", [
        ("bấm bụng chi ra một khoản tiền lớn (thường miễn cưỡng)", "We had to shell out $800 for emergency car repairs.", "Chúng tôi buộc phải chi 800 đô cho việc sửa xe khẩn cấp."),
    ], "Đồng nghĩa thân mật với 'fork out', mang sắc thái không muốn nhưng phải trả."),
    ("fork out", "fork", ["out"], False, "C1", "Shopping & Money", [
        ("móc hầu bao trả một số tiền lớn một cách miễn cưỡng", "Why fork out extra money for features you never use?", "Sao phải bỏ thêm tiền cho những tính năng bạn chẳng bao giờ dùng?"),
    ], "Hay đi với 'for + danh từ'."),
    ("snap (sth) up", "snap", ["up"], True, "B2", "Shopping & Money", [
        ("mua vội, chớp lấy nhanh món hàng hời trước khi hết", "Customers snapped up all the discounted laptops on Black Friday.", "Khách hàng đã mua sạch toàn bộ laptop giảm giá vào ngày Black Friday."),
    ], "Rất tự nhiên khi nói về săn sale, bất động sản hoặc cơ hội tốt."),
    ("stock up on", "stock", ["up", "on"], False, "B2", "Shopping & Money", [
        ("mua tích trữ số lượng lớn thứ gì đó để dùng dần", "Let's stock up on printer paper while it's on sale.", "Hãy mua trữ giấy in trong lúc đang giảm giá."),
    ], "Luôn đi kèm 'on + danh từ'."),
    ("mark (sth) down", "mark", ["down"], True, "B2", "Shopping & Money", [
        ("giảm giá niêm yết trên sản phẩm", "Winter coats are marked down by 40% this week.", "Áo khoác mùa đông được giảm giá 40% trong tuần này."),
    ], "Hay dùng ở thể bị động 'be marked down' trong thông báo khuyến mãi TOEIC."),
    ("mark (sth) up", "mark", ["up"], True, "B2", "Shopping & Money", [
        ("tăng giá bán lên cao hơn giá vốn", "Retailers typically mark up luxury goods significantly.", "Các nhà bán lẻ thường cộng biên lợi nhuận rất cao cho hàng xa xỉ."),
    ], "Trái nghĩa với 'mark down'; danh từ là 'markup' (mức chênh lệch giá)."),
    ("take (sth) back", "take", ["back"], True, "A2", "Shopping & Money", [
        ("mang hàng ra cửa hàng đổi/trả lại; rút lại lời đã nói", "If the shoes don't fit, you can take them back with the receipt.", "Nếu đôi giày không vừa, bạn có thể mang ra trả lại kèm hóa đơn."),
    ], "Tách rời với đại từ: take it back, take them back."),
    ("ring (sth) up", "ring", ["up"], True, "B2", "Shopping & Money", [
        ("tính tiền trên máy thu ngân; gọi điện thoại cho ai (Anh-Anh)", "The cashier rang up my items and handed me the receipt.", "Thu ngân tính tiền các món đồ và đưa hóa đơn cho tôi."),
    ], "Rất hay xuất hiện trong bối cảnh siêu thị/cửa hàng bán lẻ."),
    ("cash in on", "cash", ["in", "on"], False, "C1", "Work & Finance", [
        ("tận dụng thời cơ để kiếm lời từ một xu hướng/sự kiện", "Many brands cashed in on the demand for home office gear.", "Nhiều thương hiệu đã kiếm đậm nhờ nhu cầu thiết bị làm việc tại nhà."),
    ], "Không tách rời; thường xuất hiện trong bài báo kinh tế & Part 7."),
    ("run up", "run", ["up"], True, "B2", "Shopping & Money", [
        ("tích tụ, để phát sinh hóa đơn hoặc nợ nần lớn", "He ran up a huge credit card bill during his trip.", "Anh ấy đã để phát sinh hóa đơn thẻ tín dụng khổng lồ trong chuyến đi."),
    ], "Hay đi với 'a bill / a debt / a tab'."),
    ("chip in", "chip", ["in"], False, "B2", "Shopping & Money", [
        ("góp tiền chung với mọi người; xen vào góp ý", "Everyone in the office chipped in to buy her a farewell gift.", "Mọi người trong văn phòng đều góp tiền mua quà chia tay cho cô ấy."),
    ], "Khẩu ngữ tự nhiên trong môi trường công sở và bạn bè."),
    ("put (sth) aside", "put", ["aside"], True, "B1", "Shopping & Money", [
        ("để dành tiền/thời gian cho mục đích riêng; gác sang một bên", "Try to put aside 15% of your income every month.", "Hãy cố gắng để dành 15% thu nhập mỗi tháng."),
    ], "Đồng nghĩa với 'set aside', rất quen thuộc trong cả TOEIC và IELTS."),
    ("set (sth) aside", "set", ["aside"], True, "B2", "Work & Finance", [
        ("dành riêng (ngân sách, thời gian, không gian) cho mục đích cụ thể", "The board set aside $50,000 for staff training.", "Hội đồng quản trị đã dành riêng 50.000 đô cho đào tạo nhân viên."),
    ], "Cụm từ vàng trong TOEIC Part 5–7 về phân bổ ngân sách."),

    # --- ESSENTIAL TOEIC & WORKPLACE PHRASAL VERBS ---
    ("look forward to", "look", ["forward", "to"], False, "B1", "TOEIC Core", [
        ("mong đợi, háo hức chờ đợi điều gì đó sắp tới", "We look forward to hearing from you soon.", "Chúng tôi rất mong sớm nhận được phản hồi từ bạn."),
    ], "Bẫy ngữ pháp TOEIC kinh điển: sau 'look forward to' là V-ing hoặc Danh từ (KHÔNG dùng V nguyên mẫu)."),
    ("put (sth) off", "put", ["off"], True, "B1", "TOEIC Core", [
        ("trì hoãn, dời lịch việc gì đó sang lúc khác (= postpone)", "We had to put off the meeting until next Tuesday.", "Chúng tôi phải dời cuộc họp sang thứ Ba tuần tới."),
        ("làm ai đó mất hứng, nản lòng", "The long commute really put me off accepting the job.", "Quãng đường đi làm quá xa khiến tôi ngại nhận công việc đó."),
    ], "Đồng nghĩa trực tiếp với 'postpone' / 'delay' trong đề thi TOEIC."),
    ("turn (sth/sb) down", "turn", ["down"], True, "B1", "TOEIC Core", [
        ("từ chối (lời mời, đề nghị, đơn ứng tuyển = reject)", "She turned down the job offer because the salary was too low.", "Cô ấy đã từ chối lời mời làm việc vì mức lương quá thấp."),
        ("vặn nhỏ âm lượng hoặc nhiệt độ", "Could you turn down the air conditioning a little?", "Bạn có thể giảm điều hòa xuống một chút được không?"),
    ], "Cực kỳ hay gặp trong Part 2, 3 và Part 5 TOEIC."),
    ("figure (sth) out", "figure", ["out"], True, "B1", "Communication", [
        ("tìm ra cách giải quyết, hiểu ra nguyên nhân vấn đề", "We need to figure out why the website is loading slowly.", "Chúng ta cần tìm ra lý do tại sao trang web tải chậm."),
        ("tính toán ra con số cụ thể", "Have you figured out the total cost of the event?", "Bạn đã tính ra tổng chi phí của sự kiện chưa?"),
    ], "Rất phổ biến trong giao tiếp Mỹ và bài nghe công sở."),
    ("carry (sth) out", "carry", ["out"], True, "B1", "TOEIC Core", [
        ("tiến hành, thực hiện (kế hoạch, khảo sát, nghiên cứu, kiểm tra)", "The team will carry out a customer satisfaction survey next month.", "Nhóm sẽ tiến hành khảo sát mức độ hài lòng của khách hàng vào tháng tới."),
    ], "Đồng nghĩa trang trọng: 'conduct' / 'execute'. Luôn xuất hiện trong TOEIC."),
    ("run out of", "run", ["out", "of"], False, "B1", "Daily Life & Work", [
        ("hết sạch, cạn kiệt thứ gì đó (thời gian, hàng hóa, tiền bạc)", "We have run out of ink cartridges for the main printer.", "Chúng ta đã hết sạch hộp mực cho máy in chính."),
    ], "Không tách rời; dùng ở thể chủ động (We ran out of time, KHÔNG dùng bị động)."),
    ("call (sth) off", "call", ["off"], True, "B1", "TOEIC Core", [
        ("hủy bỏ (sự kiện, cuộc họp, chuyến đi = cancel)", "The outdoor ceremony was called off due to heavy rain.", "Buổi lễ ngoài trời đã bị hủy do mưa lớn."),
    ], "Đồng nghĩa trực tiếp với 'cancel' trong TOEIC Listening & Reading."),
    ("come up with", "come", ["up", "with"], False, "B1", "Work & Business", [
        ("nảy ra, nghĩ ra (ý tưởng, giải pháp, kế hoạch)", "Our marketing team came up with a brilliant campaign.", "Đội marketing của chúng tôi đã nghĩ ra một chiến dịch xuất sắc."),
    ], "Cụm 3 từ không tách rời, cực kỳ thông dụng trong họp nhóm."),
    ("follow up", "follow", ["up"], True, "B2", "TOEIC Core", [
        ("theo sát, liên hệ lại để kiểm tra tiến độ sau cuộc trao đổi trước", "I'm writing to follow up on my previous email regarding the invoice.", "Tôi viết thư để theo sát email trước đó liên quan đến hóa đơn."),
    ], "Hay đi kèm 'on + danh từ' hoặc 'with + người'. Rất hay gặp trong email công việc."),
    ("follow up on", "follow", ["up", "on"], False, "B2", "TOEIC Core", [
        ("theo dõi tiếp, xác nhận lại một yêu cầu/vấn đề trước đó", "Please follow up on the client's complaint before noon.", "Vui lòng xử lý tiếp khiếu nại của khách hàng trước buổi trưa."),
    ], "Cụm chuẩn mực trong email TOEIC Part 7."),
    ("fill (sth) out", "fill", ["out"], True, "A2", "TOEIC Core", [
        ("điền đầy đủ thông tin vào biểu mẫu, tờ khai (Anh-Mỹ)", "Please fill out this registration form and sign at the bottom.", "Vui lòng điền vào mẫu đăng ký này và ký tên ở phía dưới."),
    ], "Tương đương 'fill in' (Anh-Anh); rất hay xuất hiện trong hướng dẫn thủ tục."),
    ("fill (sth) in", "fill", ["in"], True, "A2", "TOEIC Core", [
        ("điền vào chỗ trống / mẫu đơn", "Don't forget to fill in your contact number.", "Đừng quên điền số điện thoại liên hệ của bạn."),
        ("cập nhật thông tin cho ai về chuyện họ bỏ lỡ (fill sb in on sth)", "Can you fill me in on what happened at the meeting?", "Bạn có thể tóm tắt cho tôi chuyện gì đã xảy ra ở cuộc họp không?"),
    ], "Nếu dùng nghĩa 'làm thay ai', dùng 'fill in for sb'."),
    ("hand (sth) in", "hand", ["in"], True, "A2", "Work & Study", [
        ("nộp bài, nộp báo cáo, nộp đơn (= submit)", "All expense reports must be handed in by Friday.", "Tất cả báo cáo chi phí phải được nộp trước thứ Sáu."),
    ], "Đồng nghĩa thân thiện với 'submit'."),
    ("hand (sth) out", "hand", ["out"], True, "B1", "Work & Study", [
        ("phát ra, phân phát (tài liệu, tờ rơi, mẫu thử = distribute)", "Volunteers handed out brochures at the conference entrance.", "Tình nguyện viên phát tờ rơi tại lối vào hội nghị."),
    ], "Danh từ ghép là 'handout' (tài liệu phát tay)."),
    ("take over", "take", ["over"], True, "B1", "TOEIC Core", [
        ("tiếp quản vị trí, nhiệm vụ hoặc mua lại công ty", "Ms. Park will take over as regional director next month.", "Bà Park sẽ tiếp quản vị trí giám đốc khu vực vào tháng tới."),
    ], "Danh từ tương ứng là 'takeover' (thương vụ thâu tóm công ty)."),
    ("set (sth) up", "set", ["up"], True, "A2", "TOEIC Core", [
        ("thiết lập, cài đặt (thiết bị, hệ thống); sắp xếp (cuộc họp)", "Let's set up a video call to discuss the timeline.", "Hãy sắp xếp một cuộc gọi video để bàn về tiến độ."),
        ("thành lập doanh nghiệp, mở công ty", "She set up her own consulting firm five years ago.", "Cô ấy tự thành lập công ty tư vấn cách đây năm năm."),
    ], "Cực kỳ phổ biến trong cả công nghệ, sự kiện lẫn kinh doanh."),
    ("bring (sth) up", "bring", ["up"], True, "B1", "Communication", [
        ("đề cập, nêu ra một chủ đề trong cuộc trò chuyện/cuộc họp", "Thank you for bringing up that important point.", "Cảm ơn bạn đã nêu ra điểm quan trọng đó."),
        ("nuôi dạy con cái (= raise)", "She was brought up in a small town near Seattle.", "Cô ấy được nuôi lớn ở một thị trấn nhỏ gần Seattle."),
    ], "Trong họp hành TOEIC hầu như luôn mang nghĩa 'đề cập vấn đề'."),
    ("point (sth) out", "point", ["out"], True, "B1", "Communication", [
        ("chỉ ra, lưu ý một chi tiết hoặc lỗi sai quan trọng", "The auditor pointed out a minor error in the spreadsheet.", "Kiểm toán viên đã chỉ ra một lỗi nhỏ trong bảng tính."),
    ], "Rất hay dùng với mệnh đề 'that': point out that..."),
    ("find (sth) out", "find", ["out"], True, "A2", "Daily Life & Work", [
        ("tìm hiểu ra, phát hiện ra thông tin sự thật", "I'll call the supplier to find out when the shipment arrives.", "Tôi sẽ gọi nhà cung cấp để hỏi xem khi nào lô hàng tới."),
    ], "Dùng khi tìm kiếm thông tin thực tế, khác với 'figure out' (tìm ra lời giải)."),
    ("check in", "check", ["in"], False, "A2", "Travel & Work", [
        ("làm thủ tục nhận phòng khách sạn hoặc đăng ký chuyến bay", "Guests may check in any time after 2:00 p.m.", "Khách có thể làm thủ tục nhận phòng bất cứ lúc nào sau 2 giờ chiều."),
        ("hỏi thăm nhanh, báo cáo tình hình công việc", "I just wanted to check in and see how the project is going.", "Tôi chỉ muốn hỏi thăm xem dự án đang tiến triển ra sao."),
    ], "Rất hay xuất hiện trong TOEIC chủ đề du lịch, khách sạn & quản lý từ xa."),
    ("check out", "check", ["out"], True, "A2", "Travel & Shopping", [
        ("trả phòng khách sạn; thanh toán khi mua hàng", "Please check out before 11 a.m. to avoid late fees.", "Vui lòng trả phòng trước 11 giờ sáng để tránh phí trễ."),
        ("xem thử, ghé thăm hoặc kiểm tra thứ gì đó thú vị", "You should check out the new café across the street.", "Bạn nên ghé thử quán cà phê mới bên kia đường."),
    ], "Nghĩa 'xem thử' có thể tách rời: check it out!"),
    ("go over", "go", ["over"], False, "B1", "Work & Study", [
        ("xem xét kỹ lại, rà soát (hợp đồng, số liệu, bài thuyết trình = review)", "Let's go over the main points before the presentation.", "Hãy cùng rà soát lại các ý chính trước buổi thuyết trình."),
    ], "Không tách rời; đồng nghĩa tự nhiên với 'review'."),
    ("go through", "go", ["through"], False, "B1", "Daily Life & Work", [
        ("trải qua (giai đoạn khó khăn); xem kỹ từng mục (hồ sơ, danh sách)", "We have to go through hundreds of resumes this week.", "Chúng tôi phải xem kỹ hàng trăm hồ sơ xin việc trong tuần này."),
        ("được thông qua, hoàn tất (giao dịch, thỏa thuận)", "The wire transfer went through this morning.", "Giao dịch chuyển khoản đã hoàn tất sáng nay."),
    ], "Không tách rời; đa nghĩa rất hay gặp trong giao tiếp & công việc."),
    ("look into", "look", ["into"], False, "B1", "TOEIC Core", [
        ("điều tra, xem xét kỹ nguyên nhân một vấn đề (= investigate)", "Our IT team is looking into the login issue right now.", "Đội ngũ IT đang kiểm tra sự cố đăng nhập ngay lúc này."),
    ], "Cụm từ chuẩn trong email chăm sóc khách hàng TOEIC."),
    ("look up", "look", ["up"], True, "A2", "Daily Life & Study", [
        ("tra cứu thông tin (từ điển, danh bạ, mạng)", "If you don't know a word, look it up in the dictionary.", "Nếu bạn không biết từ nào, hãy tra nó trong từ điển."),
        ("cải thiện, có dấu hiệu khởi sắc (tình hình)", "Things are finally starting to look up for the company.", "Mọi thứ cuối cùng cũng bắt đầu khởi sắc với công ty."),
    ], "Tách rời với nghĩa 'tra cứu': look it up."),
    ("look up to", "look", ["up", "to"], False, "B1", "Communication", [
        ("ngưỡng mộ, kính trọng ai đó (= admire)", "Many junior engineers look up to her leadership style.", "Nhiều kỹ sư trẻ ngưỡng mộ phong cách lãnh đạo của cô ấy."),
    ], "Trái nghĩa với 'look down on' (coi thường)."),
    ("look down on", "look", ["down", "on"], False, "B2", "Communication", [
        ("coi thường, xem nhẹ ai đó", "You should never look down on people starting from scratch.", "Bạn đừng bao giờ coi thường những người bắt đầu từ con số không."),
    ], "Cụm 3 từ không tách rời."),
    ("look after", "look", ["after"], False, "A2", "Daily Life", [
        ("chăm sóc, trông nom ai/cái gì (= take care of)", "Could you look after my plants while I'm on vacation?", "Bạn có thể trông nom chậu cây giúp tôi khi tôi đi nghỉ không?"),
    ], "Rất thông dụng trong tiếng Anh Anh."),
    ("look out", "look", ["out"], False, "A2", "Daily Life", [
        ("coi chừng, cẩn thận (cảnh báo nguy hiểm ngay tức thì)", "Look out! There's a wet floor right ahead.", "Cẩn thận! Sàn phía trước đang ướt đấy."),
    ], "Khi theo sau bởi danh từ, dùng 'look out for sth' (để mắt tìm / đề phòng)."),
    ("look out for", "look", ["out", "for"], False, "B1", "Daily Life & Work", [
        ("để mắt tìm kiếm; trông chừng hoặc đề phòng điều gì", "Please look out for an email with your boarding pass.", "Vui lòng để ý hộp thư để nhận thẻ lên máy bay của bạn."),
    ], "Hay dùng trong thông báo giao nhận & chăm sóc khách hàng."),
    ("look over", "look", ["over"], True, "B1", "Work & Business", [
        ("xem lướt qua, kiểm tra nhanh tài liệu trước khi nộp", "Could you look over my draft before I send it to the client?", "Bạn có thể xem qua bản nháp giúp tôi trước khi gửi khách hàng không?"),
    ], "Thường nhanh hơn 'go over' (rà soát kỹ)."),
    ("deal with", "deal", ["with"], False, "B1", "TOEIC Core", [
        ("xử lý, giải quyết (vấn đề, khiếu nại, khách hàng)", "Customer service reps deal with dozens of inquiries daily.", "Nhân viên CSKH xử lý hàng chục yêu cầu mỗi ngày."),
        ("đề cập đến chủ đề gì (bài viết, cuốn sách)", "Chapter three deals with international trade regulations.", "Chương ba đề cập đến các quy định thương mại quốc tế."),
    ], "Không tách rời; cực kỳ phổ biến trong Part 5 & Part 7."),
    ("work out", "work", ["out"], True, "B1", "Daily Life & Work", [
        ("tập thể dục, tập gym", "She works out at the gym four mornings a week.", "Cô ấy tập gym bốn buổi sáng mỗi tuần."),
        ("diễn ra tốt đẹp, thành công; tìm ra giải pháp / tính toán ra", "Don't worry—everything will work out in the end.", "Đừng lo—mọi chuyện cuối cùng sẽ ổn thỏa thôi."),
    ], "Cụm đa nghĩa cực phổ biến trong video YouTube & hội thoại thực tế."),
    ("turn up", "turn", ["up"], True, "B1", "Daily Life", [
        ("xuất hiện, có mặt (thường bất ngờ hoặc muộn)", "Only half of the invited guests turned up on time.", "Chỉ một nửa số khách mời có mặt đúng giờ."),
        ("vặn to âm lượng, nhiệt độ", "Please turn up the volume so everyone in the back can hear.", "Vui lòng vặn to âm lượng để mọi người phía sau nghe rõ."),
    ], "Nghĩa 'vặn to' có thể tách rời (turn it up); nghĩa 'xuất hiện' là nội động từ."),
    ("turn out", "turn", ["out"], False, "B1", "Communication", [
        ("hóa ra là, kết quả cuối cùng lại là", "The workshop turned out to be much more useful than expected.", "Buổi hội thảo hóa ra hữu ích hơn mong đợi rất nhiều."),
    ], "Hay đi với cấu trúc 'turn out to be...' hoặc 'It turns out that...'."),
    ("turn into", "turn", ["into"], False, "B1", "Daily Life", [
        ("biến thành, chuyển hóa thành thứ khác", "The old warehouse was turned into a modern coworking space.", "Nhà kho cũ đã được cải tạo thành không gian làm việc chung hiện đại."),
    ], "Có thể có tân ngữ ở giữa trong cấu trúc 'turn sth into sth'."),
    ("turn on", "turn", ["on"], True, "A1", "Daily Life", [
        ("bật (đèn, máy tính, thiết bị điện)", "Please turn on the projector before the briefing starts.", "Vui lòng bật máy chiếu trước khi buổi họp ngắn bắt đầu."),
    ], "Tách rời với đại từ: turn it on."),
    ("turn off", "turn", ["off"], True, "A1", "Daily Life", [
        ("tắt (đèn, thiết bị); làm ai đó cụt hứng", "Remember to turn off all lights before leaving the office.", "Nhớ tắt toàn bộ đèn trước khi rời văn phòng."),
    ], "Tách rời với đại từ: turn it off."),
    ("show up", "show", ["up"], False, "B1", "Daily Life & Work", [
        ("xuất hiện, có mặt tại cuộc hẹn hoặc sự kiện", "He showed up ten minutes early for the interview.", "Anh ấy đến buổi phỏng vấn sớm mười phút."),
    ], "Rất tự nhiên trong tiếng Anh Mỹ, đồng nghĩa với 'turn up'."),
    ("show off", "show", ["off"], True, "B1", "Communication", [
        ("khoe khoang, phô trương bản thân hoặc đồ vật đắt tiền", "He loves showing off his new sports car to his neighbors.", "Anh ấy thích khoe chiếc xe thể thao mới với hàng xóm."),
    ], "Mang sắc thái hơi tiêu cực khi nói về con người."),
    ("show (sb) around", "show", ["around"], True, "B1", "Work & Travel", [
        ("dẫn ai đó đi tham quan vòng quanh (văn phòng, thành phố)", "HR will show the new interns around the building today.", "Phòng Nhân sự sẽ dẫn thực tập sinh mới tham quan tòa nhà hôm nay."),
    ], "Luôn tách rời với tân ngữ chỉ người ở giữa."),
    ("make (sth) up", "make", ["up"], True, "B1", "Communication", [
        ("bịa chuyện, nghĩ ra lý do không có thật", "He made up an excuse for missing the morning briefing.", "Anh ấy bịa ra một cái cớ vì bỏ lỡ buổi họp sáng."),
        ("chiếm tỷ lệ, cấu thành nên", "Online sales now make up over 60% of our revenue.", "Doanh thu trực tuyến hiện chiếm hơn 60% tổng doanh thu của chúng tôi."),
        ("làm hòa sau khi cãi nhau; trang điểm", "They argued yesterday, but they've already made up.", "Họ cãi nhau hôm qua nhưng đã làm hòa rồi."),
    ], "Rất hay xuất hiện trong biểu đồ IELTS/TOEIC với nghĩa 'chiếm tỷ lệ'."),
    ("make up for", "make", ["up", "for"], False, "B2", "Work & Communication", [
        ("bù đắp cho sai sót, tổn thất hoặc thời gian đã mất", "We offered a 20% discount to make up for the delivery delay.", "Chúng tôi tặng mã giảm 20% để bù đắp cho việc giao hàng chậm."),
    ], "Cụm 3 từ không tách rời, rất hay gặp trong email xin lỗi khách hàng."),
    ("make out", "make", ["out"], True, "B2", "Communication", [
        ("nhìn rõ, nghe rõ hoặc hiểu được (thường trong điều kiện khó)", "I couldn't quite make out what the announcer was saying.", "Tôi không thể nghe rõ người phát thanh viên đang nói gì."),
        ("viết séc, lập hóa đơn cho ai", "Please make the check out to Global Tech Solutions.", "Vui lòng ghi tên người nhận séc là Global Tech Solutions."),
    ], "Thường dùng ở dạng phủ định với 'can't / couldn't make out'."),
    ("get over", "get", ["over"], False, "B1", "Daily Life", [
        ("vượt qua, hồi phục sau cú sốc, nỗi buồn hoặc cơn bệnh", "It took her a week to get over the flu.", "Cô ấy mất một tuần để khỏi hẳn trận cúm."),
    ], "Không tách rời."),
    ("get along", "get", ["along"], False, "B1", "Communication", [
        ("hòa hợp, có mối quan hệ tốt đẹp với ai (thường đi với 'with')", "She gets along really well with everyone on her team.", "Cô ấy hòa đồng rất tốt với mọi người trong nhóm."),
    ], "Ở Anh-Anh còn dùng 'get on with sb'."),
    ("get along with", "get", ["along", "with"], False, "B1", "Communication", [
        ("hòa thuận, ăn ý với ai đó", "It's important to get along with your coworkers.", "Việc hòa thuận với đồng nghiệp rất quan trọng."),
    ], "Cụm 3 từ không tách rời."),
    ("get rid of", "get", ["rid", "of"], False, "B1", "Daily Life", [
        ("vứt bỏ, loại bỏ thứ không còn cần thiết", "We should get rid of these outdated paper files.", "Chúng ta nên dọn bỏ những hồ sơ giấy lỗi thời này."),
    ], "Rất hay gặp trong cả giao tiếp hàng ngày lẫn TOEIC."),
    ("get through", "get", ["through"], False, "B1", "Communication & Work", [
        ("liên lạc được qua điện thoại; hoàn thành xong khối lượng công việc", "I tried calling support, but I couldn't get through.", "Tôi đã cố gọi bộ phận hỗ trợ nhưng không kết nối được."),
        ("vượt qua kỳ thi hoặc giai đoạn khó khăn", "Coffee helped me get through the long afternoon shift.", "Cà phê giúp tôi vượt qua ca làm việc buổi chiều dài đằng đẵng."),
    ], "Khi kết nối điện thoại với ai, dùng 'get through to sb'."),
    ("get back to", "get", ["back", "to"], False, "B1", "TOEIC Core", [
        ("liên hệ lại, phản hồi lại cho ai sau khi kiểm tra thông tin", "Let me check with accounting and get back to you by 3 p.m.", "Để tôi kiểm tra với kế toán rồi phản hồi bạn trước 3 giờ chiều."),
    ], "Câu cửa miệng không thể thiếu trong giao tiếp công sở."),
    ("get by", "get", ["by"], False, "B2", "Daily Life", [
        ("xoay xở đủ sống, đủ dùng (về tiền bạc hoặc ngoại ngữ)", "My French isn't fluent, but I can get by when traveling.", "Tiếng Pháp của tôi không trôi chảy nhưng đủ xoay xở khi đi du lịch."),
    ], "Không tách rời."),
    ("get away", "get", ["away"], False, "B1", "Travel & Daily Life", [
        ("đi nghỉ dưỡng đổi gió; thoát khỏi nơi nào đó", "We're hoping to get away to the coast this weekend.", "Chúng tôi hy vọng có thể đi biển nghỉ xả hơi cuối tuần này."),
    ], "Danh từ ghép: 'a weekend getaway' (chuyến đi chơi cuối tuần)."),
    ("get away with", "get", ["away", "with"], False, "B2", "Communication", [
        ("thoát tội, làm điều sai mà không bị phạt hay phát hiện", "You can't expect to get away with arriving late every day.", "Bạn đừng mong ngày nào cũng đi trễ mà không bị nhắc nhở."),
    ], "Cụm 3 từ không tách rời."),
    ("get into", "get", ["into"], False, "B1", "Daily Life", [
        ("bắt đầu say mê, hứng thú với một sở thích; trúng tuyển vào trường", "I recently got into podcasting and video editing.", "Gần đây tôi bắt đầu mê làm podcast và dựng video."),
    ], "Khẩu ngữ rất tự nhiên trong các video YouTube."),
    ("get out of", "get", ["out", "of"], False, "B1", "Daily Life & Work", [
        ("né tránh trách nhiệm; bước ra khỏi xe ô tô", "He tried to get out of attending the Saturday workshop.", "Anh ấy tìm cách né không tham gia buổi hội thảo thứ Bảy."),
    ], "Không tách rời."),
    ("get together", "get", ["together"], False, "A2", "Daily Life", [
        ("tụ họp, gặp gỡ bạn bè hoặc đồng nghiệp", "Let's get together for lunch sometime next week.", "Tuần tới hôm nào tụi mình gặp nhau ăn trưa nhé."),
    ], "Danh từ: 'a get-together' (buổi tụ họp thân mật)."),
    ("get across", "get", ["across"], True, "B2", "Communication", [
        ("truyền đạt rõ ràng ý tưởng để người nghe hiểu được", "Visual slides help you get your message across effectively.", "Slide trực quan giúp bạn truyền tải thông điệp hiệu quả."),
    ], "Thường tách rời: get my point across."),
    ("get ahead", "get", ["ahead"], False, "B2", "Work & Career", [
        ("thăng tiến, vượt lên dẫn đầu trong sự nghiệp", "Continuous learning is the best way to get ahead in tech.", "Học hỏi liên tục là cách tốt nhất để thăng tiến trong ngành công nghệ."),
    ], "Rất hay xuất hiện trong chủ đề phát triển sự nghiệp."),
    ("get behind", "get", ["behind"], False, "B2", "Work & Business", [
        ("bị chậm tiến độ; ủng hộ hết mình cho một kế hoạch", "If we don't hire help, we'll get behind on our orders.", "Nếu không thuê thêm người, chúng ta sẽ bị trễ đơn hàng."),
    ], "Hay đi với 'on + công việc/thanh toán'."),
    ("get down to", "get", ["down", "to"], False, "B2", "Work & Business", [
        ("bắt tay nghiêm túc vào làm việc gì đó", "Enough small talk—let's get down to business.", "Trò chuyện xã giao đủ rồi—hãy bắt tay vào việc chính thôi."),
    ], "Cụm kinh điển trong các cuộc họp kinh doanh."),
    ("get used to", "get", ["used", "to"], False, "B1", "Daily Life", [
        ("dần quen với điều gì đó mới mẻ", "It takes a few weeks to get used to the new software.", "Mất vài tuần để quen với phần mềm mới."),
    ], "Bẫy ngữ pháp: sau 'get used to' là Danh từ hoặc V-ing."),

    # --- TAKE, GIVE, BRING, BREAK, CALL, COME, GO ---
    ("take off", "take", ["off"], True, "A2", "Travel & Business", [
        ("cất cánh (máy bay); cởi ra (quần áo, giày dép)", "Our flight to Tokyo takes off at 8:30 a.m.", "Chuyến bay đi Tokyo của chúng tôi cất cánh lúc 8:30 sáng."),
        ("phất lên nhanh chóng, thành công đột phá; xin nghỉ phép", "The startup really took off after launching its mobile app.", "Startup đó thực sự bứt phá sau khi ra mắt ứng dụng di động."),
    ], "Nghĩa 'cởi đồ / nghỉ phép' có thể tách rời (take your coat off, take two days off)."),
    ("take on", "take", ["on"], True, "B2", "TOEIC Core", [
        ("đảm nhận thêm trách nhiệm/dự án; tuyển thêm nhân sự", "We are taking on three new developers this quarter.", "Chúng tôi đang tuyển thêm ba lập trình viên mới trong quý này."),
    ], "Rất phổ biến trong TOEIC chủ đề nhân sự & quản lý dự án."),
    ("take up", "take", ["up"], True, "B1", "Daily Life & Work", [
        ("bắt đầu theo đuổi một sở thích/thói quen mới", "She took up yoga to relieve stress after work.", "Cô ấy bắt đầu tập yoga để giảm căng thẳng sau giờ làm."),
        ("chiếm (thời gian, không gian)", "This old filing cabinet takes up too much room.", "Chiếc tủ hồ sơ cũ này chiếm quá nhiều diện tích."),
    ], "Đa nghĩa rất hay gặp trong cả giao tiếp và bài đọc."),
    ("take in", "take", ["in"], True, "B2", "Communication", [
        ("tiếp thu, hiểu hết thông tin; lừa gạt ai (bị động: be taken in)", "There was a lot of data to take in during the seminar.", "Có quá nhiều dữ liệu cần tiếp thu trong buổi hội thảo."),
    ], "Cũng có nghĩa 'bóp nhỏ quần áo lại cho vừa' khi đi sửa đồ."),
    ("take out", "take", ["out"], True, "A2", "Daily Life", [
        ("mang đi (đồ ăn), rút tiền/vay vốn, mời ai đi ăn", "Let's take the clients out for dinner tonight.", "Tối nay hãy mời khách hàng đi ăn tối nhé."),
    ], "Tách rời với đại từ: take it out."),
    ("take apart", "take", ["apart"], True, "B2", "Technical & Daily", [
        ("tháo rời các bộ phận ra để sửa chữa hoặc kiểm tra", "The technician took the printer apart to clear the jam.", "Kỹ thuật viên đã tháo máy in ra để gỡ kẹt giấy."),
    ], "Trái nghĩa với 'put together' (lắp ráp lại)."),
    ("take down", "take", ["down"], True, "B1", "Work & Study", [
        ("ghi chép lại thông tin; gỡ xuống (biển hiệu, bài đăng)", "Please take down the caller's name and phone number.", "Vui lòng ghi lại tên và số điện thoại của người gọi."),
    ], "Tương đương 'write down' / 'note down'."),
    ("give up", "give", ["up"], True, "A2", "Daily Life", [
        ("từ bỏ một thói quen xấu hoặc bỏ cuộc giữa chừng", "Never give up on your learning goals—consistency wins.", "Đừng bao giờ từ bỏ mục tiêu học tập—sự kiên trì sẽ chiến thắng."),
    ], "Theo sau bởi Danh từ hoặc V-ing (give up smoking)."),
    ("give in", "give", ["in"], False, "B2", "Communication", [
        ("nhượng bộ, đầu hàng trước áp lực hoặc lời nài nỉ", "After hours of negotiation, they finally gave in to our terms.", "Sau nhiều giờ đàm phán, họ cuối cùng đã nhượng bộ trước điều khoản của chúng tôi."),
    ], "Hay đi với 'to + danh từ'."),
    ("give away", "give", ["away"], True, "B1", "Shopping & Communication", [
        ("tặng miễn phí, cho đi không lấy tiền", "The store is giving away free samples all weekend.", "Cửa hàng đang phát mẫu dùng thử miễn phí suốt cuối tuần."),
        ("vô tình để lộ bí mật", "Don't give away the ending of the movie!", "Đừng tiết lộ cái kết của bộ phim nhé!"),
    ], "Danh từ ghép: 'a giveaway' (chương trình tặng quà)."),
    ("give out", "give", ["out"], True, "B1", "Work & Daily", [
        ("phân phát (tài liệu, thông tin); cạn kiệt hoặc hỏng (động cơ, sức lực)", "Guides gave out maps at the museum entrance.", "Hướng dẫn viên phát bản đồ ngay lối vào bảo tàng."),
    ], "Nghĩa 'phân phát' tương đương 'hand out'."),
    ("give back", "give", ["back"], True, "A2", "Daily Life", [
        ("trả lại đồ đã mượn; đóng góp lại cho cộng đồng", "Please give back the key card at the reception desk.", "Vui lòng trả lại thẻ từ tại quầy lễ tân."),
    ], "Tách rời với đại từ: give it back."),
    ("bring about", "bring", ["about"], True, "B2", "TOEIC Core", [
        ("gây ra, mang lại (sự thay đổi lớn = cause)", "Remote work has brought about major shifts in office design.", "Làm việc từ xa đã mang lại những thay đổi lớn trong thiết kế văn phòng."),
    ], "Rất hay xuất hiện trong bài đọc học thuật, IELTS & TOEIC Part 7."),
    ("bring forward", "bring", ["forward"], True, "B2", "TOEIC Core", [
        ("đẩy lịch sớm lên (cuộc họp, hạn chót)", "Could we bring the meeting forward from 4 p.m. to 2 p.m.?", "Chúng ta có thể đẩy cuộc họp sớm lên từ 4 giờ thành 2 giờ chiều được không?"),
    ], "Trái nghĩa trực tiếp với 'put off' (dời lịch muộn lại)."),
    ("bring out", "bring", ["out"], True, "B2", "Work & Business", [
        ("tung ra sản phẩm mới trên thị trường; làm nổi bật phẩm chất tốt", "The company plans to bring out a sleeker model next spring.", "Công ty dự định tung ra mẫu máy thanh mảnh hơn vào mùa xuân tới."),
    ], "Đồng nghĩa với 'launch' / 'release' trong ngữ cảnh kinh doanh."),
    ("bring back", "bring", ["back"], True, "A2", "Daily Life", [
        ("mang trả lại; gợi nhớ lại kỷ niệm cũ", "That song always brings back memories of my college days.", "Bài hát đó luôn gợi lại ký ức thời đại học của tôi."),
    ], "Tách rời với đại từ: bring it back."),
    ("bring down", "bring", ["down"], True, "B2", "Work & Finance", [
        ("làm giảm xuống (giá cả, chi phí)", "Bulk purchasing helps bring down production costs.", "Mua số lượng lớn giúp kéo giảm chi phí sản xuất."),
    ], "Hay đi với 'prices / costs / expenses'."),
    ("break down", "break", ["down"], True, "B1", "Work & Technical", [
        ("bị hỏng hóc, chết máy (xe cộ, máy móc)", "The delivery van broke down on the highway.", "Xe tải giao hàng bị hỏng giữa đường cao tốc."),
        ("chia nhỏ thông tin/chi phí ra từng mục để dễ hiểu", "Let's break down the budget by department.", "Hãy chia nhỏ ngân sách theo từng phòng ban."),
        ("suy sụp tinh thần; đổ vỡ (đàm phán)", "Talks between the two firms broke down over pricing.", "Cuộc đàm phán giữa hai công ty đổ vỡ vì vấn đề giá cả."),
    ], "Danh từ ghép: 'breakdown' (sự cố hỏng hóc / bảng phân tích chi tiết)."),
    ("break out", "break", ["out"], False, "B2", "Daily Life & News", [
        ("bùng phát đột ngột (dịch bệnh, hỏa hoạn, xung đột)", "A fire broke out in the storage room late last night.", "Một đám cháy bất ngờ bùng phát trong phòng kho đêm qua."),
    ], "Không tách rời."),
    ("break into", "break", ["into"], False, "B1", "Daily Life & Business", [
        ("đột nhập trái phép; thâm nhập thành công vào một thị trường mới", "The brand is trying to break into the Southeast Asian market.", "Thương hiệu đang nỗ lực thâm nhập thị trường Đông Nam Á."),
    ], "Nghĩa kinh doanh rất hay gặp trong bài đọc Part 7."),
    ("break up", "break", ["up"], True, "B1", "Daily Life & Communication", [
        ("chia tay (tình cảm); giải tán (cuộc họp); bị rè/mất tiếng (cuộc gọi)", "Sorry, you're breaking up—could you repeat that?", "Xin lỗi, đường truyền của bạn đang bị gián đoạn—bạn nhắc lại được không?"),
    ], "Nghĩa 'rè/mất sóng' cực kỳ phổ biến khi gọi Zoom/điện thoại."),
    ("break through", "break", ["through"], False, "B2", "Work & Science", [
        ("tạo bước đột phá, vượt qua rào cản lớn", "Scientists finally broke through the technical bottleneck.", "Các nhà khoa học cuối cùng đã vượt qua nút thắt kỹ thuật."),
    ], "Danh từ: 'breakthrough' (bước đột phá)."),
    ("call back", "call", ["back"], True, "A2", "Communication", [
        ("gọi điện lại cho ai đó", "She's in a meeting—can she call you back in twenty minutes?", "Cô ấy đang họp—cô ấy gọi lại cho bạn sau hai mươi phút nữa được không?"),
    ], "Tách rời với đại từ: call me back, call him back."),
    ("call for", "call", ["for"], False, "B2", "TOEIC Core", [
        ("đòi hỏi, yêu cầu cần có; kêu gọi công khai", "This complex project calls for careful planning.", "Dự án phức tạp này đòi hỏi sự lập kế hoạch cẩn thận."),
    ], "Đồng nghĩa trang trọng với 'require'."),
    ("call on", "call", ["on"], False, "B2", "Communication", [
        ("ghé thăm nhanh; kêu gọi, đề nghị ai đó phát biểu/hỗ trợ", "The director called on all teams to reduce paper waste.", "Giám đốc kêu gọi tất cả các nhóm giảm lãng phí giấy."),
    ], "Không tách rời."),
    ("come across", "come", ["across"], False, "B1", "Daily Life & Reading", [
        ("tình cờ bắt gặp, vô tình tìm thấy", "I came across an interesting article about AI productivity.", "Tôi tình cờ đọc được một bài viết thú vị về năng suất AI."),
        ("tạo ấn tượng như thế nào với người đối diện", "She comes across as confident and approachable.", "Cô ấy tạo ấn tượng là người tự tin và dễ gần."),
    ], "Không tách rời; cực kỳ phổ biến trong cả giao tiếp và bài đọc."),
    ("come up", "come", ["up"], False, "B1", "Work & Daily", [
        ("nảy sinh bất ngờ (vấn đề, việc gấp); được nhắc tới", "Something urgent just came up, so I have to reschedule.", "Có việc gấp vừa phát sinh nên tôi phải dời lịch."),
    ], "Rất hay dùng trong câu xin lỗi đổi hẹn: 'Something came up'."),
    ("come out", "come", ["out"], False, "A2", "Daily Life & Media", [
        ("ra mắt, phát hành (sách, phim, sản phẩm, báo cáo)", "The quarterly earnings report comes out tomorrow morning.", "Báo cáo doanh thu quý sẽ phát hành vào sáng mai."),
    ], "Không tách rời."),
    ("come down with", "come", ["down", "with"], False, "B2", "Daily Life", [
        ("bắt đầu mắc bệnh (cảm cúm, sốt)", "I think I'm coming down with a cold.", "Tôi nghĩ mình sắp bị cảm lạnh rồi."),
    ], "Cụm 3 từ không tách rời."),
    ("come over", "come", ["over"], False, "A2", "Daily Life", [
        ("ghé sang nhà hoặc văn phòng ai đó chơi/làm việc", "Feel free to come over to my desk if you need help.", "Cứ thoải mái ghé sang bàn tôi nếu bạn cần giúp đỡ."),
    ], "Rất tự nhiên trong giao tiếp hàng ngày."),
    ("come back", "come", ["back"], False, "A1", "Daily Life", [
        ("quay trở lại; trở nên thịnh hành trở lại", "Retro fashion trends always come back eventually.", "Các xu hướng thời trang cổ điển cuối cùng luôn quay trở lại."),
    ], "Cơ bản nhưng rất hay gặp trong video luyện nghe."),
    ("come in", "come", ["in"], False, "A1", "Daily Life & Work", [
        ("bước vào; đến nơi (chuyến bay, đơn hàng); phát huy tác dụng", "That's where our automated software comes in handy.", "Đó là lúc phần mềm tự động của chúng tôi phát huy tác dụng."),
    ], "Cấu trúc 'come in handy' = trở nên hữu ích."),
    ("come down to", "come", ["down", "to"], False, "B2", "Communication", [
        ("suy cho cùng là do, quy về yếu tố cốt lõi nhất", "Ultimately, customer loyalty comes down to trust.", "Suy cho cùng, lòng trung thành của khách hàng quy về chữ tín."),
    ], "Cụm nâng điểm Speaking & Writing cực tốt."),
    ("go on", "go", ["on"], False, "A2", "Daily Life", [
        ("tiếp tục diễn ra; chuyện gì đang xảy ra", "Please go on—I didn't mean to interrupt.", "Xin cứ tiếp tục—tôi không cố ý ngắt lời."),
    ], "Theo sau là V-ing (go on talking)."),
    ("go ahead", "go", ["ahead"], False, "B1", "TOEIC Core", [
        ("tiến hành theo kế hoạch; cứ tự nhiên làm đi (cho phép)", "Go ahead and book the conference room for Thursday.", "Cứ tiến hành đặt phòng họp cho thứ Năm đi."),
    ], "Rất phổ biến trong phản hồi Part 2 & Part 3 TOEIC."),
    ("go out", "go", ["out"], False, "A1", "Daily Life", [
        ("ra ngoài đi chơi/ăn tối; tắt (đèn, điện); lỗi mốt", "The power went out in the entire building for ten minutes.", "Cả tòa nhà bị mất điện suốt mười phút."),
    ], "Đa nghĩa cơ bản rất hay xuất hiện trong video."),
    ("go off", "go", ["off"], False, "B1", "Daily Life", [
        ("reo vang (chuông báo thức, còi báo động); bị ôi thiu (đồ ăn)", "My alarm went off at 6 a.m., but I hit snooze.", "Chuông báo thức reo lúc 6 giờ sáng nhưng tôi bấm ngủ tiếp."),
    ], "Hay gặp trong câu chuyện sinh hoạt hàng ngày."),
    ("go up", "go", ["up"], False, "A2", "Work & Finance", [
        ("tăng lên (giá cả, chi phí, số lượng)", "Shipping costs have gone up by 12% since January.", "Chi phí vận chuyển đã tăng 12% kể từ tháng Giêng."),
    ], "Trái nghĩa với 'go down'."),
    ("go down", "go", ["down"], False, "A2", "Work & Finance", [
        ("giảm xuống (giá cả); ngừng hoạt động/sập (máy chủ, mạng)", "The booking website went down right before the sale.", "Trang web đặt vé bị sập ngay trước giờ mở bán."),
    ], "Rất hay dùng trong bối cảnh IT và kinh tế."),
    ("go along with", "go", ["along", "with"], False, "B2", "Communication", [
        ("đồng tình, ủng hộ và làm theo ý kiến/kế hoạch của ai", "Most board members went along with the proposed merger.", "Đa số thành viên hội đồng đồng thuận với đề xuất sáp nhập."),
    ], "Cụm 3 từ không tách rời."),
    ("go back", "go", ["back"], False, "A1", "Daily Life", [
        ("quay trở lại nơi cũ; tồn tại từ lâu (go back to)", "Our partnership with this vendor goes back over a decade.", "Quan hệ đối tác của chúng tôi với nhà cung cấp này đã kéo dài hơn một thập kỷ."),
    ], "Cụm quen thuộc cả trong đời sống lẫn doanh nghiệp."),

    # --- PUT, SET, KEEP, HOLD, RUN, PASS, STAND, STAY, WORK, WRAP ---
    ("put (sth) on", "put", ["on"], True, "A1", "Daily Life", [
        ("mặc vào (quần áo), đeo vào; tổ chức (sự kiện, buổi diễn)", "Put on a warm coat—it's freezing outside.", "Mặc áo khoác ấm vào nhé—ngoài trời lạnh cóng đấy."),
        ("tăng cân (put on weight)", "Many people put on a little weight during the holidays.", "Nhiều người tăng cân nhẹ vào dịp lễ."),
    ], "Khác với 'try on' (mặc thử), 'put on' là hành động mặc vào người."),
    ("put (sth) out", "put", ["out"], True, "B1", "Daily Life & Work", [
        ("dập tắt (lửa); phát hành thông báo; làm phiền ai (put sb out)", "Firefighters put out the blaze in under twenty minutes.", "Lính cứu hỏa đã dập tắt đám cháy trong chưa đầy hai mươi phút."),
    ], "Tách rời với đại từ: put it out."),
    ("put up with", "put", ["up", "with"], False, "B2", "Communication", [
        ("chịu đựng, nhẫn nhịn điều gì đó khó chịu (= tolerate)", "I can't put up with constant noise from the construction site.", "Tôi không thể chịu nổi tiếng ồn liên miên từ công trường."),
    ], "Cụm 3 từ kinh điển hay ra trong đề thi tiếng Anh & TOEIC."),
    ("put (sb) through", "put", ["through"], True, "B1", "TOEIC Core", [
        ("nối máy điện thoại cho ai nói chuyện với người khác", "Hold on please, I'll put you through to the sales department.", "Vui lòng giữ máy, tôi sẽ nối máy cho bạn sang phòng kinh doanh."),
    ], "Cực kỳ hay xuất hiện trong hội thoại lễ tân TOEIC Part 3."),
    ("put (sth) together", "put", ["together"], True, "B1", "Work & Daily", [
        ("lắp ráp đồ đạc; tổng hợp, biên soạn (báo cáo, đề xuất)", "She put together an impressive pitch deck overnight.", "Cô ấy đã soạn một bộ slide gọi vốn ấn tượng chỉ trong một đêm."),
    ], "Rất thông dụng trong công việc văn phòng."),
    ("put (sth) away", "put", ["away"], True, "A2", "Daily Life", [
        ("cất gọn đồ vào đúng chỗ; để dành tiền", "Please put away your laptops during the safety briefing.", "Vui lòng cất gọn laptop trong buổi hướng dẫn an toàn."),
    ], "Tách rời với đại từ: put them away."),
    ("put (sth) down", "put", ["down"], True, "B1", "Daily Life & Communication", [
        ("đặt xuống; ghi chép lại; đặt cọc (put down a deposit); chê bai ai", "We put down a 10% deposit to reserve the venue.", "Chúng tôi đặt cọc 10% để giữ địa điểm."),
    ], "Đa nghĩa, ngữ cảnh 'put down a deposit' rất hay gặp khi thuê nhà/đặt tiệc."),
    ("set off", "set", ["off"], True, "B1", "Travel & Daily", [
        ("khởi hành chuyến đi; kích hoạt (chuông báo động, chuỗi sự kiện)", "We set off early in the morning to beat the traffic.", "Chúng tôi khởi hành từ sáng sớm để tránh kẹt xe."),
    ], "Đồng nghĩa với 'set out' khi nói về khởi hành."),
    ("set out", "set", ["out"], False, "B2", "Work & Travel", [
        ("bắt đầu chuyến đi; bắt tay thực hiện mục tiêu cụ thể (set out to V)", "The founders set out to make language learning accessible to everyone.", "Những người sáng lập đặt mục tiêu giúp việc học ngoại ngữ dễ tiếp cận với mọi người."),
    ], "Hay đi với 'to + V nguyên mẫu'."),
    ("keep up", "keep", ["up"], True, "B1", "Work & Study", [
        ("duy trì phong độ; theo kịp tốc độ/xu hướng (keep up with)", "Keep up the great work—your progress is amazing!", "Hãy tiếp tục phát huy—tiến bộ của bạn thật tuyệt vời!"),
    ], "Thêm 'with' khi có đối tượng theo kịp."),
    ("keep up with", "keep", ["up", "with"], False, "B1", "Work & Study", [
        ("bắt kịp, theo kịp (xu hướng, tiến độ, công nghệ)", "It's hard to keep up with all the rapid changes in AI.", "Thật khó để theo kịp mọi thay đổi chóng mặt của AI."),
    ], "Cụm 3 từ cực kỳ thông dụng trong cả TOEIC và IELTS."),
    ("keep on", "keep", ["on"], False, "A2", "Daily Life", [
        ("tiếp tục làm việc gì đó không ngừng nghỉ", "If you keep on practicing every day, your listening will skyrocket.", "Nếu bạn tiếp tục luyện tập mỗi ngày, kỹ năng nghe sẽ tăng vọt."),
    ], "Theo sau bởi V-ing."),
    ("keep out", "keep", ["out"], True, "A2", "Daily Life", [
        ("không cho vào, tránh xa khu vực cấm", "Keep out of the restricted laboratory area.", "Không đi vào khu vực phòng thí nghiệm hạn chế."),
    ], "Hay thấy trên biển báo công trường/tòa nhà."),
    ("keep off", "keep", ["off"], False, "B1", "Daily Life", [
        ("tránh không dẫm lên; tránh xa đồ ăn/chủ đề nào đó", "Please keep off the newly planted grass.", "Vui lòng không dẫm lên bãi cỏ mới trồng."),
    ], "Gặp nhiều trong biển báo & TOEIC Part 1–2."),
    ("hold on", "hold", ["on"], False, "A2", "Communication", [
        ("chờ một chút, giữ máy điện thoại; bám chặt lấy", "Hold on a second—let me grab a pen.", "Chờ một giây nhé—để tôi lấy cây bút."),
    ], "Rất hay dùng trong giao tiếp điện thoại hàng ngày."),
    ("hold up", "hold", ["up"], True, "B1", "TOEIC Core", [
        ("làm trì hoãn, gây ách tắc (giao thông, công việc)", "Sorry I'm late—I was held up in heavy traffic.", "Xin lỗi tôi đến muộn—tôi bị kẹt xe nặng."),
    ], "Hay dùng ở thể bị động 'be held up' (= be delayed)."),
    ("hold back", "hold", ["back"], True, "B2", "Communication & Work", [
        ("kiềm chế (cảm xúc); giữ lại thông tin; cản trở sự phát triển", "Don't let fear of making mistakes hold you back from speaking.", "Đừng để nỗi sợ sai kìm hãm bạn khỏi việc luyện nói."),
    ], "Rất hay xuất hiện trong các bài diễn thuyết TED & video truyền cảm hứng."),
    ("hold off", "hold", ["off"], False, "B2", "Work & Business", [
        ("tạm hoãn chưa làm vội (chờ thêm thông tin)", "Let's hold off on purchasing new servers until Q3.", "Hãy tạm hoãn mua máy chủ mới cho đến quý 3."),
    ], "Thường đi với 'on + V-ing / danh từ'."),
    ("run into", "run", ["into"], False, "B1", "Daily Life & Work", [
        ("tình cờ gặp ai đó ngoài phố; gặp phải rắc rối/trở ngại", "I ran into my former manager at the coffee shop.", "Tôi tình cờ gặp lại sếp cũ ở quán cà phê."),
        ("vấp phải sự cố kỹ thuật hoặc khó khăn ngoài dự kiến", "We ran into a small snag during the software update.", "Chúng tôi gặp một trục trặc nhỏ khi cập nhật phần mềm."),
    ], "Không tách rời; cực kỳ tự nhiên trong giao tiếp."),
    ("run over", "run", ["over"], False, "B1", "Work & Daily", [
        ("kéo dài quá giờ dự kiến (cuộc họp); xem nhanh lại; cán qua (xe cộ)", "The morning meeting ran over by fifteen minutes.", "Cuộc họp buổi sáng bị kéo dài quá giờ mười lăm phút."),
    ], "Nghĩa 'quá giờ họp' rất hay gặp trong TOEIC Part 3."),
    ("run through", "run", ["through"], False, "B2", "Work & Business", [
        ("diễn tập nhanh, duyệt nhanh từ đầu đến cuối (bài nói, danh sách)", "Let's run through the slides one last time before the clients arrive.", "Hãy duyệt nhanh qua các slide lần cuối trước khi khách hàng tới."),
    ], "Đồng nghĩa thân mật với 'rehearse / review quickly'."),
    ("pass out", "pass", ["out"], True, "B1", "Daily Life & Work", [
        ("ngất xỉu; phân phát (tài liệu = hand out)", "She almost passed out from exhaustion after the marathon.", "Cô ấy suýt ngất vì kiệt sức sau giải chạy marathon."),
    ], "Nghĩa 'phân phát' có thể tách rời (pass them out)."),
    ("pass on", "pass", ["on"], True, "B1", "Communication", [
        ("chuyển tiếp thông tin/lời nhắn; từ chối cơ hội (pass on sth)", "Please pass on my regards to the whole team.", "Làm ơn chuyển lời hỏi thăm của tôi tới cả nhóm."),
    ], "Rất phổ biến trong giao tiếp công sở."),
    ("pass away", "pass", ["away"], False, "B1", "Daily Life", [
        ("qua đời (cách nói trang trọng, nhẹ nhàng thay cho 'die')", "The company's founder passed away peacefully at age 88.", "Nhà sáng lập công ty đã qua đời thanh thản ở tuổi 88."),
    ], "Không tách rời."),
    ("pass up", "pass", ["up"], True, "B2", "Work & Shopping", [
        ("bỏ lỡ, từ chối một cơ hội tốt khó có lại", "That scholarship was too good to pass up.", "Suất học bổng đó quá tốt nên không thể bỏ qua."),
    ], "Thường đi với 'an opportunity / a chance / an offer'."),
    ("stand out", "stand", ["out"], False, "B1", "Work & Business", [
        ("nổi bật, gây ấn tượng mạnh hơn hẳn phần còn lại", "A tailored resume helps you stand out from other applicants.", "Một bản CV được trau chuốt giúp bạn nổi bật hơn các ứng viên khác."),
    ], "Cụm cực hay dùng khi nói về thương hiệu, sản phẩm, ứng viên."),
    ("stand for", "stand", ["for"], False, "B1", "Daily Life & Study", [
        ("là chữ viết tắt của; đại diện cho giá trị gì", "What does the acronym ROI stand for?", "Chữ viết tắt ROI là viết tắt của từ gì?"),
    ], "Không tách rời."),
    ("stand by", "stand", ["by"], False, "B2", "Work & Communication", [
        ("sẵn sàng chờ lệnh hỗ trợ; giữ vững lời hứa/ủng hộ ai", "Our support engineers are standing by to assist you.", "Các kỹ sư hỗ trợ của chúng tôi luôn sẵn sàng trợ giúp bạn."),
    ], "Danh từ/tính từ: 'on standby' (ở chế độ chờ)."),
    ("stand in for", "stand", ["in", "for"], False, "B2", "Work & Business", [
        ("đứng ra thay thế tạm thời cho ai (= fill in for)", "David will stand in for Sarah while she's on maternity leave.", "David sẽ tạm thời thay vị trí của Sarah trong thời gian cô ấy nghỉ thai sản."),
    ], "Đồng nghĩa với 'fill in for'."),
    ("stay up", "stay", ["up"], False, "A2", "Daily Life", [
        ("thức khuya (chưa đi ngủ)", "I stayed up late last night to finish the report.", "Tối qua tôi thức khuya để hoàn thành bản báo cáo."),
    ], "Cơ bản, rất hay gặp trong video luyện nghe."),
    ("stay on", "stay", ["on"], False, "B2", "Work & Business", [
        ("ở lại tiếp tục làm việc/học tập thêm sau thời hạn dự kiến", "She decided to stay on for another year as an advisor.", "Cô ấy quyết định ở lại thêm một năm với vai trò cố vấn."),
    ], "Không tách rời."),
    ("wrap (sth) up", "wrap", ["up"], True, "B2", "Work & Communication", [
        ("kết thúc, khép lại (cuộc họp, buổi thuyết trình, dự án)", "Let's wrap up today's meeting with a quick recap.", "Hãy kết thúc cuộc họp hôm nay bằng một phần tóm tắt nhanh."),
        ("gói quà; mặc ấm", "Could you wrap this gift up for me, please?", "Bạn có thể gói món quà này giúp tôi được không?"),
    ], "Cực kỳ hay dùng ở cuối các video YouTube & cuộc họp công sở."),
    ("sort (sth) out", "sort", ["out"], True, "B1", "Work & Daily", [
        ("sắp xếp gọn gàng; giải quyết ổn thỏa một rắc rối", "Don't panic—we'll sort out the billing error right away.", "Đừng lo—chúng tôi sẽ xử lý ổn thỏa lỗi hóa đơn ngay lập tức."),
    ], "Rất phổ biến trong cả tiếng Anh Anh và Anh Mỹ."),
    ("sign up", "sign", ["up"], False, "A2", "Daily Life & Work", [
        ("đăng ký tham gia (khóa học, sự kiện, tài khoản)", "Over 500 learners signed up for the free TOEIC webinar.", "Hơn 500 học viên đã đăng ký hội thảo TOEIC miễn phí."),
    ], "Đi kèm 'for + sự kiện/khóa học'."),
    ("sign up for", "sign", ["up", "for"], False, "A2", "Daily Life & Work", [
        ("đăng ký tham gia một chương trình, dịch vụ hoặc khóa học", "You can sign up for our newsletter to get weekly tips.", "Bạn có thể đăng ký nhận bản tin để nhận mẹo học hàng tuần."),
    ], "Không tách rời."),
    ("sign in", "sign", ["in"], False, "A2", "Tech & Work", [
        ("đăng nhập tài khoản; ký tên điểm danh khi tới văn phòng/sự kiện", "All visitors must sign in at the front desk.", "Tất cả khách đến thăm phải ký tên đăng ký tại quầy lễ tân."),
    ], "Tương đương 'log in' trong ngữ cảnh phần mềm."),
    ("sign out", "sign", ["out"], False, "A2", "Tech & Work", [
        ("đăng xuất tài khoản; ký tên ra về", "Always sign out of your account on shared computers.", "Hãy luôn đăng xuất tài khoản trên máy tính dùng chung."),
    ], "Tương đương 'log out'."),
    ("log in", "log", ["in"], False, "A2", "Tech & Work", [
        ("đăng nhập vào hệ thống, ứng dụng hoặc máy tính", "Log in with your company email to access the dashboard.", "Đăng nhập bằng email công ty để truy cập bảng điều khiển."),
    ], "Đi với 'to + hệ thống'."),
    ("log out", "log", ["out"], False, "A2", "Tech & Work", [
        ("đăng xuất khỏi hệ thống hoặc ứng dụng", "Click the top-right icon to log out safely.", "Nhấp vào biểu tượng góc trên bên phải để đăng xuất an toàn."),
    ], "Đi với 'of + hệ thống'."),
    ("back (sb/sth) up", "back", ["up"], True, "B1", "Tech & Work", [
        ("sao lưu dữ liệu dự phòng", "Remember to back up your files to the cloud every Friday.", "Nhớ sao lưu tệp lên đám mây mỗi thứ Sáu."),
        ("ủng hộ, chứng minh lời ai đó nói là đúng", "Her argument was backed up by solid market research.", "Lập luận của cô ấy được củng cố bởi nghiên cứu thị trường vững chắc."),
    ], "Danh từ: 'backup' (bản sao lưu / phương án dự phòng)."),
    ("back out", "back", ["out"], False, "B2", "Work & Business", [
        ("rút lui, hủy kèo vào phút chót sau khi đã đồng ý", "The investor backed out of the deal at the last minute.", "Nhà đầu tư đã rút khỏi thương vụ vào phút chót."),
    ], "Thường đi với 'of + thỏa thuận/kế hoạch'."),
    ("catch up", "catch", ["up"], False, "B1", "Communication & Work", [
        ("bắt kịp tiến độ (catch up on/with); trò chuyện cập nhật tình hình với bạn cũ", "Let's grab coffee and catch up—it's been ages!", "Đi uống cà phê tâm sự đi—lâu lắm rồi không gặp!"),
    ], "Cực kỳ hay xuất hiện trong giao tiếp tự nhiên."),
    ("catch up on", "catch", ["up", "on"], False, "B1", "Work & Daily", [
        ("làm bù cho kịp công việc/giấc ngủ/tin tức bị tồn đọng", "I spent Sunday morning catching up on unanswered emails.", "Tôi dành sáng Chủ nhật để trả lời bù các email chưa đọc."),
    ], "Không tách rời."),
    ("catch up with", "catch", ["up", "with"], False, "B1", "Work & Daily", [
        ("đuổi kịp ai đó (về khoảng cách hoặc trình độ); gặp lại trò chuyện", "Walk faster so we can catch up with the tour group.", "Đi nhanh hơn để chúng ta đuổi kịp đoàn tham quan."),
    ], "Không tách rời."),
    ("catch on", "catch", ["on"], False, "B2", "Communication & Trends", [
        ("trở nên phổ biến, bắt trend; nhanh chóng hiểu ra vấn đề", "Contactless payments caught on rapidly worldwide.", "Thanh toán không chạm nhanh chóng trở nên phổ biến trên toàn cầu."),
    ], "Rất hay gặp trong các video TED & công nghệ."),
    ("clear (sth) up", "clear", ["up"], True, "B1", "Communication & Daily", [
        ("làm sáng tỏ hiểu lầm; dọn dẹp gọn gàng; trời quang đãng trở lại", "Let's have a quick call to clear up any misunderstandings.", "Hãy gọi nhanh một cuộc để làm rõ mọi hiểu lầm."),
    ], "Tách rời với đại từ: clear it up."),
    ("close down", "close", ["down"], True, "B1", "Work & Business", [
        ("đóng cửa vĩnh viễn, ngừng kinh doanh (cửa hàng, nhà máy)", "Several small bookstores closed down during the recession.", "Một vài hiệu sách nhỏ đã phải đóng cửa trong đợt suy thoái."),
    ], "Khác với 'close' (đóng cửa cuối ngày), 'close down' là đóng vĩnh viễn."),
    ("shut (sth) down", "shut", ["down"], True, "B1", "Tech & Business", [
        ("tắt hẳn máy tính/hệ thống; đóng cửa nhà máy/doanh nghiệp", "Please shut down your computer before the maintenance window.", "Vui lòng tắt hẳn máy tính trước khung giờ bảo trì."),
    ], "Rất phổ biến trong cả IT và kinh tế."),
    ("count on", "count", ["on"], False, "B1", "Communication & Work", [
        ("tin tưởng, trông cậy vào ai/điều gì (= rely on)", "You can always count on Maria to meet tight deadlines.", "Bạn luôn có thể tin cậy Maria sẽ hoàn thành kịp các hạn chót gấp."),
    ], "Không tách rời."),
    ("depend on", "depend", ["on"], False, "A2", "Daily Life & Work", [
        ("phụ thuộc vào; tùy thuộc vào yếu tố gì", "Delivery times depend on your shipping address.", "Thời gian giao hàng phụ thuộc vào địa chỉ nhận hàng của bạn."),
    ], "Tương đương 'rely on'."),
    ("rely on", "rely", ["on"], False, "B1", "TOEIC Core", [
        ("dựa vào, tin cậy vào ai hoặc công cụ gì", "Modern logistics heavily rely on real-time tracking.", "Ngành hậu cần hiện đại phụ thuộc lớn vào hệ thống theo dõi thời gian thực."),
    ], "Rất hay ra trong bài đọc Part 5–7."),
    ("drop by", "drop", ["by"], False, "B1", "Daily Life", [
        ("ghé tạt qua thăm nhanh không cần hẹn trước (= drop in)", "Feel free to drop by my office anytime this afternoon.", "Chiều nay lúc nào rảnh cứ tạt qua văn phòng tôi nhé."),
    ], "Đồng nghĩa thân mật với 'stop by'."),
    ("stop by", "stop", ["by"], False, "B1", "Daily Life", [
        ("ghé qua một lát trên đường đi", "I'll stop by the bakery to grab some croissants.", "Tôi sẽ ghé tiệm bánh mua ít bánh sừng bò."),
    ], "Rất thông dụng trong tiếng Anh Mỹ."),
    ("drop (sb/sth) off", "drop", ["off"], True, "B1", "Daily Life & Work", [
        ("thả ai xuống xe; mang đồ đến gửi/giao nhanh", "Could you drop this package off at the post office?", "Bạn có thể mang gửi gói hàng này ở bưu điện giúp tôi không?"),
        ("giảm sút (doanh số, lượng khách); thiếp đi ngủ", "Website traffic tends to drop off on weekends.", "Lưu lượng truy cập web có xu hướng giảm vào cuối tuần."),
    ], "Tách rời khi có tân ngữ: drop me off, drop it off."),
    ("drop out", "drop", ["out"], False, "B2", "Study & Work", [
        ("bỏ học giữa chừng; rút lui khỏi cuộc thi/chương trình", "He dropped out of college to launch his own software company.", "Anh ấy bỏ học đại học để lập công ty phần mềm riêng."),
    ], "Đi với 'of + trường/khóa học'."),
    ("end up", "end", ["up"], False, "B1", "Daily Life", [
        ("cuối cùng lại rơi vào tình huống / kết cục không ngờ trước", "We got lost and ended up finding an amazing local restaurant.", "Chúng tôi bị lạc nhưng cuối cùng lại tìm thấy một quán ăn địa phương tuyệt vời."),
    ], "Theo sau thường là V-ing hoặc cụm giới từ/tính từ."),
    ("fall behind", "fall", ["behind"], False, "B2", "Work & Study", [
        ("tụt lại phía sau, bị chậm tiến độ", "Without extra staff, we risk falling behind schedule.", "Nếu không có thêm nhân sự, chúng ta có nguy cơ chậm tiến độ."),
    ], "Trái nghĩa với 'get ahead' / 'catch up'."),
    ("fall through", "fall", ["through"], False, "B2", "Work & Business", [
        ("đổ bể, thất bại không thành (kế hoạch, thương vụ)", "Our plans to expand overseas fell through due to budget cuts.", "Kế hoạch mở rộng ra nước ngoài bị đổ bể do cắt giảm ngân sách."),
    ], "Rất hay dùng với 'deal / plan / agreement'."),
    ("fall apart", "fall", ["apart"], False, "B2", "Daily Life", [
        ("rã rời, hỏng tan tành (đồ vật); tan vỡ (kế hoạch, mối quan hệ)", "Those cheap shoes fell apart after just two weeks.", "Đôi giày rẻ tiền đó bung hết chỉ sau đúng hai tuần."),
    ], "Không tách rời."),
    ("hang on", "hang", ["on"], False, "B1", "Communication", [
        ("chờ chút nhé (= hold on); kiên trì bám trụ", "Hang on—I think I left my badge at the front desk.", "Chờ chút nhé—tôi nghĩ mình để quên thẻ nhân viên ở lễ tân."),
    ], "Khẩu ngữ tự nhiên tương đương 'hold on'."),
    ("hang out", "hang", ["out"], False, "A2", "Daily Life", [
        ("đi chơi, tụ tập thư giãn cùng bạn bè", "We usually hang out at the park on Sunday afternoons.", "Chúng tôi thường tụ tập chơi ở công viên vào chiều Chủ nhật."),
    ], "Cụm từ siêu phổ biến trong vlog và hội thoại hàng ngày."),
    ("hang up", "hang", ["up"], True, "B1", "Communication", [
        ("cúp máy điện thoại; treo quần áo lên móc", "Please don't hang up—I'm transferring your call now.", "Xin đừng cúp máy—tôi đang chuyển cuộc gọi của bạn ngay."),
    ], "Tách rời với nghĩa 'treo đồ': hang your coat up."),
    ("head out", "head", ["out"], False, "B1", "Daily Life", [
        ("rời đi, lên đường ra ngoài", "It's getting late, so I should probably head out.", "Trời bắt đầu muộn rồi, chắc tôi nên đi về thôi."),
    ], "Rất tự nhiên trong giao tiếp Mỹ."),
    ("lay (sb) off", "lay", ["off"], True, "B2", "Work & Business", [
        ("cho nhân viên nghỉ việc do công ty cắt giảm nhân sự (không phải lỗi nhân viên)", "The factory had to lay off 200 workers during the downturn.", "Nhà máy buộc phải cắt giảm 200 công nhân trong giai đoạn suy thoái."),
    ], "Danh từ: 'layoff' (đợt cắt giảm nhân sự). Khác với 'fire' (sa thải do vi phạm)."),
    ("let (sb) down", "let", ["down"], True, "B1", "Communication", [
        ("làm ai đó thất vọng (= disappoint)", "I promise I won't let you down on this presentation.", "Tôi hứa sẽ không làm bạn thất vọng trong buổi thuyết trình này."),
    ], "Luôn tách rời với đại từ ở giữa: let me down, let them down."),
    ("live up to", "live", ["up", "to"], False, "B2", "Work & Reviews", [
        ("đạt đúng kỳ vọng, xứng tầm với danh tiếng", "The new smartphone definitely lived up to all the hype.", "Chiếc điện thoại mới chắc chắn xứng đáng với mọi lời khen ngợi."),
    ], "Thường đi với 'expectations / standards / reputation'."),
    ("move on", "move", ["on"], False, "B1", "Work & Daily", [
        ("chuyển sang chủ đề/mục tiếp theo; bước tiếp bỏ lại chuyện cũ", "If there are no more questions, let's move on to slide five.", "Nếu không còn câu hỏi nào, hãy chuyển sang slide số năm."),
    ], "Câu chuyển ý cực kỳ phổ biến trong thuyết trình & video."),
    ("move in", "move", ["in"], False, "A2", "Daily Life", [
        ("chuyển đồ vào nhà/văn phòng mới ở", "We are moving into our renovated headquarters next Monday.", "Chúng tôi sẽ chuyển vào trụ sở mới cải tạo vào thứ Hai tới."),
    ], "Trái nghĩa với 'move out'."),
    ("move out", "move", ["out"], False, "A2", "Daily Life", [
        ("dọn ra khỏi nhà hoặc văn phòng cũ", "The previous tenants moved out at the end of April.", "Người thuê trước đã dọn đi vào cuối tháng Tư."),
    ], "Đi với 'of + địa điểm'."),
    ("open up", "open", ["up"], True, "B1", "Communication & Business", [
        ("mở lòng chia sẻ cảm xúc; mở ra cơ hội mới; mở cửa kinh doanh", "Learning English opened up so many international career opportunities.", "Học tiếng Anh đã mở ra rất nhiều cơ hội nghề nghiệp quốc tế."),
    ], "Rất hay xuất hiện trong podcast và TED Talks."),
    ("pull off", "pull", ["off"], True, "B2", "Work & Business", [
        ("xoay xở thực hiện thành công một việc tưởng chừng rất khó", "I can't believe our small team pulled off such a huge event!", "Tôi không thể tin nhóm nhỏ của chúng ta lại tổ chức thành công sự kiện lớn đến vậy!"),
    ], "Tách rời với đại từ: pull it off."),
    ("pull over", "pull", ["over"], False, "B1", "Travel & Daily", [
        ("tấp xe vào lề đường dừng lại", "Let's pull over at the next rest stop to stretch our legs.", "Hãy tấp vào trạm dừng nghỉ tiếp theo để duỗi chân nhé."),
    ], "Gặp nhiều trong tình huống lái xe, du lịch."),
    ("reach out", "reach", ["out"], False, "B2", "TOEIC Core", [
        ("chủ động liên hệ với ai đó để trao đổi hoặc đề nghị hỗ trợ", "Please don't hesitate to reach out if you have any questions.", "Xin đừng ngần ngại liên hệ nếu bạn có bất kỳ câu hỏi nào."),
    ], "Câu kết email công sở hiện đại phổ biến nhất! Hay đi kèm 'to sb'."),
    ("reach out to", "reach", ["out", "to"], False, "B2", "TOEIC Core", [
        ("chủ động liên lạc, tiếp cận ai đó", "I'll reach out to the vendor for an updated quote.", "Tôi sẽ liên hệ nhà cung cấp để lấy báo giá mới nhất."),
    ], "Cụm 3 từ không tách rời."),
    ("rule (sth) out", "rule", ["out"], True, "B2", "Work & Business", [
        ("loại trừ một khả năng hoặc phương án khỏi danh sách cân nhắc", "We haven't ruled out expanding into Europe next year.", "Chúng tôi chưa loại trừ khả năng mở rộng sang châu Âu năm tới."),
    ], "Tách rời với đại từ: rule it out."),
    ("see (sb) off", "see", ["off"], True, "B1", "Travel & Daily", [
        ("tiễn ai đó đi xa (ở sân bay, nhà ga)", "My whole family came to the airport to see me off.", "Cả gia đình tôi đều ra sân bay tiễn tôi."),
    ], "Tách rời với tân ngữ chỉ người ở giữa."),
    ("settle down", "settle", ["down"], False, "B1", "Daily Life", [
        ("ổn định cuộc sống/lập gia đình; bình tĩnh ổn định trật tự lại", "After years of traveling, she decided to settle down in Boston.", "Sau nhiều năm đi đây đó, cô ấy quyết định ổn định cuộc sống ở Boston."),
    ], "Không tách rời."),
    ("settle in", "settle", ["in"], False, "B2", "Work & Daily", [
        ("dần quen và thấy thoải mái với môi trường làm việc hoặc nhà mới", "How are you settling in at your new job?", "Bạn đã quen với công việc mới chưa?"),
    ], "Câu hỏi thăm rất tự nhiên dành cho đồng nghiệp mới."),
    ("slow down", "slow", ["down"], True, "A2", "Daily Life & Work", [
        ("giảm tốc độ lại, sống chậm lại", "Growth began to slow down in the fourth quarter.", "Tốc độ tăng trưởng bắt đầu chậm lại trong quý bốn."),
    ], "Trái nghĩa với 'speed up'."),
    ("speed up", "speed", ["up"], True, "B1", "Work & Daily", [
        ("tăng tốc, đẩy nhanh tiến độ xử lý", "The new automation tool will speed up invoice approval.", "Công cụ tự động hóa mới sẽ đẩy nhanh quá trình duyệt hóa đơn."),
    ], "Tách rời với đại từ: speed it up."),
    ("speak up", "speak", ["up"], False, "B1", "Communication", [
        ("nói to lên; mạnh dạn lên tiếng bày tỏ quan điểm", "Could you speak up a bit? The microphone is quiet.", "Bạn có thể nói to lên một chút không? Mic hơi nhỏ."),
    ], "Rất phổ biến trong họp hành và phát biểu."),
    ("stick to", "stick", ["to"], False, "B1", "Work & Daily", [
        ("kiên trì bám sát (kế hoạch, ngân sách, lịch trình, quy định)", "We must stick to our budget if we want to stay profitable.", "Chúng ta phải bám sát ngân sách nếu muốn duy trì lợi nhuận."),
    ], "Không tách rời."),
    ("stick with", "stick", ["with"], False, "B1", "Daily Life & Work", [
        ("tiếp tục gắn bó, kiên trì theo đuổi việc đang làm", "Stick with your daily 15-minute listening habit and you'll see results.", "Hãy kiên trì với thói quen nghe 15 phút mỗi ngày và bạn sẽ thấy kết quả."),
    ], "Gần nghĩa với 'stick to', thiên về duy trì lâu dài."),
    ("sum (sth) up", "sum", ["up"], True, "B1", "Communication & Writing", [
        ("tóm tắt ngắn gọn các ý chính (= summarize)", "To sum up, our three priorities are speed, quality, and trust.", "Tóm lại, ba ưu tiên của chúng ta là tốc độ, chất lượng và sự tin cậy."),
    ], "Rất hay dùng khi kết bài thuyết trình hoặc bài viết."),
    ("switch off", "switch", ["off"], True, "B1", "Daily Life & Tech", [
        ("tắt thiết bị điện; tạm ngừng nghĩ về công việc để thư giãn", "It's important to switch off from work over the weekend.", "Việc tạm gác công việc để thư giãn vào cuối tuần rất quan trọng."),
    ], "Đồng nghĩa với 'turn off', phổ biến mạnh ở Anh-Anh."),
    ("switch on", "switch", ["on"], True, "A2", "Daily Life & Tech", [
        ("bật công tắc thiết bị điện", "Switch on the monitor using the button on the right.", "Bật màn hình bằng nút ở bên phải."),
    ], "Đồng nghĩa với 'turn on'."),
    ("think (sth) over", "think", ["over"], True, "B1", "Communication & Work", [
        ("suy nghĩ kỹ, cân nhắc thấu đáo trước khi quyết định", "Take the weekend to think the offer over.", "Hãy dành cuối tuần để cân nhắc kỹ lời đề nghị đó."),
    ], "Tách rời với đại từ: think it over."),
    ("think (sth) through", "think", ["through"], True, "B2", "Work & Business", [
        ("suy tính kỹ mọi khía cạnh và hệ quả có thể xảy ra", "We need to think through all possible risks before launching.", "Chúng ta cần tính kỹ mọi rủi ro có thể xảy ra trước khi ra mắt."),
    ], "Sâu sắc hơn 'think over'."),
    ("throw (sth) away", "throw", ["away"], True, "A2", "Daily Life", [
        ("vứt rác, bỏ đi thứ không dùng nữa; phung phí cơ hội", "Don't throw away the warranty card—you might need it.", "Đừng vứt thẻ bảo hành—có thể bạn sẽ cần đến nó."),
    ], "Tách rời với đại từ: throw it away."),
    ("use (sth) up", "use", ["up"], True, "B1", "Daily Life & Work", [
        ("dùng hết sạch không còn thừa chút nào", "We've used up all the remaining office supplies.", "Chúng ta đã dùng hết sạch số văn phòng phẩm còn lại."),
    ], "Tách rời với đại từ: use it up."),
    ("wake up", "wake", ["up"], True, "A1", "Daily Life", [
        ("thức dậy; đánh thức ai đó dậy", "I usually wake up at 6:30 a.m. without an alarm.", "Tôi thường thức dậy lúc 6:30 sáng mà không cần báo thức."),
    ], "Tách rời khi đánh thức ai: wake me up."),
    ("warm up", "warm", ["up"], True, "A2", "Daily Life", [
        ("khởi động trước khi tập thể thao; hâm nóng đồ ăn; làm nóng không khí", "Always warm up for five minutes before running.", "Hãy luôn khởi động năm phút trước khi chạy bộ."),
    ], "Danh từ: 'warm-up' (bài khởi động)."),
    ("watch out", "watch", ["out"], False, "A2", "Daily Life", [
        ("cẩn thận, coi chừng (nguy hiểm hoặc cạm bẫy)", "Watch out for hidden fees when booking budget flights.", "Hãy cẩn thận các khoản phí ẩn khi đặt vé máy bay giá rẻ."),
    ], "Đi với 'for + mối nguy/bẫy'."),
    ("wear out", "wear", ["out"], True, "B1", "Shopping & Daily", [
        ("bị mòn rách do dùng nhiều; làm ai đó kiệt sức", "My running shoes are completely worn out—I need a new pair.", "Đôi giày chạy của tôi mòn rách hết rồi—tôi cần đôi mới."),
    ], "Tính từ bị động cực phổ biến: 'worn out' (mòn cũ / kiệt sức)."),
    ("wind down", "wind", ["down"], False, "B2", "Daily Life & Work", [
        ("thư giãn thả lỏng sau ngày dài; dần thu hẹp hoạt động kinh doanh", "Reading a book helps me wind down before bed.", "Đọc sách giúp tôi thư giãn trước khi đi ngủ."),
    ], "Phát âm 'wind' là /waɪnd/ (quá khứ: wound down)."),
    ("wipe (sth) out", "wipe", ["out"], True, "B2", "Business & News", [
        ("xóa sổ, quét sạch hoàn toàn; làm kiệt sức", "The sudden market crash wiped out months of gains.", "Cú sập thị trường bất ngờ đã xóa sạch thành quả nhiều tháng."),
    ], "Tách rời với đại từ: wipe it out."),
    ("write (sth) down", "write", ["down"], True, "A2", "Study & Work", [
        ("ghi chép ra giấy để khỏi quên", "Write down new phrases in your notebook and review them.", "Hãy ghi lại các cụm từ mới vào sổ và ôn tập chúng."),
    ], "Tách rời với đại từ: write it down."),
    ("burn out", "burn", ["out"], False, "B2", "Work & Health", [
        ("kiệt sức hoàn toàn về thể chất và tinh thần do làm việc quá tải", "If you work 70 hours a week, you're going to burn out.", "Nếu làm 70 tiếng mỗi tuần, bạn sẽ sớm kiệt sức mất."),
    ], "Danh từ: 'burnout' (hội chứng kiệt sức nghề nghiệp)."),
    ("calm down", "calm", ["down"], True, "A2", "Daily Life", [
        ("bình tĩnh lại, hạ hỏa", "Take a deep breath and calm down before replying.", "Hít thở sâu và bình tĩnh lại trước khi trả lời."),
    ], "Tách rời khi trấn an ai: calm him down."),
    ("cheer (sb) up", "cheer", ["up"], True, "B1", "Daily Life", [
        ("vui lên; động viên làm ai đó phấn chấn trở lại", "Let's grab ice cream to cheer you up after a tough day.", "Đi ăn kem để bạn vui lên sau một ngày vất vả nhé."),
    ], "Tách rời với đại từ: cheer her up."),
    ("dress up", "dress", ["up"], False, "A2", "Shopping & Daily", [
        ("ăn mặc lịch sự, diện đồ đẹp cho dịp đặc biệt; hóa trang", "Do we need to dress up for the company gala dinner?", "Chúng ta có cần ăn mặc trang trọng cho tiệc gala công ty không?"),
    ], "Rất hay gặp trong ngữ cảnh sự kiện & thời trang."),
    ("eat out", "eat", ["out"], False, "A2", "Daily Life", [
        ("đi ăn ngoài hàng quán thay vì nấu ở nhà", "We're too tired to cook tonight—let's eat out.", "Tối nay tụi mình mệt quá không nấu nữa—đi ăn ngoài nhé."),
    ], "Cơ bản nhưng xuất hiện cực dày trong hội thoại."),
    ("fit in", "fit", ["in"], False, "B1", "Work & Daily", [
        ("hòa nhập tốt với tập thể; sắp xếp chen vừa lịch trình", "It didn't take long for the new hire to fit in with the team.", "Nhân viên mới chẳng mất nhiều thời gian để hòa nhập với nhóm."),
    ], "Nghĩa 'xếp vừa lịch': fit sb/sth in (tách rời)."),
    ("grow up", "grow", ["up"], False, "A1", "Daily Life", [
        ("lớn lên, trưởng thành", "I grew up in a coastal town with amazing seafood.", "Tôi lớn lên ở một thị trấn ven biển có hải sản tuyệt ngon."),
    ], "Không tách rời."),
    ("hurry up", "hurry", ["up"], False, "A2", "Daily Life", [
        ("nhanh lên, khẩn trương lên", "Hurry up or we'll miss the express train!", "Nhanh lên kẻo chúng ta lỡ chuyến tàu tốc hành bây giờ!"),
    ], "Khẩu ngữ cực kỳ phổ biến."),
    ("join in", "join", ["in"], False, "B1", "Daily Life & Work", [
        ("tham gia hòa chung vào một hoạt động tập thể", "Everyone is welcome to join in the Q&A session.", "Mọi người đều được chào đón tham gia phần hỏi đáp."),
    ], "Có thể theo sau trực tiếp bởi danh từ hoặc 'with'."),
    ("kick off", "kick", ["off"], True, "B2", "Work & Events", [
        ("khai mạc, khởi động chính thức (sự kiện, chiến dịch, cuộc họp)", "We'll kick off the conference with a keynote speech at 9 a.m.", "Chúng ta sẽ khai mạc hội nghị bằng bài phát biểu chính lúc 9 giờ sáng."),
    ], "Rất hay dùng trong môi trường công sở: 'a kickoff meeting'."),
    ("leave (sth) out", "leave", ["out"], True, "B1", "Work & Writing", [
        ("bỏ sót, không đưa vào danh sách hoặc báo cáo (= omit)", "Be careful not to leave out any mandatory tax details.", "Cẩn thận đừng bỏ sót bất kỳ thông tin thuế bắt buộc nào."),
    ], "Tách rời với đại từ: leave it out."),
    ("line (sth) up", "line", ["up"], True, "B2", "Work & Events", [
        ("xếp hàng; sắp xếp sẵn sàng (diễn giả, cuộc hẹn, nguồn hàng)", "We have three fantastic guest speakers lined up for May.", "Chúng tôi đã mời sẵn ba diễn giả khách mời tuyệt vời cho tháng Năm."),
    ], "Cụm rất tự nhiên trong tổ chức sự kiện & phỏng vấn."),
    ("miss out", "miss", ["out"], False, "B1", "Shopping & Daily", [
        ("bỏ lỡ mất cơ hội hoặc ưu đãi hấp dẫn (miss out on sth)", "Sign up today so you don't miss out on the early-bird price.", "Đăng ký hôm nay để không bỏ lỡ mức giá ưu đãi đặt sớm."),
    ], "Nguồn gốc của từ 'FOMO' (Fear Of Missing Out)."),
    ("miss out on", "miss", ["out", "on"], False, "B1", "Shopping & Daily", [
        ("bỏ lỡ mất thứ gì đó thú vị hoặc có lợi", "Don't miss out on our 50% flash sale this Friday!", "Đừng bỏ lỡ đợt giảm giá chớp nhoáng 50% thứ Sáu này!"),
    ], "Không tách rời."),
    ("narrow (sth) down", "narrow", ["down"], True, "B2", "Work & Business", [
        ("thu hẹp danh sách lựa chọn để dễ quyết định hơn", "We've narrowed the candidates down to three finalists.", "Chúng tôi đã thu hẹp danh sách ứng viên xuống còn ba người cuối cùng."),
    ], "Rất hay gặp trong tuyển dụng & mua sắm."),
    ("opt out", "opt", ["out"], False, "B2", "Tech & Legal", [
        ("chọn từ chối tham gia, hủy đăng ký (email quảng cáo, chương trình)", "Users can opt out of promotional emails at any time.", "Người dùng có thể hủy nhận email quảng cáo bất cứ lúc nào."),
    ], "Trái nghĩa với 'opt in'; hay đi với 'of'."),
    ("phase (sth) out", "phase", ["out"], True, "C1", "Work & Business", [
        ("loại bỏ dần theo từng giai đoạn (sản phẩm cũ, quy trình lỗi thời)", "The company plans to phase out single-use plastic packaging by 2027.", "Công ty dự kiến loại bỏ dần bao bì nhựa dùng một lần vào năm 2027."),
    ], "Từ vựng chuẩn C1 rất hay xuất hiện trong TOEIC Part 7 & IELTS."),
    ("play down", "play", ["down"], True, "C1", "Communication & News", [
        ("hạ nhẹ tầm quan trọng, nói giảm nói tránh một sự cố", "The spokesperson tried to play down the impact of the delay.", "Người phát ngôn cố gắng giảm nhẹ tác động của sự chậm trễ."),
    ], "Tách rời với đại từ: play it down."),
    ("print (sth) out", "print", ["out"], True, "A2", "Work & Office", [
        ("in tài liệu ra giấy", "Could you print out ten copies of the agenda for the meeting?", "Bạn có thể in mười bản chương trình họp được không?"),
    ], "Rất hay gặp trong hội thoại văn phòng TOEIC."),
    ("pull out", "pull", ["out"], False, "B2", "Work & Business", [
        ("rút lui khỏi thỏa thuận/dự án; lái xe nhập làn", "Two sponsors pulled out after the schedule changed.", "Hai nhà tài trợ đã rút lui sau khi lịch trình thay đổi."),
    ], "Gần nghĩa với 'back out'."),
    ("read up on", "read", ["up", "on"], False, "B2", "Study & Work", [
        ("đọc tài liệu nghiên cứu kỹ về một chủ đề", "I need to read up on the new tax regulations before Monday.", "Tôi cần đọc kỹ quy định thuế mới trước thứ Hai."),
    ], "Cụm 3 từ không tách rời."),
    ("roll (sth) out", "roll", ["out"], True, "B2", "Work & Tech", [
        ("triển khai chính thức, tung ra sản phẩm/chính sách mới diện rộng", "The bank will roll out its redesigned mobile app next month.", "Ngân hàng sẽ chính thức triển khai ứng dụng di động thiết kế mới vào tháng tới."),
    ], "Cực kỳ phổ biến trong tin tức công nghệ & doanh nghiệp."),
    ("scale up", "scale", ["up"], True, "B2", "Work & Business", [
        ("mở rộng quy mô sản xuất hoặc kinh doanh", "We need more funding to scale up our operations nationwide.", "Chúng tôi cần thêm vốn để mở rộng quy mô vận hành toàn quốc."),
    ], "Trái nghĩa với 'scale down' / 'scale back'."),
    ("scale back", "scale", ["back"], True, "B2", "Work & Business", [
        ("thu hẹp quy mô, cắt giảm bớt kế hoạch", "The firm scaled back its hiring plans for the second half of the year.", "Công ty đã thu hẹp kế hoạch tuyển dụng trong nửa cuối năm."),
    ], "Thường gặp trong bài báo tài chính & TOEIC Part 7."),
    ("send (sth) out", "send", ["out"], True, "A2", "Work & Office", [
        ("gửi đi hàng loạt (thư mời, hóa đơn, đơn hàng)", "We'll send out confirmation emails to all attendees tonight.", "Chúng tôi sẽ gửi email xác nhận cho tất cả người tham dự tối nay."),
    ], "Rất phổ biến trong thông báo công việc."),
    ("send (sth) back", "send", ["back"], True, "A2", "Shopping & Office", [
        ("gửi trả hàng lại cho người bán hoặc nhà cung cấp", "The jacket arrived damaged, so I sent it back for a refund.", "Chiếc áo khoác giao tới bị lỗi nên tôi đã gửi trả lại để hoàn tiền."),
    ], "Tách rời với đại từ: send it back."),
    ("single (sb/sth) out", "single", ["out"], True, "C1", "Communication", [
        ("chọn riêng ra để khen ngợi hoặc chỉ trích giữa đám đông", "The CEO singled out the design team for their outstanding creativity.", "CEO đặc biệt khen ngợi đội thiết kế vì sự sáng tạo xuất sắc."),
    ], "Thường đi với 'for + danh từ'."),
    ("slip up", "slip", ["up"], False, "B2", "Work & Daily", [
        ("lỡ mắc một sai sót nhỏ bất cẩn", "Everyone slips up occasionally—just learn from it and move on.", "Ai đôi lúc cũng có sai sót—chỉ cần rút kinh nghiệm và bước tiếp."),
    ], "Danh từ: 'a slip-up' (sai sót bất cẩn)."),
    ("split up", "split", ["up"], True, "B1", "Daily Life & Work", [
        ("chia nhỏ nhóm ra; chia tay", "Let's split up into pairs to practice the dialogue.", "Hãy chia thành từng cặp để luyện đoạn hội thoại."),
    ], "Khẩu ngữ tự nhiên trong lớp học & nhóm làm việc."),
    ("start over", "start", ["over"], False, "B1", "Work & Daily", [
        ("bắt đầu làm lại từ đầu", "The file wasn't saved, so I had to start over from scratch.", "Tệp chưa được lưu nên tôi đành phải làm lại từ đầu."),
    ], "Rất phổ biến trong tiếng Anh Mỹ."),
    ("start up", "start", ["up"], True, "B1", "Work & Tech", [
        ("khởi động máy móc; thành lập công ty khởi nghiệp", "They started up a delivery business with just two vans.", "Họ khởi nghiệp kinh doanh giao hàng chỉ với hai chiếc xe tải."),
    ], "Danh từ: 'startup' (công ty khởi nghiệp)."),
    ("step down", "step", ["down"], False, "B2", "Work & Business", [
        ("từ chức, rút khỏi vị trí lãnh đạo quan trọng", "The chairman announced he would step down at the end of the year.", "Chủ tịch thông báo sẽ rời nhiệm sở vào cuối năm nay."),
    ], "Cụm chuẩn trong tin tức doanh nghiệp & TOEIC Part 7."),
    ("step up", "step", ["up"], True, "B2", "Work & Business", [
        ("tăng cường nỗ lực/biện pháp; đứng ra nhận trọng trách khi cần", "We need to step up our security measures immediately.", "Chúng ta cần tăng cường các biện pháp bảo mật ngay lập tức."),
    ], "Đa nghĩa rất hay xuất hiện trong bài đọc kinh doanh."),
    ("talk (sb) into", "talk", ["into"], True, "B2", "Communication", [
        ("thuyết phục ai đó đồng ý làm việc gì (= persuade)", "She talked me into buying the extended warranty.", "Cô ấy đã thuyết phục tôi mua gói bảo hành mở rộng."),
    ], "Luôn tách rời với tân ngữ chỉ người ở giữa; trái nghĩa: 'talk sb out of'."),
    ("talk (sb) out of", "talk", ["out", "of"], True, "B2", "Communication", [
        ("thuyết phục ai đó từ bỏ ý định làm việc gì (= dissuade)", "My mentor talked me out of quitting before I had another offer.", "Người cố vấn đã khuyên tôi đừng nghỉ việc khi chưa có lời mời mới."),
    ], "Tách rời với tân ngữ chỉ người ở giữa."),
    ("talk (sth) over", "talk", ["over"], True, "B1", "Communication", [
        ("bàn bạc, thảo luận kỹ một vấn đề trước khi chốt", "Let's talk it over with the finance team first.", "Hãy bàn bạc kỹ chuyện này với đội tài chính trước đã."),
    ], "Tách rời với đại từ: talk it over."),
    ("tear (sth) down", "tear", ["down"], True, "B2", "Daily Life & News", [
        ("phá dỡ công trình, tòa nhà cũ", "They're going to tear down the old cinema to build apartments.", "Họ sắp phá dỡ rạp chiếu phim cũ để xây chung cư."),
    ], "Quá khứ: tore down / torn down."),
    ("tell (sb/sth) apart", "tell", ["apart"], True, "B2", "Communication", [
        ("phân biệt được hai người/vật rất giống nhau", "The twins look so alike that I can barely tell them apart.", "Cặp song sinh giống nhau đến mức tôi khó lòng phân biệt được."),
    ], "Thường dùng với 'can't / hard to tell ... apart'."),
    ("tie (sth) in with", "tie", ["in", "with"], False, "C1", "Work & Business", [
        ("gắn kết, khớp chặt với một kế hoạch hoặc chủ đề lớn hơn", "This ad campaign ties in nicely with our sustainability goals.", "Chiến dịch quảng cáo này khớp rất tốt với mục tiêu bền vững của chúng tôi."),
    ], "Dùng khi nói về sự đồng bộ trong chiến lược."),
    ("touch on", "touch", ["on"], False, "B2", "Communication", [
        ("đề cập ngắn gọn, lướt qua một chủ đề trong bài nói/viết", "The speaker briefly touched on climate policy during her talk.", "Diễn giả đề cập ngắn gọn về chính sách khí hậu trong bài nói."),
    ], "Không tách rời."),
    ("track (sth/sb) down", "track", ["down"], True, "B2", "Work & Daily", [
        ("lần tìm, truy tìm cho bằng được (tài liệu, món hàng hiếm, người)", "I finally tracked down the original contract in the archive.", "Cuối cùng tôi cũng tìm ra bản hợp đồng gốc trong kho lưu trữ."),
    ], "Tách rời với đại từ: track it down."),
    ("trade in", "trade", ["in"], True, "B2", "Shopping & Money", [
        ("đổi đồ cũ lấy đồ mới và bù thêm tiền (thu cũ đổi mới)", "You can trade in your old phone for up to $300 off the new model.", "Bạn có thể thu cũ đổi mới điện thoại để được giảm tới 300 đô."),
    ], "Danh từ: 'trade-in' (chương trình thu cũ đổi mới)."),
    ("try (sth) out", "try", ["out"], True, "B1", "Shopping & Tech", [
        ("dùng thử sản phẩm/phần mềm/ý tưởng xem hiệu quả ra sao", "Sign up for a 14-day trial to try out all premium features.", "Đăng ký dùng thử 14 ngày để trải nghiệm mọi tính năng cao cấp."),
    ], "Khác với 'try on' (mặc thử quần áo), 'try out' dùng cho sản phẩm, dịch vụ, công thức."),
    ("turn around", "turn", ["around"], True, "B2", "Work & Business", [
        ("quay đầu lại; xoay chuyển tình thế kinh doanh từ lỗ sang lãi", "The new CEO managed to turn the struggling company around in two years.", "CEO mới đã xoay chuyển được công ty đang gặp khó khăn chỉ trong hai năm."),
    ], "Danh từ: 'turnaround' (bước ngoặt hồi sinh / thời gian hoàn tất xử lý)."),
    ("wait on", "wait", ["on"], False, "B1", "Daily Life & Service", [
        ("phục vụ khách hàng (ở nhà hàng, cửa hàng); chờ đợi điều gì (Mỹ)", "I'm still waiting on approval from the legal team.", "Tôi vẫn đang chờ phê duyệt từ đội pháp chế."),
    ], "Không tách rời."),
    ("walk out", "walk", ["out"], False, "B2", "Work & Daily", [
        ("bỏ ra ngoài giữa chừng (để phản đối, tức giận)", "Several attendees walked out during the heated debate.", "Một số người tham dự đã bỏ ra ngoài giữa cuộc tranh luận gay gắt."),
    ], "Danh từ: 'walkout' (cuộc đình công bỏ việc)."),
    ("wash up", "wash", ["up"], False, "A2", "Daily Life", [
        ("rửa bát đĩa (Anh-Anh); rửa tay mặt (Anh-Mỹ)", "You cooked a great dinner, so I'll wash up tonight.", "Bạn đã nấu bữa tối tuyệt ngon nên tối nay tôi sẽ rửa bát."),
    ], "Lưu ý sự khác biệt thú vị giữa Anh-Anh và Anh-Mỹ."),
    ("weigh in", "weigh", ["in"], False, "C1", "Communication", [
        ("đóng góp ý kiến, tham gia bình luận vào một cuộc thảo luận", "Several industry experts weighed in on the new AI policy.", "Nhiều chuyên gia trong ngành đã góp ý về chính sách AI mới."),
    ], "Đi với 'on + chủ đề'."),
    ("write (sth) off", "write", ["off"], True, "C1", "Work & Finance", [
        ("xóa sổ khoản nợ khó đòi; khấu trừ thuế; gạt bỏ coi như vô vọng", "Don't write off their proposal before reading the numbers.", "Đừng vội gạt bỏ đề xuất của họ trước khi xem các con số."),
    ], "Danh từ: 'tax write-off' (khoản được khấu trừ thuế)."),
    ("zoom in", "zoom", ["in"], False, "A2", "Tech & Daily", [
        ("phóng to hình ảnh hoặc tập trung phân tích sâu vào một chi tiết", "Let's zoom in on the Q4 sales chart.", "Hãy phóng to biểu đồ doanh số quý 4."),
    ], "Đi với 'on + đối tượng'; trái nghĩa: 'zoom out'."),
    ("zoom out", "zoom", ["out"], False, "A2", "Tech & Daily", [
        ("thu nhỏ hình ảnh lại để nhìn bức tranh tổng thể", "Sometimes you need to zoom out and look at the big picture.", "Đôi khi bạn cần lùi lại để nhìn bức tranh tổng thể."),
    ], "Trái nghĩa với 'zoom in'."),
    ("add up", "add", ["up"], True, "B1", "Work & Communication", [
        ("cộng dồn lại thành số lớn; có vẻ hợp lý (thường phủ định: doesn't add up)", "Small daily expenses like coffee really add up over a year.", "Những khoản chi nhỏ hàng ngày như cà phê cộng dồn cả năm sẽ thành số lớn đấy."),
        ("hợp lý, khớp logic (dùng phủ định khi nghi ngờ)", "His story doesn't quite add up—something is missing.", "Câu chuyện của anh ta nghe không khớp lắm—có gì đó thiếu thiếu."),
    ], "Rất hay gặp trong video tài chính cá nhân & hội thoại."),
    ("ask around", "ask", ["around"], False, "B1", "Daily Life", [
        ("hỏi thăm nhiều người xung quanh để tìm thông tin/gợi ý", "I'll ask around to see if anyone knows a reliable mechanic.", "Tôi sẽ hỏi thăm quanh xem có ai biết thợ sửa xe uy tín không."),
    ], "Không tách rời."),
    ("ask (sb) out", "ask", ["out"], True, "A2", "Daily Life", [
        ("rủ ai đó đi hẹn hò", "He finally gathered the courage to ask her out for coffee.", "Cuối cùng anh ấy cũng lấy hết can đảm rủ cô ấy đi uống cà phê."),
    ], "Luôn tách rời với tân ngữ chỉ người ở giữa."),
    ("blow up", "blow", ["up"], True, "B1", "Daily Life & Media", [
        ("phát nổ; nổi giận đùng đùng; bất ngờ viral bùng nổ trên mạng", "Her short cooking video blew up overnight with 5 million views.", "Video nấu ăn ngắn của cô ấy bất ngờ viral qua đêm với 5 triệu lượt xem."),
    ], "Rất hay gặp trong YouTube / mạng xã hội."),
    ("build up", "build", ["up"], True, "B1", "Work & Daily", [
        ("xây dựng dần, tích lũy dần (uy tín, vốn từ, sức bền, ùn tắc)", "Reading every day helps you build up a strong vocabulary.", "Đọc sách mỗi ngày giúp bạn tích lũy vốn từ vựng vững chắc."),
    ], "Tách rời với đại từ: build it up."),
    ("carry on", "carry", ["on"], False, "B1", "Daily Life & Work", [
        ("tiếp tục làm việc đang dở (= continue)", "Sorry for the interruption—please carry on with your work.", "Xin lỗi vì làm gián đoạn—mọi người cứ tiếp tục làm việc nhé."),
    ], "Rất phổ biến ở Anh-Anh; danh từ 'carry-on' còn là hành lý xách tay."),
    ("check up on", "check", ["up", "on"], False, "B1", "Daily Life & Work", [
        ("kiểm tra thăm hỏi xem ai/việc gì có ổn không", "I'm calling to check up on the status of my repair order.", "Tôi gọi để kiểm tra tình trạng đơn sửa chữa của mình."),
    ], "Cụm 3 từ không tách rời."),
    ("clean (sth) up", "clean", ["up"], True, "A2", "Daily Life", [
        ("dọn dẹp sạch sẽ gọn gàng", "Let's clean up the conference room after the workshop.", "Hãy dọn dẹp sạch phòng họp sau buổi hội thảo."),
    ], "Tách rời với đại từ: clean it up."),
    ("come down", "come", ["down"], False, "B1", "Shopping & Daily", [
        ("giảm xuống (giá cả); mưa rơi xuống", "Airfares usually come down right after the holiday peak.", "Giá vé máy bay thường hạ xuống ngay sau cao điểm nghỉ lễ."),
    ], "Gần nghĩa với 'go down' khi nói về giá."),
    ("cross (sth) out", "cross", ["out"], True, "B1", "Study & Office", [
        ("gạch bỏ một từ hoặc dòng bị sai", "Cross out the old address and write the new one above it.", "Gạch bỏ địa chỉ cũ và ghi địa chỉ mới lên phía trên."),
    ], "Tách rời với đại từ: cross it out."),
    ("cut (sth) off", "cut", ["off"], True, "B1", "Communication & Tech", [
        ("cắt đứt nguồn cung (điện, nước, mạng); ngắt lời ai giữa chừng", "Our internet was cut off briefly during the storm.", "Mạng internet của chúng tôi bị ngắt một lúc trong cơn bão."),
    ], "Cũng rất hay gặp trong gọi điện: 'We got cut off' (Bị rớt cuộc gọi)."),
    ("cut out", "cut", ["out"], True, "B1", "Daily Life & Health", [
        ("cắt bỏ hoàn toàn (đồ ngọt, chi phí thừa); cắt hình ra; đột ngột tắt máy", "I'm trying to cut out sugary drinks on weekdays.", "Tôi đang cố bỏ hẳn đồ uống có đường vào các ngày trong tuần."),
    ], "Khác với 'cut down on' (giảm bớt), 'cut out' là bỏ hẳn."),
    ("do away with", "do", ["away", "with"], False, "C1", "Work & Formal", [
        ("bãi bỏ hoàn toàn (quy định lỗi thời, thủ tục rườm rà = abolish)", "The bank did away with paper passbooks last year.", "Ngân hàng đã bãi bỏ sổ tiết kiệm giấy từ năm ngoái."),
    ], "Cụm 3 từ hay gặp trong văn phong báo chí & IELTS/TOEIC."),
    ("do over", "do", ["over"], True, "B1", "Work & Study", [
        ("làm lại từ đầu vì bản cũ chưa đạt", "The formatting broke, so I had to do the whole slide over.", "Định dạng bị lỗi nên tôi phải làm lại cả trang slide."),
    ], "Tách rời với đại từ: do it over."),
    ("do without", "do", ["without"], False, "B1", "Daily Life", [
        ("xoay xở sống/làm việc mà không cần đến thứ gì đó", "I can't do without my morning cup of coffee.", "Tôi không thể thiếu tách cà phê buổi sáng của mình."),
    ], "Không tách rời."),
    ("draw up", "draw", ["up"], True, "B2", "TOEIC Core", [
        ("soạn thảo văn bản chính thức (hợp đồng, kế hoạch, danh sách)", "Our lawyer will draw up the lease agreement this afternoon.", "Luật sư của chúng tôi sẽ soạn hợp đồng thuê chiều nay."),
    ], "Rất hay xuất hiện trong TOEIC Part 5–7 chủ đề hợp đồng."),
    ("face up to", "face", ["up", "to"], False, "B2", "Communication", [
        ("dũng cảm đối mặt và chấp nhận sự thật khó khăn", "We have to face up to the fact that costs are rising.", "Chúng ta phải đối mặt với thực tế là chi phí đang tăng."),
    ], "Cụm 3 từ không tách rời."),
    ("fall for", "fall", ["for"], False, "B1", "Daily Life", [
        ("mắc bẫy lừa đảo; phải lòng yêu ai đó", "Never fall for phishing emails asking for your password.", "Đừng bao giờ mắc bẫy email lừa đảo yêu cầu mật khẩu."),
    ], "Rất hay dùng trong cảnh báo lừa đảo & hội thoại."),
    ("fall out", "fall", ["out"], False, "B2", "Communication", [
        ("cãi nhau bất hòa đến mức nghỉ chơi; rụng (tóc, răng)", "The two co-founders fell out over the company's direction.", "Hai nhà đồng sáng lập bất hòa vì định hướng của công ty."),
    ], "Danh từ: 'fallout' (hệ lụy sau sự cố)."),
    ("feel up to", "feel", ["up", "to"], False, "B2", "Daily Life", [
        ("cảm thấy đủ sức khỏe hoặc tinh thần để làm việc gì", "I'm still recovering, so I don't feel up to going out tonight.", "Tôi vẫn đang hồi phục nên tối nay chưa thấy đủ sức đi chơi."),
    ], "Thường dùng ở thể phủ định hoặc nghi vấn + V-ing."),
    ("fill up", "fill", ["up"], True, "A2", "Daily Life", [
        ("đổ đầy (bình xăng, cốc nước); kín chỗ (lớp học, phòng)", "Seats for the workshop are filling up fast—register today!", "Chỗ ngồi cho buổi hội thảo đang kín rất nhanh—hãy đăng ký ngay!"),
    ], "Rất phổ biến trong thông báo sự kiện TOEIC."),
    ("focus on", "focus", ["on"], False, "A2", "Work & Study", [
        ("tập trung toàn lực vào một mục tiêu hoặc nhiệm vụ", "This module focuses on high-frequency TOEIC collocations.", "Phần này tập trung vào các cụm từ TOEIC tần suất cao."),
    ], "Đi với Danh từ hoặc V-ing."),
    ("get around", "get", ["around"], False, "B1", "Travel & Daily", [
        ("đi lại, di chuyển quanh thành phố; lách luật/né tránh vấn đề", "The subway makes it super easy to get around Tokyo.", "Tàu điện ngầm giúp việc di chuyển quanh Tokyo cực kỳ dễ dàng."),
    ], "Cũng có nghĩa tin đồn lan truyền: 'News gets around fast'."),
    ("get around to", "get", ["around", "to"], False, "B2", "Work & Daily", [
        ("cuối cùng cũng thu xếp được thời gian để làm việc bị trì hoãn", "I'll get around to organizing my inbox this weekend.", "Cuối tuần này tôi sẽ thu xếp dọn dẹp hộp thư đến."),
    ], "Sau 'to' là V-ing hoặc Danh từ!"),
    ("give off", "give", ["off"], False, "B2", "Daily Life & Science", [
        ("tỏa ra (mùi hương, nhiệt, ánh sáng, cảm giác)", "Freshly brewed coffee gives off an amazing aroma.", "Cà phê mới pha tỏa ra mùi thơm tuyệt vời."),
    ], "Không tách rời."),
    ("go through with", "go", ["through", "with"], False, "B2", "Work & Business", [
        ("quyết tâm làm tới cùng việc đã hứa dù khó khăn", "Despite the risks, they decided to go through with the merger.", "Bất chấp rủi ro, họ quyết định tiến hành vụ sáp nhập tới cùng."),
    ], "Cụm 3 từ không tách rời."),
    ("hand (sth) over", "hand", ["over"], True, "B1", "Work & Business", [
        ("bàn giao lại (công việc, tài sản, quyền kiểm soát)", "Please hand over all project files before your last day.", "Vui lòng bàn giao toàn bộ hồ sơ dự án trước ngày làm việc cuối."),
    ], "Danh từ: 'handover' (quá trình bàn giao công việc)."),
    ("hear from", "hear", ["from"], False, "A2", "Communication", [
        ("nhận được tin tức, email hoặc cuộc gọi từ ai đó", "It's always great to hear from former colleagues.", "Thật tuyệt khi nhận được tin từ các đồng nghiệp cũ."),
    ], "Không tách rời."),
    ("hear of", "hear", ["of"], False, "B1", "Communication", [
        ("đã từng nghe nói đến sự tồn tại của ai/thương hiệu nào", "Have you ever heard of this indie coffee brand?", "Bạn đã từng nghe đến thương hiệu cà phê độc lập này chưa?"),
    ], "Khác với 'hear about' (nghe chi tiết tin tức về chuyện gì)."),
    ("iron (sth) out", "iron", ["out"], True, "C1", "Work & Business", [
        ("giải quyết nốt những trục trặc, chi tiết vướng mắc nhỏ", "We just need to iron out a few minor details in the contract.", "Chúng ta chỉ cần giải quyết nốt vài chi tiết nhỏ trong hợp đồng."),
    ], "Cụm cực đắt giá trong đàm phán kinh doanh."),
    ("keep away", "keep", ["away"], True, "A2", "Daily Life", [
        ("tránh xa, giữ khoảng cách với thứ nguy hiểm", "Keep flammable materials away from open flames.", "Giữ vật liệu dễ cháy tránh xa ngọn lửa trần."),
    ], "Thường đi với 'from'."),
    ("keep back", "keep", ["back"], True, "B2", "Daily Life & Work", [
        ("giữ khoảng cách đứng lùi lại; giữ lại một phần tiền/thông tin", "Please keep back behind the yellow safety line.", "Vui lòng đứng lùi phía sau vạch an toàn màu vàng."),
    ], "Gặp nhiều trong thông báo an toàn sân ga/công trường."),
    ("knock (sth) down", "knock", ["down"], True, "B1", "Shopping & Daily", [
        ("phá bỏ tòa nhà; làm ngã; giảm giá xuống (khẩu ngữ)", "They knocked the price down by 20% for loyal members.", "Họ giảm giá xuống 20% cho thành viên thân thiết."),
    ], "Tách rời với đại từ: knock it down."),
    ("lead to", "lead", ["to"], False, "B1", "TOEIC Core", [
        ("dẫn đến kết quả hoặc hệ quả nào đó", "Poor communication often leads to costly mistakes.", "Giao tiếp kém thường dẫn đến những sai lầm tốn kém."),
    ], "Rất hay ra trong TOEIC Part 5–7 & IELTS Writing."),
    ("let (sb) in", "let", ["in"], True, "A2", "Daily Life", [
        ("cho phép ai bước vào; mở cửa cho vào", "Could you buzz the door and let the courier in?", "Bạn bấm mở cửa cho nhân viên giao hàng vào giúp nhé?"),
    ], "Tách rời với đại từ: let him in."),
    ("log on", "log", ["on"], False, "A2", "Tech & Work", [
        ("đăng nhập, kết nối vào mạng hoặc hệ thống máy tính", "Over 2,000 employees logged on for the town hall livestream.", "Hơn 2.000 nhân viên đã đăng nhập xem buổi họp trực tuyến toàn công ty."),
    ], "Đồng nghĩa với 'log in'."),
    ("look back", "look", ["back"], False, "B1", "Daily Life", [
        ("nhìn lại quá khứ, hồi tưởng lại (look back on)", "Looking back on my first year, I learned so much.", "Nhìn lại năm đầu tiên, tôi đã học được rất nhiều điều."),
    ], "Hay đi với 'on' hoặc 'at'."),
    ("look for", "look", ["for"], False, "A1", "Daily Life", [
        ("tìm kiếm thứ gì hoặc ai đó", "We are looking for a detail-oriented marketing specialist.", "Chúng tôi đang tìm kiếm một chuyên viên marketing tỉ mỉ."),
    ], "Không tách rời."),
    ("look through", "look", ["through"], False, "B1", "Work & Study", [
        ("xem lướt nhanh qua đống tài liệu, email hoặc danh mục", "I'll look through the resumes and shortlist five candidates.", "Tôi sẽ xem qua các hồ sơ và chọn ra năm ứng viên."),
    ], "Không tách rời."),
    ("mix (sth) up", "mix", ["up"], True, "B1", "Daily Life & Work", [
        ("nhầm lẫn cái này với cái kia; đảo lộn thứ tự", "Sorry, I mixed up the dates for the two webinars.", "Xin lỗi, tôi đã nhớ nhầm ngày của hai buổi hội thảo."),
    ], "Danh từ: 'a mix-up' (sự nhầm lẫn trong giao nhận/lịch hẹn)."),
    ("note (sth) down", "note", ["down"], True, "B1", "Study & Work", [
        ("ghi chú nhanh lại thông tin quan trọng", "Note down your confirmation code for future reference.", "Hãy ghi lại mã xác nhận để tiện tra cứu sau này."),
    ], "Tương đương 'write down' / 'jot down'."),
    ("jot (sth) down", "jot", ["down"], True, "B2", "Study & Work", [
        ("ghi nhanh, tốc ký vài dòng ngắn", "Let me jot down your email address.", "Để tôi ghi nhanh địa chỉ email của bạn."),
    ], "Khẩu ngữ rất tự nhiên trong tiếng Anh giao tiếp."),
    ("pay for", "pay", ["for"], False, "A1", "Shopping & Money", [
        ("trả tiền cho món hàng/dịch vụ; trả giá cho sai lầm", "Can I pay for this by contactless card?", "Tôi có thể thanh toán món này bằng thẻ chạm không?"),
    ], "Không tách rời."),
    ("pick (sth) out", "pick", ["out"], True, "B1", "Shopping & Daily", [
        ("chọn lựa kỹ ra một món ưng ý giữa nhiều lựa chọn", "She helped me pick out a suit for the interview.", "Cô ấy giúp tôi chọn một bộ vest cho buổi phỏng vấn."),
    ], "Tách rời với đại từ: pick it out."),
    ("plan ahead", "plan", ["ahead"], False, "B1", "Work & Daily", [
        ("lên kế hoạch trước từ sớm", "If you plan ahead, you can save a lot on holiday flights.", "Nếu lên kế hoạch trước, bạn có thể tiết kiệm rất nhiều tiền vé máy bay dịp lễ."),
    ], "Không tách rời."),
    ("pull through", "pull", ["through"], False, "B2", "Daily Life & Business", [
        ("vượt qua cơn bạo bệnh hoặc khủng hoảng nghiêm trọng", "Despite the market slump, the family business pulled through.", "Bất chấp thị trường ảm đạm, doanh nghiệp gia đình vẫn trụ vững vượt qua."),
    ], "Không tách rời."),
    ("put forward", "put", ["forward"], True, "B2", "TOEIC Core", [
        ("đề xuất, đưa ra (ý tưởng, ứng viên, giải pháp = propose)", "Several innovative ideas were put forward during the brainstorm.", "Nhiều ý tưởng sáng tạo đã được đề xuất trong buổi họp ý tưởng."),
    ], "Đồng nghĩa trang trọng với 'propose'."),
    ("put in", "put", ["in"], True, "B1", "Work & Office", [
        ("bỏ công sức/thời gian vào việc gì; nộp đơn yêu cầu; lắp đặt thiết bị", "You have to put in consistent effort to master English.", "Bạn cần bỏ công sức đều đặn để làm chủ tiếng Anh."),
    ], "Hay gặp: 'put in a request', 'put in extra hours'."),
    ("run across", "run", ["across"], False, "B2", "Daily Life", [
        ("tình cờ gặp hoặc tìm thấy (= come across)", "Let me know if you run across any typos in the manual.", "Báo tôi biết nếu bạn vô tình thấy lỗi chính tả nào trong sách hướng dẫn."),
    ], "Không tách rời."),
    ("see to", "see", ["to"], False, "B2", "Work & Office", [
        ("đảm nhận xử lý, lo liệu việc gì đó (= attend to)", "Don't worry about the catering—I'll see to it personally.", "Đừng lo chuyện tiệc trà—tôi sẽ đích thân lo liệu."),
    ], "Không tách rời."),
    ("settle for", "settle", ["for"], False, "B2", "Shopping & Career", [
        ("đành chấp nhận phương án kém hơn mong muốn ban đầu", "Don't settle for less than you deserve.", "Đừng vội chấp nhận ít hơn những gì bạn xứng đáng."),
    ], "Rất phổ biến trong giao tiếp & mua sắm."),
    ("show around", "show", ["around"], True, "B1", "Work & Travel", [
        ("dẫn ai đi tham quan một vòng", "I'd be happy to show you around our new studio.", "Tôi rất vui được dẫn bạn đi tham quan studio mới của chúng tôi."),
    ], "Tách rời với tân ngữ chỉ người."),
    ("stand out from", "stand", ["out", "from"], False, "B1", "Work & Business", [
        ("nổi bật hẳn so với những đối tượng khác", "Clear visuals help your report stand out from the rest.", "Hình ảnh rõ nét giúp báo cáo của bạn nổi bật hơn phần còn lại."),
    ], "Không tách rời."),
    ("take back", "take", ["back"], True, "B1", "Shopping & Communication", [
        ("mang trả hàng; rút lại lời nói thiếu cân nhắc", "I take back what I said earlier—you were completely right.", "Tôi rút lại lời nói lúc nãy—bạn hoàn toàn đúng."),
    ], "Tách rời với đại từ: take it back."),
    ("take care of", "take", ["care", "of"], False, "A2", "Daily Life & Work", [
        ("chăm sóc; lo liệu, xử lý xong việc gì đó", "Leave the shipping paperwork with me—I'll take care of it.", "Cứ để giấy tờ vận chuyển cho tôi—tôi sẽ lo liệu hết."),
    ], "Siêu phổ biến trong công việc và giao tiếp."),
    ("take part in", "take", ["part", "in"], False, "A2", "TOEIC Core", [
        ("tham gia vào một sự kiện hoặc hoạt động (= participate in)", "Over 30 countries took part in the trade exhibition.", "Hơn 30 quốc gia đã tham gia triển lãm thương mại."),
    ], "Đồng nghĩa chuẩn với 'participate in'."),
    ("take place", "take", ["place"], False, "A2", "TOEIC Core", [
        ("diễn ra, được tổ chức (sự kiện, hội nghị = happen)", "The annual awards ceremony will take place in Singapore.", "Lễ trao giải thường niên sẽ diễn ra tại Singapore."),
    ], "Lưu ý: 'take place' KHÔNG dùng ở thể bị động!"),
    ("take advantage of", "take", ["advantage", "of"], False, "B1", "TOEIC Core", [
        ("tận dụng tốt cơ hội/ưu đãi; lợi dụng ai đó", "Take advantage of our free shipping offer before midnight.", "Hãy tận dụng ưu đãi miễn phí vận chuyển trước nửa đêm."),
    ], "Trong quảng cáo & TOEIC hầu như luôn mang nghĩa tích cực 'tận dụng'."),
    ("turn in", "turn", ["in"], True, "B1", "Work & Study", [
        ("nộp bài/báo cáo (= hand in); đi ngủ (khẩu ngữ)", "Remember to turn in your timesheet before 5 p.m.", "Nhớ nộp bảng chấm công trước 5 giờ chiều."),
    ], "Tách rời với nghĩa 'nộp': turn it in."),
    ("turn over", "turn", ["over"], True, "B2", "Work & Business", [
        ("lật mặt giấy; đạt doanh số (kinh doanh); bàn giao", "Please turn over the form to read the terms on the back.", "Vui lòng lật mặt sau biểu mẫu để đọc điều khoản."),
    ], "Danh từ: 'turnover' (doanh thu / tỷ lệ nghỉ việc của nhân viên)."),
    ("watch out for", "watch", ["out", "for"], False, "B1", "Daily Life", [
        ("đề phòng, cảnh giác trước mối nguy hoặc lỗi phổ biến", "Watch out for tricky prepositions in TOEIC Part 5.", "Hãy cảnh giác các giới từ dễ bẫy trong TOEIC Part 5."),
    ], "Cụm 3 từ không tách rời."),
    ("work on", "work", ["on"], False, "A2", "Work & Study", [
        ("dành thời gian cải thiện hoặc thực hiện một dự án/kỹ năng", "I'm currently working on improving my English pronunciation.", "Hiện tại tôi đang tập trung cải thiện phát âm tiếng Anh."),
    ], "Không tách rời."),
    ("zero in on", "zero", ["in", "on"], False, "C1", "Work & Analysis", [
        ("tập trung mũi nhọn, nhắm chuẩn vào đúng nguyên nhân/mục tiêu cốt lõi", "Let's zero in on the top three causes of customer churn.", "Hãy tập trung thẳng vào ba nguyên nhân hàng đầu khiến khách rời bỏ."),
    ], "Rất đắt giá trong bài thuyết trình phân tích dữ liệu."),
    ("bear with", "bear", ["with"], False, "B2", "TOEIC Core", [
        ("kiên nhẫn chờ đợi một chút (rất lịch sự khi có sự cố)", "Please bear with us while we upgrade our booking server.", "Xin vui lòng kiên nhẫn chờ trong lúc chúng tôi nâng cấp máy chủ đặt chỗ."),
    ], "Câu cửa miệng lịch sự kinh điển trong chăm sóc khách hàng."),
    ("branch out", "branch", ["out"], False, "B2", "Work & Business", [
        ("mở rộng sang lĩnh vực kinh doanh hoặc sản phẩm mới", "The bakery branched out into specialty coffee last year.", "Tiệm bánh đã mở rộng sang mảng cà phê đặc sản năm ngoái."),
    ], "Đi với 'into + lĩnh vực'."),
    ("brush up on", "brush", ["up", "on"], False, "B2", "Study & Work", [
        ("ôn tập nhanh để lấy lại phong độ kiến thức/kỹ năng cũ", "I need to brush up on my business English before the trip.", "Tôi cần ôn nhanh lại tiếng Anh thương mại trước chuyến công tác."),
    ], "Cụm 3 từ cực kỳ gần gũi với người học ngoại ngữ."),
    ("bump into", "bump", ["into"], False, "B1", "Daily Life", [
        ("tình cờ đụng mặt, vô tình gặp ai đó (= run into)", "Guess who I bumped into at the airport lounge today!", "Đoán xem hôm nay tôi tình cờ gặp ai ở phòng chờ sân bay này!"),
    ], "Khẩu ngữ rất tự nhiên."),
    ("check out of", "check", ["out", "of"], False, "A2", "Travel", [
        ("làm thủ tục trả phòng khách sạn", "We checked out of the hotel at 10 a.m. and headed to the station.", "Chúng tôi trả phòng khách sạn lúc 10 giờ sáng rồi ra ga."),
    ], "Không tách rời."),
    ("come forward", "come", ["forward"], False, "B2", "News & Work", [
        ("chủ động đứng ra cung cấp thông tin hoặc nhận trách nhiệm", "Several volunteers came forward to help organize the charity run.", "Nhiều tình nguyện viên đã đứng ra giúp tổ chức giải chạy từ thiện."),
    ], "Không tách rời."),
    ("come off", "come", ["off"], False, "B2", "Daily Life & Communication", [
        ("bong ra, tuột ra (nút áo, nhãn dán); thành công (kế hoạch); tạo cảm giác (come off as)", "The label came off the package during shipping.", "Nhãn dán bị bong khỏi kiện hàng trong quá trình vận chuyển."),
    ], "Khẩu ngữ Mỹ hay dùng 'come off as' (= come across as)."),
    ("come round", "come", ["round"], False, "B2", "Communication", [
        ("đổi ý đồng thuận sau một lúc cân nhắc; ghé thăm; tỉnh lại", "Give him a few days—he'll come round to the idea.", "Cho anh ấy vài ngày—anh ấy sẽ đồng ý với ý tưởng đó thôi."),
    ], "Ở Mỹ hay viết 'come around'."),
    ("come around", "come", ["around"], False, "B2", "Communication", [
        ("dần đổi ý đồng thuận; ghé thăm; lặp lại theo chu kỳ", "Every time tax season comes around, accountants get swamped.", "Mỗi khi mùa quyết toán thuế đến, kế toán lại ngập đầu việc."),
    ], "Biến thể phổ biến ở tiếng Anh Mỹ."),
    ("cut in", "cut", ["in"], False, "B2", "Communication & Daily", [
        ("ngắt lời khi người khác đang nói; chen ngang hàng/làn xe", "Sorry to cut in, but we only have five minutes left.", "Xin lỗi vì ngắt lời nhưng chúng ta chỉ còn năm phút thôi."),
    ], "Không tách rời."),
    ("die down", "die", ["down"], False, "B2", "Daily Life & News", [
        ("dần lắng xuống, dịu đi (cơn bão, tiếng ồn, cơn sốt tin tức)", "Wait until the rush-hour traffic dies down before heading out.", "Chờ giờ cao điểm bớt đông rồi hãy ra đường."),
    ], "Không tách rời."),
    ("dig into", "dig", ["into"], False, "B2", "Daily Life & Work", [
        ("đào sâu nghiên cứu (dữ liệu); bắt đầu ăn ngon lành", "Let's dig into the survey results to see what users want.", "Hãy đào sâu kết quả khảo sát để xem người dùng muốn gì."),
    ], "Rất hay dùng trong podcast & bài phân tích."),
    ("doze off", "doze", ["off"], False, "B2", "Daily Life", [
        ("ngủ gật, thiu thiu ngủ lúc nào không hay", "I almost dozed off during the two-hour lecture.", "Tôi suýt ngủ gật trong bài giảng kéo dài hai tiếng."),
    ], "Không tách rời."),
    ("drag on", "drag", ["on"], False, "B2", "Work & Daily", [
        ("kéo dài lê thê gây mệt mỏi (cuộc họp, vụ kiện)", "The negotiation dragged on for nearly six months.", "Cuộc đàm phán kéo dài lê thê gần sáu tháng."),
    ], "Mang sắc thái tiêu cực về thời gian."),
    ("dress down", "dress", ["down"], False, "B2", "Work & Fashion", [
        ("ăn mặc thoải mái, giản dị hơn thường ngày (ví dụ Casual Friday)", "Employees are allowed to dress down on Fridays.", "Nhân viên được phép mặc đồ thoải mái vào các ngày thứ Sáu."),
    ], "Trái nghĩa với 'dress up'."),
    ("drive (sth) up", "drive", ["up"], True, "B2", "Work & Finance", [
        ("đẩy tăng vọt lên (giá cả, chi phí, nhu cầu)", "High demand has driven up housing prices in the city center.", "Nhu cầu cao đã đẩy giá nhà khu vực trung tâm tăng vọt."),
    ], "Rất phổ biến trong tin tức kinh tế."),
    ("ease up", "ease", ["up"], False, "B2", "Daily Life", [
        ("dịu bớt lại (mưa, áp lực, giao thông); nhẹ tay hơn", "Hopefully the rain will ease up before our outdoor tour.", "Hy vọng cơn mưa sẽ ngớt trước chuyến tham quan ngoài trời."),
    ], "Không tách rời."),
    ("embark on", "embark", ["on"], False, "C1", "Work & Career", [
        ("bắt đầu dấn thân vào một hành trình hoặc dự án lớn mới", "She embarked on a new career in data science at age 35.", "Cô ấy bắt đầu hành trình sự nghiệp mới trong ngành khoa học dữ liệu ở tuổi 35."),
    ], "Từ vựng trang trọng hay gặp ở C1 & bài đọc TOEIC."),
    ("fend for", "fend", ["for"], False, "C1", "Daily Life", [
        ("tự xoay xở lo cho bản thân mà không nhờ ai (fend for oneself)", "Living abroad taught me how to fend for myself.", "Sống ở nước ngoài dạy tôi cách tự xoay xở lo cho bản thân."),
    ], "Luôn đi với đại từ phản thân (myself, yourself, themselves...)."),
    ("freak out", "freak", ["out"], False, "B2", "Communication", [
        ("hoảng loạn, mất bình tĩnh; cực kỳ phấn khích (khẩu ngữ)", "Don't freak out—we still have a backup copy of your slides.", "Đừng hoảng—chúng tôi vẫn còn bản sao lưu slide của bạn."),
    ], "Khẩu ngữ cực kỳ phổ biến trong phim và video Mỹ."),
    ("gear up", "gear", ["up"], False, "B2", "Work & Events", [
        ("chuẩn bị sẵn sàng tinh thần và nguồn lực cho sự kiện lớn", "Retailers are gearing up for the busy holiday shopping season.", "Các nhà bán lẻ đang chuẩn bị sẵn sàng cho mùa mua sắm lễ hội nhộn nhịp."),
    ], "Đi với 'for + sự kiện'."),
    ("gloss over", "gloss", ["over"], False, "C1", "Communication", [
        ("lướt qua cho xong, né tránh không nói kỹ điểm bất lợi", "The report glossed over the delays in the supply chain.", "Bản báo cáo đã lướt qua những sự chậm trễ trong chuỗi cung ứng."),
    ], "Không tách rời."),
    ("go about", "go", ["about"], False, "B2", "Work & Communication", [
        ("bắt tay tiến hành, xoay xở cách làm việc gì đó", "How should we go about collecting feedback from remote users?", "Chúng ta nên tiến hành thu thập phản hồi từ người dùng từ xa thế nào?"),
    ], "Hay xuất hiện trong câu hỏi 'How do I go about + V-ing?'."),
    ("go back on", "go", ["back", "on"], False, "B2", "Communication & Business", [
        ("nuốt lời, thất hứa, không giữ đúng cam kết", "A trustworthy partner never goes back on their word.", "Một đối tác đáng tin cậy không bao giờ nuốt lời."),
    ], "Thường đi với 'one's word / a promise / an agreement'."),
    ("go in for", "go", ["in", "for"], False, "B2", "Daily Life", [
        ("thích thú tham gia (cuộc thi, sở thích)", "I don't really go in for extreme sports.", "Tôi không thực sự thích các môn thể thao mạo hiểm."),
    ], "Phổ biến ở Anh-Anh."),
    ("grow out of", "grow", ["out", "of"], False, "B2", "Daily Life", [
        ("lớn lên không còn mặc vừa (quần áo) hoặc bỏ thói quen cũ; phát triển từ", "Kids grow out of their shoes so quickly!", "Trẻ con lớn nhanh đến mức chẳng mấy chốc đã chật giày!"),
    ], "Không tách rời."),
    ("hang around", "hang", ["around"], False, "B1", "Daily Life", [
        ("lảng vảng, nán lại chờ quanh quẩn ở đâu đó", "Feel free to hang around after the talk to network.", "Cứ thoải mái nán lại sau bài nói để giao lưu kết nối nhé."),
    ], "Khẩu ngữ rất tự nhiên."),
    ("hit on", "hit", ["on"], False, "B2", "Communication", [
        ("chợt nghĩ ra một ý tưởng tuyệt vời; tán tỉnh ai (khẩu ngữ)", "While brainstorming, we hit on a much simpler pricing model.", "Khi họp ý tưởng, chúng tôi chợt nghĩ ra mô hình giá đơn giản hơn nhiều."),
    ], "Nghĩa 'nảy ra ý tưởng' thường gặp trong văn viết & kinh doanh."),
    ("hold onto", "hold", ["onto"], False, "B1", "Daily Life & Shopping", [
        ("giữ kỹ lại không vứt đi; nắm chặt lấy", "Hold onto your receipt in case you want to exchange the item.", "Hãy giữ kỹ hóa đơn phòng trường hợp bạn muốn đổi món hàng."),
    ], "Rất hay gặp trong lời nhắc mua sắm!"),
    ("jump in", "jump", ["in"], False, "B1", "Communication", [
        ("nhảy vào tham gia ngay hoặc chen vào góp ý", "Feel free to jump in at any point if you have questions.", "Cứ thoải mái đặt câu hỏi chen ngang bất cứ lúc nào nhé."),
    ], "Cực kỳ phổ biến trong các cuộc họp trực tuyến."),
    ("jump at", "jump", ["at"], False, "B2", "Work & Career", [
        ("chớp lấy ngay cơ hội một cách hào hứng", "She jumped at the chance to lead the Tokyo branch.", "Cô ấy chớp lấy ngay cơ hội dẫn dắt chi nhánh Tokyo."),
    ], "Thường đi với 'the chance / the opportunity / the offer'."),
    ("keep up", "keep", ["up"], True, "B1", "Daily Life", [
        ("giữ vững tốc độ hoặc duy trì chất lượng tốt", "You're walking too fast—I can't keep up!", "Bạn đi nhanh quá—tôi không theo kịp!"),
    ], "Dạng ngắn của 'keep up with'."),
    ("lay out", "lay", ["out"], True, "B2", "Work & Business", [
        ("trình bày rõ ràng có hệ thống (kế hoạch, điều khoản); bày biện ra", "The memo clearly lays out the new remote work guidelines.", "Bản ghi nhớ trình bày rõ ràng các quy định làm việc từ xa mới."),
    ], "Danh từ: 'layout' (bố cục)."),
    ("lean on", "lean", ["on"], False, "B2", "Communication", [
        ("dựa vào sự hỗ trợ, chỗ dựa tinh thần hoặc chuyên môn của ai", "It's okay to lean on your teammates during peak weeks.", "Việc nhờ cậy đồng đội trong những tuần cao điểm là hoàn toàn bình thường."),
    ], "Không tách rời."),
    ("let go of", "let", ["go", "of"], False, "B1", "Daily Life & Work", [
        ("buông bỏ (nỗi lo, thói quen cũ); buông tay ra", "Learning to let go of perfectionism boosted my productivity.", "Học cách buông bỏ chủ nghĩa hoàn hảo đã giúp năng suất của tôi tăng vọt."),
    ], "Rất phổ biến trong TED Talks & phát triển bản thân."),
    ("look ahead", "look", ["ahead"], False, "B1", "Work & Business", [
        ("hướng tới tương lai, lên tầm nhìn cho chặng đường sắp tới", "Looking ahead to next year, we expect 25% growth.", "Hướng tới năm tới, chúng tôi kỳ vọng mức tăng trưởng 25%."),
    ], "Hay dùng trong báo cáo tổng kết năm."),
    ("look around", "look", ["around"], False, "A2", "Shopping & Travel", [
        ("đi dạo quanh ngắm nghía (cửa hàng, địa điểm) chưa mua ngay", "I'm just looking around, thank you!", "Tôi chỉ đang xem qua thôi, cảm ơn bạn!"),
    ], "Câu nói kinh điển khi nhân viên cửa hàng hỏi 'Can I help you?'!"),
    ("map (sth) out", "map", ["out"], True, "B2", "Work & Planning", [
        ("vạch ra lộ trình, kế hoạch chi tiết từng bước", "Let's map out our marketing roadmap for Q2.", "Hãy vạch ra lộ trình marketing cho quý 2."),
    ], "Tách rời với đại từ: map it out."),
    ("meet up", "meet", ["up"], False, "A2", "Daily Life", [
        ("gặp mặt hẹn hò hoặc hội ngộ bạn bè", "Let's meet up near the bookstore at 6 p.m.", "6 giờ tối gặp nhau gần hiệu sách nhé."),
    ], "Rất phổ biến trong giao tiếp thân mật."),
    ("mess (sth) up", "mess", ["up"], True, "B1", "Daily Life & Work", [
        ("làm hỏng bét, phạm sai lầm tai hại; làm bừa bộn", "I messed up the date on the invitation email.", "Tôi đã ghi nhầm ngày trên email mời mất rồi."),
    ], "Khẩu ngữ rất hay gặp trong phim và podcast."),
    ("own up", "own", ["up"], False, "B2", "Communication", [
        ("thẳng thắn thừa nhận lỗi sai của bản thân", "It takes maturity to own up to a mistake at work.", "Cần sự trưởng thành để thẳng thắn nhận lỗi trong công việc."),
    ], "Đi với 'to + lỗi sai'."),
    ("pan out", "pan", ["out"], False, "C1", "Work & Business", [
        ("diễn tiến, mang lại kết quả như mong đợi (thường dùng khi đánh giá kết quả)", "Let's see how the new pricing strategy pans out over the next quarter.", "Hãy xem chiến lược giá mới mang lại kết quả thế nào trong quý tới."),
    ], "Rất hay dùng trong bài phân tích kinh doanh Mỹ."),
    ("pay back", "pay", ["back"], True, "A2", "Shopping & Money", [
        ("trả lại tiền đã vay", "Thanks for covering lunch—I'll pay you back tomorrow.", "Cảm ơn bạn trả tiền bữa trưa—mai tôi gửi lại nhé."),
    ], "Tách rời với đại từ."),
    ("pitch in", "pitch", ["in"], False, "B2", "Work & Community", [
        ("xắn tay vào chung sức phụ giúp một việc tập thể", "When everyone pitches in, the setup takes half the time.", "Khi mọi người cùng chung tay, khâu chuẩn bị chỉ tốn một nửa thời gian."),
    ], "Khác nhẹ với 'chip in' (thường là góp tiền), 'pitch in' thiên về góp sức."),
    ("pop in", "pop", ["in"], False, "B1", "Daily Life", [
        ("ghé nhanh vào một lát (tiếng Anh Anh)", "I'll pop in to the pharmacy on my way back.", "Tôi sẽ ghé nhanh qua hiệu thuốc trên đường về."),
    ], "Rất hay gặp trên kênh BBC Learning English & English with Lucy."),
    ("pop up", "pop", ["up"], False, "B1", "Tech & Daily", [
        ("bất ngờ xuất hiện (cửa sổ thông báo, cửa hàng thời vụ, vấn đề mới)", "A pop-up store opened in the mall for just two weeks.", "Một cửa hàng tạm thời vừa mở trong trung tâm thương mại chỉ trong hai tuần."),
    ], "Cực kỳ phổ biến trong cả công nghệ và bán lẻ."),
    ("pull together", "pull", ["together"], False, "B2", "Work & Teamwork", [
        ("đoàn kết hợp sức vượt qua thử thách; chấn chỉnh lại tinh thần (pull oneself together)", "The whole department pulled together to meet the launch deadline.", "Cả phòng ban đã đồng lòng hợp sức để kịp hạn ra mắt."),
    ], "Cụm hay về tinh thần đồng đội."),
    ("push back", "push", ["back"], True, "B2", "Work & Business", [
        ("lùi lịch muộn hơn; phản biện lại một yêu cầu bất hợp lý", "Can we push the deadline back by two days?", "Chúng ta có thể lùi hạn chót lại hai ngày được không?"),
    ], "Danh từ: 'pushback' (sự phản đối/phản biện)."),
    ("put across", "put", ["across"], True, "B2", "Communication", [
        ("truyền đạt ý tưởng rõ ràng, thuyết phục (= get across)", "She put her ideas across clearly during the Q&A.", "Cô ấy truyền đạt ý tưởng rất rõ ràng trong phần hỏi đáp."),
    ], "Phổ biến trong tiếng Anh Anh."),
    ("put on", "put", ["on"], True, "A1", "Daily Life", [
        ("mặc đồ vào; bật nhạc; tổ chức sự kiện", "Let's put on some relaxing jazz while we work.", "Bật chút nhạc jazz thư giãn trong lúc làm việc nhé."),
    ], "Tách rời với đại từ."),
    ("reach for", "reach", ["for"], False, "B1", "Daily Life", [
        ("với tay lấy thứ gì đó; vươn tới mục tiêu cao", "I reached for my phone the moment I woke up.", "Tôi với tay lấy điện thoại ngay khi vừa tỉnh dậy."),
    ], "Không tách rời."),
    ("rely upon", "rely", ["upon"], False, "B2", "Formal & TOEIC", [
        ("phụ thuộc, tin cậy vào (= rely on, sắc thái trang trọng hơn)", "Global supply chains rely upon predictable shipping lanes.", "Chuỗi cung ứng toàn cầu phụ thuộc vào các tuyến vận tải ổn định."),
    ], "Biến thể trang trọng của 'rely on'."),
    ("round up", "round", ["up"], True, "B2", "Work & Math", [
        ("làm tròn số lên; tập hợp mọi người/dữ liệu lại một chỗ", "The cashier asked if I wanted to round up my total for charity.", "Thu ngân hỏi tôi có muốn làm tròn hóa đơn lên để làm từ thiện không."),
    ], "Trái nghĩa toán học: 'round down'."),
    ("run away", "run", ["away"], False, "A2", "Daily Life", [
        ("chạy trốn; né tránh vấn đề thực tế", "You can't run away from difficult conversations forever.", "Bạn không thể trốn tránh những cuộc trò chuyện khó khăn mãi được."),
    ], "Không tách rời."),
    ("see through", "see", ["through"], True, "B2", "Communication & Work", [
        ("nhìn thấu bản chất/lời nói dối; kiên trì làm cho tới khi xong hẳn (see sth through)", "We started this redesign, so let's see it through to completion.", "Chúng ta đã bắt đầu thiết kế lại rồi, hãy làm tới khi hoàn tất."),
    ], "Lưu ý tách rời khi mang nghĩa 'làm tới cùng': see it through."),
    ("settle up", "settle", ["up"], False, "B2", "Shopping & Money", [
        ("thanh toán sòng phẳng hết hóa đơn hoặc tiền nợ chung", "Let's settle up the restaurant bill before we leave.", "Hãy thanh toán sòng phẳng hóa đơn nhà hàng trước khi về."),
    ], "Rất hay dùng sau khi đi ăn hoặc đi du lịch chung."),
    ("shake up", "shake", ["up"], True, "C1", "Work & Business", [
        ("cải tổ mạnh mẽ, tạo cú hích thay đổi lớn", "The startup shook up the traditional banking industry.", "Công ty khởi nghiệp đã tạo cú hích lớn làm thay đổi ngành ngân hàng truyền thống."),
    ], "Danh từ: 'a shake-up' (cuộc cải tổ mạnh)."),
    ("show off", "show", ["off"], True, "B1", "Communication", [
        ("phô diễn, khoe tài hoặc khoe món đồ đẹp", "The showroom is designed to show off our flagship models.", "Phòng trưng bày được thiết kế để phô diễn các mẫu sản phẩm chủ lực."),
    ], "Nghĩa tích cực khi nói về sản phẩm/thiết kế."),
    ("sit back", "sit", ["back"], False, "B1", "Daily Life", [
        ("ngồi tựa lưng thư giãn; khoanh tay đứng nhìn không hành động", "Sit back, relax, and enjoy the flight.", "Hãy ngả lưng, thư giãn và tận hưởng chuyến bay."),
    ], "Câu chào quen thuộc trên máy bay & đầu video YouTube."),
    ("size (sth/sb) up", "size", ["up"], True, "C1", "Business & Daily", [
        ("đánh giá nhanh quy mô, năng lực hoặc đối thủ trước khi hành động", "Before pitching, take a moment to size up the audience.", "Trước khi thuyết trình, hãy dành chút thời gian quan sát đánh giá khán giả."),
    ], "Tách rời với đại từ."),
    ("sleep in", "sleep", ["in"], False, "A2", "Daily Life", [
        ("ngủ nướng muộn hơn giờ thường ngày (ví dụ cuối tuần)", "I love sleeping in on Saturday mornings.", "Tôi rất thích ngủ nướng vào sáng thứ Bảy."),
    ], "Không tách rời."),
    ("spell (sth) out", "spell", ["out"], True, "B2", "Communication", [
        ("giải thích cặn kẽ từng chi tiết rõ như ban ngày", "The contract spells out all refund conditions in plain language.", "Hợp đồng nêu rõ từng điều kiện hoàn tiền bằng ngôn ngữ dễ hiểu."),
    ], "Tách rời với đại từ: spell it out."),
    ("spread out", "spread", ["out"], True, "B1", "Daily Life & Work", [
        ("trải rộng ra; giãn thời gian thanh toán hoặc lịch học ra nhiều đợt", "You can spread out the payments over twelve interest-free months.", "Bạn có thể chia nhỏ khoản thanh toán trong mười hai tháng không lãi suất."),
    ], "Rất phổ biến trong mua sắm trả góp."),
    ("stamp out", "stamp", ["out"], True, "C1", "Formal & News", [
        ("dẹp bỏ tận gốc, chấm dứt hoàn toàn vấn nạn", "New filters help stamp out spam and fake reviews.", "Bộ lọc mới giúp dẹp bỏ tận gốc thư rác và đánh giá giả."),
    ], "Tách rời với đại từ."),
    ("stand up for", "stand", ["up", "for"], False, "B2", "Communication", [
        ("đứng ra bảo vệ quyền lợi, lẽ phải hoặc ai đó", "Good leaders always stand up for their team members.", "Người lãnh đạo tốt luôn đứng ra bảo vệ thành viên nhóm mình."),
    ], "Cụm 3 từ không tách rời."),
    ("stay away from", "stay", ["away", "from"], False, "A2", "Daily Life", [
        ("tránh xa thứ gì hoặc ai đó không tốt", "Stay away from impulse purchases when shopping online.", "Hãy tránh xa việc mua sắm bốc đồng khi đi shopping online."),
    ], "Không tách rời."),
    ("stick around", "stick", ["around"], False, "B1", "Daily Life", [
        ("nán lại, ở lại thêm một lát", "Stick around until the end of the video for a bonus tip!", "Hãy ở lại đến cuối video để nhận mẹo thưởng nhé!"),
    ], "Câu cửa miệng siêu quen trên YouTube!"),
    ("stick out", "stick", ["out"], False, "B2", "Daily Life", [
        ("nhô ra; dễ nhận thấy rõ rệt (nổi bật)", "One phrase in the interview really stuck out to me.", "Có một cụm từ trong buổi phỏng vấn thực sự gây ấn tượng mạnh với tôi."),
    ], "Gần nghĩa với 'stand out'."),
    ("take away", "take", ["away"], True, "A2", "Daily Life & Work", [
        ("mang đi (đồ ăn); lấy đi; rút ra bài học cốt lõi (takeaway)", "What is the main lesson you took away from this workshop?", "Bài học chính bạn rút ra từ buổi hội thảo này là gì?"),
    ], "Danh từ: 'key takeaway' (điểm cốt lõi rút ra)."),
    ("take on board", "take", ["on", "board"], True, "C1", "Work & Business", [
        ("tiếp thu, ghi nhận ý kiến đóng góp để áp dụng", "Thank you for the feedback—we'll definitely take it on board.", "Cảm ơn góp ý của bạn—chúng tôi chắc chắn sẽ tiếp thu."),
    ], "Cực kỳ phổ biến trong tiếng Anh công sở Anh-Anh."),
    ("tap into", "tap", ["into"], False, "C1", "Work & Business", [
        ("khai thác tận dụng nguồn lực, thị trường hoặc tiềm năng sẵn có", "Video lessons help you tap into authentic native pronunciation.", "Bài học qua video giúp bạn tiếp cận phát âm bản xứ chân thực."),
    ], "Rất hay dùng trong kinh doanh & phát triển bản thân."),
    ("team up", "team", ["up"], False, "B1", "Work & Business", [
        ("hợp tác, bắt tay lập đội cùng làm việc gì", "The two brands teamed up to release a limited-edition sneaker.", "Hai thương hiệu đã bắt tay ra mắt mẫu giày phiên bản giới hạn."),
    ], "Đi với 'with + đối tác'."),
    ("throw (sth) out", "throw", ["out"], True, "B1", "Daily Life", [
        ("vứt bỏ đi (= throw away); đưa ra một gợi ý nhanh trong buổi họp", "I'm just throwing out an idea—what if we host it online?", "Tôi chỉ gợi ý nhanh thôi—hay là mình tổ chức trực tuyến nhé?"),
    ], "Tách rời với đại từ."),
    ("tide (sb) over", "tide", ["over"], True, "C1", "Shopping & Money", [
        ("giúp ai cầm cự vượt qua giai đoạn thiếu tiền/hàng tạm thời", "Could you lend me $50 just to tide me over until payday?", "Bạn cho tôi mượn 50 đô cầm cự đến ngày nhận lương được không?"),
    ], "Luôn tách rời với tân ngữ chỉ người ở giữa."),
    ("top (sth) up", "top", ["up"], True, "B1", "Shopping & Daily", [
        ("nạp thêm tiền (điện thoại, thẻ tàu); rót đầy thêm đồ uống", "Don't forget to top up your metro card before boarding.", "Đừng quên nạp thêm tiền vào thẻ tàu điện trước khi lên tàu."),
    ], "Siêu phổ biến trong tiếng Anh Anh và thanh toán ví điện tử."),
    ("tune in", "tune", ["in"], False, "B1", "Media & YouTube", [
        ("bật theo dõi chương trình phát sóng, podcast hoặc livestream", "Thanks for tuning in to today's English podcast!", "Cảm ơn bạn đã lắng nghe số podcast tiếng Anh hôm nay!"),
    ], "Câu mở đầu & kết thúc quen thuộc của hàng trăm video YouTube."),
    ("turn to", "turn", ["to"], False, "B1", "Communication & Work", [
        ("tìm đến ai/nguồn nào để xin giúp đỡ hoặc lời khuyên; mở sang trang sách", "More learners are turning to authentic videos to improve listening.", "Ngày càng nhiều người học tìm đến video thực tế để cải thiện kỹ năng nghe."),
    ], "Không tách rời."),
    ("walk through", "walk", ["through"], True, "B2", "Work & Tech", [
        ("hướng dẫn từng bước chi tiết cho ai hiểu quy trình", "Let me walk you through how the new dashboard works.", "Để tôi hướng dẫn bạn từng bước cách bảng điều khiển mới hoạt động."),
    ], "Tách rời với tân ngữ chỉ người: walk you through sth."),
    ("water (sth) down", "water", ["down"], True, "C1", "Communication & Business", [
        ("pha loãng; làm giảm bớt độ mạnh/tính quyết liệt của đề xuất", "The committee watered down the original safety proposal.", "Ủy ban đã làm giảm bớt tính nghiêm ngặt của đề xuất an toàn ban đầu."),
    ], "Tách rời với đại từ."),
    ("wear off", "wear", ["off"], False, "B2", "Daily Life", [
        ("dần hết tác dụng (thuốc, cà phê) hoặc phai nhạt cảm giác phấn khích", "Once the novelty wears off, real habits keep you going.", "Khi cảm giác mới mẻ qua đi, thói quen thực thụ sẽ giúp bạn đi tiếp."),
    ], "Không tách rời."),
    ("weigh up", "weigh", ["up"], True, "B2", "Work & Decision", [
        ("cân nhắc thiệt hơn giữa các lựa chọn trước khi quyết định", "Always weigh up the pros and cons before changing jobs.", "Hãy luôn cân nhắc ưu nhược điểm trước khi chuyển việc."),
    ], "Ở Anh-Mỹ hay nói ngắn gọn là 'weigh the pros and cons'."),
    ("win (sb) over", "win", ["over"], True, "B2", "Communication & Business", [
        ("chinh phục, thuyết phục thành công ai đó đứng về phía mình", "Her clear data and calm tone won the skeptical investors over.", "Dữ liệu rõ ràng và phong thái điềm tĩnh của cô ấy đã chinh phục các nhà đầu tư hoài nghi."),
    ], "Tách rời với tân ngữ chỉ người ở giữa."),
    ("work around", "work", ["around"], False, "B2", "Work & Tech", [
        ("tìm cách xoay xở lách qua một hạn chế hoặc rào cản", "We found a clever way to work around the software limitation.", "Chúng tôi tìm ra cách khéo léo để khắc phục giới hạn phần mềm."),
    ], "Danh từ: 'workaround' (giải pháp tạm thời)."),
]

# Compact tuple format for Idioms & High-Frequency Collocations:
# (phrase, kind, baseVerb, cefr, category, [(meaningVi, exEn, exVi), ...], note)
IDIOMS_AND_COLLOCATIONS: List[Tuple[str, str, str, str, str, List[Tuple[str, str, str]], str]] = [
    # --- SHOPPING, MONEY & EVERYDAY IDIOMS ---
    ("make a splash", "idiom", "make", "B2", "Shopping & Communication", [
        ("gây tiếng vang lớn, thu hút nhiều sự chú ý khi ra mắt", "Their eco-friendly sneaker line really made a splash at the expo.", "Dòng giày thân thiện môi trường của họ thực sự gây tiếng vang lớn tại triển lãm."),
    ], "Cụm thành ngữ rất hay dùng cạnh từ 'splash' và 'splash out'."),
    ("break the bank", "idiom", "break", "B2", "Shopping & Money", [
        ("tốn quá nhiều tiền, cháy túi (thường dùng phủ định: without breaking the bank)", "You can eat great local food here without breaking the bank.", "Bạn có thể ăn đồ địa phương tuyệt ngon ở đây mà không lo cháy túi."),
    ], "Cực kỳ phổ biến trong video mua sắm, du lịch và review sản phẩm."),
    ("cost an arm and a leg", "idiom", "cost", "B2", "Shopping & Money", [
        ("đắt cắt cổ, đắt khủng khiếp", "Renting an apartment downtown costs an arm and a leg these days.", "Thuê căn hộ trung tâm thành phố dạo này đắt cắt cổ."),
    ], "Thành ngữ miêu tả giá cả đắt đỏ phổ biến bậc nhất."),
    ("on a budget", "collocation", "", "B1", "Shopping & Money", [
        ("với ngân sách hạn hẹp, cần chi tiêu tiết kiệm", "Here are five tips for traveling across Japan on a budget.", "Đây là năm mẹo du lịch khắp Nhật Bản với ngân sách tiết kiệm."),
    ], "Thường đi kèm động từ 'be on a tight budget' hoặc 'travel on a budget'."),
    ("worth every penny", "idiom", "", "B1", "Shopping & Money", [
        ("đáng đồng tiền bát gạo, hoàn toàn xứng đáng với số tiền bỏ ra", "The noise-canceling headphones were pricey, but they're worth every penny.", "Chiếc tai nghe chống ồn hơi đắt nhưng thực sự đáng đồng tiền bát gạo."),
    ], "Rất hay xuất hiện trong review sản phẩm & hội thoại mua sắm."),
    ("a rip-off", "idiom", "", "B2", "Shopping & Money", [
        ("món hàng quá đắt so với chất lượng, bị chặt chém", "Twelve dollars for a bottle of water at the airport is a total rip-off.", "12 đô cho một chai nước ở sân bay đúng là chặt chém quá đáng."),
    ], "Danh từ tương ứng của cụm động từ 'rip sb off'."),
    ("window shopping", "collocation", "", "A2", "Shopping & Money", [
        ("đi dạo ngắm hàng hóa cho vui chứ không định mua", "We spent Saturday afternoon window shopping in the mall.", "Chúng tôi dành chiều thứ Bảy đi dạo ngắm đồ ở trung tâm thương mại."),
    ], "Thường đi với 'go window shopping'."),
    ("bargain hunting", "collocation", "", "B2", "Shopping & Money", [
        ("săn hàng giảm giá, săn món hời", "She loves bargain hunting at outlet stores on weekends.", "Cô ấy rất thích săn hàng hời ở các cửa hàng outlet vào cuối tuần."),
    ], "Từ đồng nghĩa gần: 'hunt for a bargain'."),
    ("get a bargain", "collocation", "get", "B1", "Shopping & Money", [
        ("mua được món hời với giá cực tốt", "I got a real bargain on this leather jacket during the clearance sale.", "Tôi mua được món hời lớn với chiếc áo da này trong đợt xả kho."),
    ], "Cũng hay nói 'pick up a bargain' / 'find a bargain'."),
    ("pay through the nose", "idiom", "pay", "C1", "Shopping & Money", [
        ("phải trả giá cắt cổ cho thứ gì đó", "Last-minute travelers often pay through the nose for hotel rooms.", "Người đi sát ngày thường phải trả giá cắt cổ cho phòng khách sạn."),
    ], "Thành ngữ giàu hình ảnh, tương đương 'pay way too much'."),
    ("make ends meet", "idiom", "make", "B2", "Shopping & Money", [
        ("kiếm đủ tiền trang trải chi phí sinh hoạt cơ bản", "With rising inflation, many families struggle to make ends meet.", "Với lạm phát tăng cao, nhiều gia đình chật vật để đủ trang trải cuộc sống."),
    ], "Rất hay gặp trong bài nghe tin tức và IELTS/TOEIC."),
    ("save for a rainy day", "idiom", "save", "B2", "Shopping & Money", [
        ("tích góp tiền phòng khi khó khăn, lúc bất trắc", "My parents always taught me to save a little for a rainy day.", "Bố mẹ luôn dạy tôi để dành một ít phòng lúc khó khăn."),
    ], "Thành ngữ tài chính cá nhân kinh điển."),
    ("in the red", "idiom", "", "C1", "Work & Finance", [
        ("đang thua lỗ, nợ nần, tài khoản âm tiền", "After two tough quarters, the airline is finally out of the red.", "Sau hai quý khó khăn, hãng hàng không cuối cùng đã thoát lỗ."),
    ], "Trái nghĩa với 'in the black' (làm ăn có lãi)."),
    ("in the black", "idiom", "", "C1", "Work & Finance", [
        ("làm ăn có lãi, tài chính dương", "Thanks to cost-cutting, the division is back in the black.", "Nhờ cắt giảm chi phí, bộ phận đã quay lại có lãi."),
    ], "Trái nghĩa với 'in the red'."),
    ("bang for your buck", "idiom", "", "B2", "Shopping & Money", [
        ("giá trị nhận được tương xứng (hoặc vượt trội) so với số tiền bỏ ra", "This mid-range laptop gives you the most bang for your buck.", "Chiếc laptop tầm trung này mang lại hiệu năng trên giá thành tốt nhất."),
    ], "Cực kỳ phổ biến trong các video review công nghệ & mua sắm Mỹ."),
    ("money talks", "idiom", "", "B2", "Shopping & Money", [
        ("có tiền là có sức ảnh hưởng / quyết định nhanh", "In competitive real estate markets, cash buyers prove that money talks.", "Trong thị trường bất động sản cạnh tranh, người mua trả tiền mặt cho thấy sức mạnh của tiền."),
    ], "Thành ngữ ngắn gọn, dễ nhớ."),
    ("foot the bill", "idiom", "foot", "C1", "Shopping & Money", [
        ("đứng ra thanh toán toàn bộ hóa đơn (thường là khoản lớn)", "The company will foot the bill for all conference travel expenses.", "Công ty sẽ chi trả toàn bộ chi phí đi lại dự hội nghị."),
    ], "Rất hay gặp trong ngữ cảnh công tác & tài chính."),
    ("tighten one's belt", "idiom", "tighten", "B2", "Shopping & Money", [
        ("thắt lưng buộc bụng, cắt giảm chi tiêu trong giai đoạn khó khăn", "Consumers are tightening their belts due to higher grocery prices.", "Người tiêu dùng đang thắt chặt chi tiêu do giá thực phẩm tăng."),
    ], "Thành ngữ kinh tế phổ biến trong tin tức."),
    ("splurge on", "collocation", "splurge", "B2", "Shopping & Money", [
        ("vung tiền tự thưởng một món đồ xa xỉ (= splash out on)", "We rarely eat fancy food, so we decided to splurge on sushi.", "Hiếm khi ăn sang nên chúng tôi quyết định chi mạnh ăn sushi."),
    ], "Rất phổ biến ở tiếng Anh Mỹ, đồng nghĩa trực tiếp với 'splash out on'."),
    ("impulse buy", "collocation", "", "B2", "Shopping & Money", [
        ("món đồ mua theo cảm hứng bốc đồng chưa suy nghĩ kỹ", "Wait 24 hours before checking out to avoid an impulse buy.", "Hãy chờ 24 giờ trước khi thanh toán để tránh mua sắm bốc đồng."),
    ], "Cũng hay dùng 'impulse purchase'."),
    ("on sale", "collocation", "", "A1", "Shopping & Money", [
        ("đang được giảm giá khuyến mãi (Mỹ); đang được bày bán (Anh)", "All summer footwear is on sale for 30% off this weekend.", "Toàn bộ giày dép mùa hè đang giảm giá 30% cuối tuần này."),
    ], "Phân biệt với 'for sale' (được rao bán)."),
    ("out of pocket", "idiom", "", "B2", "Work & Finance", [
        ("phải tự bỏ tiền túi ra trả; tạm thời vắng mặt không liên lạc được (Mỹ)", "Employees won't pay out of pocket for approved client meals.", "Nhân viên sẽ không phải tự bỏ tiền túi cho các bữa ăn tiếp khách đã duyệt."),
    ], "Rất hay gặp trong chính sách hoàn ứng công tác."),

    # --- EVERYDAY COMMUNICATION & SPEAKING IDIOMS ---
    ("at the end of the day", "idiom", "", "B1", "Communication", [
        ("suy cho cùng, điều quan trọng nhất xét đến cùng là", "At the end of the day, customer satisfaction drives repeat business.", "Suy cho cùng, sự hài lòng của khách hàng tạo nên khách quay lại."),
    ], "Cụm nối chốt ý siêu phổ biến trong cả giao tiếp đời thường và hội thảo."),
    ("in the long run", "idiom", "", "B1", "Work & Decision", [
        ("về lâu dài, xét trên chặng đường dài", "Buying quality equipment saves money in the long run.", "Mua thiết bị chất lượng sẽ tiết kiệm tiền về lâu dài."),
    ], "Trái nghĩa với 'in the short term'."),
    ("on the same page", "idiom", "", "B1", "Work & Teamwork", [
        ("cùng chung quan điểm, nắm rõ thông tin thống nhất như nhau", "Let's hold a quick sync so everyone is on the same page.", "Hãy họp đồng bộ nhanh để mọi người cùng nắm rõ thống nhất."),
    ], "Cụm giao tiếp nhóm công sở phổ biến hàng đầu."),
    ("call it a day", "idiom", "call", "B1", "Work & Daily", [
        ("dừng công việc tại đây, kết thúc ngày làm việc", "We've finished all urgent tasks—let's call it a day!", "Chúng ta đã xong hết việc gấp rồi—nghỉ tay hôm nay thôi!"),
    ], "Cực kỳ tự nhiên vào cuối buổi chiều ở văn phòng."),
    ("piece of cake", "idiom", "", "B1", "Daily Life", [
        ("dễ như ăn bánh, chuyện nhỏ dễ ợt", "After practicing for a month, Part 1 listening felt like a piece of cake.", "Sau một tháng luyện tập, phần nghe Part 1 dễ như ăn bánh."),
    ], "Thành ngữ thân mật phổ biến nhất để khen việc gì đó dễ."),
    ("once in a blue moon", "idiom", "", "B2", "Daily Life", [
        ("rất hiếm khi, họa hoằn lắm mới xảy ra", "He lives abroad, so we only see him once in a blue moon.", "Anh ấy sống ở nước ngoài nên hiếm lắm chúng tôi mới gặp."),
    ], "Dùng thay cho 'very rarely' để câu nói sinh động hơn."),
    ("under the weather", "idiom", "", "B2", "Daily Life", [
        ("cảm thấy hơi mệt, khó ở, không được khỏe trong người", "I'm feeling a bit under the weather today, so I'll work from home.", "Hôm nay tôi thấy hơi mệt trong người nên sẽ làm việc tại nhà."),
    ], "Cách nói rất tự nhiên khi xin làm việc tại nhà hoặc nghỉ ốm nhẹ."),
    ("out of the blue", "idiom", "", "B2", "Daily Life", [
        ("bất thình lình, hoàn toàn bất ngờ không báo trước", "An old university friend messaged me completely out of the blue.", "Một người bạn đại học cũ bất ngờ nhắn tin cho tôi."),
    ], "Đồng nghĩa với 'unexpectedly'."),
    ("from scratch", "idiom", "", "B1", "Work & Daily", [
        ("từ con số không, bắt đầu hoàn toàn mới không dùng sẵn cái cũ", "We rebuilt the entire mobile interface from scratch.", "Chúng tôi xây dựng lại toàn bộ giao diện di động từ đầu."),
    ], "Hay đi với 'start from scratch' / 'build from scratch' / 'cook from scratch'."),
    ("hit the nail on the head", "idiom", "hit", "B2", "Communication", [
        ("nói trúng phóc trọng tâm vấn đề", "You hit the nail on the head—our onboarding flow is too long.", "Bạn nói trúng phóc—luồng hướng dẫn người mới của chúng ta quá dài."),
    ], "Rất hay dùng để khen nhận xét sắc bén trong cuộc họp."),
    ("break the ice", "idiom", "break", "B1", "Communication", [
        ("phá tan bầu không khí ngượng ngùng ban đầu", "A light joke is a great way to break the ice at a networking event.", "Một câu đùa nhẹ nhàng là cách tuyệt vời để phá băng ở buổi giao lưu."),
    ], "Danh từ: 'icebreaker' (hoạt động làm quen)."),
    ("by heart", "idiom", "", "A2", "Study & Daily", [
        ("thuộc lòng, nhớ vanh vách", "Don't just memorize grammar rules by heart—use them in real sentences.", "Đừng chỉ học thuộc lòng công thức ngữ pháp—hãy dùng chúng trong câu thực tế."),
    ], "Hay đi với 'learn by heart' / 'know by heart'."),
    ("as a matter of fact", "idiom", "", "B1", "Communication", [
        ("thực tế mà nói, thực ra là (nhấn mạnh sự thật)", "As a matter of fact, we finished the report two days early.", "Thực ra thì chúng tôi đã hoàn thành báo cáo sớm hai ngày."),
    ], "Cụm chuyển ý cực kỳ tự nhiên trong tiếng Anh nói."),
    ("all of a sudden", "idiom", "", "B1", "Daily Life", [
        ("bỗng dưng, đột ngột không kịp trở tay", "All of a sudden, the screen went blank during the demo.", "Bỗng dưng màn hình tối đen giữa buổi trình diễn."),
    ], "Đồng nghĩa với 'suddenly'."),
    ("so far", "collocation", "", "A2", "Daily Life & Work", [
        ("cho đến thời điểm hiện tại (thường chia thì Hiện tại hoàn thành)", "So far, more than 10,000 students have joined the platform.", "Cho đến nay, hơn 10.000 học viên đã tham gia nền tảng."),
    ], "Dấu hiệu kinh điển của thì Hiện tại hoàn thành trong TOEIC."),
    ("so far so good", "idiom", "", "B1", "Daily Life & Work", [
        ("tính đến giờ mọi thứ vẫn ổn thỏa suôn sẻ", "How's the new server migration going? — So far so good!", "Quá trình chuyển máy chủ mới thế nào rồi? — Tới giờ mọi thứ vẫn ổn!"),
    ], "Câu trả lời cửa miệng cực tự nhiên."),
    ("in the meantime", "collocation", "", "B1", "Work & Communication", [
        ("trong lúc chờ đợi, trong thời gian đó", "The technician arrives at 3 p.m.; in the meantime, please use printer B.", "Kỹ thuật viên tới lúc 3 giờ chiều; trong lúc chờ, vui lòng dùng máy in B."),
    ], "Cụm nối quen thuộc trong thông báo văn phòng."),
    ("on purpose", "collocation", "", "B1", "Daily Life", [
        ("cố tình, có chủ đích", "I'm sure she didn't miss the email on purpose.", "Tôi chắc chắn cô ấy không cố tình bỏ qua email đâu."),
    ], "Trái nghĩa với 'by accident' / 'by mistake'."),
    ("by accident", "collocation", "", "A2", "Daily Life", [
        ("vô tình, tình cờ không cố ý", "I deleted the draft by accident, but I recovered it from trash.", "Tôi lỡ xóa nhầm bản nháp nhưng đã khôi phục từ thùng rác."),
    ], "Tương đương 'by mistake' / 'accidentally'."),
    ("in person", "collocation", "", "B1", "TOEIC Core", [
        ("trực tiếp gặp mặt (không qua mạng hay điện thoại)", "Final-round candidates will be interviewed in person next week.", "Các ứng viên vòng cuối sẽ được phỏng vấn trực tiếp tuần tới."),
    ], "Cực kỳ hay xuất hiện trong TOEIC Part 3, 4, 7."),
    ("up to date", "collocation", "", "B1", "TOEIC Core", [
        ("cập nhật mới nhất, hiện đại nhất", "Please keep your contact information up to date in the HR portal.", "Vui lòng giữ thông tin liên hệ của bạn luôn được cập nhật trên cổng nhân sự."),
    ], "Trái nghĩa với 'out of date'."),
    ("out of date", "collocation", "", "B1", "TOEIC Core", [
        ("lỗi thời, hết hạn sử dụng", "Some figures in last year's brochure are now out of date.", "Một số số liệu trong tờ rơi năm ngoái giờ đã lỗi thời."),
    ], "Đồng nghĩa với 'outdated'."),
    ("in advance", "collocation", "", "A2", "TOEIC Core", [
        ("trước, đặt trước từ sớm", "Thank you in advance for your prompt assistance.", "Cảm ơn trước vì sự hỗ trợ nhanh chóng của bạn."),
    ], "Cụm kinh điển trong email & đặt chỗ TOEIC."),
    ("on time", "collocation", "", "A2", "TOEIC Core", [
        ("đúng giờ quy định, không trễ phút nào", "The express train departed right on time at 8:00 a.m.", "Chuyến tàu tốc hành khởi hành đúng boong 8:00 sáng."),
    ], "Phân biệt với 'in time' (kịp giờ trước khi quá muộn)."),
    ("in time", "collocation", "", "A2", "Daily Life", [
        ("vừa kịp lúc (trước khi sự việc kết thúc hoặc quá muộn)", "We reached the gate just in time for boarding.", "Chúng tôi đến cổng vừa kịp lúc lên máy bay."),
    ], "Thường đi với 'just in time' hoặc 'in time for sth'."),
    ("at once", "collocation", "", "B1", "Work & Daily", [
        ("ngay lập tức; cùng một lúc", "Please notify security at once if you lose your key card.", "Vui lòng báo bảo vệ ngay lập tức nếu bạn làm mất thẻ từ."),
    ], "Đồng nghĩa với 'immediately' / 'at the same time'."),
    ("for good", "idiom", "", "B2", "Daily Life", [
        ("vĩnh viễn, mãi mãi không quay lại nữa", "After ten years abroad, she decided to move back home for good.", "Sau mười năm ở nước ngoài, cô ấy quyết định về quê định cư vĩnh viễn."),
    ], "Rất hay gây nhầm nghĩa nếu dịch từng từ!"),
    ("for a change", "idiom", "", "B1", "Daily Life", [
        ("để đổi gió, thay đổi không khí khỏi thường lệ", "Let's try Thai food tonight for a change.", "Tối nay ăn đồ Thái đổi gió nhé."),
    ], "Đặt ở cuối câu giao tiếp rất tự nhiên."),
    ("in a nutshell", "idiom", "", "B2", "Communication", [
        ("nói ngắn gọn trong một câu, tóm gọn lại là", "In a nutshell, the update makes the app twice as fast.", "Nói ngắn gọn, bản cập nhật giúp ứng dụng nhanh gấp đôi."),
    ], "Cụm cực hay dùng khi tóm tắt nội dung video/cuộc họp."),
    ("no wonder", "idiom", "", "B1", "Communication", [
        ("chả trách, không có gì lạ khi", "You slept only four hours—no wonder you're exhausted!", "Bạn ngủ có bốn tiếng—chả trách trông bạn kiệt sức thế!"),
    ], "Khẩu ngữ cực phổ biến."),
    ("by the way", "collocation", "", "A2", "Communication", [
        ("nhân tiện, à mà này (dùng để chuyển sang ý phụ)", "By the way, did you receive the revised floor plan?", "À nhân tiện, bạn đã nhận được sơ đồ mặt bằng chỉnh sửa chưa?"),
    ], "Viết tắt quen thuộc trong tin nhắn: BTW."),
    ("keep an eye on", "idiom", "keep", "B1", "Daily Life & Work", [
        ("để mắt trông chừng, theo dõi sát sao ai/việc gì", "Could you keep an eye on my suitcase while I grab a coffee?", "Bạn trông giùm vali giúp tôi lúc tôi đi mua cà phê nhé?"),
    ], "Cũng rất hay dùng trong công việc: 'keep an eye on the metrics'."),
    ("keep in touch", "collocation", "keep", "A2", "Communication", [
        ("giữ liên lạc thường xuyên với nhau", "It was lovely meeting you—let's definitely keep in touch!", "Rất vui được gặp bạn—nhất định giữ liên lạc nhé!"),
    ], "Đồng nghĩa với 'stay in touch'."),
    ("stay in touch", "collocation", "stay", "A2", "Communication", [
        ("duy trì liên lạc với bạn bè, đối tác", "We stay in touch via LinkedIn and occasional coffee chats.", "Chúng tôi giữ liên lạc qua LinkedIn và thỉnh thoảng hẹn cà phê."),
    ], "Trái nghĩa với 'lose touch'."),
    ("lose track of", "idiom", "lose", "B2", "Daily Life", [
        ("mất dấu, quên bẵng mất (thời gian, chi tiêu, số lượng)", "I was so absorbed in the book that I completely lost track of time.", "Tôi mải mê đọc sách đến mức quên bẵng cả thời gian."),
    ], "Cụm siêu quen với 'time'."),
    ("make up one's mind", "idiom", "make", "B1", "Communication & Shopping", [
        ("đưa ra quyết định cuối cùng sau khi phân vân", "There are so many colors—I can't make up my mind!", "Nhiều màu quá—tôi không biết chọn màu nào nữa!"),
    ], "Dùng được với my/your/his/her/our/their mind."),
    ("change one's mind", "idiom", "change", "A2", "Communication & Shopping", [
        ("thay đổi quyết định, đổi ý", "You can return the item within 30 days if you change your mind.", "Bạn có thể trả lại hàng trong 30 ngày nếu đổi ý."),
    ], "Xuất hiện cực nhiều trong chính sách đổi trả & giao tiếp."),
    ("make sense", "collocation", "make", "A2", "Communication", [
        ("có lý, dễ hiểu, hợp tình hợp lý", "That explanation makes total sense now—thank you!", "Lời giải thích đó giờ hoàn toàn dễ hiểu rồi—cảm ơn bạn!"),
    ], "Rất hay dùng trong phản hồi: 'Makes sense!'."),
    ("make sure", "collocation", "make", "A2", "Daily Life & Work", [
        ("đảm bảo chắc chắn, kiểm tra kỹ kẻo sót", "Make sure to double-check the attachment before hitting send.", "Nhớ kiểm tra kỹ tệp đính kèm trước khi bấm gửi."),
    ], "Đi với 'to V' hoặc mệnh đề 'that'."),
    ("make progress", "collocation", "make", "A2", "Study & Work", [
        ("đạt được tiến bộ rõ rệt", "She has made tremendous progress in her speaking fluency.", "Cô ấy đã tiến bộ vượt bậc về độ trôi chảy khi nói."),
    ], "Lưu ý collocation: dùng 'make progress' (KHÔNG dùng 'do progress')."),
    ("make a decision", "collocation", "make", "A2", "Work & Daily", [
        ("đưa ra quyết định", "The hiring committee will make a final decision by Friday.", "Hội đồng tuyển dụng sẽ đưa ra quyết định cuối cùng trước thứ Sáu."),
    ], "Collocation kinh điển: make + decision (không dùng do)."),
    ("make a difference", "collocation", "make", "B1", "Work & Daily", [
        ("tạo ra sự khác biệt tích cực, có tác động ý nghĩa", "Even twenty minutes of daily listening makes a huge difference.", "Chỉ hai mươi phút nghe mỗi ngày cũng tạo nên khác biệt lớn."),
    ], "Rất phổ biến trong bài nói truyền cảm hứng."),
    ("make a living", "idiom", "make", "B1", "Work & Career", [
        ("kiếm sống, trang trải cuộc sống bằng nghề gì", "He makes a living as a freelance UX designer.", "Anh ấy kiếm sống bằng nghề thiết kế UX tự do."),
    ], "Hay đi với 'as a + nghề' hoặc 'by + V-ing'."),
    ("make the most of", "idiom", "make", "B1", "Daily Life & Work", [
        ("tận dụng tối đa cơ hội, thời gian hoặc nguồn lực đang có", "Let's make the most of this sunny weekend and go hiking.", "Hãy tận dụng tối đa cuối tuần nắng đẹp này để đi leo núi."),
    ], "Gần nghĩa với 'take full advantage of'."),
    ("pay attention to", "collocation", "pay", "A2", "Study & Work", [
        ("chú ý kỹ, tập trung lắng nghe hoặc quan sát", "Pay close attention to the speaker's intonation.", "Hãy chú ý kỹ ngữ điệu của người nói."),
    ], "Collocation bắt buộc nhớ: 'pay attention' (không dùng give)."),
    ("do a favor", "collocation", "do", "A2", "Communication", [
        ("giúp đỡ ai đó một việc (do sb a favor)", "Could you do me a huge favor and proofread this email?", "Bạn giúp tôi một việc lớn là soát lỗi email này được không?"),
    ], "Collocation chuẩn: do + sb + a favor."),
    ("have a look", "collocation", "have", "A2", "Daily Life & Work", [
        ("xem qua, liếc nhìn thử một chút (= take a look)", "Let's have a quick look at the updated sales figures.", "Hãy xem nhanh qua số liệu doanh số mới cập nhật."),
    ], "Phổ biến mạnh ở Anh-Anh; ở Mỹ hay dùng 'take a look'."),
    ("take a look", "collocation", "take", "A2", "Daily Life & Work", [
        ("xem thử, kiểm tra qua một chút", "Take a look at the examples below the chart.", "Hãy xem qua các ví dụ bên dưới biểu đồ."),
    ], "Đi với 'at + đối tượng'."),
    ("take a break", "collocation", "take", "A1", "Daily Life & Work", [
        ("nghỉ giải lao một lát cho đỡ mệt", "We've been studying for two hours—let's take a ten-minute break.", "Chúng ta học hai tiếng rồi—nghỉ giải lao mười phút nhé."),
    ], "Collocation cơ bản cực thông dụng."),
    ("take it easy", "idiom", "take", "B1", "Daily Life", [
        ("thư giãn đi, đừng căng thẳng quá; tạm biệt nhé (khẩu ngữ Mỹ)", "You've worked nonstop all week—take it easy this Sunday!", "Bạn làm việc không ngừng cả tuần rồi—Chủ nhật này nghỉ ngơi thoải mái nhé!"),
    ], "Khẩu ngữ siêu thân thiện."),
    ("take it for granted", "idiom", "take", "B2", "Communication", [
        ("coi điều gì đó là hiển nhiên nên không biết trân trọng", "We often take fast internet for granted until it goes down.", "Chúng ta thường coi mạng nhanh là hiển nhiên cho tới khi nó mất kết nối."),
    ], "Rất hay xuất hiện trong TED Talks & IELTS."),
    ("get the hang of", "idiom", "get", "B2", "Study & Work", [
        ("bắt đầu nắm bắt được cách làm, quen tay với kỹ năng mới", "Dictation feels tricky at first, but you'll quickly get the hang of it.", "Chép chính tả lúc đầu hơi khó nhưng bạn sẽ sớm quen tay ngay thôi."),
    ], "Cụm cực hay trong học tập và công việc."),
    ("on the spot", "idiom", "", "B2", "Work & Communication", [
        ("ngay tại chỗ, lập tức không chần chừ", "She answered the tough question brilliantly on the spot.", "Cô ấy trả lời câu hỏi khó xuất sắc ngay tại chỗ."),
    ], "Cũng có nghĩa 'đặt ai vào thế khó xử': put sb on the spot."),
    ("out of the question", "idiom", "", "B2", "Work & Decision", [
        ("hoàn toàn không thể chấp nhận / không thể bàn tới", "Cutting product quality is completely out of the question.", "Việc giảm chất lượng sản phẩm là điều hoàn toàn không thể chấp nhận."),
    ], "Cụm phủ định rất mạnh trong thương lượng."),
    ("up in the air", "idiom", "", "B2", "Work & Planning", [
        ("còn bỏ ngỏ, chưa ngã ngũ chắc chắn", "Our travel dates are still up in the air pending visa approval.", "Ngày đi của chúng tôi vẫn còn bỏ ngỏ trong lúc chờ duyệt visa."),
    ], "Rất hay gặp trong TOEIC Part 3 & giao tiếp công sở."),
    ("in the loop", "idiom", "", "B2", "Work & Business", [
        ("được cập nhật thông tin thường xuyên về tiến độ sự việc", "Please keep me in the loop on any changes to the launch date.", "Vui lòng cập nhật cho tôi nếu có bất kỳ thay đổi nào về ngày ra mắt."),
    ], "Trái nghĩa với 'out of the loop'."),
    ("think outside the box", "idiom", "think", "B2", "Work & Creativity", [
        ("tư duy đột phá, suy nghĩ sáng tạo thoát khỏi lối mòn", "To stand out in a crowded market, we need to think outside the box.", "Để nổi bật trong thị trường cạnh tranh, chúng ta cần tư duy đột phá."),
    ], "Thành ngữ kinh doanh & sáng tạo kinh điển."),
    ("go the extra mile", "idiom", "go", "B2", "Work & Service", [
        ("nỗ lực vượt mong đợi, làm nhiều hơn mức yêu cầu", "Our support staff always goes the extra mile for customers.", "Đội ngũ hỗ trợ của chúng tôi luôn nỗ lực vượt mong đợi vì khách hàng."),
    ], "Cụm điểm cộng rất cao trong phỏng vấn & dịch vụ khách hàng."),
    ("hit the ground running", "idiom", "hit", "C1", "Work & Career", [
        ("bắt nhịp công việc mới cực nhanh và hiệu quả ngay lập tức", "Thanks to her prior experience, she hit the ground running on day one.", "Nhờ kinh nghiệm trước đó, cô ấy bắt nhịp công việc ngay từ ngày đầu."),
    ], "Cụm quen thuộc trong mô tả công việc (JD) và phỏng vấn."),
    ("learning curve", "collocation", "", "B2", "Work & Tech", [
        ("đường cong học tập (mức độ khó/nhanh khi học kỹ năng mới)", "The software is powerful, though it has a steep learning curve.", "Phần mềm rất mạnh dù lúc đầu đòi hỏi nhiều công sức làm quen."),
    ], "Hay đi với 'steep learning curve' (khó làm quen lúc đầu)."),
    ("rule of thumb", "idiom", "", "B2", "Work & Daily", [
        ("nguyên tắc kinh nghiệm thực tế, quy tắc ước lượng nhanh", "As a rule of thumb, save at least 20% of your monthly income.", "Theo quy tắc kinh nghiệm, hãy tiết kiệm ít nhất 20% thu nhập hàng tháng."),
    ], "Cụm cực hay trong video tài chính, kỹ thuật và đời sống."),
    ("better safe than sorry", "idiom", "", "B1", "Daily Life", [
        ("cẩn tắc vô áy náy, phòng còn hơn tránh", "Let's back up the slides to a USB too—better safe than sorry.", "Hãy chép thêm slide ra USB nữa—cẩn tắc vô áy náy."),
    ], "Thành ngữ ngắn rất hay gặp trong giao tiếp."),
    ("easier said than done", "idiom", "", "B1", "Communication", [
        ("nói thì dễ, làm mới khó", "Staying calm under tight deadlines is easier said than done.", "Giữ bình tĩnh trước hạn chót gấp gáp nói thì dễ nhưng làm mới khó."),
    ], "Cụm phản hồi cực tự nhiên."),
    ("pros and cons", "collocation", "", "B1", "Work & Decision", [
        ("những mặt lợi và mặt hại, ưu và nhược điểm", "Let's list the pros and cons of remote work before voting.", "Hãy liệt kê ưu và nhược điểm của làm việc từ xa trước khi bỏ phiếu."),
    ], "Hay đi với 'weigh the pros and cons'."),
    ("trial and error", "collocation", "", "B2", "Work & Science", [
        ("phương pháp thử và sai để rút ra cách làm đúng", "I learned video editing mostly through trial and error.", "Tôi học dựng video chủ yếu qua việc tự mày mò thử và sai."),
    ], "Rất hay xuất hiện trong video TED-Ed & khoa học."),
    ("word of mouth", "collocation", "", "B2", "Work & Marketing", [
        ("truyền miệng (quảng bá tự nhiên từ khách hàng hài lòng)", "Most of our new clients come through word of mouth.", "Phần lớn khách hàng mới của chúng tôi đến qua giới thiệu truyền miệng."),
    ], "Cụm marketing & kinh doanh rất hay gặp trong TOEIC."),
    ("state of the art", "collocation", "", "B2", "TOEIC Core", [
        ("tối tân nhất, hiện đại bậc nhất về công nghệ", "The hospital just opened a state-of-the-art research wing.", "Bệnh viện vừa khai trương khu nghiên cứu tối tân bậc nhất."),
    ], "Rất hay ra trong TOEIC Part 5, 6, 7."),
    ("second to none", "idiom", "", "C1", "Work & Reviews", [
        ("không thua kém bất kỳ ai, đứng đầu về chất lượng", "Their after-sales customer service is second to none.", "Dịch vụ chăm sóc khách hàng sau bán của họ thuộc hàng đỉnh cao."),
    ], "Cụm quảng bá dịch vụ trang trọng."),
    ("as soon as possible", "collocation", "", "A2", "TOEIC Core", [
        ("càng sớm càng tốt (viết tắt: ASAP)", "Please return the signed waiver as soon as possible.", "Vui lòng gửi lại giấy cam kết đã ký càng sớm càng tốt."),
    ], "Quen thuộc trong mọi email công việc."),
    ("first come first served", "idiom", "", "B2", "TOEIC Core", [
        ("ai đến trước được phục vụ trước", "Free workshop seats are allocated on a first-come, first-served basis.", "Ghế hội thảo miễn phí được phân bổ theo thứ tự ai đến trước được trước."),
    ], "Cụm kinh điển trong thông báo sự kiện TOEIC Part 7."),
    ("on behalf of", "collocation", "", "B2", "TOEIC Core", [
        ("thay mặt cho, đại diện cho ai hoặc tổ chức nào", "On behalf of the entire team, welcome to our annual summit!", "Thay mặt cả đội ngũ, chào mừng đến với hội nghị thường niên!"),
    ], "Luôn xuất hiện trong phát biểu & thư cảm ơn TOEIC."),
    ("in charge of", "collocation", "", "B1", "TOEIC Core", [
        ("chịu trách nhiệm, phụ trách mảng công việc nào đó", "Who is in charge of coordinating the booth setup?", "Ai là người phụ trách điều phối dựng gian hàng?"),
    ], "Tương đương 'be responsible for'."),
    ("due to", "collocation", "", "B1", "TOEIC Core", [
        ("do, bởi vì (+ Cụm danh từ, KHÔNG cộng mệnh đề)", "The flight was delayed due to severe fog.", "Chuyến bay bị trễ do sương mù dày đặc."),
    ], "Bẫy ngữ pháp Part 5 kinh điển: 'due to + N' vs 'because + S + V'."),
    ("regardless of", "collocation", "", "B2", "TOEIC Core", [
        ("bất kể, không phân biệt (+ Cụm danh từ)", "All employees receive training regardless of their department.", "Mọi nhân viên đều được đào tạo bất kể phòng ban nào."),
    ], "Cụm giới từ cực kỳ hay ra trong TOEIC Part 5–6."),
    ("instead of", "collocation", "", "A2", "Daily Life & TOEIC", [
        ("thay vì (+ Danh từ / V-ing)", "Let's meet over Zoom instead of commuting across town.", "Hãy họp qua Zoom thay vì đi xuyên thành phố."),
    ], "Không dùng 'instead' một mình trước danh từ mà phải có 'of'."),
    ("in addition to", "collocation", "", "B1", "TOEIC Core", [
        ("ngoài ra, bên cạnh đó (+ Danh từ / V-ing)", "In addition to competitive pay, we offer flexible hours.", "Bên cạnh mức lương cạnh tranh, chúng tôi còn có giờ làm linh hoạt."),
    ], "Khác với 'in addition,' (đứng đầu mệnh đề có dấu phẩy)."),
    ("as well as", "collocation", "", "B1", "TOEIC Core", [
        ("cũng như là, và cả", "The course covers listening skills as well as business writing.", "Khóa học bao gồm kỹ năng nghe cũng như viết email công sở."),
    ], "Chú ý hòa hợp chủ ngữ: động từ chia theo chủ ngữ thứ nhất."),
    ("on a regular basis", "collocation", "", "B1", "TOEIC Core", [
        ("một cách đều đặn, thường xuyên (= regularly)", "We inspect all safety equipment on a regular basis.", "Chúng tôi kiểm tra toàn bộ thiết bị an toàn định kỳ."),
    ], "Cụm trạng ngữ trang trọng rất hay gặp trong TOEIC."),
    ("in the near future", "collocation", "", "B1", "TOEIC Core", [
        ("trong tương lai gần, sắp tới đây", "We hope to open a second branch in the near future.", "Chúng tôi hy vọng sẽ mở chi nhánh thứ hai trong tương lai gần."),
    ], "Hay dùng ở cuối email doanh nghiệp."),
    ("on the other hand", "collocation", "", "B1", "Communication & Writing", [
        ("mặt khác, ngược lại (so sánh hai vế đối lập)", "The downtown office is pricey; on the other hand, it's steps from the subway.", "Văn phòng trung tâm hơi đắt; mặt khác nó chỉ cách tàu điện vài bước chân."),
    ], "Cụm nối lập luận chuẩn mực."),
    ("for the time being", "idiom", "", "B2", "Work & Daily", [
        ("tạm thời trong lúc này (về sau có thể đổi)", "Let's keep the current pricing plan for the time being.", "Hãy tạm giữ gói giá hiện tại trong lúc này."),
    ], "Đồng nghĩa trang nhã với 'for now'."),
    ("all in all", "idiom", "", "B1", "Communication", [
        ("nhìn chung, xét tổng thể lại thì", "All in all, the product launch was a massive success.", "Nhìn chung, buổi ra mắt sản phẩm đã thành công rực rỡ."),
    ], "Hay dùng ở câu kết nhận xét."),
    ("by far", "collocation", "", "B1", "Communication", [
        ("hơn hẳn rất nhiều (dùng nhấn mạnh so sánh nhất)", "This is by far the clearest explanation I've ever heard.", "Đây rõ ràng là lời giải thích dễ hiểu nhất tôi từng nghe."),
    ], "Đi cùng so sánh nhất: 'by far the best / fastest'."),
    ("in detail", "collocation", "", "B1", "Work & Study", [
        ("một cách chi tiết, cặn kẽ", "We'll discuss the contract terms in detail tomorrow.", "Ngày mai chúng ta sẽ thảo luận chi tiết các điều khoản hợp đồng."),
    ], "Không thêm 's' vào 'detail' trong cụm này."),
    ("at least", "collocation", "", "A2", "Daily Life", [
        ("ít nhất là, tối thiểu là", "Try to review at least ten flashcards every evening.", "Hãy cố gắng ôn ít nhất mười thẻ từ vựng mỗi tối."),
    ], "Cụm định lượng cơ bản cực thông dụng."),
    ("at most", "collocation", "", "B1", "Daily Life", [
        ("nhiều nhất là, tối đa là", "The installation should take fifteen minutes at most.", "Quá trình cài đặt tối đa chỉ mất mười lăm phút."),
    ], "Trái nghĩa với 'at least'."),
    ("in particular", "collocation", "", "B1", "Communication", [
        ("đặc biệt là, cụ thể là (= especially)", "I enjoyed all the talks, and the AI panel in particular.", "Tôi thích tất cả các bài nói, đặc biệt là phiên thảo luận về AI."),
    ], "Rất tự nhiên trong cả văn nói và văn viết."),
    ("in general", "collocation", "", "A2", "Communication", [
        ("nhìn chung, nói chung", "In general, shorter sentences are much easier to follow.", "Nói chung, những câu ngắn hơn sẽ dễ theo dõi hơn nhiều."),
    ], "Tương đương 'generally speaking'."),
    ("on average", "collocation", "", "B1", "Work & Data", [
        ("tính trung bình", "On average, users complete two video lessons per day.", "Tính trung bình, người dùng hoàn thành hai bài học video mỗi ngày."),
    ], "Cụm mô tả số liệu cực phổ biến."),
    ("a wide range of", "collocation", "", "B1", "TOEIC Core", [
        ("nhiều loại đa dạng, phong phú (= a variety of)", "The store carries a wide range of ergonomic office chairs.", "Cửa hàng cung cấp đa dạng các mẫu ghế văn phòng công thái học."),
    ], "Rất hay dùng trong mô tả sản phẩm & TOEIC Part 7."),
    ("have in common", "collocation", "have", "B1", "Communication", [
        ("có điểm chung với nhau", "What do all successful language learners have in common?", "Tất cả những người học ngoại ngữ thành công có điểm chung gì?"),
    ], "Cấu trúc: have sth / a lot / nothing in common."),
    ("get along", "collocation", "get", "B1", "Communication", [
        ("sống hòa thuận, ăn ý với nhau", "Our design and engineering teams get along wonderfully.", "Đội thiết kế và kỹ thuật của chúng tôi phối hợp cực kỳ ăn ý."),
    ], "Thường thêm 'with + ai đó'."),
    ("no matter what", "idiom", "", "B1", "Communication", [
        ("dù có chuyện gì xảy ra đi nữa", "Keep showing up every day, no matter what.", "Hãy cứ kiên trì mỗi ngày, bất kể chuyện gì xảy ra."),
    ], "Cũng hay dùng 'no matter how / where / when'."),
    ("it goes without saying", "idiom", "", "C1", "Formal & Communication", [
        ("không cần nói cũng hiểu, điều hiển nhiên là", "It goes without saying that data privacy is our top priority.", "Hiển nhiên là quyền riêng tư dữ liệu luôn là ưu tiên hàng đầu của chúng tôi."),
    ], "Cụm nâng tầm bài nói & viết C1."),
    ("hands down", "idiom", "", "B2", "Communication", [
        ("chắc chắn không phải bàn cãi, áp đảo hoàn toàn", "That café makes the best iced latte in town, hands down.", "Quán cà phê đó pha latte đá ngon nhất thành phố, không cần bàn cãi."),
    ], "Khẩu ngữ rất tự nhiên khi khen tuyệt đối."),
    ("cut to the chase", "idiom", "cut", "B2", "Communication", [
        ("đi thẳng vào vấn đề chính, bỏ qua rào đón vòng vo", "We're short on time, so let's cut to the chase.", "Chúng ta không còn nhiều thời gian, hãy đi thẳng vào vấn đề chính nhé."),
    ], "Cụm cực kỳ hay gặp trong phim ảnh & họp hành Mỹ."),
    ("get cold feet", "idiom", "get", "B2", "Daily Life & Business", [
        ("đột ngột chùn bước, lo lắng sợ hãi sát giờ quyết định", "He got cold feet right before signing the franchise agreement.", "Anh ấy đột ngột chùn bước ngay trước lúc ký hợp đồng nhượng quyền."),
    ], "Thành ngữ rất giàu hình ảnh."),
    ("bite the bullet", "idiom", "bite", "C1", "Work & Daily", [
        ("cắn răng làm việc khó/tốn kém mà mình cứ chần chừ mãi", "We finally bit the bullet and upgraded our entire server rack.", "Cuối cùng chúng tôi cũng cắn răng đầu tư nâng cấp toàn bộ hệ thống máy chủ."),
    ], "Thành ngữ rất phổ biến trong văn nói Mỹ."),
    ("burn the midnight oil", "idiom", "burn", "C1", "Study & Work", [
        ("thức khuya đèn sách, làm việc miệt mài tới khuya", "The engineers burned the midnight oil to ship the fix before Monday.", "Các kỹ sư thức thâu đêm để tung bản vá kịp trước thứ Hai."),
    ], "Thành ngữ quen thuộc chủ đề học tập & chạy deadline."),
    ("back to square one", "idiom", "", "B2", "Work & Daily", [
        ("quay về vạch xuất phát làm lại từ đầu", "When the client rejected the mockups, we were back to square one.", "Khi khách hàng từ chối bản mẫu, chúng tôi đành quay về vạch xuất phát."),
    ], "Cụm hay gặp trong bối cảnh dự án."),
    ("in the same boat", "idiom", "", "B1", "Communication", [
        ("cùng chung cảnh ngộ khó khăn với nhau", "Don't worry about the steep learning curve—we're all in the same boat.", "Đừng lo việc lúc đầu khó làm quen—tất cả chúng ta đều cùng cảnh ngộ mà."),
    ], "Dùng để đồng cảm với người nghe."),
    ("a blessing in disguise", "idiom", "", "C1", "Daily Life", [
        ("trong cái rủi có cái may", "Losing that job turned out to be a blessing in disguise.", "Việc mất công việc đó hóa ra lại là trong cái rủi có cái may."),
    ], "Thành ngữ kinh điển hay gặp trong TED Talks & IELTS."),
    ("hit the sack", "idiom", "hit", "B2", "Daily Life", [
        ("đi ngủ thôi (khẩu ngữ thân mật)", "It's past midnight—I'm going to hit the sack.", "Quá nửa đêm rồi—tôi đi ngủ đây."),
    ], "Đồng nghĩa thân mật với 'go to bed'."),
    ("keep one's fingers crossed", "idiom", "keep", "B1", "Daily Life", [
        ("cầu mong may mắn, hy vọng mọi việc suôn sẻ", "I'm keeping my fingers crossed for your TOEIC results!", "Tôi cầu chúc kết quả thi TOEIC của bạn thật như ý!"),
    ], "Cũng hay nói ngắn: 'Fingers crossed!'."),
    ("pull someone's leg", "idiom", "pull", "B2", "Communication", [
        ("trêu chọc, nói đùa ai đó", "Relax—I'm just pulling your leg!", "Thư giãn đi—tôi chỉ đang trêu bạn thôi mà!"),
    ], "Khẩu ngữ vui vẻ trong hội thoại."),
    ("spill the beans", "idiom", "spill", "B2", "Communication", [
        ("vô tình hoặc cố ý tiết lộ bí mật", "Come on, spill the beans—where are we going for the team retreat?", "Thôi tiết lộ đi mà—chuyến đi nghỉ của công ty đi đâu thế?"),
    ], "Đồng nghĩa thân mật với 'reveal a secret'."),
    ("the tip of the iceberg", "idiom", "", "B2", "Communication & News", [
        ("chỉ là phần nổi của tảng băng chìm (phần rất nhỏ của vấn đề lớn)", "Those reported bugs are just the tip of the iceberg.", "Những lỗi được báo cáo đó mới chỉ là phần nổi của tảng băng chìm."),
    ], "Cực kỳ phổ biến trong phân tích tin tức & TED."),
    ("silver lining", "idiom", "", "B2", "Daily Life", [
        ("tia hy vọng, điểm sáng tích cực trong tình huống xấu", "Every cloud has a silver lining—at least we learned what not to do.", "Trong cái rủi luôn có điểm sáng—ít nhất ta biết điều gì không nên làm."),
    ], "Hay đi với 'look for the silver lining'."),
    ("a ballpark figure", "idiom", "", "C1", "Work & Finance", [
        ("con số ước lượng sơ bộ, áng chừng khoảng bao nhiêu", "Could you give me a ballpark figure for the website redesign?", "Bạn có thể cho tôi con số ước lượng sơ bộ cho việc thiết kế lại web không?"),
    ], "Cực hay dùng trong báo giá & họp khách hàng."),
    ("bottom line", "idiom", "", "B2", "Work & Finance", [
        ("lợi nhuận ròng cuối cùng; điểm cốt lõi quan trọng nhất", "The bottom line is that we need to double our conversion rate.", "Điểm cốt lõi là chúng ta cần tăng gấp đôi tỷ lệ chuyển đổi."),
    ], "Rất phổ biến trong kinh doanh Mỹ."),
    ("touch base", "idiom", "touch", "B2", "Work & Business", [
        ("liên lạc nhanh để cập nhật tình hình với nhau", "Let's touch base on Friday morning to finalize the slides.", "Sáng thứ Sáu tụi mình trao đổi nhanh để chốt slide nhé."),
    ], "Đi với 'with sb'."),
    ("win-win situation", "collocation", "", "B2", "Work & Business", [
        ("tình huống đôi bên cùng có lợi", "Flexible schedules create a win-win situation for staff and employers.", "Lịch làm việc linh hoạt tạo thế đôi bên cùng có lợi cho cả nhân viên lẫn công ty."),
    ], "Rất hay dùng trong đàm phán."),
    ("raise the bar", "idiom", "raise", "B2", "Work & Business", [
        ("nâng cao tiêu chuẩn chất lượng lên một tầm mới", "This year's design update really raised the bar for competitors.", "Bản cập nhật thiết kế năm nay thực sự đã nâng chuẩn cho cả thị trường."),
    ], "Thường gặp trong tin tức công nghệ & sản phẩm."),
    ("step up one's game", "idiom", "step", "B2", "Work & Study", [
        ("nâng cấp trình độ, nỗ lực cải thiện phong độ vượt bậc", "With tougher competition, we need to step up our game.", "Trước cạnh tranh gay gắt hơn, chúng ta cần nâng tầm năng lực của mình."),
    ], "Khẩu ngữ động lực rất phổ biến."),
    ("get the ball rolling", "idiom", "get", "B2", "Work & Business", [
        ("khởi động, bắt đầu triển khai một dự án hoặc cuộc thảo luận", "Let's review the agenda first to get the ball rolling.", "Hãy xem qua chương trình họp trước để bắt đầu nhé."),
    ], "Rất hay dùng để mở đầu cuộc họp."),
    ("draw the line", "idiom", "draw", "B2", "Communication", [
        ("vạch ra giới hạn không chấp nhận vượt quá", "I don't mind occasional overtime, but I draw the line at working Sundays.", "Tôi không ngại tăng ca thỉnh thoảng, nhưng tôi không chấp nhận làm việc Chủ nhật."),
    ], "Đi với 'at + hành động'."),
    ("take it with a grain of salt", "idiom", "take", "C1", "Communication", [
        ("nghe tham khảo có chọn lọc, đừng tin 100%", "Take anonymous online reviews with a grain of salt.", "Hãy đọc các đánh giá ẩn danh trên mạng một cách chọn lọc."),
    ], "Ở Anh-Anh hay nói 'a pinch of salt'."),
    ("off the top of one's head", "idiom", "", "B2", "Communication", [
        ("nói ngay từ trí nhớ mà chưa kịp kiểm tra tài liệu", "Off the top of my head, I'd say we have about 600 active videos.", "Ước chừng theo trí nhớ thì chúng ta có khoảng 600 video đang hoạt động."),
    ], "Rất tự nhiên trong hội thoại công việc."),
    ("play it by ear", "idiom", "play", "B2", "Daily Life & Planning", [
        ("tùy cơ ứng biến theo tình hình thực tế, chưa chốt lịch cứng", "We don't know the weather yet, so let's just play it by ear.", "Chưa biết thời tiết ra sao nên cứ tùy cơ ứng biến nhé."),
    ], "Thành ngữ rất thông dụng trong giao tiếp."),
    ("get out of hand", "idiom", "get", "B2", "Work & Daily", [
        ("vượt ngoài tầm kiểm soát", "Project expenses quickly got out of hand without weekly tracking.", "Chi phí dự án nhanh chóng vượt tầm kiểm soát khi thiếu theo dõi hàng tuần."),
    ], "Rất hay dùng trong quản lý & tin tức."),
    ("in hot water", "idiom", "", "B2", "Communication", [
        ("rơi vào tình thế rắc rối, bị khiển trách nặng", "The company landed in hot water over misleading advertisements.", "Công ty rơi vào rắc rối lớn vì quảng cáo gây hiểu lầm."),
    ], "Khẩu ngữ báo chí & hội thoại."),
    ("on thin ice", "idiom", "", "B2", "Communication", [
        ("đang ở tình thế mạo hiểm, rất dễ gặp rắc rối", "After missing two deadlines, he's walking on thin ice.", "Sau khi trễ hai hạn chót, anh ấy đang ở thế rất nguy hiểm."),
    ], "Hay đi với 'be / skate / walk on thin ice'."),
    ("wrap one's head around", "idiom", "wrap", "B2", "Study & Communication", [
        ("hiểu thấu, tiếp thu nổi một khái niệm phức tạp", "It took me a while to wrap my head around English inversion.", "Tôi mất một lúc mới hiểu thấu cấu trúc đảo ngữ tiếng Anh."),
    ], "Cực kỳ phổ biến trong các video giáo dục & công nghệ."),
    ("food for thought", "idiom", "", "B2", "Communication", [
        ("điều đáng để suy ngẫm sâu sắc", "Her keynote speech certainly gave us plenty of food for thought.", "Bài phát biểu của cô ấy chắc chắn cho chúng ta rất nhiều điều đáng suy ngẫm."),
    ], "Hay đi với 'give sb food for thought'."),
    ("get down to earth", "idiom", "", "B2", "Communication", [
        ("thực tế, gần gũi, khiêm tốn (down-to-earth)", "Despite his fame, the founder is remarkably down-to-earth.", "Dù nổi tiếng, nhà sáng lập vẫn vô cùng gần gũi và thực tế."),
    ], "Thường dùng ở dạng tính từ 'down-to-earth'."),
    ("ahead of the curve", "idiom", "", "C1", "Work & Tech", [
        ("đi trước đón đầu xu hướng so với đối thủ", "Investing in AI early kept the firm ahead of the curve.", "Đầu tư sớm vào AI giúp công ty luôn đi trước đón đầu."),
    ], "Trái nghĩa với 'behind the curve'."),
    ("big picture", "collocation", "", "B1", "Work & Strategy", [
        ("bức tranh tổng thể, tầm nhìn toàn cục", "Don't get lost in tiny details—keep the big picture in mind.", "Đừng sa đà vào chi tiết nhỏ—hãy nhớ bức tranh tổng thể."),
    ], "Hay đi với 'look at / see the big picture'."),
    ("game changer", "collocation", "", "B2", "Work & Tech", [
        ("yếu tố làm thay đổi hoàn toàn cuộc chơi", "Instant speech recognition was a real game changer for shadowing practice.", "Nhận diện giọng nói tức thì thực sự là bước ngoặt cho việc luyện nói đuổi."),
    ], "Cực kỳ phổ biến trong công nghệ và kinh doanh."),
    ("track record", "collocation", "", "B2", "TOEIC Core", [
        ("thành tích quá khứ, hồ sơ năng lực đã được kiểm chứng", "We prefer vendors with a proven track record of on-time delivery.", "Chúng tôi ưu tiên nhà cung cấp có thành tích giao hàng đúng hẹn đã được kiểm chứng."),
    ], "Hay đi với 'a proven / strong track record'."),
    ("word for word", "collocation", "", "B1", "Study & Communication", [
        ("từng chữ một, chính xác nguyên văn", "Try to transcribe the audio clip word for word in dictation mode.", "Hãy cố gắng chép lại đoạn âm thanh từng chữ một trong chế độ Dictation."),
    ], "Rất gần gũi với luyện nghe chép chính tả!"),
    ("time flies", "idiom", "", "A2", "Daily Life", [
        ("thời gian trôi nhanh như chớp", "Time flies when you're actually enjoying what you study!", "Thời gian trôi nhanh thật khi bạn thực sự thích thứ mình đang học!"),
    ], "Thành ngữ ngắn gọn siêu phổ biến."),
    ("better late than never", "idiom", "", "B1", "Daily Life", [
        ("thà muộn còn hơn không", "I finally started learning English seriously at 30—better late than never!", "Cuối cùng tôi cũng bắt đầu học tiếng Anh nghiêm túc ở tuổi 30—thà muộn còn hơn không!"),
    ], "Câu nói quen thuộc trong giao tiếp."),
    ("safe and sound", "idiom", "", "B1", "Travel & Daily", [
        ("bình an vô sự, nguyên vẹn", "The fragile shipment arrived safe and sound.", "Lô hàng dễ vỡ đã tới nơi nguyên vẹn an toàn."),
    ], "Cặp từ cố định (binomial) rất phổ biến."),
    ("ups and downs", "idiom", "", "B1", "Daily Life & Business", [
        ("những thăng trầm, lúc lên lúc xuống", "Every startup goes through its share of ups and downs.", "Mọi công ty khởi nghiệp đều trải qua những thăng trầm riêng."),
    ], "Luôn ở dạng số nhiều."),
    ("odds and ends", "idiom", "", "B2", "Daily Life & Shopping", [
        ("những món đồ lặt vặt linh tinh", "I just need to pick up a few odds and ends at the hardware store.", "Tôi chỉ cần ghé mua vài món lặt vặt ở cửa hàng kim khí."),
    ], "Rất hay gặp trong ngữ cảnh mua sắm & dọn nhà."),
    ("wear and tear", "collocation", "", "B2", "Shopping & Legal", [
        ("hao mòn tự nhiên trong quá trình sử dụng bình thường", "The warranty covers manufacturing defects, not normal wear and tear.", "Chế độ bảo hành áp dụng cho lỗi sản xuất, không gồm hao mòn tự nhiên."),
    ], "Rất hay gặp trong hợp đồng thuê nhà & bảo hành TOEIC."),
    ("back and forth", "collocation", "", "B1", "Daily Life & Work", [
        ("qua lại nhiều lần (đi lại hoặc trao đổi email)", "A quick five-minute call saves hours of going back and forth over email.", "Gọi nhanh năm phút giúp tiết kiệm hàng giờ trao đổi email qua lại."),
    ], "Cực kỳ phổ biến trong giao tiếp công sở."),
    ("now and then", "collocation", "", "B1", "Daily Life", [
        ("thỉnh thoảng, đôi khi (= occasionally)", "I treat myself to specialty coffee every now and then.", "Thỉnh thoảng tôi lại tự thưởng một ly cà phê đặc sản."),
    ], "Hay đi cùng 'every now and then'."),
    ("sooner or later", "collocation", "", "B1", "Daily Life", [
        ("sớm muộn gì cũng sẽ xảy ra", "Sooner or later, consistent daily practice will pay off.", "Sớm muộn gì việc luyện tập đều đặn hàng ngày cũng sẽ đền đáp."),
    ], "Cụm thời gian quen thuộc."),
    ("more or less", "collocation", "", "B1", "Communication", [
        ("ít nhiều, đại khái, gần như là", "The renovation is more or less finished—just a few touches left.", "Việc cải tạo đại khái đã xong—chỉ còn vài chi tiết nhỏ."),
    ], "Rất phổ biến trong văn nói."),
    ("peace of mind", "collocation", "", "B2", "Shopping & Daily", [
        ("sự yên tâm, thanh thản đầu óc", "Travel insurance gives you peace of mind during international trips.", "Bảo hiểm du lịch mang lại sự yên tâm trong các chuyến đi quốc tế."),
    ], "Rất hay gặp trong quảng cáo dịch vụ & TOEIC."),
    ("point of view", "collocation", "", "B1", "Communication", [
        ("quan điểm, góc nhìn cá nhân", "From a customer's point of view, checkout should take under 30 seconds.", "Từ góc nhìn khách hàng, bước thanh toán chỉ nên mất dưới 30 giây."),
    ], "Viết tắt phổ biến trên mạng xã hội: POV."),
    ("matter of time", "idiom", "", "B1", "Communication", [
        ("chỉ là vấn đề thời gian (chắc chắn sẽ sớm xảy ra)", "With this growth rate, it's only a matter of time before we expand.", "Với tốc độ tăng trưởng này, việc mở rộng chỉ còn là vấn đề thời gian."),
    ], "Thường dùng: 'only a matter of time'."),
    ("short notice", "collocation", "", "B2", "TOEIC Core", [
        ("thông báo gấp trong thời gian rất ngắn", "Thank you for joining the meeting on such short notice.", "Cảm ơn bạn đã tham gia cuộc họp dù báo khá gấp."),
    ], "Đi với giới từ 'on' hoặc 'at': on short notice."),
    ("last minute", "collocation", "", "B1", "Daily Life & Work", [
        ("phút chót, sát nút", "We had to make a few last-minute changes to the slide deck.", "Chúng tôi phải chỉnh vài chi tiết vào phút chót cho bộ slide."),
    ], "Đi với 'at the last minute'."),
    ("first hand", "collocation", "", "B2", "Work & Experience", [
        ("trực tiếp tự mình trải nghiệm hoặc chứng kiến", "Visit the factory to see the quality control process first hand.", "Hãy đến nhà máy để trực tiếp chứng kiến quy trình kiểm soát chất lượng."),
    ], "Có thể viết liền 'firsthand'."),
    ("in bulk", "collocation", "", "B2", "Shopping & Business", [
        ("mua/bán với số lượng lớn (giá sỉ)", "Buying office paper in bulk cuts our cost by 25%.", "Mua giấy văn phòng số lượng lớn giúp giảm 25% chi phí."),
    ], "Rất hay gặp trong TOEIC Part 5–7 về mua hàng."),
    ("on credit", "collocation", "", "B1", "Shopping & Finance", [
        ("mua chịu, mua trả chậm qua thẻ tín dụng", "Be careful not to buy too many luxury items on credit.", "Cẩn thận đừng quẹt thẻ tín dụng mua quá nhiều đồ xa xỉ."),
    ], "Phân biệt với 'in cash' (tiền mặt)."),
    ("in stock", "collocation", "", "A2", "Shopping & TOEIC", [
        ("còn hàng trong kho, có sẵn để giao ngay", "Good news—the size medium sweater is back in stock!", "Tin vui—chiếc áo len cỡ M đã có hàng trở lại!"),
    ], "Trái nghĩa với 'out of stock'."),
    ("free of charge", "collocation", "", "B1", "TOEIC Core", [
        ("hoàn toàn miễn phí (= for free)", "Parking is available free of charge for all conference guests.", "Bãi đỗ xe hoàn toàn miễn phí cho tất cả khách dự hội nghị."),
    ], "Cụm trang trọng cực phổ biến trong thông báo TOEIC."),
    ("in demand", "collocation", "", "B1", "Work & Business", [
        ("đang được săn đón, có nhu cầu rất cao", "Bilingual project managers are heavily in demand this year.", "Quản lý dự án song ngữ đang được săn đón mạnh trong năm nay."),
    ], "Hay đi với 'in high demand'."),
    ("at risk", "collocation", "", "B1", "Work & News", [
        ("đang đứng trước nguy cơ, rủi ro", "Without regular backups, critical client data is at risk.", "Nếu không sao lưu định kỳ, dữ liệu khách hàng quan trọng sẽ gặp rủi ro."),
    ], "Đi với 'of + danh từ / V-ing'."),
    ("under pressure", "collocation", "", "B1", "Work & Daily", [
        ("đang chịu áp lực lớn", "She stays remarkably calm even when working under pressure.", "Cô ấy giữ bình tĩnh đáng nể ngay cả khi làm việc dưới áp lực lớn."),
    ], "Collocation kinh điển trong tuyển dụng."),
    ("under construction", "collocation", "", "B1", "TOEIC Core", [
        ("đang trong quá trình thi công, xây dựng", "The east wing of the airport is currently under construction.", "Khu cánh đông của sân bay hiện đang được thi công."),
    ], "Cụm vàng của TOEIC Part 1 & Part 7."),
    ("get underway", "collocation", "get", "B2", "TOEIC Core", [
        ("bắt đầu diễn ra, bắt đầu được triển khai", "Preparations for the autumn trade fair are already getting underway.", "Công tác chuẩn bị cho hội chợ thương mại mùa thu đã bắt đầu triển khai."),
    ], "Hay đi với 'be underway' / 'get underway'."),
    ("out of order", "collocation", "", "B1", "TOEIC Core", [
        ("bị hỏng, tạm ngừng hoạt động (máy móc, thang máy)", "The elevator on the second floor is temporarily out of order.", "Thang máy ở tầng hai hiện tạm thời bị hỏng."),
    ], "Rất hay gặp trên biển báo & TOEIC Part 2–3."),
    ("out of reach", "collocation", "", "B1", "Daily Life", [
        ("ngoài tầm với; vượt quá khả năng chi trả", "Keep cleaning products out of reach of young children.", "Để các sản phẩm tẩy rửa ngoài tầm với của trẻ nhỏ."),
    ], "Trái nghĩa với 'within reach'."),
    ("on duty", "collocation", "", "B1", "Work & TOEIC", [
        ("đang trong ca trực, đang làm nhiệm vụ", "A security guard is on duty at the main lobby 24/7.", "Nhân viên bảo vệ trực tại sảnh chính 24/7."),
    ], "Trái nghĩa với 'off duty'."),
    ("on leave", "collocation", "", "B2", "TOEIC Core", [
        ("đang trong thời gian nghỉ phép (nghỉ ốm, thai sản, nghỉ năm)", "Our lead accountant is currently on leave until May 12.", "Kế toán trưởng của chúng tôi hiện đang nghỉ phép đến ngày 12/5."),
    ], "Hay dùng: 'on sick leave', 'on maternity leave', 'on paid leave'."),
    ("on business", "collocation", "", "A2", "TOEIC Core", [
        ("đi công tác (phân biệt với 'on vacation')", "She flies to Seoul twice a month on business.", "Cô ấy bay sang Seoul hai lần mỗi tháng để công tác."),
    ], "Cụm cơ bản cực hay gặp trong TOEIC Part 1–4."),
    ("on display", "collocation", "", "B1", "TOEIC Core", [
        ("đang được trưng bày cho khách xem", "Our newest smartwatches are now on display at booth 14.", "Các mẫu đồng hồ thông minh mới nhất đang được trưng bày tại gian hàng 14."),
    ], "Xuất hiện dày đặc trong bài nghe triển lãm/bảo tàng TOEIC."),
    ("on schedule", "collocation", "", "B1", "TOEIC Core", [
        ("đúng tiến độ, đúng lịch trình đã định", "Despite the rain, bridge repairs remain right on schedule.", "Bất chấp trời mưa, việc sửa cầu vẫn bám đúng tiến độ."),
    ], "Cùng họ với 'ahead of schedule' và 'behind schedule'."),
    ("by mistake", "collocation", "", "A2", "Daily Life & Work", [
        ("do nhầm lẫn, vô ý (= by accident)", "Sorry, I attached the wrong spreadsheet by mistake.", "Xin lỗi, tôi lỡ đính kèm nhầm bảng tính."),
    ], "Rất phổ biến trong email xin lỗi."),
    ("in writing", "collocation", "", "B2", "TOEIC Core", [
        ("bằng văn bản (thay vì chỉ nói miệng)", "All cancellation requests must be submitted in writing.", "Mọi yêu cầu hủy phải được gửi bằng văn bản."),
    ], "Rất hay ra trong điều khoản hợp đồng TOEIC Part 7."),
    ("in effect", "collocation", "", "B2", "TOEIC Core", [
        ("đang có hiệu lực thi hành (luật, chính sách); thực chất là", "The new parking policy goes into effect next Monday.", "Chính sách đỗ xe mới bắt đầu có hiệu lực từ thứ Hai tới."),
    ], "Đi với 'be in effect' / 'take effect' / 'go into effect'."),
    ("take effect", "collocation", "take", "B2", "TOEIC Core", [
        ("bắt đầu có hiệu lực (quy định, giá mới, thuốc)", "The updated membership rates will take effect on July 1.", "Biểu phí thành viên mới sẽ có hiệu lực từ ngày 1 tháng 7."),
    ], "Cụm vàng TOEIC Part 5–7."),
    ("take turns", "collocation", "take", "A2", "Daily Life & Work", [
        ("thay phiên nhau làm việc gì đó", "Team members take turns leading the Monday morning stand-up.", "Các thành viên thay phiên nhau chủ trì buổi họp nhanh sáng thứ Hai."),
    ], "Đi với 'V-ing' hoặc 'to V'."),
    ("take note of", "collocation", "take", "B1", "Study & Work", [
        ("lưu ý kỹ, ghi nhận điều quan trọng", "Please take note of the updated departure gate.", "Vui lòng lưu ý cổng khởi hành đã được cập nhật."),
    ], "Đồng nghĩa trang trọng với 'pay attention to'."),
    ("give rise to", "idiom", "give", "C1", "Formal & Writing", [
        ("làm nảy sinh, dẫn đến (vấn đề, cơ hội, lo ngại)", "Rapid urbanization has given rise to new transit challenges.", "Đô thị hóa nhanh đã làm nảy sinh nhiều thách thức giao thông mới."),
    ], "Cụm học thuật đắt giá trong IELTS & TOEIC Part 7."),
    ("keep track of", "collocation", "keep", "B1", "Work & Daily", [
        ("theo dõi sát sao, quản lý ghi chép đầy đủ không để sót", "This app helps you keep track of every word you learn.", "Ứng dụng này giúp bạn theo dõi sát sao từng từ vựng đã học."),
    ], "Trái nghĩa với 'lose track of'."),
    ("make use of", "collocation", "make", "B1", "Work & Study", [
        ("tận dụng, sử dụng hiệu quả nguồn lực sẵn có", "Make full use of the shadowing feature to refine your accent.", "Hãy tận dụng tối đa tính năng Shadowing để trau chuốt phát âm."),
    ], "Đồng nghĩa với 'utilize'."),
    ("catch sight of", "idiom", "catch", "B2", "Daily Life", [
        ("chợt thoáng thấy, bắt gặp ánh nhìn về ai/cái gì", "I caught sight of the departure board and ran to the gate.", "Tôi chợt nhìn thấy bảng giờ bay và vội chạy ra cổng."),
    ], "Quá khứ: caught sight of."),
    ("have a word with", "idiom", "have", "B1", "Communication", [
        ("nói chuyện riêng ngắn gọn với ai đó", "Could I have a quick word with you after the meeting?", "Sau cuộc họp tôi có thể trao đổi riêng với bạn một chút được không?"),
    ], "Rất lịch sự và tự nhiên ở nơi làm việc."),
    ("do one's best", "collocation", "do", "A2", "Daily Life & Work", [
        ("cố gắng hết sức mình", "We'll do our best to resolve your ticket within two hours.", "Chúng tôi sẽ cố gắng hết sức để xử lý yêu cầu của bạn trong vòng hai giờ."),
    ], "Collocation cơ bản: do + my/your/our + best."),
    ("get in touch", "collocation", "get", "A2", "Communication", [
        ("liên hệ, kết nối với ai đó (get in touch with sb)", "Feel free to get in touch with our support desk anytime.", "Cứ thoải mái liên hệ bộ phận hỗ trợ của chúng tôi bất cứ lúc nào."),
    ], "Đồng nghĩa với 'contact' / 'reach out to'."),
    ("come to terms with", "idiom", "come", "C1", "Communication", [
        ("dần chấp nhận một thực tế khó khăn", "Traditional retailers had to come to terms with online shopping.", "Các nhà bán lẻ truyền thống buộc phải chấp nhận làn sóng mua sắm trực tuyến."),
    ], "Cụm C1 hay gặp trong bài đọc & podcast."),
    ("come in handy", "idiom", "come", "B2", "Daily Life", [
        ("trở nên rất hữu ích vào lúc cần thiết", "Keeping a portable charger in your bag always comes in handy.", "Để sẵn sạc dự phòng trong túi lúc nào cũng rất hữu ích."),
    ], "Khẩu ngữ cực tự nhiên."),
    ("in the long term", "collocation", "", "B1", "Work & Finance", [
        ("trong dài hạn (= in the long run)", "Investing in staff well-being boosts retention in the long term.", "Đầu tư vào phúc lợi nhân viên giúp giữ chân nhân sự trong dài hạn."),
    ], "Trái nghĩa: 'in the short term'."),
    ("in the short term", "collocation", "", "B1", "Work & Finance", [
        ("trong ngắn hạn, trước mắt", "The upgrade costs more in the short term but slashes energy bills later.", "Nâng cấp tốn hơn trước mắt nhưng về sau giảm mạnh tiền điện."),
    ], "Rất phổ biến trong báo cáo tài chính."),
    ("around the clock", "idiom", "", "B2", "Work & Service", [
        ("liên tục 24/24 cả ngày lẫn đêm", "Our cloud engineers monitor system uptime around the clock.", "Các kỹ sư đám mây của chúng tôi giám sát hệ thống hoạt động 24/24."),
    ], "Cũng viết 'round the clock'."),
    ("behind closed doors", "idiom", "", "B2", "Work & News", [
        ("họp kín, diễn ra bí mật không công khai", "The merger terms were negotiated behind closed doors.", "Các điều khoản sáp nhập được đàm phán kín."),
    ], "Hay gặp trong tin tức kinh doanh."),
    ("by no means", "idiom", "", "C1", "Formal & Writing", [
        ("hoàn toàn không phải là (= not at all)", "Mastering a language is by no means an overnight process.", "Làm chủ một ngôn ngữ hoàn toàn không phải chuyện một sớm một chiều."),
    ], "Khi đứng đầu câu có thể đi với đảo ngữ!"),
    ("at the expense of", "collocation", "", "C1", "Work & Formal", [
        ("phải đánh đổi bằng, gây tổn hại đến thứ khác", "Never pursue speed at the expense of accuracy.", "Đừng bao giờ chạy theo tốc độ mà đánh đổi sự chính xác."),
    ], "Cụm rất đắt giá trong bài đọc & viết luận."),
    ("on the verge of", "collocation", "", "C1", "Work & News", [
        ("đang trên bờ vực, sắp sửa xảy ra (thành công hoặc khủng hoảng)", "The lab is on the verge of a major battery breakthrough.", "Phòng thí nghiệm đang đứng trước ngưỡng cửa đột phá lớn về pin."),
    ], "Đi với Danh từ hoặc V-ing."),
    ("in light of", "collocation", "", "C1", "TOEIC Core", [
        ("xét theo, căn cứ vào (tình hình/thông tin mới)", "In light of recent feedback, we extended the return window to 60 days.", "Căn cứ theo phản hồi gần đây, chúng tôi gia hạn đổi trả lên 60 ngày."),
    ], "Cụm mở đầu email doanh nghiệp rất trang trọng."),
    ("with regard to", "collocation", "", "B2", "TOEIC Core", [
        ("liên quan đến, về vấn đề (= regarding)", "I am writing with regard to your invoice dated April 15.", "Tôi viết thư liên quan đến hóa đơn ngày 15 tháng 4 của bạn."),
    ], "Cũng hay dùng 'with respect to' / 'in regard to'."),
    ("on top of that", "collocation", "", "B1", "Communication", [
        ("không những thế, thêm vào đó nữa là", "The hotel was spotless, and on top of that, breakfast was complimentary.", "Khách sạn sạch bóng, và hơn thế nữa bữa sáng còn miễn phí."),
    ], "Cụm nối nhấn mạnh ý cộng thêm rất tự nhiên."),
    ("at first glance", "idiom", "", "B2", "Communication", [
        ("thoạt nhìn ban đầu (nhưng xét kỹ thì khác)", "At first glance the chart looks complex, but the trend is simple.", "Thoạt nhìn biểu đồ có vẻ phức tạp nhưng xu hướng lại rất đơn giản."),
    ], "Rất phổ biến trong phân tích & bài đọc."),
    ("in the nick of time", "idiom", "", "B2", "Daily Life", [
        ("vừa kịp sát nút phút chót trước khi quá trễ", "We submitted the grant application in the nick of time.", "Chúng tôi đã nộp hồ sơ xin tài trợ vừa kịp sát nút."),
    ], "Phiên bản sống động hơn của 'just in time'."),
    ("out of the ordinary", "idiom", "", "B2", "Daily Life", [
        ("khác thường, bất thường nổi bật", "Did you notice anything out of the ordinary during the inspection?", "Bạn có thấy gì bất thường trong đợt kiểm tra không?"),
    ], "Thường dùng trong câu hỏi hoặc phủ định."),
    ("second thoughts", "idiom", "", "B2", "Decision & Shopping", [
        ("sự phân vân, nghi ngờ lại quyết định vừa đưa ra", "I'm having second thoughts about buying such an expensive coat.", "Tôi đang hơi phân vân không biết có nên mua chiếc áo đắt vậy không."),
    ], "Hay đi với 'have second thoughts about'."),
    ("on the house", "idiom", "", "B2", "Daily Life & Service", [
        ("miễn phí do nhà hàng/quán mời khách", "Since it's your birthday, dessert is on the house tonight!", "Vì hôm nay là sinh nhật bạn nên món tráng miệng nhà hàng xin mời miễn phí!"),
    ], "Rất hay gặp trong phim ảnh & hội thoại nhà hàng."),
    ("pick up the tab", "idiom", "pick", "B2", "Shopping & Money", [
        ("đứng ra trả hóa đơn bữa ăn/đồ uống cho cả bàn", "Don't worry about the bill—the client insisted on picking up the tab.", "Đừng lo hóa đơn—khách hàng khăng khăng muốn trả cho cả bàn."),
    ], "Tương đương 'foot the bill' trong ngữ cảnh ăn uống."),
    ("cut corners", "idiom", "cut", "B2", "Work & Business", [
        ("làm ẩu, đốt cháy giai đoạn để tiết kiệm thời gian hoặc chi phí", "Cutting corners on testing almost always causes bigger bugs later.", "Làm ẩu khâu kiểm thử gần như chắc chắn gây ra lỗi lớn hơn về sau."),
    ], "Thành ngữ kinh doanh rất phổ biến."),
    ("get one's act together", "idiom", "get", "B2", "Work & Daily", [
        ("chấn chỉnh lại tác phong, sắp xếp lại mọi thứ cho nghiêm túc quy củ", "We need to get our act together before the audit next month.", "Chúng ta cần chấn chỉnh lại quy củ trước đợt kiểm toán tháng tới."),
    ], "Khẩu ngữ rất tự nhiên trong phim & podcast."),
    ("pull strings", "idiom", "pull", "C1", "Work & Communication", [
        ("dùng mối quan hệ quen biết để tác động, nhờ vả việc gì", "He didn't pull any strings—he earned the scholarship purely on merit.", "Anh ấy không nhờ vả quan hệ nào cả—anh ấy giành học bổng hoàn toàn bằng thực lực."),
    ], "Thành ngữ đời sống & công sở."),
    ("read between the lines", "idiom", "read", "B2", "Communication", [
        ("hiểu ẩn ý sâu xa đằng sau lời nói hoặc văn bản", "Reading between the lines, it sounds like they may postpone the launch.", "Hiểu ẩn ý trong thư thì có vẻ họ sắp lùi ngày ra mắt."),
    ], "Cụm cực hay dùng khi phân tích email & phát biểu."),
    ("see eye to eye", "idiom", "see", "B2", "Communication", [
        ("hoàn toàn đồng quan điểm với ai (thường đi với 'with sb')", "We don't always see eye to eye on design, but we respect each other.", "Chúng tôi không phải lúc nào cũng đồng quan điểm thiết kế nhưng luôn tôn trọng nhau."),
    ], "Thường dùng ở thể phủ định hoặc câu hỏi."),
    ("sit on the fence", "idiom", "sit", "B2", "Communication", [
        ("đứng giữa nước đôi, chần chừ không chọn phe hay ra quyết định", "You can't sit on the fence forever—we need a clear decision today.", "Bạn không thể lưỡng lự mãi được—hôm nay chúng ta cần quyết định rõ ràng."),
    ], "Thành ngữ tranh luận phổ biến."),
    ("speak of the devil", "idiom", "", "B2", "Communication", [
        ("vừa nhắc Tào Tháo thì Tào Tháo đến!", "Speak of the devil—here comes Alex right now!", "Vừa nhắc Tào Tháo xong—Alex tới ngay kìa!"),
    ], "Câu nói đùa vui vẻ siêu phổ biến khi ai đó vừa được nhắc tên thì xuất hiện."),
    ("through thick and thin", "idiom", "", "B2", "Daily Life", [
        ("đồng cam cộng khổ, sát cánh bên nhau dù thuận lợi hay khó khăn", "Our founding partners stood together through thick and thin.", "Các đối tác sáng lập đã sát cánh bên nhau qua mọi thăng trầm."),
    ], "Cụm từ giàu cảm xúc."),
    ("turn a blind eye", "idiom", "turn", "C1", "Work & Formal", [
        ("nhắm mắt làm ngơ trước sai phạm hoặc vấn đề rõ rành rành", "Management cannot turn a blind eye to workplace safety violations.", "Ban quản lý không thể nhắm mắt làm ngơ trước vi phạm an toàn lao động."),
    ], "Đi với 'to + vấn đề'."),
    ("weather the storm", "idiom", "weather", "C1", "Work & Business", [
        ("vững vàng vượt qua cơn bão khủng hoảng hoặc giai đoạn khó khăn", "Strong cash reserves helped the airline weather the storm.", "Nguồn tiền dự trữ dồi dào giúp hãng hàng không trụ vững qua khủng hoảng."),
    ], "Rất hay xuất hiện trong báo chí tài chính."),
    ("in full swing", "idiom", "", "B2", "Work & Events", [
        ("đang diễn ra sôi nổi nhất, ở giai đoạn cao trào nhất", "By 10 a.m., the annual job fair was already in full swing.", "Đến 10 giờ sáng, hội chợ việc làm thường niên đã diễn ra vô cùng sôi nổi."),
    ], "Thường đi với 'be in full swing'."),
    ("from time to time", "collocation", "", "B1", "Daily Life", [
        ("thỉnh thoảng, đôi lúc (= occasionally)", "We review our vocabulary decks from time to time to keep them fresh.", "Chúng tôi ôn lại các bộ từ vựng thỉnh thoảng để nhớ sâu."),
    ], "Đồng nghĩa với 'now and then'."),
    ("little by little", "collocation", "", "A2", "Daily Life & Study", [
        ("từng chút một, dần dần theo thời gian (= gradually)", "Little by little, your listening comprehension becomes effortless.", "Từng chút một, khả năng nghe hiểu của bạn sẽ trở nên nhẹ nhàng tự nhiên."),
    ], "Tương đương 'step by step'."),
    ("step by step", "collocation", "", "A2", "Work & Study", [
        ("từng bước một theo trình tự rõ ràng", "The guide walks you through the setup step by step.", "Tài liệu hướng dẫn bạn cài đặt từng bước một."),
    ], "Rất phổ biến trong bài hướng dẫn."),
    ("day by day", "collocation", "", "A2", "Daily Life", [
        ("ngày qua ngày, từng ngày một", "Her spoken fluency is improving day by day.", "Độ trôi chảy khi nói của cô ấy đang tiến bộ từng ngày."),
    ], "Cụm trạng ngữ thời gian cơ bản."),
    ("face to face", "collocation", "", "A2", "Communication", [
        ("mặt đối mặt, gặp trực tiếp (= in person)", "Complex negotiations often work better face to face.", "Những cuộc đàm phán phức tạp thường hiệu quả hơn khi gặp trực tiếp."),
    ], "Rất hay gặp trong TOEIC và đời sống."),
    ("side by side", "collocation", "", "B1", "Daily Life & Work", [
        ("kề vai sát cánh, đặt cạnh nhau để so sánh", "Compare the two quotes side by side before choosing a vendor.", "Hãy đặt hai báo giá cạnh nhau để so sánh trước khi chọn nhà cung cấp."),
    ], "Cụm rất quen trong công việc và giao tiếp."),
    ("hand in hand", "idiom", "", "B2", "Work & Communication", [
        ("đi đôi với nhau, gắn bó chặt chẽ song hành", "Great vocabulary and daily listening practice go hand in hand.", "Vốn từ vựng tốt và luyện nghe mỗi ngày luôn song hành với nhau."),
    ], "Hay đi với động từ 'go hand in hand'."),
    ("at first", "collocation", "", "A2", "Daily Life", [
        ("lúc ban đầu (sau đó có sự thay đổi)", "At first the British accent sounded fast, but now I understand it clearly.", "Ban đầu giọng Anh nghe hơi nhanh nhưng giờ tôi đã hiểu rõ."),
    ], "Trái nghĩa ngữ cảnh: 'in the end' / 'eventually'."),
    ("at last", "collocation", "", "A2", "Daily Life", [
        ("cuối cùng thì cũng (sau thời gian dài chờ đợi = finally)", "At last, the revised design has been approved!", "Cuối cùng thì bản thiết kế chỉnh sửa cũng đã được duyệt!"),
    ], "Mang sắc thái nhẹ nhõm, vui mừng."),
    ("by chance", "collocation", "", "B1", "Daily Life", [
        ("tình cờ, ngẫu nhiên (= by coincidence)", "Did you happen to see my notebook by chance?", "Bạn có tình cờ thấy cuốn sổ của tôi không?"),
    ], "Thường dùng trong câu hỏi lịch sự."),
    ("for instance", "collocation", "", "B1", "Communication & Writing", [
        ("chẳng hạn như, ví dụ như (= for example)", "Many phrasal verbs are separable—for instance, 'try something on'.", "Nhiều cụm động từ có thể tách rời—chẳng hạn như 'try something on'."),
    ], "Cụm đưa ví dụ trang nhã tương đương 'for example'."),
    ("in fact", "collocation", "", "A2", "Communication", [
        ("thực tế là, thực ra là (dùng để nhấn mạnh hoặc đính chính)", "The course isn't difficult—in fact, beginners love it!", "Khóa học không hề khó—thực tế là người mới rất thích nó!"),
    ], "Cụm nối cực kỳ phổ biến trong bài nói."),
    ("in other words", "collocation", "", "B1", "Communication", [
        ("nói cách khác là (diễn giải lại cho dễ hiểu hơn)", "The position is hybrid—in other words, two days in the office and three at home.", "Vị trí làm việc kết hợp—nói cách khác là hai ngày ở văn phòng và ba ngày ở nhà."),
    ], "Rất hay dùng trong giảng dạy & thuyết trình."),
    ("on the whole", "collocation", "", "B2", "Communication", [
        ("xét tổng thể, nhìn chung thì", "On the whole, customer feedback on the redesign has been overwhelmingly positive.", "Nhìn chung, phản hồi khách hàng về giao diện mới hết sức tích cực."),
    ], "Tương đương 'all in all' / 'overall'."),
    ("above all", "collocation", "", "B1", "Communication", [
        ("trên hết, quan trọng hơn cả là", "Above all, stay consistent even if you only study ten minutes a day.", "Trên hết, hãy duy trì đều đặn dù mỗi ngày chỉ học mười phút."),
    ], "Cụm nhấn mạnh cực hay."),
    ("after all", "collocation", "", "B1", "Communication", [
        ("dù sao đi nữa, xét cho cùng thì (đưa lý do giải thích)", "Take a short break—after all, you've been coding since 8 a.m.", "Nghỉ một lát đi—dù sao bạn cũng đã code từ 8 giờ sáng rồi."),
    ], "Rất tự nhiên trong hội thoại."),
    ("as a result", "collocation", "", "B1", "TOEIC Core", [
        ("kết quả là, do đó (= therefore)", "We streamlined checkout; as a result, sales jumped by 18%.", "Chúng tôi tinh gọn bước thanh toán; kết quả là doanh số tăng vọt 18%."),
    ], "Đi với 'of + danh từ' khi tạo thành cụm giới từ 'as a result of'."),
    ("as a result of", "collocation", "", "B1", "TOEIC Core", [
        ("do kết quả của, bởi vì (+ Cụm danh từ)", "Production paused briefly as a result of a power outage.", "Sản xuất tạm dừng ngắn do sự cố mất điện."),
    ], "Cụm giới từ chuẩn trong TOEIC Part 5–7."),
    ("in terms of", "collocation", "", "B1", "Work & Analysis", [
        ("xét về mặt, về phương diện gì đó", "In terms of battery life, this model beats every competitor.", "Xét về thời lượng pin, mẫu máy này đánh bại mọi đối thủ."),
    ], "Cụm phân tích phổ biến bậc nhất trong cả văn nói và viết."),
    ("in case of", "collocation", "", "B1", "TOEIC Core", [
        ("trong trường hợp xảy ra (+ Danh từ)", "In case of emergency, use the stairs instead of the elevator.", "Trong trường hợp khẩn cấp, hãy dùng cầu thang bộ thay vì thang máy."),
    ], "Phân biệt với 'in case + Mệnh đề' (phòng khi)."),
    ("on account of", "collocation", "", "B2", "TOEIC Core", [
        ("bởi vì, do (+ Cụm danh từ = because of)", "The outdoor concert was moved indoors on account of heavy wind.", "Buổi hòa nhạc ngoài trời được chuyển vào trong nhà do gió lớn."),
    ], "Cụm trang trọng hay gặp trong TOEIC Part 5–6."),
    ("in favor of", "collocation", "", "B2", "Work & Decision", [
        ("ủng hộ, tán thành phương án nào đó", "The majority of staff voted in favor of flexible working hours.", "Đa số nhân viên bỏ phiếu ủng hộ giờ làm việc linh hoạt."),
    ], "Trái nghĩa với 'opposed to' / 'against'."),
    ("at the latest", "collocation", "", "B2", "TOEIC Core", [
        ("chậm nhất là vào lúc (hạn chót)", "Please submit your travel receipts by Friday at the latest.", "Vui lòng nộp hóa đơn công tác chậm nhất là thứ Sáu."),
    ], "Rất hay ra trong TOEIC Part 3, 4 & email."),
    ("at no extra cost", "collocation", "", "B1", "Shopping & TOEIC", [
        ("không mất thêm phụ phí nào cả", "Gift wrapping is included at no extra cost.", "Dịch vụ gói quà được bao gồm mà không tính thêm phí."),
    ], "Cụm quảng cáo bán lẻ cực phổ biến."),
    ("in the long term", "collocation", "", "B1", "Work & Finance", [
        ("về lâu dài, trong dài hạn", "Automated testing pays off hugely in the long term.", "Kiểm thử tự động mang lại lợi ích cực lớn về lâu dài."),
    ], "Tương đương 'in the long run'."),
    ("make room for", "collocation", "make", "B1", "Daily Life & Shopping", [
        ("dọn chỗ, nhường không gian cho thứ gì mới", "The boutique is discounting winter coats to make room for spring styles.", "Cửa hàng đang giảm giá áo khoác đông để lấy chỗ cho mẫu mùa xuân."),
    ], "Rất hay gặp trong thông báo xả kho & sắp xếp văn phòng."),
    ("catch up", "collocation", "catch", "B1", "Communication", [
        ("trò chuyện cập nhật tin tức; bắt kịp tiến độ", "Let's catch up over coffee next week.", "Tuần tới hẹn cà phê nói chuyện cập nhật nhé."),
    ], "Dạng cụm quen thuộc."),
    ("take one's time", "idiom", "take", "A2", "Daily Life", [
        ("cứ từ từ thong thả, không cần vội vàng", "Take your time choosing—there's no rush at all.", "Bạn cứ từ từ chọn nhé—không cần vội chút nào."),
    ], "Câu nói cực lịch sự trong mua sắm và giao tiếp."),
    ("waste of time", "collocation", "", "A2", "Daily Life", [
        ("lãng phí thời gian vô ích", "Memorizing random word lists without context is a waste of time.", "Học thuộc danh sách từ rời rạc không có ngữ cảnh là lãng phí thời gian."),
    ], "Collocation siêu phổ biến."),
    ("worth a try", "collocation", "", "B1", "Daily Life", [
        ("đáng để thử một phen", "It's free for 14 days, so it's definitely worth a try.", "Dùng thử miễn phí 14 ngày nên chắc chắn rất đáng thử."),
    ], "Cũng hay nói 'worth a shot'."),
    ("worth a shot", "idiom", "", "B2", "Communication", [
        ("đáng để thử vận may / thử sức xem sao", "The scholarship is competitive, but it's still worth a shot!", "Học bổng cạnh tranh cao nhưng vẫn rất đáng để thử sức!"),
    ], "Khẩu ngữ tự nhiên hơn của 'worth a try'."),
    ("bear in mind", "idiom", "bear", "B2", "Work & Communication", [
        ("ghi nhớ, lưu ý trong đầu điều gì đó (= keep in mind)", "Bear in mind that the store closes at 6 p.m. on Sundays.", "Hãy nhớ rằng cửa hàng đóng cửa lúc 6 giờ chiều Chủ nhật."),
    ], "Rất phổ biến trong thông báo & TOEIC."),
    ("keep in mind", "collocation", "keep", "B1", "Work & Communication", [
        ("nhớ kỹ, lưu tâm điều gì đó khi quyết định", "Keep in mind that prices exclude local sales tax.", "Lưu ý rằng mức giá chưa bao gồm thuế bán hàng địa phương."),
    ], "Rất hay gặp trong hướng dẫn và hội thoại."),
    ("come to a conclusion", "collocation", "come", "B2", "Work & Academic", [
        ("đi đến kết luận cuối cùng", "After analyzing the logs, we came to a clear conclusion.", "Sau khi phân tích nhật ký hệ thống, chúng tôi đã đi đến kết luận rõ ràng."),
    ], "Tương đương 'reach a conclusion'."),
    ("reach an agreement", "collocation", "reach", "B1", "TOEIC Core", [
        ("đạt được thỏa thuận chung giữa các bên", "Both sides hope to reach an agreement before the weekend.", "Cả hai bên hy vọng đạt được thỏa thuận trước cuối tuần."),
    ], "Collocation đàm phán kinh điển của TOEIC."),
    ("meet a requirement", "collocation", "meet", "B1", "TOEIC Core", [
        ("đáp ứng đủ tiêu chuẩn, điều kiện yêu cầu", "All applicants must meet the minimum language requirements.", "Tất cả ứng viên phải đáp ứng yêu cầu ngoại ngữ tối thiểu."),
    ], "Chú ý động từ: 'meet requirements / expectations / deadlines'."),
    ("meet expectations", "collocation", "meet", "B1", "TOEIC Core", [
        ("đáp ứng đúng kỳ vọng đề ra", "The new model not only met expectations—it exceeded them.", "Mẫu sản phẩm mới không chỉ đạt kỳ vọng mà còn vượt xa mong đợi."),
    ], "Đi cặp phổ biến: 'meet / exceed expectations'."),
    ("place an order", "collocation", "place", "A2", "TOEIC Core", [
        ("đặt hàng (mua hàng trực tuyến hoặc từ nhà cung cấp)", "Customers can place an order online 24 hours a day.", "Khách hàng có thể đặt hàng trực tuyến 24 giờ mỗi ngày."),
    ], "Collocation bắt buộc nhớ trong TOEIC thương mại."),
    ("issue a refund", "collocation", "issue", "B2", "TOEIC Core", [
        ("tiến hành hoàn tiền lại cho khách hàng", "We will issue a full refund within five business days.", "Chúng tôi sẽ hoàn đủ tiền trong vòng năm ngày làm việc."),
    ], "Cụm chuẩn trong email CSKH TOEIC."),
    ("file a complaint", "collocation", "file", "B2", "TOEIC Core", [
        ("nộp đơn khiếu nại chính thức", "Passengers can file a complaint online if luggage is lost.", "Hành khách có thể gửi khiếu nại trực tuyến nếu thất lạc hành lý."),
    ], "Collocation chuẩn: file + a complaint / claim / report."),
    ("make a reservation", "collocation", "make", "A2", "TOEIC Core", [
        ("đặt bàn nhà hàng, đặt phòng khách sạn hoặc đặt chỗ trước", "I'd like to make a reservation for four at 7:30 p.m.", "Tôi muốn đặt bàn cho bốn người lúc 7 giờ 30 tối."),
    ], "Cụm cơ bản cực hay ra trong TOEIC Part 2 & Part 3."),
    ("make an appointment", "collocation", "make", "A2", "TOEIC Core", [
        ("đặt lịch hẹn (bác sĩ, tư vấn viên, đối tác)", "Please call our clinic to make an appointment in advance.", "Vui lòng gọi phòng khám để đặt lịch hẹn trước."),
    ], "Collocation chuẩn: make + an appointment."),
    ("give a presentation", "collocation", "give", "B1", "TOEIC Core", [
        ("thực hiện một bài thuyết trình", "She's giving a presentation on sustainable packaging at 2 p.m.", "Cô ấy sẽ thuyết trình về bao bì bền vững lúc 2 giờ chiều."),
    ], "Cũng dùng 'deliver a presentation'."),
    ("conduct a survey", "collocation", "conduct", "B1", "TOEIC Core", [
        ("tiến hành một cuộc khảo sát ý kiến", "HR conducted an anonymous survey to measure job satisfaction.", "Phòng Nhân sự tiến hành khảo sát ẩn danh để đo mức độ hài lòng."),
    ], "Đồng nghĩa thân mật: 'carry out a survey'."),
    ("launch a campaign", "collocation", "launch", "B1", "Work & Marketing", [
        ("khởi động một chiến dịch quảng bá/truyền thông", "The team will launch a social media campaign next week.", "Nhóm sẽ khởi động chiến dịch mạng xã hội vào tuần tới."),
    ], "Collocation marketing quen thuộc."),
    ("boost productivity", "collocation", "boost", "B2", "Work & Business", [
        ("thúc đẩy tăng năng suất làm việc", "Short focus sprints can dramatically boost productivity.", "Những phiên tập trung ngắn có thể tăng mạnh năng suất làm việc."),
    ], "Cụm kinh doanh hiện đại rất thông dụng."),
    ("bridge the gap", "idiom", "bridge", "B2", "Work & Communication", [
        ("thu hẹp khoảng cách, làm cầu nối giữa hai nhóm/trình độ", "Bilingual subtitles bridge the gap between textbook and real speech.", "Phụ đề song ngữ thu hẹp khoảng cách giữa sách giáo khoa và lời nói thực tế."),
    ], "Rất hay xuất hiện trong TED Talks & IELTS."),
    ("gain momentum", "collocation", "gain", "B2", "Work & News", [
        ("lấy đà phát triển mạnh mẽ, ngày càng lan rộng", "Electric vehicle adoption continues to gain momentum globally.", "Việc sử dụng xe điện tiếp tục tăng tốc mạnh mẽ trên toàn cầu."),
    ], "Collocation báo chí & kinh tế C1."),
    ("strike a balance", "collocation", "strike", "B2", "Work & Daily", [
        ("tìm được sự cân bằng hài hòa giữa hai yếu tố", "It's vital to strike a balance between work and personal life.", "Tìm được sự cân bằng giữa công việc và cuộc sống cá nhân là điều thiết yếu."),
    ], "Đi với 'between A and B'."),
    ("raise awareness", "collocation", "raise", "B1", "Work & Media", [
        ("nâng cao nhận thức cộng đồng về một vấn đề", "The documentary helped raise awareness about ocean plastics.", "Bộ phim tài liệu giúp nâng cao nhận thức về rác thải nhựa đại dương."),
    ], "Collocation siêu phổ biến trong IELTS & video TED."),
    ("make ends meet", "idiom", "make", "B2", "Shopping & Money", [
        ("đủ sống trang trải chi tiêu hàng tháng", "Part-time tutoring helped him make ends meet during college.", "Việc dạy kèm bán thời gian giúp anh ấy đủ trang trải thời đại học."),
    ], "Rất hay gặp trong ngữ cảnh tài chính."),
    ("at the forefront of", "collocation", "", "C1", "Work & Tech", [
        ("đi tiên phong, dẫn đầu trong một lĩnh vực", "Their research lab is at the forefront of clean energy technology.", "Phòng nghiên cứu của họ đang dẫn đầu về công nghệ năng lượng sạch."),
    ], "Cụm trang trọng C1."),
    ("in the spotlight", "idiom", "", "B2", "Media & News", [
        ("trở thành tâm điểm chú ý của công chúng/truyền thông", "Data security is back in the spotlight after the latest breach.", "Bảo mật dữ liệu lại trở thành tâm điểm chú ý sau vụ rò rỉ mới nhất."),
    ], "Thường gặp trong báo chí & truyền thông."),
    ("around the corner", "idiom", "", "B1", "Daily Life & Work", [
        ("sắp sửa đến gần ngay trước mắt (thời gian); ngay góc phố bên cạnh", "The holiday shopping season is right around the corner!", "Mùa mua sắm lễ hội sắp sửa tới ngay trước mắt rồi!"),
    ], "Hay đi với 'just / right around the corner'."),
    ("off the beaten track", "idiom", "", "B2", "Travel", [
        ("nơi hẻo lánh ít khách du lịch, hoang sơ độc đáo", "We love discovering cozy cafés off the beaten track.", "Chúng tôi thích khám phá những quán cà phê ấm cúng ít người biết."),
    ], "Ở Mỹ còn nói 'off the beaten path'."),
    ("cost-effective", "collocation", "", "B2", "TOEIC Core", [
        ("hiệu quả về mặt chi phí, tiết kiệm mà vẫn đạt kết quả tốt", "Cloud hosting proved far more cost-effective than buying servers.", "Lưu trữ đám mây tỏ ra tiết kiệm chi phí hơn nhiều so với mua máy chủ."),
    ], "Tính từ ghép cực kỳ phổ biến trong TOEIC Part 5–7."),
    ("hands-on", "collocation", "", "B2", "Work & Study", [
        ("thực hành trực tiếp, thực chiến cầm tay chỉ việc", "The bootcamp focuses on hands-on projects rather than dry theory.", "Khóa học tập trung vào dự án thực chiến thay vì lý thuyết khô khan."),
    ], "Rất phổ biến trong giáo dục & công nghệ."),
    ("long-term", "collocation", "", "B1", "Work & Finance", [
        ("dài hạn, có tầm nhìn lâu dài", "We value long-term partnerships over quick one-off deals.", "Chúng tôi coi trọng quan hệ đối tác dài hạn hơn các thương vụ chớp nhoáng."),
    ], "Trái nghĩa với 'short-term'."),
    ("up front", "collocation", "", "B2", "Shopping & Finance", [
        ("trả trước toàn bộ ngay từ đầu; thẳng thắn rõ ràng ngay từ đầu", "There are no hidden fees—all costs are stated up front.", "Không có phí ẩn—mọi chi phí đều được nêu rõ ngay từ đầu."),
    ], "Cũng có thể viết liền 'upfront'."),
    ("get away with", "idiom", "get", "B2", "Communication", [
        ("làm điều sai mà trót lọt không bị xử phạt", "He got away with skipping the rehearsal because the speech went smoothly.", "Anh ấy trót lọt bỏ buổi tổng duyệt vì bài phát biểu diễn ra trôi chảy."),
    ], "Cụm khẩu ngữ rất phổ biến."),
]


# Additional compact phrasal verbs & collocations batch to comfortably exceed 500+ total unique phrases!
EXTRA_PHRASAL_VERBS: List[Tuple[str, str, List[str], bool, str, str, str, str, str]] = [
    # (phrase, baseVerb, particles, separable, cefr, category, meaningVi, exEn, exVi)
    ("account for", "account", ["for"], False, "B2", "Work & Data", "chiếm tỷ lệ bao nhiêu; giải thích lý do cho điều gì", "Mobile traffic now accounts for 72% of all visits.", "Lưu lượng di động hiện chiếm 72% tổng lượt truy cập."),
    ("act on", "act", ["on"], False, "B2", "Work & Business", "hành động ngay theo thông tin, lời khuyên hoặc phản hồi", "We acted on user feedback and simplified the navigation bar.", "Chúng tôi đã hành động theo phản hồi người dùng và tinh gọn thanh điều hướng."),
    ("adhere to", "adhere", ["to"], False, "C1", "TOEIC Core", "tuân thủ nghiêm ngặt (quy định, tiêu chuẩn, hợp đồng)", "All contractors must adhere to our safety regulations.", "Tất cả nhà thầu phải tuân thủ nghiêm ngặt quy định an toàn."),
    ("agree on", "agree", ["on"], False, "B1", "Communication", "thống nhất được cùng một điểm chung hoặc quyết định", "Both teams agreed on a May 15 release date.", "Cả hai nhóm đã thống nhất ngày phát hành là 15 tháng 5."),
    ("aim for", "aim", ["for"], False, "B1", "Work & Study", "đặt mục tiêu hướng tới con số hoặc chuẩn mực cụ thể", "Aim for 850+ on your next TOEIC exam by reviewing daily.", "Hãy đặt mục tiêu 850+ kỳ thi TOEIC tới bằng cách ôn tập mỗi ngày."),
    ("allow for", "allow", ["for"], False, "B2", "Work & Planning", "tính đến, dự trù trước (rủi ro, thời gian phát sinh)", "Always allow for extra travel time during rush hour.", "Hãy luôn dự trù thêm thời gian di chuyển vào giờ cao điểm."),
    ("amount to", "amount", ["to"], False, "B2", "Work & Finance", "lên tới tổng cộng; tương đương với", "Repair bills amounted to more than the value of the old car.", "Hóa đơn sửa chữa lên tới mức lớn hơn cả giá trị chiếc xe cũ."),
    ("answer for", "answer", ["for"], False, "C1", "Work & Legal", "chịu trách nhiệm giải trình về sai sót hoặc hậu quả", "Managers must answer for any major budget overruns.", "Quản lý phải chịu trách nhiệm giải trình về mọi khoản vượt ngân sách lớn."),
    ("appeal to", "appeal", ["to"], False, "B2", "Marketing & Daily", "thu hút, hấp dẫn đối tượng khách hàng nào đó", "Minimalist packaging really appeals to younger shoppers.", "Bao bì tối giản thực sự thu hút nhóm khách hàng trẻ."),
    ("apply for", "apply", ["for"], False, "A2", "TOEIC Core", "nộp đơn xin (việc làm, học bổng, thẻ thành viên, visa)", "Over 120 candidates applied for the product designer role.", "Hơn 120 ứng viên đã nộp đơn vào vị trí thiết kế sản phẩm."),
    ("approve of", "approve", ["of"], False, "B1", "Communication", "tán thành, đồng tình với ý tưởng hoặc hành động", "The board unanimously approved of the expansion plan.", "Hội đồng quản trị nhất trí tán thành kế hoạch mở rộng."),
    ("arrive at", "arrive", ["at"], False, "B1", "Travel & Work", "đến nơi (địa điểm nhỏ); đạt tới (quyết định, thỏa thuận)", "After two hours of discussion, we arrived at a fair compromise.", "Sau hai giờ thảo luận, chúng tôi đã đạt được thỏa hiệp công bằng."),
    ("ask for", "ask", ["for"], False, "A1", "Daily Life", "yêu cầu, xin (trợ giúp, hóa đơn, giảm giá, thông tin)", "Don't hesitate to ask for a receipt at checkout.", "Đừng ngại xin hóa đơn tại quầy thanh toán."),
    ("attend to", "attend", ["to"], False, "B2", "TOEIC Core", "xử lý, chăm lo, phục vụ (khách hàng, công việc gấp)", "A technician will attend to the air conditioner shortly.", "Kỹ thuật viên sẽ sớm xử lý chiếc máy điều hòa."),
    ("back down", "back", ["down"], False, "B2", "Communication", "nhượng bộ, lùi bước không còn giữ lập trường cứng rắn", "Neither side was willing to back down during wage talks.", "Không bên nào chịu nhượng bộ trong cuộc đàm phán tiền lương."),
    ("bank on", "bank", ["on"], False, "C1", "Work & Daily", "đặt kỳ vọng chắc chắn, trông cậy hoàn toàn vào (= count on)", "Don't bank on sunny weather in London—bring an umbrella!", "Đừng trông chờ trời nắng ở London—hãy mang theo ô nhé!"),
    ("base on", "base", ["on"], True, "B1", "Work & Study", "dựa trên cơ sở, căn cứ vào (dữ liệu, bằng chứng)", "We base our product roadmap directly on customer interviews.", "Chúng tôi xây dựng lộ trình sản phẩm dựa trực tiếp trên phỏng vấn khách hàng."),
    ("belong to", "belong", ["to"], False, "A2", "Daily Life", "thuộc về ai/tổ chức nào", "That umbrella by the door belongs to someone from accounting.", "Chiếc ô cạnh cửa kia là của ai đó bên phòng kế toán."),
    ("benefit from", "benefit", ["from"], False, "B1", "TOEIC Core", "hưởng lợi từ, thu được lợi ích từ điều gì", "Learners of all levels benefit from shadowing native speakers.", "Người học ở mọi trình độ đều hưởng lợi từ việc luyện nói đuổi theo người bản xứ."),
    ("blend in", "blend", ["in"], False, "B2", "Daily Life & Design", "hòa lẫn, tiệp vào môi trường xung quanh không gây lạc lõng", "The glass extension blends in seamlessly with the historic building.", "Phần mở rộng bằng kính hòa hợp mượt mà với tòa nhà cổ."),
    ("blow over", "blow", ["over"], False, "C1", "Communication", "qua đi, lắng xuống mà không để lại hậu quả lớn (tranh cãi, cơn bão)", "Give it a few days—this minor controversy will soon blow over.", "Chờ vài ngày đi—tranh cãi nhỏ này sẽ sớm lắng xuống thôi."),
    ("boil down to", "boil", ["down", "to"], False, "C1", "Communication", "tóm gọn cốt lõi lại là do (= come down to)", "Most interview nerves boil down to a lack of rehearsal.", "Phần lớn sự hồi hộp khi phỏng vấn cốt lõi là do thiếu luyện tập trước."),
    ("bottle up", "bottle", ["up"], True, "B2", "Communication", "kìm nén cảm xúc trong lòng không nói ra", "Don't bottle up your frustration—talk openly with your manager.", "Đừng giữ bức xúc trong lòng—hãy trao đổi cởi mở với quản lý."),
    ("bounce back", "bounce", ["back"], False, "B2", "Work & Daily", [
        ("phục hồi nhanh chóng, bật dậy mạnh mẽ sau cú sốc hoặc thua lỗ", "Tourism bounced back strongly after international borders reopened.", "Ngành du lịch bật dậy mạnh mẽ sau khi biên giới quốc tế mở cửa lại.")
    ][0][0], "Tourism bounced back strongly after international borders reopened.", "Ngành du lịch bật dậy mạnh mẽ sau khi biên giới quốc tế mở cửa lại."),
    ("break away", "break", ["away"], False, "B2", "Work & Daily", "tách ra khỏi tập thể, thoát khỏi lối mòn cũ", "A group of engineers broke away to form an independent AI lab.", "Một nhóm kỹ sư đã tách ra lập phòng nghiên cứu AI độc lập."),
    ("break even", "break", ["even"], False, "B2", "Work & Finance", "hòa vốn (doanh thu vừa đủ bù chi phí, chưa lãi chưa lỗ)", "The new café expects to break even within its first ten months.", "Quán cà phê mới dự kiến hòa vốn trong mười tháng đầu tiên."),
    ("bring in", "bring", ["in"], True, "B1", "Work & Business", "mang lại (doanh thu); mời thêm chuyên gia từ ngoài vào; ban hành luật", "The holiday campaign brought in over $200,000 in new revenue.", "Chiến dịch lễ hội mang về hơn 200.000 đô doanh thu mới."),
    ("bring on", "bring", ["on"], True, "B2", "Daily Life & Work", "gây ra (cơn đau, căng thẳng); chào đón thử thách ('Bring it on!')", "Too much screen time late at night can bring on a headache.", "Xem màn hình quá nhiều vào đêm muộn có thể gây đau đầu."),
    ("brush off", "brush", ["off"], True, "B2", "Communication", "phớt lờ, gạt bỏ nhanh lời chỉ trích hoặc sự cố không để tâm", "She brushed off the harsh comment and finished her talk gracefully.", "Cô ấy bỏ ngoài tai lời nhận xét gay gắt và hoàn thành bài nói duyên dáng."),
    ("buckle down", "buckle", ["down"], False, "B2", "Study & Work", "tập trung cao độ, xắn tay vào học/làm nghiêm túc", "With the exam just three weeks away, it's time to buckle down.", "Chỉ còn ba tuần nữa là tới kỳ thi, đã đến lúc dốc sức học nghiêm túc."),
    ("bump up", "bump", ["up"], True, "B2", "Shopping & Work", "nâng tăng lên (giá cả, hạn mức, hạng ghế máy bay)", "They bumped us up to business class because economy was full!", "Họ nâng hạng chúng tôi lên thương gia vì khoang phổ thông đã kín!"),
    ("butt in", "butt", ["in"], False, "B2", "Communication", "chen ngang, xen vào chuyện người khác một cách bất lịch sự", "Sorry to butt in, but your Uber just pulled up outside.", "Xin lỗi vì xen ngang nhưng xe Uber của bạn vừa đỗ ngoài cửa."),
    ("call out", "call", ["out"], True, "B2", "Communication", "lên tiếng chỉ trích công khai; gọi to tên ai đó", "Customers called out the brand for shrinking package sizes.", "Khách hàng lên tiếng phê bình thương hiệu vì thu nhỏ kích cỡ gói hàng."),
    ("care for", "care", ["for"], False, "B1", "Daily Life", "chăm sóc ai đó; thích/muốn dùng gì (lịch sự: Would you care for tea?)", "Would you care for a cup of green tea while you wait?", "Bạn có muốn dùng một tách trà xanh trong lúc chờ không?"),
    ("carry over", "carry", ["over"], True, "B2", "Work & Finance", "chuyển tiếp sang kỳ sau (ngày phép thừa, số dư, nhiệm vụ)", "Employees may carry over up to five unused vacation days.", "Nhân viên có thể chuyển tối đa năm ngày phép chưa dùng sang năm sau."),
    ("cash out", "cash", ["out"], False, "B2", "Work & Finance", "rút tiền mặt ra khỏi tài khoản đầu tư, cổ phiếu hoặc ví điện tử", "Early investors cashed out after the company went public.", "Các nhà đầu tư sớm đã rút vốn chốt lời sau khi công ty lên sàn."),
    ("cater to", "cater", ["to"], False, "B2", "TOEIC Core", "phục vụ đúng nhu cầu đặc thù của một nhóm khách hàng", "Our menu caters to both vegan and gluten-free diners.", "Thực đơn của chúng tôi phục vụ cả thực khách ăn chay lẫn không gluten."),
    ("check over", "check", ["over"], True, "B1", "Work & Office", "kiểm tra rà soát cẩn thận xem có lỗi gì không", "Always check over your invoice before approving payment.", "Hãy luôn kiểm tra kỹ hóa đơn trước khi duyệt thanh toán."),
    ("chill out", "chill", ["out"], False, "B1", "Daily Life", "thư giãn nghỉ ngơi xả stress (khẩu ngữ thân mật)", "Let's chill out on the balcony after dinner.", "Ăn tối xong ra ban công ngồi thư giãn nhé."),
    ("clamp down on", "clamp", ["down", "on"], False, "C1", "News & Legal", "siết chặt kiểm soát, mạnh tay chấn chỉnh hành vi vi phạm", "Regulators are clamping down on misleading subscription renewals.", "Cơ quan quản lý đang siết chặt việc gia hạn gói thuê bao gây hiểu lầm."),
    ("clear out", "clear", ["out"], True, "B1", "Daily Life & Shopping", "dọn sạch sẽ phòng/tủ; bán tháo xả sạch hàng tồn kho", "We need to clear out the storage room before renovation starts.", "Chúng ta cần dọn sạch phòng kho trước khi bắt đầu sửa chữa."),
    ("close in on", "close", ["in", "on"], False, "C1", "Business & News", "tiến sát gần tới mục tiêu hoặc mốc kỷ lục", "Our app is closing in on one million active learners.", "Ứng dụng của chúng tôi đang tiến sát mốc một triệu người học hoạt động."),
    ("come along", "come", ["along"], False, "B1", "Daily Life & Work", "đi cùng; tiến triển khá tốt; tình cờ xuất hiện cơ hội", "How is the website redesign coming along?", "Việc thiết kế lại trang web đang tiến triển thế nào rồi?"),
    ("come apart", "come", ["apart"], False, "B1", "Shopping & Daily", "bong rời ra thành từng mảnh (vì kém chất lượng)", "The zipper came apart the very first time I wore the bag.", "Khóa kéo bung ra ngay lần đầu tiên tôi đeo chiếc túi."),
    ("come by", "come", ["by"], False, "B2", "Daily Life", "ghé qua thăm; kiếm được thứ gì đó hiếm (hard to come by)", "Reliable vintage cameras are getting harder to come by.", "Máy ảnh cổ còn bền tốt ngày càng khó tìm."),
    ("come into", "come", ["into"], False, "B2", "Work & Finance", "được thừa kế tiền tài; bắt đầu đi vào hoạt động/hiệu lực", "New privacy rules will come into force next January.", "Các quy định quyền riêng tư mới sẽ có hiệu lực từ tháng Giêng tới."),
    ("comply with", "comply", ["with"], False, "B2", "TOEIC Core", "tuân thủ đúng (quy định, tiêu chuẩn, yêu cầu pháp lý)", "All imported electronics must comply with EU safety standards.", "Mọi thiết bị điện tử nhập khẩu phải tuân thủ tiêu chuẩn an toàn châu Âu."),
    ("consist of", "consist", ["of"], False, "B1", "TOEIC Core", "bao gồm, được cấu tạo bởi các thành phần nào", "The TOEIC test consists of 200 multiple-choice questions.", "Bài thi TOEIC gồm 200 câu hỏi trắc nghiệm."),
    ("contribute to", "contribute", ["to"], False, "B1", "TOEIC Core", "đóng góp vào, góp phần tạo nên kết quả nào đó", "Clear audio and accurate subtitles contribute to faster learning.", "Âm thanh rõ và phụ đề chuẩn góp phần giúp học nhanh hơn."),
    ("cope with", "cope", ["with"], False, "B2", "Work & Daily", "đương đầu, xoay xở vượt qua tình huống căng thẳng", "Deep breathing helps me cope with pre-exam anxiety.", "Hít thở sâu giúp tôi vượt qua cảm giác lo âu trước kỳ thi."),
    ("crack down on", "crack", ["down", "on"], False, "C1", "News & Legal", "trấn áp mạnh tay, xử lý nghiêm các vi phạm", "Platforms are cracking down on counterfeit luxury goods.", "Các sàn thương mại đang mạnh tay xử lý hàng hiệu giả mạo."),
    ("crop up", "crop", ["up"], False, "B2", "Work & Daily", "bất ngờ phát sinh (vấn đề, câu hỏi = come up)", "A few unexpected formatting issues cropped up before launch.", "Vài lỗi định dạng bất ngờ phát sinh ngay trước giờ ra mắt."),
    ("cut across", "cut", ["across"], False, "B2", "Daily Life & Work", "đi tắt băng qua; vượt qua ranh giới giữa nhiều nhóm khác nhau", "Good design principles cut across every industry.", "Những nguyên tắc thiết kế tốt đều đúng với mọi ngành nghề."),
    ("cut back", "cut", ["back"], True, "B2", "Work & Finance", "cắt giảm chi tiêu, sản lượng hoặc tần suất", "We're cutting back on printed flyers to save paper.", "Chúng tôi đang cắt giảm tờ rơi in ấn để tiết kiệm giấy."),
    ("deal in", "deal", ["in"], False, "B2", "Work & Business", "kinh doanh, buôn bán mặt hàng cụ thể nào đó", "Their family company deals in organic coffee beans.", "Công ty gia đình họ chuyên kinh doanh hạt cà phê hữu cơ."),
    ("delve into", "delve", ["into"], False, "C1", "Study & Media", "đi sâu phân tích, đào sâu tìm hiểu một chủ đề", "In today's episode, we'll delve into the psychology of habit building.", "Trong tập hôm nay, chúng ta sẽ đi sâu vào tâm lý xây dựng thói quen."),
    ("derive from", "derive", ["from"], False, "C1", "Academic & Formal", "bắt nguồn từ, xuất phát từ", "Many English business terms derive from Latin and French.", "Nhiều thuật ngữ kinh doanh tiếng Anh bắt nguồn từ tiếng Latin và Pháp."),
    ("die out", "die", ["out"], False, "B2", "Science & Culture", "tuyệt chủng, dần biến mất không còn tồn tại", "Paper boarding passes are slowly dying out as mobile passes take over.", "Thẻ lên máy bay giấy đang dần biến mất khi thẻ điện tử lên ngôi."),
    ("dig up", "dig", ["up"], True, "B2", "Work & News", "đào lên; tìm moi ra được thông tin/tài liệu cũ", "Can you dig up the invoice from last November?", "Bạn có thể tìm lại giúp tôi hóa đơn từ tháng 11 năm ngoái không?"),
    ("dine out", "dine", ["out"], False, "B1", "Daily Life", "đi ăn tối ngoài nhà hàng (trang trọng hơn 'eat out')", "We love dining out at small family-run bistros when we travel.", "Chúng tôi thích ăn tối ở các quán nhỏ gia đình khi đi du lịch."),
    ("dispose of", "dispose", ["of"], False, "B2", "TOEIC Core", "vứt bỏ, xử lý rác thải/tài liệu mật đúng quy cách", "Please dispose of old batteries at the designated recycling bin.", "Vui lòng bỏ pin cũ vào đúng thùng tái chế quy định."),
    ("dive into", "dive", ["into"], False, "B1", "Work & Media", [
        ("nhảy bổ vào làm ngay đầy hào hứng; đi thẳng vào nội dung chính", "Let's dive right into today's top ten shopping idioms!", "Hãy đi thẳng vào mười thành ngữ mua sắm hàng đầu hôm nay!")
    ][0][0], "Let's dive right into today's top ten shopping idioms!", "Hãy đi thẳng vào mười thành ngữ mua sắm hàng đầu hôm nay!"),
    ("do up", "do", ["up"], True, "B2", "Daily Life & Fashion", "cài nút/kéo khóa áo; tân trang sửa sang lại nhà cửa", "Do up your jacket—the wind is freezing today.", "Kéo khóa áo khoác lên đi—hôm nay gió lạnh buốt đấy."),
    ("double down on", "double", ["down", "on"], False, "C1", "Work & Strategy", "tăng gấp đôi cam kết/đầu tư vào chiến lược đang làm", "The brand is doubling down on short-form video tutorials.", "Thương hiệu đang dồn lực gấp đôi vào các video hướng dẫn ngắn."),
    ("draw on", "draw", ["on"], False, "B2", "Work & Study", "vận dụng, dựa vào (kinh nghiệm, kiến thức, nguồn vốn sẵn có)", "She drew on ten years of teaching experience to design the course.", "Cô ấy vận dụng mười năm kinh nghiệm giảng dạy để thiết kế khóa học."),
    ("drift off", "drift", ["off"], False, "B2", "Daily Life", "từ từ chìm vào giấc ngủ; lơ đãng mất tập trung", "Listening to soft rain sounds helps me drift off quickly.", "Nghe tiếng mưa nhẹ giúp tôi nhanh chóng chìm vào giấc ngủ."),
    ("drop in", "drop", ["in"], False, "B1", "Daily Life", "ghé tạt qua chơi không báo trước (= drop by)", "Drop in anytime you're in the neighborhood!", "Lúc nào đi ngang khu này cứ ghé qua chơi nhé!"),
    ("drum up", "drum", ["up"], True, "C1", "Work & Marketing", "khuấy động, thu hút thêm (khách hàng, sự ủng hộ, doanh số)", "We're running a referral contest to drum up new business.", "Chúng tôi tổ chức chương trình giới thiệu để thu hút khách hàng mới."),
    ("dwell on", "dwell", ["on"], False, "C1", "Communication", "cứ mãi day dứt, suy nghĩ luẩn quẩn về chuyện buồn/lỗi cũ", "Don't dwell on one missed question—keep moving forward.", "Đừng mãi băn khoăn về một câu làm sai—hãy cứ tiến về phía trước."),
    ("engage in", "engage", ["in"], False, "B2", "TOEIC Core", "tham gia tích cực vào (hoạt động, đàm phán, đối thoại)", "Students learn faster when they actively engage in speaking practice.", "Học viên tiến bộ nhanh hơn khi tích cực tham gia luyện nói."),
    ("factor in", "factor", ["in"], True, "B2", "Work & Finance", "tính gộp thêm yếu tố nào đó vào phép tính/kế hoạch", "Remember to factor in shipping fees when comparing prices.", "Nhớ tính gộp cả phí vận chuyển khi so sánh giá."),
    ("fade away", "fade", ["away"], False, "B1", "Daily Life", "dần mờ nhạt rồi biến mất hẳn", "Without regular spaced repetition, newly learned words quickly fade away.", "Nếu không ôn lặp ngắt quãng, từ mới học sẽ nhanh chóng phai mờ."),
    ("fall back on", "fall", ["back", "on"], False, "C1", "Work & Daily", "dùng đến phương án dự phòng khi kế hoạch chính thất bại", "It's smart to keep an emergency fund to fall back on.", "Giữ sẵn quỹ dự phòng để phòng thân là việc rất khôn ngoan."),
    ("flesh out", "flesh", ["out"], True, "C1", "Work & Writing", "bổ sung chi tiết cụ thể để làm rõ một bản phác thảo/ý tưởng", "Great outline—now let's flesh out section two with real examples.", "Dàn ý rất tốt—giờ hãy bổ sung ví dụ thực tế cho phần hai."),
    ("focus on", "focus", ["on"], False, "A2", "Work & Study", "tập trung chú trọng vào điều gì", "Focus on understanding natural rhythm rather than every single syllable.", "Hãy tập trung hiểu nhịp điệu tự nhiên thay vì từng âm tiết đơn lẻ."),
    ("follow through", "follow", ["through"], False, "B2", "Work & Business", "làm tới nơi tới chốn, thực hiện trọn vẹn lời đã hứa", "Good intentions matter, but following through builds real trust.", "Ý định tốt rất quý nhưng làm đến nơi đến chốn mới tạo dựng niềm tin."),
    ("frown upon", "frown", ["upon"], False, "C1", "Work & Culture", "không tán thành, không khuyến khích (hành vi thiếu chuẩn mực)", "Checking your phone during client meetings is frowned upon.", "Xem điện thoại trong lúc họp với khách hàng không được đánh giá cao."),
    ("get back", "get", ["back"], True, "A1", "Daily Life", "quay về nhà; lấy lại được đồ đã mất", "What time did you get back from the airport last night?", "Tối qua mấy giờ bạn mới từ sân bay về tới nhà?"),
    ("get off", "get", ["off"], False, "A2", "Travel & Work", "xuống xe (buýt, tàu, máy bay); tan làm", "What time do you get off work on Fridays?", "Thứ Sáu mấy giờ bạn tan làm?"),
    ("get on", "get", ["on"], False, "A2", "Travel & Daily", "lên xe buýt/tàu; tiến triển/hòa thuận (Anh-Anh)", "Make sure you get on the southbound express train.", "Đảm bảo bạn lên đúng chuyến tàu nhanh hướng nam."),
    ("get out", "get", ["out"], False, "A2", "Daily Life", "đi ra ngoài; bước khỏi ô tô; tin đồn lộ ra ngoài", "Let's get out of the office and eat lunch in the park.", "Ra khỏi văn phòng và ăn trưa ngoài công viên đi."),
    ("get up", "get", ["up"], False, "A1", "Daily Life", "thức dậy ra khỏi giường; đứng dậy", "I get up at 6 a.m. to fit in thirty minutes of English.", "Tôi dậy lúc 6 giờ sáng để tranh thủ học tiếng Anh 30 phút."),
    ("give in to", "give", ["in", "to"], False, "B2", "Shopping & Daily", "chiều theo, không cưỡng lại được (cám dỗ mua sắm, áp lực)", "Try not to give in to impulse shopping during midnight flash sales.", "Cố gắng đừng chiều theo cơn mua sắm bốc đồng trong các đợt sale nửa đêm."),
    ("go after", "go", ["after"], False, "B2", "Work & Career", "chủ động theo đuổi mục tiêu, hợp đồng hoặc công việc mơ ước", "She decided to go after the senior manager position.", "Cô ấy quyết định ứng tuyển theo đuổi vị trí quản lý cấp cao."),
    ("go against", "go", ["against"], False, "B2", "Work & Legal", "đi ngược lại (quy định, nguyên tắc, xu hướng)", "Sharing internal files goes against company security policy.", "Chia sẻ tệp nội bộ đi ngược lại chính sách bảo mật công ty."),
    ("go for", "go", ["for"], False, "B1", "Shopping & Daily", "chọn lấy (món đồ, lựa chọn); cố gắng đạt được", "I think I'll go for the navy blue jacket instead of the black one.", "Tôi nghĩ mình sẽ chọn chiếc áo khoác xanh navy thay vì màu đen."),
    ("go with", "go", ["with"], False, "B1", "Shopping & Fashion", "phối hợp ăn khớp, hợp màu/kiểu với nhau; chọn phương án nào", "Those white sneakers go with almost everything in your closet.", "Đôi giày trắng đó phối hợp với hầu như mọi đồ trong tủ của bạn."),
    ("go without", "go", ["without"], False, "B2", "Daily Life", "nhịn, chấp nhận sống thiếu thứ gì đó (= do without)", "I can't go without water during a long hike.", "Tôi không thể thiếu nước trong một chuyến leo núi dài."),
    ("hand back", "hand", ["back"], True, "A2", "Daily Life & Study", "đưa trả lại tận tay ai đó", "The receptionist handed back my passport after checking in.", "Lễ tân đưa trả lại hộ chiếu sau khi làm thủ tục nhận phòng."),
    ("hand down", "hand", ["down"], True, "B2", "Culture & Legal", "truyền lại cho thế hệ sau; tuyên án/ban hành phán quyết", "This watch was handed down to me by my grandfather.", "Chiếc đồng hồ này được ông nội truyền lại cho tôi."),
    ("head back", "head", ["back"], False, "B1", "Daily Life", "quay trở về nơi xuất phát", "It's starting to drizzle—let's head back to the hotel.", "Trời bắt đầu mưa phùn rồi—quay về khách sạn thôi."),
    ("head for", "head", ["for"], False, "B1", "Travel & Business", "tiến thẳng về hướng nào đó; đang hướng tới kết quả gì", "The economy appears to be heading for a steady recovery.", "Nền kinh tế dường như đang tiến tới đà phục hồi ổn định."),
    ("help out", "help", ["out"], True, "A2", "Daily Life & Work", "giúp một tay khi ai đó đang bận hoặc gặp khó", "Thanks so much for helping out with the event setup!", "Cảm ơn rất nhiều vì đã phụ một tay chuẩn bị sự kiện!"),
    ("hit back", "hit", ["back"], False, "B2", "Communication & News", "đáp trả mạnh mẽ trước lời chỉ trích hoặc đối thủ", "The brand hit back at rumors with transparent lab test results.", "Thương hiệu đáp trả tin đồn bằng kết quả kiểm nghiệm minh bạch."),
    ("hold out", "hold", ["out"], False, "B2", "Work & Shopping", "kiên nhẫn chờ đợi (ưu đãi/kết quả tốt hơn); cầm cự", "Many shoppers are holding out for Black Friday discounts.", "Nhiều người mua đang kiên nhẫn chờ đợi đợt giảm giá Black Friday."),
    ("hook up", "hook", ["up"], True, "B2", "Tech & Daily", "kết nối dây cáp/thiết bị vào hệ thống; giới thiệu kết nối giúp", "Can you help me hook up the projector to my laptop?", "Bạn giúp tôi kết nối máy chiếu với laptop được không?"),
    ("insist on", "insist", ["on"], False, "B1", "Communication", "khăng khăng yêu cầu, nhất quyết giữ vững quan điểm", "They insisted on paying for our taxi to the airport.", "Họ khăng khăng đòi trả tiền taxi ra sân bay cho chúng tôi."),
    ("interfere with", "interfere", ["with"], False, "B2", "TOEIC Core", "gây cản trở, làm nhiễu hoặc ảnh hưởng xấu đến việc gì", "Loud notifications can easily interfere with deep concentration.", "Thông báo ồn ào rất dễ làm gián đoạn sự tập trung sâu."),
    ("invest in", "invest", ["in"], False, "B1", "Work & Finance", "đầu tư (tiền bạc, thời gian, công sức) vào thứ mang lại giá trị lâu dài", "Investing in a good ergonomic chair pays off every single workday.", "Đầu tư một chiếc ghế công thái học tốt mang lại lợi ích mỗi ngày làm việc."),
    ("keep down", "keep", ["down"], True, "B1", "Work & Daily", "giữ ở mức thấp (chi phí, tiếng ồn)", "Remote operations help keep overhead costs down.", "Vận hành từ xa giúp giữ chi phí cố định ở mức thấp."),
    ("key in", "key", ["in"], True, "B1", "Tech & Office", "nhập dữ liệu/mật khẩu bằng bàn phím", "Simply key in your confirmation number to print your ticket.", "Chỉ cần nhập mã xác nhận để in vé của bạn."),
    ("kick in", "kick", ["in"], False, "B2", "Daily Life & Finance", "bắt đầu có hiệu lực, bắt đầu phát huy tác dụng (giảm giá, thuốc, quy định)", "The 15% loyalty discount automatically kicks in at checkout.", "Mức giảm 15% cho thành viên tự động áp dụng khi thanh toán."),
    ("knock out", "knock", ["out"], True, "B2", "Work & Daily", "hoàn thành gọn lẹ một loạt việc; hạ đo ván; làm mất điện", "Let's knock out these three quick emails before lunch.", "Hãy xử lý gọn ba email ngắn này trước bữa trưa."),
    ("latch onto", "latch", ["onto"], False, "C1", "Trends & Media", "nhanh chóng bám theo, nắm bắt lấy một xu hướng/ý tưởng", "Tech reviewers immediately latched onto the phone's battery life.", "Giới đánh giá công nghệ lập tức chú ý đến thời lượng pin của chiếc máy."),
    ("laugh off", "laugh", ["off"], True, "B2", "Communication", "cười xòa cho qua chuyện ngại ngùng hoặc lời trêu chọc", "She laughed off the microphone glitch and kept presenting.", "Cô ấy cười xòa cho qua lỗi micro và tiếp tục thuyết trình."),
    ("lean towards", "lean", ["towards"], False, "B2", "Communication", "nghiêng về phía ủng hộ lựa chọn nào hơn", "I'm leaning towards the navy jacket, though the gray one is nice too.", "Tôi đang nghiêng về chiếc áo xanh navy dù chiếc xám cũng đẹp."),
    ("let on", "let", ["on"], False, "B2", "Communication", "để lộ ra, tiết lộ bí mật (thường dùng phủ định: don't let on)", "Don't let on that we're planning a surprise party for her!", "Đừng để lộ là chúng ta đang chuẩn bị tiệc bất ngờ cho cô ấy nhé!"),
    ("level off", "level", ["off"], False, "C1", "Work & Data", "chững lại, đi ngang ổn định sau giai đoạn tăng/giảm mạnh", "After soaring in Q1, sales began to level off in May.", "Sau khi tăng vọt quý 1, doanh số bắt đầu đi ngang ổn định vào tháng 5."),
    ("light up", "light", ["up"], True, "B1", "Daily Life", "thắp sáng lên; rạng rỡ hẳn lên (khuôn mặt)", "Her face lit up when she saw her TOEIC score report.", "Gương mặt cô ấy rạng rỡ hẳn lên khi nhìn thấy phiếu điểm TOEIC."),
    ("listen in", "listen", ["in"], False, "B2", "Communication", "nghe ké, dự thính một cuộc họp hoặc cuộc gọi", "New trainees are welcome to listen in on client onboarding calls.", "Thực tập sinh mới được hoan nghênh dự thính các cuộc gọi hướng dẫn khách hàng."),
    ("live on", "live", ["on"], False, "B1", "Daily Life & Money", "sống dựa vào (mức thu nhập hoặc món ăn nào)", "How do students manage to live on such a tight budget in London?", "Sinh viên xoay xở sống thế nào với ngân sách eo hẹp như vậy ở London?"),
    ("lock in", "lock", ["in"], True, "B2", "Shopping & Business", "chốt cứng lại (mức giá tốt, lịch hẹn, hợp đồng)", "Book early to lock in the lowest hotel rate for summer.", "Đặt sớm để chốt mức giá khách sạn thấp nhất cho mùa hè."),
    ("look back on", "look", ["back", "on"], False, "B1", "Daily Life", "nhìn lại hồi tưởng về một kỷ niệm hoặc giai đoạn đã qua", "You'll look back on these study nights and feel proud.", "Bạn sẽ nhìn lại những buổi tối học bài này và thấy tự hào."),
    ("look into", "look", ["into"], False, "B1", "TOEIC Core", "xem xét kiểm tra sâu hơn", "We'll look into the shipping delay and update you soon.", "Chúng tôi sẽ kiểm tra sự chậm trễ giao hàng và cập nhật sớm."),
    ("look to", "look", ["to"], False, "B2", "Work & Business", "trông cậy vào ai; đang hướng tới mục tiêu làm gì (look to V)", "The company is looking to hire twenty bilingual specialists.", "Công ty đang hướng tới tuyển hai mươi chuyên viên song ngữ."),
    ("lose out", "lose", ["out"], False, "B2", "Work & Shopping", "bị thua thiệt, mất phần cơ hội vào tay người khác (lose out to)", "Small shops sometimes lose out to giant online retailers.", "Các cửa hàng nhỏ đôi khi bị mất khách vào tay các sàn bán lẻ lớn."),
    ("make for", "make", ["for"], False, "B2", "Travel & Daily", "tiến thẳng về phía nào; góp phần tạo nên kết quả tốt đẹp", "Short daily lessons make for a much more sustainable habit.", "Các bài học ngắn mỗi ngày tạo nên thói quen bền vững hơn nhiều."),
    ("make off with", "make", ["off", "with"], False, "C1", "News", "cuỗm lấy rồi tẩu thoát mất", "The thief made off with two display laptops before security arrived.", "Tên trộm đã cuỗm hai chiếc laptop trưng bày trước khi bảo vệ tới."),
    ("measure up", "measure", ["up"], False, "B2", "Work & Reviews", "đạt chuẩn, sánh bằng với kỳ vọng hoặc đối thủ", "Let's see if the budget headphones measure up to the flagship model.", "Hãy xem tai nghe giá mềm có sánh được với mẫu cao cấp không."),
    ("mull (sth) over", "mull", ["over"], True, "C1", "Communication", "suy ngẫm cân nhắc kỹ lưỡng một hồi (= think over)", "Take a couple of days to mull the proposal over.", "Hãy dành vài ngày suy ngẫm kỹ bản đề xuất."),
    ("nod off", "nod", ["off"], False, "B2", "Daily Life", "gục gật ngủ quên lúc nào không hay (= doze off)", "He nodded off on the commuter train and nearly missed his stop.", "Anh ấy ngủ gật trên tàu đi làm và suýt lỡ trạm xuống."),
    ("open up to", "open", ["up", "to"], False, "B1", "Communication", "cởi mở tâm sự thật lòng với ai đó", "Creating a safe environment helps teammates open up to feedback.", "Tạo môi trường an toàn giúp đồng đội cởi mở đón nhận góp ý."),
    ("opt for", "opt", ["for"], False, "B2", "Shopping & Work", "chọn lựa phương án nào đó (trang trọng hơn 'go for')", "Most travelers opt for direct flights even if they cost slightly more.", "Đa số hành khách chọn chuyến bay thẳng dù giá nhỉnh hơn chút."),
    ("pay into", "pay", ["into"], False, "B2", "Work & Finance", "nộp tiền vào tài khoản ngân hàng hoặc quỹ tiết kiệm/hưu trí", "She pays a fixed amount into her savings account every payday.", "Cô ấy trích cố định một khoản vào tài khoản tiết kiệm mỗi kỳ lương."),
    ("pay up", "pay", ["up"], False, "B2", "Shopping & Money", "trả hết tiền nợ ngay (thường sau khi bị nhắc nhở)", "The client finally paid up after receiving the second reminder.", "Khách hàng cuối cùng đã thanh toán sau khi nhận thư nhắc lần hai."),
    ("perk up", "perk", ["up"], False, "B2", "Daily Life", "tỉnh táo, tươi tỉnh phấn chấn trở lại", "A quick iced espresso always helps me perk up at 2 p.m.", "Một ly espresso đá luôn giúp tôi tỉnh táo lại lúc 2 giờ chiều."),
    ("pick on", "pick", ["on"], False, "B2", "Communication", "hay bắt nạt, soi mói hoặc chọn đích danh ai đó làm mục tiêu", "Good managers give constructive coaching instead of picking on juniors.", "Quản lý giỏi sẽ hướng dẫn xây dựng thay vì soi mói nhân viên mới."),
    ("pile up", "pile", ["up"], False, "B1", "Work & Daily", "chất đống lên ngày càng nhiều (email, công việc, hóa đơn)", "Unread emails pile up fast when you take a week off.", "Email chưa đọc chất đống rất nhanh khi bạn nghỉ phép một tuần."),
    ("pin down", "pin", ["down"], True, "C1", "Work & Communication", "chốt chính xác (thời gian, nguyên nhân); buộc ai cam kết rõ ràng", "It's hard to pin down the exact cause of the intermittent bug.", "Khó mà xác định chính xác nguyên nhân của lỗi lúc bị lúc không."),
    ("plan on", "plan", ["on"], False, "B1", "Work & Daily", "dự định, lên kế hoạch sẽ làm việc gì (+ V-ing)", "We plan on releasing the dark-mode update next Friday.", "Chúng tôi dự định phát hành bản cập nhật giao diện tối vào thứ Sáu tới."),
    ("plug in", "plug", ["in"], True, "A2", "Tech & Daily", "cắm phích điện hoặc cáp sạc vào ổ cắm", "Make sure the monitor is plugged in firmly before restarting.", "Đảm bảo màn hình đã cắm điện chắc chắn trước khi khởi động lại."),
    ("point to", "point", ["to"], False, "B2", "Work & Analysis", "chỉ ra dấu hiệu, chứng tỏ điều gì đó", "All recent sales indicators point to a strong fourth quarter.", "Mọi chỉ số bán hàng gần đây đều cho thấy một quý 4 khởi sắc."),
    ("pour into", "pour", ["into"], False, "B2", "Work & Finance", "rót mạnh tiền vốn hoặc công sức vào dự án/lĩnh vực nào", "Tech giants are pouring billions into generative AI infrastructure.", "Các ông lớn công nghệ đang rót hàng tỷ đô vào hạ tầng AI tạo sinh."),
    ("press on", "press", ["on"], False, "B2", "Work & Daily", "kiên trì tiến bước tiếp bất chấp mệt mỏi hay trở ngại", "Despite the tight schedule, the crew pressed on and finished on time.", "Bất chấp lịch trình gấp, cả đội vẫn bền bỉ tiếp tục và hoàn thành đúng hạn."),
    ("price out", "price", ["out"], True, "C1", "Shopping & Finance", "đẩy giá cao đến mức ai đó không còn mua nổi (be priced out of)", "Rising rents have priced many small cafés out of downtown.", "Giá thuê tăng cao khiến nhiều quán cà phê nhỏ không còn trụ nổi ở trung tâm."),
    ("pull ahead", "pull", ["ahead"], False, "B2", "Work & Business", "vượt lên dẫn trước đối thủ trong cuộc đua", "Superior battery tech helped the brand pull ahead of its rivals.", "Công nghệ pin vượt trội giúp thương hiệu vượt lên dẫn trước đối thủ."),
    ("pull in", "pull", ["in"], True, "B2", "Work & Travel", "thu hút đông đảo (khách, lượt xem); xe/tàu chạy vào ga/bãi", "The flagship store pulls in thousands of shoppers every weekend.", "Cửa hàng chủ lực thu hút hàng nghìn khách mua sắm mỗi cuối tuần."),
    ("push for", "push", ["for"], False, "B2", "Work & Negotiation", "tích cực thúc đẩy, đấu tranh yêu cầu thông qua điều gì", "Employees are pushing for four-day summer Fridays.", "Nhân viên đang đề xuất chính sách làm việc linh hoạt thứ Sáu mùa hè."),
    ("push through", "push", ["through"], True, "B2", "Work & Business", "thúc đẩy thông qua nhanh (dự luật, dự án) dù có trở ngại", "The team pushed through the final bug fixes right before release.", "Nhóm đã dốc sức hoàn tất các bản vá cuối ngay trước giờ phát hành."),
    ("put down to", "put", ["down", "to"], True, "C1", "Communication", "cho rằng nguyên nhân là do (= attribute to)", "We put the sudden jump in sign-ups down to the viral YouTube review.", "Chúng tôi cho rằng lượt đăng ký tăng vọt là nhờ video review viral."),
    ("put out", "put", ["out"], True, "B1", "Work & Media", "phát hành, công bố nội dung; dập lửa", "The channel puts out two high-quality listening podcasts every week.", "Kênh phát hành hai tập podcast luyện nghe chất lượng cao mỗi tuần."),
    ("rattle off", "rattle", ["off"], True, "C1", "Communication", "đọc vanh vách một danh sách dài rất nhanh", "He can rattle off fifty phrasal verbs without pausing.", "Anh ấy có thể đọc vanh vách năm mươi cụm động từ không cần dừng."),
    ("refer to", "refer", ["to"], False, "B1", "TOEIC Core", "tham khảo (tài liệu); đề cập đến ai/cái gì", "Please refer to Appendix B for the complete pricing table.", "Vui lòng tham khảo Phụ lục B để xem bảng giá đầy đủ."),
    ("relate to", "relate", ["to"], False, "B1", "Communication", "đồng cảm, thấy giống mình; liên quan tới chủ đề gì", "Every language learner can relate to forgetting a word mid-sentence!", "Người học ngoại ngữ nào cũng đồng cảm với cảnh quên từ giữa câu!"),
    ("result in", "result", ["in"], False, "B1", "TOEIC Core", "dẫn tới kết quả, gây ra hậu quả (= lead to)", "Clearer product photos resulted in a 30% drop in return rates.", "Ảnh sản phẩm rõ nét hơn đã giúp giảm 30% tỷ lệ trả hàng."),
    ("result from", "result", ["from"], False, "B2", "TOEIC Core", "bắt nguồn từ nguyên nhân nào đó (ngược chiều với 'result in')", "Most billing errors result from manual data entry.", "Đa số lỗi hóa đơn bắt nguồn từ việc nhập liệu thủ công."),
    ("rev up", "rev", ["up"], True, "B2", "Work & Daily", "tăng tốc, khuấy động khí thế hoạt động mạnh lên", "Marketing is revving up promotions ahead of the holiday weekend.", "Phòng marketing đang đẩy mạnh khuyến mãi trước kỳ nghỉ lễ."),
    ("ring back", "ring", ["back"], True, "B1", "Communication", "gọi điện lại (Anh-Anh = call back)", "Sorry I missed your call—I'll ring you back after lunch.", "Xin lỗi tôi lỡ cuộc gọi—tôi sẽ gọi lại cho bạn sau bữa trưa."),
    ("roll in", "roll", ["in"], False, "B2", "Work & Business", "đổ về liên tục dồi dào (đơn hàng, phản hồi, tiền bạc)", "Five-star reviews started rolling in within hours of launch.", "Các đánh giá năm sao bắt đầu đổ về liên tục chỉ vài giờ sau khi ra mắt."),
    ("root for", "root", ["for"], False, "B2", "Communication", "cổ vũ nhiệt tình, mong ai đó thành công", "We're all rooting for you to hit 900 on your TOEIC exam!", "Tất cả chúng tôi đều cổ vũ bạn đạt mốc 900 TOEIC!"),
    ("rub off on", "rub", ["off", "on"], False, "B2", "Communication", "lan tỏa ảnh hưởng tích cực (hoặc thói quen) sang ai đó", "Her positive energy really rubs off on the entire office.", "Năng lượng tích cực của cô ấy thực sự lan tỏa tới cả văn phòng."),
    ("run by", "run", ["by"], True, "B2", "Work & Communication", "trình bày qua cho ai xem để xin ý kiến (run sth by sb)", "Let me run this draft by the legal team before publishing.", "Để tôi gửi bản nháp này qua đội pháp chế xem trước khi đăng."),
    ("run down", "run", ["down"], True, "B2", "Daily Life & Tech", "cạn pin/kiệt sức; xuống cấp; điểm nhanh danh sách", "My phone battery ran down to 5% during the commute.", "Pin điện thoại tôi tụt xuống còn 5% trên đường đi làm."),
    ("run out", "run", ["out"], False, "B1", "Daily Life & Work", "hết sạch, cạn kiệt; hết hạn (hợp đồng, thẻ)", "Hurry—the 40% coupon code runs out at midnight tonight!", "Nhanh lên—mã giảm giá 40% sẽ hết hạn vào nửa đêm nay!"),
    ("rush into", "rush", ["into"], False, "B2", "Shopping & Decision", "vội vàng hấp tấp lao vào quyết định khi chưa suy kỹ", "Don't rush into buying the first car you test-drive.", "Đừng vội vàng mua ngay chiếc xe đầu tiên bạn lái thử."),
    ("save on", "save", ["on"], False, "B1", "Shopping & Money", "tiết kiệm được chi phí cho khoản nào đó", "Switching to LED bulbs helps businesses save on electricity bills.", "Chuyển sang đèn LED giúp doanh nghiệp tiết kiệm hóa đơn tiền điện."),
    ("scrape by", "scrape", ["by"], False, "C1", "Shopping & Money", "sống chật vật vừa đủ qua ngày với thu nhập ít ỏi", "During his first year freelancing, he barely scraped by.", "Trong năm đầu làm tự do, anh ấy chật vật lắm mới đủ sống."),
    ("search for", "search", ["for"], False, "A2", "Daily Life & Tech", "tìm kiếm thông tin, món đồ hoặc cơ hội", "Use the filter bar to search for B1 British-accent videos.", "Dùng thanh lọc để tìm các video giọng Anh trình độ B1."),
    ("see about", "see", ["about"], False, "B2", "Work & Daily", "tìm hiểu xử lý, lo liệu sắp xếp việc gì đó", "I'll see about booking a larger meeting room for tomorrow.", "Tôi sẽ lo việc đặt phòng họp lớn hơn cho ngày mai."),
    ("sell off", "sell", ["off"], True, "B2", "Shopping & Finance", "bán tháo giá rẻ để giải phóng hàng tồn kho hoặc tài sản", "The store is selling off last season's sneakers at half price.", "Cửa hàng đang xả hàng giày mùa trước với giá chỉ còn một nửa."),
    ("set about", "set", ["about"], False, "B2", "Work & Daily", "bắt tay triển khai làm một việc gì đó (+ V-ing)", "The team immediately set about fixing the audio sync issue.", "Nhóm lập tức bắt tay vào sửa lỗi đồng bộ âm thanh."),
    ("settle on", "settle", ["on"], False, "B2", "Work & Shopping", "chốt chọn phương án cuối cùng sau khi cân nhắc nhiều lựa chọn", "After trying three layouts, we settled on the cleanest design.", "Sau khi thử ba bố cục, chúng tôi chốt chọn thiết kế gọn gàng nhất."),
    ("shave off", "shave", ["off"], True, "C1", "Shopping & Efficiency", "cắt giảm bớt một khoản nhỏ (giá tiền, thời gian xử lý)", "Caching cut load time and shaved off two full seconds per page.", "Bộ nhớ đệm giúp giảm thời gian tải xuống hẳn hai giây mỗi trang."),
    ("shop for", "shop", ["for"], False, "A2", "Shopping & Money", "đi mua sắm tìm mua món đồ cụ thể gì đó", "I'm shopping for a durable backpack for my business trips.", "Tôi đang tìm mua một chiếc ba lô bền cho các chuyến công tác."),
    ("show up", "show", ["up"], False, "B1", "Daily Life", "có mặt đúng hẹn hoặc bất ngờ xuất hiện", "Over ninety percent of registered guests showed up.", "Hơn chín mươi phần trăm khách đăng ký đã có mặt."),
    ("shrug off", "shrug", ["off"], True, "C1", "Communication", "nhún vai bỏ qua, không bận tâm tới lời chê hay thất bại nhỏ", "Great speakers shrug off tiny slips and keep going smoothly.", "Diễn giả giỏi sẽ bỏ qua lỗi vấp nhỏ và tiếp tục nói trôi chảy."),
    ("shut off", "shut", ["off"], True, "B1", "Tech & Daily", "ngắt, khóa hẳn nguồn (nước, ga, điện, thông báo)", "Shut off non-essential notifications during deep study blocks.", "Tắt các thông báo không cần thiết trong khung giờ học tập trung."),
    ("side with", "side", ["with"], False, "B2", "Communication", "đứng về phía, ủng hộ quan điểm của ai trong cuộc tranh luận", "Most reviewers sided with customers on the right-to-repair issue.", "Đa số chuyên gia đứng về phía khách hàng trong vấn đề quyền tự sửa chữa."),
    ("sign off", "sign", ["off"], False, "B2", "Work & Business", "ký duyệt chính thức (sign off on sth); kết thúc buổi phát sóng/email", "The director needs to sign off on the final print proof.", "Giám đốc cần ký duyệt bản in mẫu cuối cùng."),
    ("sink in", "sink", ["in"], False, "B2", "Communication", [
        ("dần thấm vào đầu, mới bắt đầu hiểu rõ ý nghĩa/cảm nhận thật sự", "Pause for a second and let that exciting news sink in!", "Dừng lại một giây để cảm nhận tin vui tuyệt vời đó nào!")
    ][0][0], "Pause for a second and let that exciting news sink in!", "Dừng lại một giây để cảm nhận tin vui tuyệt vời đó nào!"),
    ("sit through", "sit", ["through"], False, "B2", "Work & Daily", "ngồi chịu trận cho tới hết (buổi họp dài, bộ phim chán)", "Nobody wants to sit through a two-hour meeting with no agenda.", "Chẳng ai muốn ngồi hết cuộc họp hai tiếng không có chương trình rõ ràng."),
    ("skim through", "skim", ["through"], False, "B1", "Study & Reading", "đọc lướt nhanh để nắm ý chính tổng quan", "Skim through the questions first before reading the Part 7 passage.", "Hãy đọc lướt câu hỏi trước khi đọc đoạn văn Part 7."),
    ("sleep on", "sleep", ["on"], False, "B2", "Shopping & Decision", "để qua một đêm ngủ dậy rồi mới quyết định cho sáng suốt", "It's a big purchase—sleep on it and decide tomorrow morning.", "Đây là khoản mua lớn—cứ ngủ một giấc rồi sáng mai hãy quyết định."),
    ("slow down", "slow", ["down"], True, "A2", "Daily Life", "chậm lại", "You can slow down the video speed to 0.75x while shadowing.", "Bạn có thể giảm tốc độ video xuống 0.75x khi luyện shadowing."),
    ("smooth over", "smooth", ["over"], True, "B2", "Communication", "xoa dịu, dàn xếp êm đẹp mâu thuẫn hoặc hiểu lầm", "A quick personal apology helped smooth over the awkward situation.", "Lời xin lỗi chân thành giúp xoa dịu tình huống khó xử."),
    ("snap out of", "snap", ["out", "of"], False, "B2", "Communication", "nhanh chóng thoát khỏi tâm trạng chán nản, uể oải", "A brisk ten-minute walk helps me snap out of an afternoon slump.", "Đi bộ nhanh mười phút giúp tôi thoát khỏi cơn uể oải buổi chiều."),
    ("soak up", "soak", ["up"], True, "B2", "Study & Travel", "hấp thụ trọn vẹn (kiến thức, không khí, ánh nắng)", "Watching native vlogs is a fun way to soak up everyday idioms.", "Xem vlog người bản xứ là cách thú vị để hấp thụ thành ngữ đời thường."),
    ("sound out", "sound", ["out"], True, "C1", "Work & Communication", "thăm dò ý kiến ai trước khi chính thức đề xuất", "Let's sound out the regional managers before announcing the policy.", "Hãy thăm dò ý kiến các quản lý khu vực trước khi công bố chính sách."),
    ("spark off", "spark", ["off"], True, "C1", "News & Business", "châm ngòi, khơi mào một chuỗi sự kiện hoặc cuộc tranh luận sôi nổi", "The price cut sparked off a wave of upgrades across the industry.", "Đợt giảm giá đã khơi mào làn sóng nâng cấp khắp ngành."),
    ("specialize in", "specialize", ["in"], False, "B1", "TOEIC Core", "chuyên sâu về một lĩnh vực hoặc dòng sản phẩm cụ thể", "This boutique specializes in handmade leather travel bags.", "Cửa hàng này chuyên về túi du lịch da làm thủ công."),
    ("speed up", "speed", ["up"], True, "B1", "Work & Tech", "đẩy nhanh tốc độ", "Keyboard shortcuts really speed up your dictation workflow.", "Phím tắt giúp tăng tốc đáng kể quy trình luyện chép chính tả."),
    ("spin off", "spin", ["off"], True, "C1", "Work & Business", "tách mảng kinh doanh ra lập công ty con độc lập", "The conglomerate plans to spin off its cloud division next year.", "Tập đoàn dự định tách mảng điện toán đám mây thành công ty riêng năm tới."),
    ("spring up", "spring", ["up"], False, "B2", "News & Daily", "mọc lên nhanh chóng khắp nơi (quán xá, startup)", "Cozy specialty coffee shops have sprung up all over the district.", "Các quán cà phê đặc sản ấm cúng mọc lên khắp quận."),
    ("square away", "square", ["away"], True, "C1", "Work & Office", "giải quyết xong xuôi, sắp xếp ngăn nắp gọn gàng mọi việc", "Let's get the travel visas squared away well before the summit.", "Hãy lo xong xuôi visa công tác từ sớm trước hội nghị."),
    ("stand up to", "stand", ["up", "to"], False, "B2", "Communication & Products", "dũng cảm đứng lên đối đầu; chịu đựng bền bỉ (sản phẩm)", "This waterproof jacket really stands up to harsh winter rain.", "Chiếc áo khoác chống nước này thực sự bền bỉ dưới mưa đông khắc nghiệt."),
    ("stave off", "stave", ["off"], True, "C1", "Work & Health", "ngăn chặn, đẩy lùi tạm thời mối đe dọa hoặc cơn đói/mệt", "A handful of almonds helps stave off afternoon hunger.", "Một nắm hạnh nhân giúp đẩy lùi cơn đói buổi chiều."),
    ("steer clear of", "steer", ["clear", "of"], False, "B2", "Daily Life & Shopping", "tránh xa hoàn toàn thứ gì rắc rối hoặc kém chất lượng", "Steer clear of websites that don't show clear return policies.", "Hãy tránh xa các trang web không công khai chính sách đổi trả rõ ràng."),
    ("stem from", "stem", ["from"], False, "C1", "Formal & TOEIC", "bắt nguồn từ nguyên nhân sâu xa (= result from)", "Most listening confusion stems from connected speech in fast audio.", "Phần lớn khó khăn khi nghe bắt nguồn từ nối âm trong giọng nói nhanh."),
    ("step in", "step", ["in"], False, "B2", "Work & Daily", "can thiệp vào, đứng ra hỗ trợ kịp thời khi cần", "When the lead host lost her voice, her co-host stepped in seamlessly.", "Khi người dẫn chính mất giọng, người đồng dẫn đã kịp thời thay thế mượt mà."),
    ("stock up", "stock", ["up"], False, "B2", "Shopping & Money", "mua sắm tích trữ nhiều hàng dự phòng", "Shoppers stocked up ahead of the long holiday weekend.", "Người mua sắm tranh thủ mua tích trữ trước kỳ nghỉ lễ dài."),
    ("stop over", "stop", ["over"], False, "B1", "Travel", "quá cảnh, dừng chân nghỉ ngắn trên đường bay dài", "We stopped over in Doha for six hours on our way to London.", "Chúng tôi quá cảnh ở Doha sáu tiếng trên đường bay sang London."),
    ("straighten out", "straighten", ["out"], True, "B2", "Work & Communication", "chỉnh đốn lại, giải quyết rõ ràng rắc rối hoặc hiểu lầm", "One quick call with billing straightened everything out.", "Chỉ một cuộc gọi nhanh với bộ phận thanh toán đã giải quyết ổn thỏa mọi chuyện."),
    ("stretch out", "stretch", ["out"], True, "B1", "Daily Life & Finance", "duỗi người thư giãn; kéo giãn thời gian hoặc ngân sách cho đủ dùng", "Cooking at home helps stretch out your monthly grocery budget.", "Nấu ăn tại nhà giúp kéo giãn ngân sách đi chợ hàng tháng hiệu quả."),
    ("stumble upon", "stumble", ["upon"], False, "B2", "Daily Life & Study", "tình cờ bắt gặp một phát hiện thú vị (= come across)", "I stumbled upon an incredible free pronunciation guide online.", "Tôi tình cờ tìm thấy một tài liệu hướng dẫn phát âm miễn phí tuyệt vời."),
    ("subscribe to", "subscribe", ["to"], False, "A2", "Tech & Media", "đăng ký theo dõi kênh/bản tin hoặc mua gói định kỳ", "Millions of learners subscribe to BBC Learning English on YouTube.", "Hàng triệu người học theo dõi kênh BBC Learning English trên YouTube."),
    ("succeed in", "succeed", ["in"], False, "B1", "TOEIC Core", "thành công trong việc làm gì (+ V-ing)", "They succeeded in cutting shipping times in half.", "Họ đã thành công cắt giảm một nửa thời gian giao hàng."),
    ("suffer from", "suffer", ["from"], False, "B1", "Daily Life & Health", "chịu đựng, mắc phải (căn bệnh, tình trạng thiếu hụt)", "Many commuters suffer from eye strain after hours on screens.", "Nhiều người đi làm bị mỏi mắt sau nhiều giờ nhìn màn hình."),
    ("switch over to", "switch", ["over", "to"], False, "B2", "Tech & Work", "chuyển đổi hẳn sang dùng hệ thống, công cụ hoặc gói mới", "Our entire office switched over to cloud collaboration tools.", "Cả văn phòng chúng tôi đã chuyển hẳn sang công cụ làm việc đám mây."),
    ("take after", "take", ["after"], False, "B1", "Daily Life", "giống ai đó trong gia đình về ngoại hình hoặc tính cách", "She really takes after her mother—both are natural storytellers.", "Cô ấy thực sự giống mẹ—cả hai đều có năng khiếu kể chuyện bẩm sinh."),
    ("take down", "take", ["down"], True, "B1", "Office & Tech", "ghi chép lại; gỡ bỏ xuống", "The admin took down the outdated notice immediately.", "Quản trị viên đã gỡ bỏ thông báo lỗi thời ngay lập tức."),
    ("take to", "take", ["to"], False, "B2", "Daily Life", "nhanh chóng yêu thích, bắt nhịp quen ngay với ai/thứ gì", "Users took to the new interactive phrase chips right away.", "Người dùng lập tức yêu thích thanh gợi ý cụm từ tương tác mới."),
    ("talk through", "talk", ["through"], True, "B2", "Communication", "giải thích cặn kẽ từng bước bằng lời cho ai hiểu rõ", "Can you talk me through the new expense approval process?", "Bạn có thể giải thích chi tiết quy trình duyệt chi phí mới giúp tôi không?"),
    ("tear up", "tear", ["up"], True, "B1", "Daily Life", "xé vụn giấy/hợp đồng; rưng rưng nước mắt xúc động", "Don't tear up the receipt until you're sure the sweater fits!", "Đừng vội xé hóa đơn cho đến khi chắc chắn chiếc áo len mặc vừa!"),
    ("test out", "test", ["out"], True, "B1", "Tech & Shopping", "kiểm thử thực tế trước khi mua hoặc phát hành chính thức", "Let's test out the new feature on mobile screens too.", "Hãy kiểm thử tính năng mới trên cả màn hình điện thoại nữa."),
    ("think back", "think", ["back"], False, "B1", "Daily Life", "nhớ lại, hồi tưởng về quá khứ (think back to)", "Think back to how nervous you felt on your first day of work.", "Hãy nhớ lại xem ngày đầu tiên đi làm bạn đã hồi hộp thế nào."),
    ("think up", "think", ["up"], True, "B2", "Communication", "nghĩ ra, sáng tạo ra ý tưởng/cái cớ mới", "We need to think up a catchy slogan for the autumn sale.", "Chúng ta cần nghĩ ra một câu khẩu hiệu thật bắt tai cho đợt sale mùa thu."),
    ("throw in", "throw", ["in"], True, "B2", "Shopping & Negotiation", "tặng kèm thêm miễn phí vào đơn hàng để chốt giao dịch", "If you buy the camera today, we'll throw in a free memory card.", "Nếu bạn mua máy ảnh hôm nay, chúng tôi tặng kèm miễn phí thẻ nhớ."),
    ("tidy up", "tidy", ["up"], True, "A2", "Daily Life", "thu dọn ngăn nắp gọn gàng (rất phổ biến ở Anh-Anh)", "Take five minutes to tidy up your desk before logging off.", "Dành năm phút dọn gọn bàn làm việc trước khi tắt máy."),
    ("tie up", "tie", ["up"], True, "B2", "Work & Office", "buộc chặt lại; đang kẹt bận không nghe máy được (be tied up)", "I'm tied up in client calls until 4 p.m.—can we chat after?", "Tôi đang kẹt họp khách hàng tới 4 giờ chiều—sau đó nói chuyện được không?"),
    ("tone down", "tone", ["down"], True, "B2", "Communication", "nói dịu nhẹ bớt lại, giảm bớt tông gay gắt hoặc màu sắc chói", "Let's tone down the wording of the email so it sounds more polite.", "Hãy làm dịu lời văn trong email để nghe lịch sự hơn."),
    ("touch up", "touch", ["up"], True, "B2", "Daily Life & Design", "chỉnh sửa dặm lại vài chi tiết nhỏ cho hoàn hảo hơn", "We just need to touch up the paint near the reception desk.", "Chúng ta chỉ cần dặm lại chút sơn gần quầy lễ tân."),
    ("trade off", "trade", ["off"], True, "B2", "Work & Decision", "đánh đổi cái này để lấy cái kia (danh từ: trade-off)", "Budget phones often trade off camera zoom for longer battery life.", "Điện thoại giá mềm thường đánh đổi khả năng zoom để có pin trâu hơn."),
    ("tuck away", "tuck", ["away"], True, "B2", "Shopping & Daily", "cất giấu gọn gàng; để dành riêng một khoản tiền tiết kiệm", "She tucks away $200 every month for her travel fund.", "Cô ấy cất riêng 200 đô mỗi tháng cho quỹ du lịch."),
    ("turn away", "turn", ["away"], True, "B2", "Work & Events", "từ chối không cho vào (vì hết chỗ hoặc không đủ điều kiện)", "The venue was so packed they had to turn latecomers away.", "Hội trường đông kín đến mức họ phải từ chối khách đến muộn."),
    ("turn back", "turn", ["back"], False, "B1", "Travel & Daily", "quay đầu quay lại giữa chừng", "The fog grew so thick that the hikers decided to turn back.", "Sương mù dày đặc đến mức nhóm leo núi quyết định quay lại."),
    ("turn in", "turn", ["in"], True, "B1", "Work & Study", "nộp lại bài/thiết bị; đi ngủ", "Please turn in your visitor badge before exiting the building.", "Vui lòng trả lại thẻ khách trước khi ra khỏi tòa nhà."),
    ("turn off", "turn", ["off"], True, "A1", "Daily Life", "tắt thiết bị; làm ai đó mất cảm tình", "Slow-loading pages quickly turn online shoppers off.", "Trang web tải chậm nhanh chóng làm khách mua hàng mất hứng."),
    ("usher in", "usher", ["in"], True, "C1", "News & Tech", "mở ra một kỷ nguyên hoặc giai đoạn mới", "Generative AI has ushered in a new era of personalized learning.", "AI tạo sinh đã mở ra một kỷ nguyên mới của học tập cá nhân hóa."),
    ("wait out", "wait", ["out"], True, "B2", "Daily Life", "kiên nhẫn chờ cho tới khi sự việc khó chịu (mưa bão, kẹt xe) qua hẳn", "Let's grab coffee and wait out the downpour.", "Vào uống cà phê chờ cơn mưa lớn tạnh hẳn đã nhé."),
    ("ward off", "ward", ["off"], True, "C1", "Health & Business", "xua đuổi, phòng tránh ngăn ngừa điều xấu xảy ra", "Regular stretching helps ward off back pain at the office.", "Giãn cơ thường xuyên giúp phòng tránh đau lưng nơi văn phòng."),
    ("wash down", "wash", ["down"], True, "B2", "Daily Life", "uống nước chiêu kèm sau khi ăn; cọ rửa sạch bề mặt", "We washed down the street tacos with fresh lime soda.", "Chúng tôi uống soda chanh tươi kèm món bánh taco đường phố."),
    ("watch over", "watch", ["over"], False, "B2", "Daily Life", "trông nom, bảo vệ cẩn thận cho ai/vật gì", "Lifeguards watch over swimmers along the entire beach.", "Nhân viên cứu hộ quan sát bảo vệ người bơi dọc cả bãi biển."),
    ("wear down", "wear", ["down"], True, "B2", "Work & Daily", "làm hao mòn dần sức lực, sự kiên nhẫn hoặc vật liệu", "Long daily commutes can really wear you down over time.", "Việc đi làm xa mỗi ngày lâu dần thực sự làm bạn kiệt sức."),
    ("weed out", "weed", ["out"], True, "C1", "Work & HR", "sàng lọc loại bỏ bớt những mục/ứng viên không phù hợp", "Automated quizzes help weed out duplicate or low-quality entries.", "Bài kiểm tra tự động giúp lọc bỏ các mục trùng lặp hoặc kém chất lượng."),
    ("whip up", "whip", ["up"], True, "B2", "Daily Life & Work", "làm nhanh vèo ra món ăn hoặc bản demo trong thời gian ngắn", "Give me ten minutes and I'll whip up a quick prototype.", "Cho tôi mười phút, tôi sẽ dựng nhanh một bản mẫu thử."),
    ("widen out", "widen", ["out"], False, "B2", "Daily Life", "mở rộng dần ra", "The narrow trail widens out into a scenic overlook.", "Con đường mòn hẹp mở rộng ra một điểm ngắm cảnh tuyệt đẹp."),
    ("win back", "win", ["back"], True, "B2", "Work & Business", "giành lại (niềm tin, khách hàng cũ, thị phần đã mất)", "Faster support helped the brand win back disappointed users.", "Hỗ trợ nhanh hơn giúp thương hiệu lấy lại lòng tin từ khách hàng cũ."),
    ("wind up", "wind", ["up"], True, "B2", "Daily Life & Work", "cuối cùng lại rơi vào kết cục (= end up); kết thúc/giải thể công ty", "If you don't budget carefully, you'll wind up overspending.", "Nếu không lập ngân sách cẩn thận, cuối cùng bạn sẽ tiêu quá tay."),
    ("wipe down", "wipe", ["down"], True, "B1", "Daily Life", "lau sạch bề mặt bằng khăn ẩm", "Staff wipe down all gym machines after every class.", "Nhân viên lau sạch tất cả máy tập sau mỗi buổi học."),
    ("work off", "work", ["off"], True, "B2", "Daily Life & Health", "tập luyện để tiêu hao calo; làm việc trừ nợ", "I went for a long jog to work off that huge holiday dinner.", "Tôi đi chạy bộ một vòng dài để đốt calo bữa tiệc tối thịnh soạn."),
    ("work up", "work", ["up"], True, "B2", "Daily Life & Communication", "gom đủ (can đảm, sự thèm ăn); khiến ai kích động (worked up)", "Don't get worked up over minor typos—they're easy to fix.", "Đừng quá căng thẳng vì vài lỗi chính tả nhỏ—sửa rất dễ thôi."),
    ("write up", "write", ["up"], True, "B1", "Work & Office", "viết hoàn chỉnh thành văn bản chính thức (biên bản, báo cáo)", "I'll write up the meeting minutes and share them before 5 p.m.", "Tôi sẽ hoàn thiện biên bản cuộc họp và gửi trước 5 giờ chiều."),
    ("zone out", "zone", ["out"], False, "B2", "Daily Life & Study", "đơ người ra, thả hồn lên mây mất tập trung tạm thời", "I totally zoned out for a second—could you repeat the question?", "Tôi vừa lơ đãng mất một giây—bạn nhắc lại câu hỏi được không?"),
]


def load_toeic_idioms_entries() -> List[Dict[str, Any]]:
    if not TOEIC_IDIOMS_PATH.exists():
        return []
    raw = json.loads(TOEIC_IDIOMS_PATH.read_text(encoding="utf-8"))
    words = raw.get("words", [])
    if not words and raw.get("topics"):
        words = [w for t in raw["topics"] for w in t.get("words", [])]

    entries: List[Dict[str, Any]] = []
    for w in words:
        phrase_str = (w.get("word") or "").strip()
        if not phrase_str or " " not in phrase_str:
            continue
        meaning = (w.get("meaning") or "").strip()
        if not meaning:
            continue
        exs = w.get("examples") or []
        ex_en = (exs[0].get("en") if exs else "") or ""
        ex_vi = (exs[0].get("vi") if exs else "") or ""
        def_vi = (w.get("definitionVi") or "").strip()
        tokens = [re.sub(r"[^a-z0-9'-]", "", t.lower()) for t in phrase_str.split() if t.strip()]
        tokens = [t for t in tokens if t]
        if len(tokens) < 2:
            continue
        # Detect if head token is a common verb so inflections also match (e.g. "met a deadline", "cutting corners")
        common_head_verbs = {
            "get", "touch", "meet", "cut", "fill", "put", "take", "make", "give", "keep", "hold",
            "bring", "call", "carry", "check", "come", "do", "draw", "fall", "find", "go", "hand",
            "have", "hit", "lay", "lead", "leave", "let", "look", "lose", "move", "pass", "pay",
            "pick", "place", "plan", "play", "pull", "push", "raise", "reach", "read", "run",
            "save", "see", "sell", "send", "set", "settle", "show", "sign", "sit", "speak",
            "spend", "stand", "start", "stay", "step", "stick", "strike", "switch", "talk",
            "tell", "think", "throw", "turn", "use", "wait", "watch", "wear", "win", "work",
            "write", "wrap", "break", "build", "catch", "change", "clear", "close", "conduct",
            "cost", "deal", "file", "follow", "foot", "gain", "issue", "launch", "manage",
            "open", "pitch", "resolve", "review", "schedule", "submit", "update", "abide",
            "account", "adhere", "comply", "rely", "respond", "result", "refer", "apply",
            "approve", "attend", "belong", "benefit", "cater", "consist", "contribute", "cope",
            "depend", "dispose", "engage", "focus", "insist", "interfere", "invest", "lead",
            "opt", "participate", "prepare", "provide", "specialize", "subscribe", "succeed",
            "suffer", "work",
        }
        base_verb = tokens[0] if tokens[0] in common_head_verbs else ""
        # Check if 2-3 word phrasal verb vs idiom/collocation
        particles_set = {
            "up", "down", "in", "out", "on", "off", "over", "under", "away", "back", "by",
            "for", "from", "into", "onto", "of", "to", "with", "through", "across", "along",
            "around", "about", "after", "ahead", "apart", "aside", "behind", "forward",
            "round", "together", "upon", "without", "at", "against",
        }
        is_pv = bool(base_verb and len(tokens) in (2, 3) and all(t in particles_set for t in tokens[1:]))
        entries.append({
            "id": f"ph-{slugify(phrase_str)}",
            "phrase": phrase_str,
            "kind": "phrasal-verb" if is_pv else "collocation",
            "baseVerb": base_verb,
            "particles": tokens[1:] if is_pv else [],
            "patternTokens": tokens if not is_pv else [],
            "separable": False,
            "cefr": "B2",
            "category": "TOEIC Core",
            "meanings": [
                {
                    "meaningVi": meaning,
                    "exampleEn": ex_en,
                    "exampleVi": ex_vi,
                }
            ],
            "note": def_vi[:180] if def_vi else "Cụm từ & thành ngữ cốt lõi xuất hiện thường xuyên trong đề thi ETS TOEIC.",
        })
    return entries


def build_all() -> List[Dict[str, Any]]:
    by_key: Dict[str, Dict[str, Any]] = {}

    def add_entry(entry: Dict[str, Any]):
        norm_key = slugify(entry["phrase"])
        if not norm_key:
            return
        if norm_key in by_key:
            # Merge any genuinely distinct meaning into existing entry
            existing = by_key[norm_key]
            existing_meanings_low = {m["meaningVi"].lower() for m in existing["meanings"]}
            for m in entry["meanings"]:
                if m["meaningVi"].lower() not in existing_meanings_low and len(existing["meanings"]) < 4:
                    existing["meanings"].append(m)
                    existing_meanings_low.add(m["meaningVi"].lower())
            return
        by_key[norm_key] = entry

    # 1. Core curated Phrasal Verbs
    for phrase, base_verb, particles, separable, cefr, category, meanings_raw, note in PHRASAL_VERBS:
        add_entry({
            "id": f"ph-{slugify(phrase)}",
            "phrase": phrase,
            "kind": "phrasal-verb",
            "baseVerb": base_verb.lower(),
            "particles": [p.lower() for p in particles],
            "separable": bool(separable),
            "cefr": cefr,
            "category": category,
            "meanings": [
                {"meaningVi": m[0], "exampleEn": m[1], "exampleVi": m[2]}
                for m in meanings_raw
            ],
            "note": note,
        })

    # 2. Extra curated Phrasal Verbs
    for phrase, base_verb, particles, separable, cefr, category, meaning_vi, ex_en, ex_vi in EXTRA_PHRASAL_VERBS:
        add_entry({
            "id": f"ph-{slugify(phrase)}",
            "phrase": phrase,
            "kind": "phrasal-verb",
            "baseVerb": base_verb.lower(),
            "particles": [p.lower() for p in particles],
            "separable": bool(separable),
            "cefr": cefr,
            "category": category,
            "meanings": [
                {"meaningVi": meaning_vi, "exampleEn": ex_en, "exampleVi": ex_vi}
            ],
            "note": (
                "Cụm động từ tách rời: có thể chèn tân ngữ ngắn (it/them/sth) vào giữa."
                if separable
                else "Cụm động từ không tách rời trong ngữ cảnh thông dụng."
            ),
        })

    # 3. Curated Idioms & Collocations
    for phrase, kind, base_verb, cefr, category, meanings_raw, note in IDIOMS_AND_COLLOCATIONS:
        # Tokenize pattern preserving placeholders like one's / someone's
        raw_toks = phrase.lower().replace("-", " ").split()
        add_entry({
            "id": f"ph-{slugify(phrase)}",
            "phrase": phrase,
            "kind": kind,
            "baseVerb": base_verb.lower(),
            "particles": [],
            "patternTokens": raw_toks,
            "separable": False,
            "cefr": cefr,
            "category": category,
            "meanings": [
                {"meaningVi": m[0], "exampleEn": m[1], "exampleVi": m[2]}
                for m in meanings_raw
            ],
            "note": note,
        })

    # 4. Merge all 136 TOEIC idioms/collocations from toeic-idioms.json
    for entry in load_toeic_idioms_entries():
        add_entry(entry)

    result = list(by_key.values())
    result.sort(key=lambda x: x["phrase"].lower())
    return result


def main():
    phrases = build_all()
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(phrases, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    pvs = sum(1 for p in phrases if p["kind"] == "phrasal-verb")
    idioms = sum(1 for p in phrases if p["kind"] == "idiom")
    colls = sum(1 for p in phrases if p["kind"] == "collocation")
    sep = sum(1 for p in phrases if p.get("separable"))
    print(f"Built {OUT_PATH} successfully!")
    print(f"Total unique phrases: {len(phrases)} (phrasal-verbs={pvs}, idioms={idioms}, collocations={colls}, separable={sep})")


if __name__ == "__main__":
    main()
