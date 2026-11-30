# -*- coding: utf-8 -*-
"""Append +11 ETS-standard TOEIC Part 7 sets (+4 Single, +3 Double, +4 Triple)
so Part 7 totals exactly 36 sets (16 Single, 11 Double, 9 Triple),
preserving 100% of existing 25 Part 7 sets byte-for-byte.
Also updates public/data/reading/reading-meta.json dynamically from disk.
"""
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
READING_DIR = ROOT / "public" / "data" / "reading"


def make_passage_doc(
    doc_id: str,
    tab_label: str,
    genre: str,
    title: str,
    header_meta: list[tuple[str, str]],
    paragraphs: list[list[tuple[str, str, str]]],
    table: dict | None = None,
) -> dict:
    doc = {
        "id": doc_id,
        "tabLabel": tab_label,
        "genre": genre,
        "title": title,
        "headerMeta": [{"label": k, "value": v} for k, v in header_meta],
        "paragraphs": [
            {
                "id": f"{doc_id}-p{i}",
                "sentences": [{"id": sid, "en": en, "vi": vi} for sid, en, vi in sents],
            }
            for i, sents in enumerate(paragraphs, 1)
        ],
    }
    if table is not None:
        doc["tableData"] = table
    return doc


def make_table(title: str, headers: list[str], rows: list[tuple[str, list[str], str]]) -> dict:
    return {
        "title": title,
        "headers": headers,
        "rows": [{"id": rid, "cells": cells, "viNote": note} for rid, cells, note in rows],
    }


def make_q(
    qid: str,
    qnum: int,
    qtype: str,
    prompt: str,
    opts: tuple[str, str, str, str],
    ans: str,
    cat: str,
    signal: str,
    q_vi: str,
    opts_vi: tuple[str, str, str, str],
    proof: str,
    quote: str,
    p_idx: int,
    sid: str,
    wrong: tuple[str, str, str, str],
    formula: str,
    trap: str,
    para: tuple[str, str, str],
    apply_rule: str,
    cross: tuple[str, str, str, str, str] | None = None,
) -> dict:
    keys = ("A", "B", "C", "D")
    exp = {
        "classification": {"category": cat, "signal": signal},
        "translation": {"questionVi": q_vi, "optionsVi": dict(zip(keys, opts_vi))},
        "proof": {
            "explanation": proof,
            "evidenceQuote": quote,
            "evidencePassageIndex": p_idx,
            "evidenceSentenceId": sid,
        },
        "wrongOptionsAnalysis": dict(zip(keys, wrong)),
        "keyTakeaways": {
            "formula": formula,
            "commonTrap": trap,
            "paraphrases": [
                {
                    "textInPassage": para[0],
                    "textInAnswer": para[1],
                    "meaningVi": para[2],
                }
            ],
        },
        "applyRule": apply_rule,
    }
    if cross is not None:
        exp["crossPassageLogic"] = {
            "clue1Label": cross[0],
            "clue1Text": cross[1],
            "clue2Label": cross[2],
            "clue2Text": cross[3],
            "deduction": cross[4],
        }
    return {
        "id": qid,
        "questionNumber": qnum,
        "questionType": qtype,
        "prompt": prompt,
        "options": dict(zip(keys, opts)),
        "correctAnswer": ans,
        "explanation": exp,
    }


# ==================== +4 SINGLE PASSAGE SETS (13..16) ====================
NEW_SINGLES = [
    # Single 13: Text Message Chain
    {
        "id": "p7-single-13",
        "title": "Single 13: Chuỗi Tin nhắn Nhóm Xử lý Sự cố Gian hàng Hội chợ Thực phẩm",
        "passageCountType": "single",
        "topic": "Vận hành Sự kiện (Text Message Chain + Intention)",
        "passages": [
            make_passage_doc(
                "p7-s13-doc1",
                "Text Message Chain",
                "Text Message Chain",
                "Expo Setup Team Chat (June 11)",
                [("Channel", "Booth #214 — Pacific Food Expo"), ("Participants", "Nadia, Carlos, Ken")],
                [
                    [
                        ("p7-s13-s1", "Nadia (8:12 A.M.): Morning everyone! I just arrived at Exhibition Hall B with the sample coolers, and our booth frame is already assembled.", "Nadia (8:12 sáng): Chào buổi sáng mọi người! Mình vừa tới Sảnh Triển lãm B cùng các thùng giữ lạnh hàng mẫu, và khung gian hàng của chúng ta đã được dựng sẵn rồi."),
                        ("p7-s13-s2", "Carlos (8:15 A.M.): Great news. Are the promotional banners and price cards there too? The courier promised delivery to the loading bay by 8:00.", "Carlos (8:15 sáng): Tin tốt quá. Biểu ngữ quảng bá và bảng giá đã có ở đó chưa? Bên giao nhận hứa giao tới bến bốc dỡ trước 8 giờ."),
                    ],
                    [
                        ("p7-s13-s3", "Nadia (8:17 A.M.): Only the banners arrived. The crate with the printed price cards and recipe booklets is missing from the manifest.", "Nadia (8:17 sáng): Chỉ mới có biểu ngữ tới thôi. Thùng chứa bảng giá in sẵn và sổ tay công thức không thấy trên phiếu giao hàng."),
                        ("p7-s13-s4", "Ken (8:19 A.M.): Don't panic. I still have the finalized PDF files on my laptop, and there's a 24-hour copy center two blocks west of the convention center.", "Ken (8:19 sáng): Đừng lo lắng. Mình vẫn giữ file PDF bản cuối trên laptop, và có một tiệm in mở 24 giờ cách trung tâm hội nghị hai dãy nhà về phía tây."),
                    ],
                    [
                        ("p7-s13-s5", "Carlos (8:21 A.M.): That's a lifesaver! Could you print 200 booklets and five laminated price cards right away?", "Carlos (8:21 sáng): Đúng là cứu tinh! Bạn in ngay giúp 200 cuốn sổ tay và năm bảng giá ép nhựa được không?"),
                        ("p7-s13-s6", "Ken (8:22 A.M.): On it. I'll expense the receipt and meet you both at Booth 214 before doors open at 10:00 A.M.", "Ken (8:22 sáng): Đang làm ngay đây. Mình sẽ giữ hóa đơn thanh toán công ty và gặp hai bạn tại Gian 214 trước khi mở cửa lúc 10:00 sáng."),
                    ],
                ],
            )
        ],
        "questions": [
            make_q(
                "p7-s13-q1", 147, "Thông tin chi tiết (Detail)",
                "What items have NOT arrived at Booth #214?",
                ("The sample coolers", "The booth frame", "The promotional banners", "The recipe booklets"), "D",
                "Part 7 — Chi tiết phủ định (Text Message Chain)",
                "Nadia báo thùng chứa 'printed price cards and recipe booklets is missing from the manifest'.",
                "Những vật phẩm nào CHƯA tới Gian hàng #214?",
                ("Các thùng giữ lạnh mẫu", "Khung gian hàng", "Các biểu ngữ quảng bá", "Các cuốn sổ tay công thức"),
                "Tại 8:17 A.M., Nadia nhắn rõ: 'Only the banners arrived. The crate with the printed price cards and recipe booklets is missing'.",
                "The crate with the printed price cards and recipe booklets is missing from the manifest.",
                0, "p7-s13-s3",
                ("Loại — Nadia đã tự mang thùng giữ lạnh tới lúc 8:12.", "Loại — Khung gian hàng đã dựng sẵn.", "Loại — Biểu ngữ đã tới nơi.", "ĐÚNG — Sổ tay công thức (recipe booklets) bị thiếu trên phiếu giao."),
                "missing from the manifest = have NOT arrived",
                "Nhầm lẫn vật đã tới ('banners') với vật bị thiếu ('price cards and recipe booklets').",
                ("recipe booklets is missing", "have not arrived", "sổ tay công thức chưa tới"),
                "Với câu hỏi NOT/missing trong tin nhắn nhóm, gạch chân rõ hai nhóm: đã đến vs. bị thiếu."
            ),
            make_q(
                "p7-s13-q2", 148, "Ý định người nói (Speaker Intention)",
                "At 8:21 A.M., what does Carlos mean when he writes, \"That's a lifesaver!\"?",
                ("He thinks Ken's solution will solve an urgent problem.", "He wants Ken to call an emergency medical technician.", "He believes the expo opening will be delayed.", "He is relieved that the courier found the missing crate."), "A",
                "Part 7 — Giải mã ý định câu nói trong chuỗi tin nhắn",
                "Ngay trước 8:21, Ken đề nghị tự đem file PDF ra tiệm in 24 giờ gần đó in bù → Carlos khen 'That's a lifesaver!' nghĩa là giải pháp đó cứu nguy kịp thời cho sự cố gấp.",
                "Lúc 8:21 sáng, Carlos có ý gì khi viết \"That's a lifesaver!\"?",
                ("Anh ấy cho rằng giải pháp của Ken sẽ xử lý được sự cố khẩn cấp.", "Anh ấy muốn Ken gọi nhân viên y tế khẩn cấp.", "Anh ấy tin rằng giờ mở cửa hội chợ sẽ bị hoãn.", "Anh ấy nhẹ nhõm vì bên giao nhận đã tìm thấy thùng hàng."),
                "Thành ngữ 'a lifesaver' trong giao tiếp công sở nghĩa là một giải pháp/người giúp cứu nguy đúng lúc cấp bách. Ở đây Ken đề xuất tự ra tiệm in gần đó in lại trước giờ mở cửa 10:00.",
                "Carlos (8:21 A.M.): That's a lifesaver! Could you print 200 booklets and five laminated price cards right away?",
                0, "p7-s13-s5",
                ("ĐÚNG — Khen ngợi giải pháp in thay thế kịp thời của Ken.", "Loại — Bẫy dịch đen chữ 'lifesaver' sang y tế.", "Loại — Không hề có tin hoãn giờ mở cửa.", "Loại — Bên giao nhận chưa tìm thấy thùng hàng."),
                "That's a lifesaver! = That solution resolves an urgent problem just in time",
                "Bẫy dịch nghĩa đen của thành ngữ (lifesaver ≠ cấp cứu y tế).",
                ("That's a lifesaver!", "solves an urgent problem", "cứu nguy kịp thời"),
                "Với câu hỏi ý định trong Text Message Chain, luôn đọc 1–2 tin nhắn ngay TRƯỚC câu trích dẫn để nắm ngữ cảnh."
            ),
            make_q(
                "p7-s13-q3", 149, "Thông tin chi tiết (Detail)",
                "What will Ken do next?",
                ("Contact the courier company", "Go to a nearby print shop", "Assemble the booth display", "Deliver sample coolers to Hall B"), "B",
                "Part 7 — Hành động tiếp theo (Detail)",
                "Ken nói 'On it' sau khi Carlos nhờ in 200 booklets và 5 price cards tại 'a 24-hour copy center two blocks west'.",
                "Ken sẽ làm gì tiếp theo?",
                ("Liên hệ công ty giao nhận", "Đến một tiệm in gần đó", "Lắp ráp khu trưng bày gian hàng", "Giao thùng giữ lạnh tới Sảnh B"),
                "Ken nhắc tới 'a 24-hour copy center two blocks west' và đáp 'On it' khi Carlos yêu cầu in 200 sổ tay và 5 bảng giá → anh sẽ tới tiệm in gần đó.",
                "there's a 24-hour copy center two blocks west ... On it.",
                0, "p7-s13-s4",
                ("Loại — Không ai nói sẽ gọi hãng giao nhận.", "ĐÚNG — '24-hour copy center two blocks west' = a nearby print shop.", "Loại — Khung gian hàng đã dựng xong từ trước.", "Loại — Nadia đã mang thùng giữ lạnh đến rồi."),
                "copy center two blocks west = nearby print shop",
                "Không nhận ra 'copy center' đồng nghĩa với 'print shop'.",
                ("a 24-hour copy center two blocks west", "a nearby print shop", "một tiệm in gần đó"),
                "Chú ý cặp paraphrase kinh điển: copy center ↔ print shop; two blocks away ↔ nearby."
            ),
            make_q(
                "p7-s13-q4", 150, "Suy luận (Inference)",
                "What is indicated about the printing costs?",
                ("Nadia will split the bill with Carlos.", "The copy center offers free prints for exhibitors.", "The company will reimburse Ken for the expense.", "Ken has already prepaid the printing fee online."), "C",
                "Part 7 — Suy luận từ cụm 'expense the receipt'",
                "Ken viết 'I'll expense the receipt' = anh sẽ nộp hóa đơn để công ty hoàn trả chi phí công tác.",
                "Điều gì được ngụ ý về chi phí in ấn?",
                ("Nadia sẽ chia đôi hóa đơn với Carlos.", "Tiệm in in miễn phí cho đơn vị triển lãm.", "Công ty sẽ hoàn trả chi phí đó cho Ken.", "Ken đã trả trước phí in qua mạng."),
                "Động từ thương mại 'to expense a receipt / purchase' có nghĩa là đưa khoản chi vào báo cáo công tác phí để công ty thanh toán/hoàn ứng lại.",
                "I'll expense the receipt and meet you both at Booth 214 before doors open at 10:00 A.M.",
                0, "p7-s13-s6",
                ("Loại — Không nhắc tới việc chia tiền.", "Loại — Có hóa đơn thanh toán nên không miễn phí.", "ĐÚNG — 'expense the receipt' = công ty hoàn trả chi phí cho nhân viên.", "Loại — Ken chưa trả tiền trước trên mạng."),
                "expense a receipt = submit a receipt for company reimbursement",
                "Không biết nghĩa động từ công sở của 'expense'.",
                ("I'll expense the receipt", "The company will reimburse Ken", "công ty sẽ hoàn ứng cho Ken"),
                "Ghi nhớ từ vựng công sở 800+: động từ 'expense [a meal/receipt/flight]' = tính vào công tác phí để công ty hoàn tiền."
            ),
        ],
    },

    # Single 14: Job Posting
    {
        "id": "p7-single-14",
        "title": "Single 14: Thông báo Tuyển dụng Quản lý Dự án Năng lượng Mặt trời",
        "passageCountType": "single",
        "topic": "Tuyển dụng Nhân sự (Job Posting + Vocabulary & NOT)",
        "passages": [
            make_passage_doc(
                "p7-s14-doc1",
                "Job Posting",
                "Web Page",
                "Careers at Helios Grid Solutions — Solar Project Manager (Austin, TX)",
                [("Department", "Commercial Installations"), ("Employment Type", "Full-Time / Hybrid"), ("Application Deadline", "July 28")],
                [
                    [
                        ("p7-s14-s1", "Helios Grid Solutions is seeking an experienced Solar Project Manager to oversee commercial rooftop installations across central Texas.", "Helios Grid Solutions đang tìm kiếm một Quản lý Dự án Năng lượng Mặt trời giàu kinh nghiệm để giám sát các dự án lắp đặt áp mái thương mại trên khắp miền trung Texas."),
                        ("p7-s14-s2", "The selected candidate will coordinate licensed electrical subcontractors, maintain project budgets, and ensure every site meets municipal safety codes.", "Ứng viên trúng tuyển sẽ điều phối các nhà thầu phụ điện có giấy phép, quản lý ngân sách dự án và đảm bảo mọi công trình tuân thủ quy chuẩn an toàn thành phố."),
                    ],
                    [
                        ("p7-s14-s3", "Qualifications include a bachelor's degree in electrical or mechanical engineering, at least five years of commercial construction oversight, and fluency with project-scheduling software.", "Yêu cầu năng lực gồm bằng cử nhân kỹ thuật điện hoặc cơ khí, ít nhất năm năm giám sát xây dựng thương mại và thành thạo phần mềm lập tiến độ dự án."),
                        ("p7-s14-s4", "Candidates who hold a valid NABCEP solar certification will receive priority consideration during screening.", "Các ứng viên sở hữu chứng chỉ năng lượng mặt trời NABCEP còn hiệu lực sẽ được ưu tiên xem xét trong vòng sàng lọc."),
                    ],
                    [
                        ("p7-s14-s5", "We offer a competitive base salary, performance bonuses, comprehensive medical coverage, and a company-provided electric pickup truck for site visits.", "Chúng tôi mang lại mức lương cơ bản cạnh tranh, thưởng hiệu suất, bảo hiểm y tế toàn diện và một xe bán tải điện do công ty cung cấp cho các chuyến đi thực địa."),
                        ("p7-s14-s6", "To apply, submit a résumé and a list of three completed commercial installations through our online careers portal; e-mailed applications will not be reviewed.", "Để ứng tuyển, hãy nộp sơ yếu lý lịch và danh sách ba dự án thương mại đã hoàn thành qua cổng tuyển dụng trực tuyến; các hồ sơ gửi qua email sẽ không được xem xét."),
                    ],
                ],
            )
        ],
        "questions": [
            make_q(
                "p7-s14-q1", 151, "Thông tin chi tiết (Detail)",
                "What is one responsibility of the Solar Project Manager?",
                ("Designing residential solar panels", "Managing licensed electrical subcontractors", "Writing municipal building codes", "Selling electric vehicles to contractors"), "B",
                "Part 7 — Chi tiết trách nhiệm công việc",
                "Đoạn 1 ghi 'coordinate licensed electrical subcontractors' = quản lý/điều phối các nhà thầu phụ điện có giấy phép.",
                "Một trong các trách nhiệm của Quản lý Dự án Năng lượng Mặt trời là gì?",
                ("Thiết kế tấm pin mặt trời dân dụng", "Quản lý các nhà thầu phụ điện có giấy phép", "Soạn thảo quy chuẩn xây dựng thành phố", "Bán xe điện cho nhà thầu"),
                "Câu 2 đoạn 1 nêu rõ: 'The selected candidate will coordinate licensed electrical subcontractors, maintain project budgets, and ensure every site meets municipal safety codes.'",
                "The selected candidate will coordinate licensed electrical subcontractors",
                0, "p7-s14-s2",
                ("Loại — Dự án là thương mại ('commercial rooftop'), không phải thiết kế pin dân dụng.", "ĐÚNG — 'coordinate' được paraphrase thành 'Managing'.", "Loại — Đảm bảo tuân thủ quy chuẩn, không phải viết luật.", "Loại — Công ty cấp xe bán tải điện cho nhân viên đi công trình, không bán xe."),
                "coordinate subcontractors = manage subcontractors",
                "Bẫy từ lặp: 'municipal safety codes' (C) và 'electric pickup truck' (D) đều xuất hiện nhưng sai động từ.",
                ("coordinate licensed electrical subcontractors", "managing licensed electrical subcontractors", "điều phối các nhà thầu phụ điện"),
                "Đừng chỉ soi danh từ trùng khớp; hãy kiểm tra đúng ĐỘNG TỪ đi kèm trong đề!"
            ),
            make_q(
                "p7-s14-q2", 152, "Thông tin chi tiết (Detail)",
                "What gives an applicant an advantage during screening?",
                ("Living outside central Texas", "Having a NABCEP solar certification", "Submitting an application via e-mail", "Owning a personal pickup truck"), "B",
                "Part 7 — Paraphrase lợi thế ưu tiên ('priority consideration')",
                "Câu 4 ghi ứng viên có chứng chỉ NABCEP hợp lệ sẽ nhận 'priority consideration' (được ưu tiên xem xét).",
                "Điều gì mang lại lợi thế cho ứng viên ở vòng sàng lọc?",
                ("Sống bên ngoài miền trung Texas", "Có chứng chỉ năng lượng mặt trời NABCEP", "Nộp hồ sơ qua email", "Sở hữu xe bán tải cá nhân"),
                "Đoạn 2 khẳng định: 'Candidates who hold a valid NABCEP solar certification will receive priority consideration during screening.'",
                "Candidates who hold a valid NABCEP solar certification will receive priority consideration during screening.",
                0, "p7-s14-s4",
                ("Loại — Không nhắc tới lợi thế sống ngoài khu vực.", "ĐÚNG — 'receive priority consideration' = gives an applicant an advantage.", "Loại — Hồ sơ gửi qua email thậm chí KHÔNG được xem xét!", "Loại — Công ty cung cấp sẵn xe bán tải điện."),
                "priority consideration = an advantage / preferred qualification",
                "Không chú ý cụm phủ định 'e-mailed applications will not be reviewed'.",
                ("receive priority consideration", "gives an applicant an advantage", "mang lại lợi thế ưu tiên"),
                "Trong Job Posting, luôn lưu ý cặp từ: 'required / mandatory' (bắt buộc) vs. 'preferred / priority consideration' (lợi thế cộng thêm)."
            ),
            make_q(
                "p7-s14-q3", 153, "Câu hỏi phủ định (NOT)",
                "Which of the following is NOT listed as a benefit of the position?",
                ("Health insurance", "Performance-based bonuses", "A company vehicle", "Tuition reimbursement"), "D",
                "Part 7 — Câu hỏi NOT (Lọc danh sách phúc lợi)",
                "Đoạn 3 liệt kê: base salary, performance bonuses (B), comprehensive medical coverage (A), company-provided electric pickup truck (C) → không có Tuition reimbursement (D).",
                "Điều nào sau đây KHÔNG được liệt kê là phúc lợi của vị trí này?",
                ("Bảo hiểm sức khỏe", "Thưởng theo hiệu suất", "Xe công ty cấp", "Hoàn trả học phí"),
                "Đoạn 3 nêu 4 phúc lợi: lương cơ bản, thưởng hiệu suất (B), bảo hiểm y tế toàn diện ('medical coverage' = A), và xe bán tải điện công ty cấp (C). Không hề nhắc đến hỗ trợ học phí (D).",
                "We offer a competitive base salary, performance bonuses, comprehensive medical coverage, and a company-provided electric pickup truck",
                0, "p7-s14-s5",
                ("Loại — Có ('comprehensive medical coverage').", "Loại — Có ('performance bonuses').", "Loại — Có ('company-provided electric pickup truck').", "ĐÚNG — Hoàn trả học phí (Tuition reimbursement) không xuất hiện trong bài."),
                "medical coverage = health insurance | pickup truck = company vehicle",
                "Không nhận ra 'comprehensive medical coverage' chính là paraphrase của 'Health insurance'.",
                ("comprehensive medical coverage", "Health insurance", "bảo hiểm y tế toàn diện"),
                "Với câu hỏi NOT về phúc lợi, gạch bỏ lần lượt 3 mục có trong câu 'We offer...' để chốt đáp án còn sót."
            ),
            make_q(
                "p7-s14-q4", 154, "Thông tin chi tiết (Detail)",
                "How should candidates apply for the job?",
                ("By mailing a résumé to the Austin office", "By uploading materials on the company's Web site", "By sending an e-mail to the commercial division", "By calling the human resources manager"), "B",
                "Part 7 — Cách thức nộp hồ sơ",
                "Câu cuối: 'submit ... through our online careers portal; e-mailed applications will not be reviewed'.",
                "Ứng viên nên nộp hồ sơ ứng tuyển bằng cách nào?",
                ("Gửi sơ yếu lý lịch qua bưu điện tới văn phòng Austin", "Tải tài liệu lên trang web của công ty", "Gửi email cho bộ phận thương mại", "Gọi điện cho trưởng phòng nhân sự"),
                "Câu cuối chỉ rõ ứng viên phải nộp qua cổng tuyển dụng trực tuyến ('online careers portal' = company's Web site) và nhấn mạnh không nhận hồ sơ qua email.",
                "submit a résumé and a list of three completed commercial installations through our online careers portal",
                0, "p7-s14-s6",
                ("Loại — Không yêu cầu gửi thư bưu điện.", "ĐÚNG — 'online careers portal' = company's Web site.", "Loại — Bài viết cấm rõ: 'e-mailed applications will not be reviewed'.", "Loại — Không nhắc gọi điện."),
                "online careers portal = company's Web site",
                "Thấy chữ 'e-mailed' ở câu cuối rồi chọn vội (C) mà bỏ qua chữ 'NOT' phía sau.",
                ("through our online careers portal", "uploading materials on the company's Web site", "tải hồ sơ lên trang web công ty"),
                "Luôn đọc hết câu cuối của Job Posting để tránh bẫy 'will not be accepted/reviewed'."
            ),
        ],
    },

    # Single 15: Internal Notice & Upgrade Table
    {
        "id": "p7-single-15",
        "title": "Single 15: Thông báo & Lịch Nâng cấp Mạng Wi-Fi 6 tại Khu Văn phòng Lakeside",
        "passageCountType": "single",
        "topic": "CNTT & Lịch bảo trì (Notice + Schedule Table)",
        "passages": [
            make_passage_doc(
                "p7-s15-doc1",
                "IT Upgrade Notice",
                "Notice",
                "Campus-Wide Wi-Fi 6 Network Upgrade Schedule",
                [("Issued By", "Enterprise Network Services"), ("Effective Dates", "August 10 – August 13")],
                [
                    [
                        ("p7-s15-s1", "To boost wireless bandwidth and eliminate dead zones across the Lakeside Office Park, Enterprise Network Services will replace all ceiling access points next week.", "Nhằm tăng băng thông không dây và loại bỏ các vùng mất sóng khắp Khu Văn phòng Lakeside, Phòng Dịch vụ Mạng Doanh nghiệp sẽ thay toàn bộ bộ phát trần vào tuần tới."),
                        ("p7-s15-s2", "Each building wing will experience an intermittent wireless outage lasting approximately 90 minutes during its assigned time slot, though wired Ethernet ports at desks will continue working uninterrupted.", "Mỗi phân khu tòa nhà sẽ gặp gián đoạn Wi-Fi ngắt quãng kéo dài khoảng 90 phút trong khung giờ được phân bổ, tuy nhiên các cổng mạng dây Ethernet tại bàn vẫn hoạt động liên tục."),
                    ],
                    [
                        ("p7-s15-s3", "Employees with client video calls scheduled during their floor's upgrade window may either connect via an Ethernet cable or book a temporary desk in the Innovation Commons on the ground floor of Building A.", "Nhân viên có cuộc gọi video với khách hàng trùng khung giờ nâng cấp của tầng mình có thể cắm dây mạng Ethernet hoặc đặt bàn làm việc tạm tại khu Innovation Commons ở tầng trệt Tòa A."),
                        ("p7-s15-s4", "Please note that after the upgrade is finished, all staff laptops will automatically reconnect using existing employee credentials—no password reset is required.", "Xin lưu ý rằng sau khi nâng cấp hoàn tất, toàn bộ laptop của nhân viên sẽ tự động kết nối lại bằng thông tin đăng nhập hiện có—không cần đặt lại mật khẩu."),
                    ],
                ],
                make_table(
                    "Wi-Fi 6 Replacement Timetable (August 10–13)",
                    ["Date", "Building & Floors", "Scheduled Window", "Lead Technician"],
                    [
                        ("p7-s15-r1", ["Monday, Aug 10", "Building A — Floors 1–3", "7:00 A.M. – 9:00 A.M.", "Priya Nair"], "Thứ Hai 10/8: Tòa A tầng 1-3 (7h-9h), KT trưởng Priya Nair"),
                        ("p7-s15-r2", ["Tuesday, Aug 11", "Building A — Floors 4–6", "1:00 P.M. – 3:00 P.M.", "Priya Nair"], "Thứ Ba 11/8: Tòa A tầng 4-6 (13h-15h), KT trưởng Priya Nair"),
                        ("p7-s15-r3", ["Wednesday, Aug 12", "Building B — All Floors", "9:30 A.M. – 11:30 A.M.", "Devon Brooks"], "Thứ Tư 12/8: Tòa B tất cả các tầng (9h30-11h30), KT trưởng Devon Brooks"),
                        ("p7-s15-r4", ["Thursday, Aug 13", "Building C — R&D Labs", "6:00 P.M. – 8:00 P.M.", "Hannah Seo"], "Thứ Năm 13/8: Tòa C phòng lab R&D (18h-20h), KT trưởng Hannah Seo"),
                    ],
                ),
            )
        ],
        "questions": [
            make_q(
                "p7-s15-q1", 155, "Thông tin chi tiết (Detail)",
                "What will NOT be affected during the upgrade windows?",
                ("Ceiling access points", "Wired desk connections", "Wireless bandwidth in Building B", "Conference rooms on Floor 5"), "B",
                "Part 7 — Chi tiết không bị ảnh hưởng",
                "Câu 2 nêu rõ: 'wired Ethernet ports at desks will continue working uninterrupted'.",
                "Điều gì sẽ KHÔNG bị ảnh hưởng trong các khung giờ nâng cấp?",
                ("Các bộ phát trần", "Các kết nối mạng dây tại bàn", "Băng thông không dây tại Tòa B", "Các phòng họp ở tầng 5"),
                "Đoạn 1 giải thích rõ dù Wi-Fi gián đoạn 90 phút, các cổng mạng dây Ethernet tại bàn làm việc vẫn chạy bình thường không gián đoạn ('continue working uninterrupted').",
                "though wired Ethernet ports at desks will continue working uninterrupted.",
                0, "p7-s15-s2",
                ("Loại — Bộ phát trần chính là thứ bị tháo ra thay mới.", "ĐÚNG — 'wired Ethernet ports at desks' = Wired desk connections.", "Loại — Wi-Fi ở Tòa B sẽ gián đoạn sáng thứ Tư.", "Loại — Tầng 5 Tòa A thuộc diện nâng cấp chiều thứ Ba."),
                "wired Ethernet ports ... continue working uninterrupted = NOT affected",
                "Đọc lướt mệnh đề 'though...' ở nửa sau câu dài.",
                ("wired Ethernet ports at desks", "Wired desk connections", "kết nối mạng dây tại bàn"),
                "Trong thông báo bảo trì CNTT, luôn để ý các vế bắt đầu bằng 'though / however' vì đó là ngoại lệ hay bị hỏi nhất."
            ),
            make_q(
                "p7-s15-q2", 156, "Thông tin chi tiết (Detail)",
                "According to the timetable, when will the upgrade take place outside regular daytime hours?",
                ("On Monday, August 10", "On Tuesday, August 11", "On Wednesday, August 12", "On Thursday, August 13"), "D",
                "Part 7 — Đọc bảng lịch bảo trì",
                "Dòng 4 bảng: Thứ Năm 13/8 (Building C — R&D Labs) nâng cấp từ 6:00 P.M. – 8:00 P.M. (buổi tối ngoài giờ hành chính).",
                "Theo bảng lịch, đợt nâng cấp nào diễn ra ngoài giờ làm việc ban ngày thông thường?",
                ("Thứ Hai 10/8", "Thứ Ba 11/8", "Thứ Tư 12/8", "Thứ Năm 13/8"),
                "Đối chiếu 4 khung giờ trong bảng: thứ Hai (7–9 sáng), thứ Ba (1–3 chiều), thứ Tư (9:30–11:30 sáng), riêng thứ Năm (6:00 P.M. – 8:00 P.M.) diễn ra vào buổi tối.",
                "Thursday, Aug 13 | Building C — R&D Labs | 6:00 P.M. – 8:00 P.M. | Hannah Seo",
                0, "p7-s15-s1",
                ("Loại — 7:00–9:00 sáng.", "Loại — 1:00–3:00 chiều.", "Loại — 9:30–11:30 sáng.", "ĐÚNG — 6:00–8:00 tối thứ Năm 13/8 là khung giờ buổi tối."),
                "6:00 P.M. – 8:00 P.M. = outside regular daytime hours / evening",
                "Không để ý ký hiệu A.M. vs P.M. trong bảng.",
                ("6:00 P.M. – 8:00 P.M.", "outside regular daytime hours", "ngoài giờ ban ngày thông thường"),
                "Khi câu hỏi nhắc giờ giấc/ngày trong bảng, quét cột 'Scheduled Window' trước để đối chiếu cực nhanh."
            ),
            make_q(
                "p7-s15-q3", 157, "Thông tin chi tiết (Detail)",
                "Where can employees go if they need a temporary workspace during an outage?",
                ("To the R&D Labs in Building C", "To the ground floor of Building A", "To the Network Services office", "To Floor 6 of Building A"), "B",
                "Part 7 — Vị trí làm việc tạm thời",
                "Đoạn 2 chỉ rõ: 'book a temporary desk in the Innovation Commons on the ground floor of Building A'.",
                "Nhân viên có thể đi đâu nếu cần chỗ làm việc tạm trong lúc mất mạng?",
                ("Tới phòng lab R&D ở Tòa C", "Tới tầng trệt Tòa A", "Tới phòng Dịch vụ Mạng", "Tới tầng 6 Tòa A"),
                "Câu 3 ghi rõ nhân viên có cuộc gọi video có thể đặt bàn tạm tại 'the Innovation Commons on the ground floor of Building A'.",
                "book a temporary desk in the Innovation Commons on the ground floor of Building A.",
                0, "p7-s15-s3",
                ("Loại — Tòa C là phòng lab R&D, không phải khu làm việc tạm.", "ĐÚNG — Tầng trệt Tòa A (Innovation Commons).", "Loại — Không nhắc tới làm việc tại phòng CNTT.", "Loại — Tầng 6 Tòa A bị nâng cấp chiều thứ Ba."),
                "temporary desk ... on the ground floor of Building A = temporary workspace",
                "Nhầm tầng trệt với các tầng đang nâng cấp ở bảng.",
                ("book a temporary desk in the Innovation Commons on the ground floor", "temporary workspace on the ground floor of Building A", "chỗ làm việc tạm ở tầng trệt Tòa A"),
                "Tìm từ khóa 'temporary' trong đoạn văn sẽ dẫn thẳng tới đáp án."
            ),
            make_q(
                "p7-s15-q4", 158, "Suy luận (Inference)",
                "What must employees do to log back into Wi-Fi after the upgrade?",
                ("Request a new password from Priya Nair", "Reinstall the network driver", "Nothing, as laptops will reconnect automatically", "Register their laptop serial numbers"), "C",
                "Part 7 — Chi tiết tự động kết nối lại",
                "Câu cuối: 'all staff laptops will automatically reconnect using existing employee credentials—no password reset is required'.",
                "Nhân viên phải làm gì để đăng nhập lại Wi-Fi sau khi nâng cấp?",
                ("Xin mật khẩu mới từ Priya Nair", "Cài lại trình điều khiển mạng", "Không cần làm gì vì laptop sẽ tự kết nối lại", "Đăng ký số sê-ri laptop"),
                "Câu 4 khẳng định máy tính nhân viên sẽ tự động kết nối lại bằng thông tin đăng nhập cũ và không cần đổi mật khẩu.",
                "all staff laptops will automatically reconnect using existing employee credentials—no password reset is required.",
                0, "p7-s15-s4",
                ("Loại — Bài nêu rõ không cần đặt lại mật khẩu.", "Loại — Không yêu cầu cài driver.", "ĐÚNG — Máy tự kết nối lại không cần thao tác gì.", "Loại — Không nhắc đăng ký số sê-ri."),
                "automatically reconnect — no password reset required = Nothing needs to be done",
                "Thấy chữ 'password reset' rồi đọc lướt bỏ mất chữ 'no' đứng trước!",
                ("automatically reconnect ... no password reset is required", "Nothing, as laptops will reconnect automatically", "không cần làm gì vì máy tự kết nối lại"),
                "Chú ý dấu gạch ngang (—) ở câu cuối thông báo IT: ETS rất thích giấu đáp án ngay sau dấu gạch ngang."
            ),
        ],
    },

    # Single 16: Press Release / Article
    {
        "id": "p7-single-16",
        "title": "Single 16: Bài báo Khánh thành Trung tâm Rang xay Cà phê Đặc sản tại Seattle",
        "passageCountType": "single",
        "topic": "Doanh nghiệp & Xuất khẩu (Article + Sentence Insertion & Vocab)",
        "passages": [
            make_passage_doc(
                "p7-s16-doc1",
                "Business Article",
                "Article",
                "Cascadia Roasters Opens Flagship Tasting Center and Cold-Brew Plant",
                [("Publication", "Pacific Northwest Commerce"), ("Date", "October 14")],
                [
                    [
                        ("p7-s16-s1", "SEATTLE — Specialty coffee company Cascadia Roasters unveiled its 22,000-square-foot flagship roasting and tasting center in Seattle's Ballard district on Monday. — [1] —", "SEATTLE — Hãng cà phê đặc sản Cascadia Roasters hôm thứ Hai đã khánh thành trung tâm rang xay và thưởng thức chủ lực rộng 22.000 bộ vuông tại quận Ballard ở Seattle. — [1] —"),
                        ("p7-s16-s2", "The glass-walled facility combines an automated cold-brew bottling line with a public café where guests can observe small-batch roasting firsthand.", "Cơ sở vách kính này kết hợp dây chuyền đóng chai cà phê ủ lạnh tự động với quán cà phê công cộng nơi thực khách có thể trực tiếp quan sát quá trình rang mẻ nhỏ."),
                    ],
                    [
                        ("p7-s16-s3", "Founder Maya Lin explained that the new bottling line will triple Cascadia's output of ready-to-drink cold brew, allowing the company to supply supermarket chains across California and Oregon for the first time. — [2] —", "Nhà sáng lập Maya Lin giải thích rằng dây chuyền đóng chai mới sẽ tăng gấp ba sản lượng cà phê ủ lạnh đóng chai sẵn của Cascadia, giúp công ty lần đầu tiên cung cấp cho các chuỗi siêu thị khắp California và Oregon. — [2] —"),
                        ("p7-s16-s4", "Previously, the brand's bottled beverages were sold solely through independent cafés in Washington State. — [3] —", "Trước đây, các loại đồ uống đóng chai của thương hiệu chỉ được bán độc quyền qua các quán cà phê độc lập tại bang Washington. — [3] —"),
                    ],
                    [
                        ("p7-s16-s5", "To mark the launch, Cascadia will host free weekend cupping workshops throughout November led by head roaster Luis Ortega. — [4] —", "Để kỷ niệm dịp ra mắt, Cascadia sẽ tổ chức các buổi thử nếm cà phê miễn phí vào cuối tuần suốt tháng Mười Một do nghệ nhân rang trưởng Luis Ortega dẫn dắt. — [4] —"),
                        ("p7-s16-s6", "Because seating is capped at 18 participants per session, visitors are advised to reserve a spot on the company's Web site at least three days ahead.", "Vì chỗ ngồi giới hạn tối đa 18 người mỗi buổi, khách tham quan được khuyên đặt chỗ trước trên trang web công ty ít nhất ba ngày."),
                    ],
                ],
            )
        ],
        "questions": [
            make_q(
                "p7-s16-q1", 159, "Ý chính (Main Idea)",
                "What is the article mainly about?",
                ("A shortage of coffee beans in Oregon", "The opening of a new coffee production and visitor facility", "A merger between two supermarket chains", "The retirement of Cascadia Roasters' founder"), "B",
                "Part 7 — Ý chính bài báo (Main Idea)",
                "Tiêu đề và câu mở đầu đều nói Cascadia Roasters khai trương trung tâm rang xay, thưởng thức và nhà máy đóng chai cold-brew mới tại Seattle.",
                "Bài báo chủ yếu nói về điều gì?",
                ("Tình trạng thiếu hạt cà phê ở Oregon", "Việc khánh thành một cơ sở sản xuất và đón khách cà phê mới", "Thương vụ sáp nhập hai chuỗi siêu thị", "Việc nghỉ hưu của nhà sáng lập Cascadia Roasters"),
                "Ngay tiêu đề ('Opens Flagship Tasting Center and Cold-Brew Plant') và đoạn 1 nêu rõ chủ đề chính là lễ khánh thành cơ sở kết hợp sản xuất đóng chai và đón khách tham quan/thưởng thức.",
                "Cascadia Roasters unveiled its 22,000-square-foot flagship roasting and tasting center in Seattle's Ballard district on Monday.",
                0, "p7-s16-s1",
                ("Loại — Không nhắc tới thiếu hạt cà phê.", "ĐÚNG — Cơ sở mới kết hợp sản xuất ('bottling line') và đón khách ('public café / tasting center').", "Loại — Không có thương vụ sáp nhập siêu thị.", "Loại — Maya Lin vẫn đang điều hành công ty."),
                "roasting and tasting center + bottling line = production and visitor facility",
                "Chọn chi tiết phụ (supermarket chains) thay vì ý bao trùm toàn bài.",
                ("flagship roasting and tasting center", "new coffee production and visitor facility", "cơ sở sản xuất và đón khách cà phê mới"),
                "Câu hỏi Main Idea của bài báo luôn nằm gọn trong tiêu đề + 2 câu đầu tiên."
            ),
            make_q(
                "p7-s16-q2", 160, "Từ vựng theo ngữ cảnh (Vocab in Context)",
                "The word \"solely\" in paragraph 2, line 4, is closest in meaning to",
                ("exclusively", "recently", "temporarily", "locally"), "A",
                "Part 7 — Từ vựng trong ngữ cảnh ('solely' = exclusively / only)",
                "'sold solely through independent cafés' = trước đây CHỈ được bán độc quyền qua các quán cà phê độc lập → đồng nghĩa với 'exclusively'.",
                "Từ \"solely\" trong đoạn 2 có nghĩa gần nhất với từ nào?",
                ("độc quyền / duy nhất", "gần đây", "tạm thời", "tại địa phương"),
                "Bối cảnh đối lập 'for the first time' (lần đầu mở rộng sang siêu thị California & Oregon) với trước đây 'sold solely through independent cafés in Washington' → 'solely' = only / exclusively.",
                "Previously, the brand's bottled beverages were sold solely through independent cafés in Washington State.",
                0, "p7-s16-s4",
                ("ĐÚNG — 'solely' = only / exclusively (chỉ duy nhất).", "Loại — 'recently' (gần đây) sai nghĩa.", "Loại — 'temporarily' (tạm thời) sai nghĩa.", "Loại — 'locally' (tại địa phương) là bẫy ngữ cảnh 'Washington State', không phải nghĩa của từ 'solely'."),
                "solely = only = exclusively = purely",
                "Bẫy cực hay: thấy nhắc 'Washington State' rồi chọn nhầm 'locally'!",
                ("sold solely through", "sold exclusively through", "chỉ được bán độc quyền qua"),
                "Với câu hỏi 'closest in meaning to', hãy thay trực tiếp từng đáp án vào câu để kiểm tra nghĩa gốc của từ."
            ),
            make_q(
                "p7-s16-q3", 161, "Thông tin chi tiết (Detail)",
                "What is mentioned about the November cupping workshops?",
                ("They require an $18 admission fee.", "They will be held on weekday mornings.", "They have limited seating capacity.", "They are restricted to supermarket buyers."), "C",
                "Part 7 — Chi tiết sự kiện (Detail)",
                "Câu cuối: 'seating is capped at 18 participants per session' = số chỗ ngồi giới hạn (limited seating capacity).",
                "Điều gì được nhắc tới về các buổi thử nếm cà phê tháng Mười Một?",
                ("Yêu cầu phí vào cửa 18 đô la.", "Tổ chức vào sáng các ngày trong tuần.", "Có sức chứa chỗ ngồi giới hạn.", "Chỉ dành cho người thu mua siêu thị."),
                "Câu cuối đoạn 3 nêu rõ 'seating is capped at 18 participants per session' (= limited seating capacity), còn vé vào cửa thì miễn phí ('free weekend cupping workshops').",
                "Because seating is capped at 18 participants per session, visitors are advised to reserve a spot",
                0, "p7-s16-s6",
                ("Loại — Bẫy số 18! 18 là số NGƯỜI tối đa, còn buổi thử nếm là MIỄN PHÍ ('free').", "Loại — Diễn ra vào cuối tuần ('weekend'), không phải ngày thường.", "ĐÚNG — 'capped at 18 participants' = limited seating capacity.", "Loại — Mở cho công chúng ('visitors')."),
                "seating is capped at 18 = limited seating capacity",
                "Bẫy con số 18 kinh điển của ETS: biến '18 người' thành '$18 phí vào cửa' ở đáp án (A)!",
                ("seating is capped at 18 participants", "have limited seating capacity", "có sức chứa chỗ ngồi giới hạn"),
                "Luôn kiểm tra ĐƠN VỊ đi kèm con số trong bài đọc ($18 ≠ 18 participants)."
            ),
            make_q(
                "p7-s16-q4", 162, "Chèn câu vào vị trí [1]-[4] (Text Insertion)",
                "In which of the positions marked [1], [2], [3], and [4] does the following sentence best belong?\n\"That expansion marks a major milestone for the eight-year-old roaster.\"",
                ("[1]", "[2]", "[3]", "[4]"), "B",
                "Part 7 — Chèn câu vào vị trí [1]–[4] (Quy chiếu 'That expansion')",
                "Câu trước [2] nói mở rộng cung cấp lần đầu tiên cho các chuỗi siêu thị khắp California và Oregon → 'That expansion' tại [2] quy chiếu chuẩn xác việc mở rộng thị trường sang 2 bang mới!",
                "Câu \"Bước mở rộng đó đánh dấu một cột mốc quan trọng đối với hãng rang xay tám năm tuổi này\" phù hợp nhất ở vị trí nào?",
                ("Vị trí [1]", "Vị trí [2]", "Vị trí [3]", "Vị trí [4]"),
                "Ngay trước vị trí [2], câu 3 nói dây chuyền mới tăng gấp ba sản lượng và giúp công ty lần đầu cung cấp cho các chuỗi siêu thị ở California & Oregon. Đặt 'That expansion marks a major milestone...' tại [2] nối mượt sang câu 4 so sánh với quá khứ ('Previously... solely in Washington State').",
                "allowing the company to supply supermarket chains across California and Oregon for the first time. — [2] —",
                0, "p7-s16-s3",
                ("Loại — [1] mới chỉ nói lễ khai trương nhà máy ở Seattle, chưa nói về mở rộng thị trường sang bang khác.", "ĐÚNG — [2] quy chiếu trực tiếp vào đợt mở rộng thị trường sang California & Oregon ở câu ngay trước.", "Loại — [3] đứng sau câu kể quá khứ chỉ bán ở Washington nên 'That expansion' bị ngắt mạch.", "Loại — [4] nói về sự kiện thử nếm cà phê miễn phí, không phải mở rộng kinh doanh."),
                "Mở rộng sang thị trường mới (California & Oregon) → 'That expansion marks a major milestone...' → So sánh quá khứ ('Previously...')",
                "Dễ phân vân giữa [2] và [3]; nhớ rằng 'That expansion' phải đứng NGAY SAU câu nói về việc mở rộng!",
                ("supply supermarket chains across California and Oregon", "That expansion", "bước mở rộng đó"),
                "Với câu hỏi chèn vị trí [1]–[4], khoanh ngay cụm quy chiếu ('That expansion', 'This change') rồi đặt ngay sau câu chứa đối tượng tương ứng."
            ),
        ],
    },
]

# ==================== +3 DOUBLE PASSAGE SETS (09..11) ====================
NEW_DOUBLES = [
    # Double 9: Event Venue Web Page + Client Inquiry Email
    {
        "id": "p7-double-09",
        "title": "Double 9: Trang Web Bảng giá Không gian Sự kiện & Email Hỏi Đặt tiệc Doanh nghiệp",
        "passageCountType": "double",
        "topic": "Tổ chức Sự kiện & Báo giá (Web Page + Email)",
        "passages": [
            make_passage_doc(
                "p7-d9-doc1",
                "Passage 1: Venue Web Page",
                "Web Page",
                "Bayfront Pavilion — Corporate Event Spaces & Packages",
                [("Website", "www.bayfrontpavilion.com/corporate"), ("Location", "Harbor District, San Diego")],
                [
                    [
                        ("p7-d9-s1", "Bayfront Pavilion offers three waterfront event halls tailored for annual summits, product launches, and executive banquets.", "Bayfront Pavilion cung cấp ba sảnh sự kiện ven biển được thiết kế riêng cho hội nghị thường niên, ra mắt sản phẩm và tiệc chiêu đãi lãnh đạo."),
                        ("p7-d9-s2", "Every rental package includes high-definition projection screens, wireless microphones, dedicated event Wi-Fi, and complimentary valet parking for up to 40 vehicles.", "Mỗi gói thuê đều bao gồm màn hình chiếu độ nét cao, micro không dây, Wi-Fi sự kiện riêng và dịch vụ đỗ xe miễn phí cho tối đa 40 xe."),
                    ],
                    [
                        ("p7-d9-s3", "Events booked Monday through Thursday qualify for a 15% weekday discount off the base hall rental fee.", "Các sự kiện đặt từ thứ Hai đến thứ Năm được giảm 15% phí thuê sảnh cơ bản ngày thường."),
                        ("p7-d9-s4", "In-house catering packages start at $65 per guest; outside caterers are not permitted except for specialty celebration cakes from licensed bakeries.", "Gói ẩm thực nội bộ bắt đầu từ 65 đô la mỗi khách; không cho phép đơn vị tiệc ngoài trừ bánh chúc mừng đặc biệt từ các tiệm bánh có giấy phép."),
                    ],
                ],
                make_table(
                    "Hall Specifications & Full-Day Base Rates",
                    ["Event Hall", "Banquet Capacity", "Full-Day Base Rate", "Key Feature"],
                    [
                        ("p7-d9-r1", ["Coral Terrace", "Up to 80 guests", "$2,400", "Open-air ocean balcony"], "Coral Terrace: Tối đa 80 khách, $2,400, ban công biển mở"),
                        ("p7-d9-r2", ["Marina Ballroom", "Up to 180 guests", "$4,000", "Built-in stage & lighting rig"], "Marina Ballroom: Tối đa 180 khách, $4,000, sân khấu & dàn đèn sẵn"),
                        ("p7-d9-r3", ["Pacific Grand Hall", "Up to 350 guests", "$6,800", "Divisible soundproof partitions"], "Pacific Grand Hall: Tối đa 350 khách, $6,800, vách ngăn cách âm linh hoạt"),
                    ],
                ),
            ),
            make_passage_doc(
                "p7-d9-doc2",
                "Passage 2: Inquiry Email",
                "Email",
                "Corporate Event Inquiry — October 15",
                [("From", "Tessa Lind <tlind@vervebiotech.com>"), ("To", "events@bayfrontpavilion.com"), ("Date", "August 12"), ("Subject", "Annual Sales Awards Banquet — 145 Guests")],
                [
                    [
                        ("p7-d9-s5", "Hello Bayfront Events Team, Verve Biotech is planning our Annual Sales Awards Banquet on Thursday, October 15, and we expect approximately 145 employees and regional partners to attend.", "Xin chào Đội Sự kiện Bayfront, Verve Biotech đang lên kế hoạch cho Tiệc Trao giải Kinh doanh Thường niên vào thứ Năm ngày 15/10, dự kiến khoảng 145 nhân viên và đối tác khu vực tham dự."),
                        ("p7-d9-s6", "Because our ceremony features live musical interludes and award presentations, we definitely need a hall with a built-in stage and professional lighting.", "Vì buổi lễ có tiết mục âm nhạc trực tiếp và phần trao giải, chúng tôi chắc chắn cần một sảnh có sân khấu cố định và hệ thống ánh sáng chuyên nghiệp."),
                    ],
                    [
                        ("p7-d9-s7", "We would like to select your $65 in-house dinner package for all guests, and we also plan to bring a custom anniversary cake from SweetPeak Artisan Bakery.", "Chúng tôi muốn chọn gói tiệc tối nội bộ $65 cho toàn bộ khách mời, đồng thời dự định mang một chiếc bánh kỷ niệm đặt riêng từ Tiệm bánh SweetPeak Artisan."),
                        ("p7-d9-s8", "Could you send a preliminary cost estimate reflecting any applicable weekday savings, and let us know whether SweetPeak needs to submit proof of its food-handling license in advance?", "Quý vị có thể gửi bảng dự toán chi phí sơ bộ đã trừ ưu đãi ngày thường (nếu áp dụng), và cho chúng tôi biết liệu SweetPeak có cần nộp trước bản sao giấy phép vệ sinh thực phẩm không?"),
                    ],
                ],
            ),
        ],
        "questions": [
            make_q(
                "p7-d9-q1", 176, "Thông tin chi tiết (Detail)",
                "According to the Web page, what is included in every hall rental package?",
                ("Complimentary dinner for 40 guests", "Wireless microphones and event Wi-Fi", "Live musical entertainment", "A custom celebration cake"), "B",
                "Part 7 — Chi tiết tiện ích kèm gói thuê (Passage 1)",
                "Câu 2 đoạn 1 liệt kê: projection screens, wireless microphones, dedicated event Wi-Fi, valet parking cho 40 xe.",
                "Theo trang web, tiện ích nào có trong mọi gói thuê sảnh?",
                ("Bữa tối miễn phí cho 40 khách", "Micro không dây và Wi-Fi sự kiện", "Biểu diễn âm nhạc trực tiếp", "Bánh chúc mừng đặt riêng"),
                "Đoạn 1 trang web nêu rõ: 'Every rental package includes high-definition projection screens, wireless microphones, dedicated event Wi-Fi, and complimentary valet parking for up to 40 vehicles.'",
                "Every rental package includes high-definition projection screens, wireless microphones, dedicated event Wi-Fi",
                0, "p7-d9-s2",
                ("Loại — Con số 40 là số xe đỗ miễn phí, không phải bữa tối miễn phí.", "ĐÚNG — Micro không dây và Wi-Fi sự kiện bao gồm trong mọi gói.", "Loại — Khách hàng tự tổ chức nhạc, không bao gồm sẵn.", "Loại — Bánh từ tiệm ngoài khách tự mang."),
                "Every rental package includes ... wireless microphones, dedicated event Wi-Fi",
                "Bẫy số 40 (40 vehicles ≠ 40 dinners).",
                ("wireless microphones, dedicated event Wi-Fi", "Wireless microphones and event Wi-Fi", "micro không dây và Wi-Fi sự kiện"),
                "Đọc kỹ danh sách đi sau 'includes' ở Passage 1."
            ),
            make_q(
                "p7-d9-q2", 177, "Liên kết chéo (Cross-Passage)",
                "Which event hall best suits Verve Biotech's requirements?",
                ("Coral Terrace", "Marina Ballroom", "Pacific Grand Hall", "Harbor Lounge"), "B",
                "Part 7 — Liên kết chéo sức chứa & tính năng (Passage 1 + 2)",
                "Verve Biotech có 145 khách + cần 'built-in stage and professional lighting' → đối chiếu bảng Passage 1 khớp chính xác Marina Ballroom (Up to 180 guests, Built-in stage & lighting rig).",
                "Sảnh sự kiện nào phù hợp nhất với yêu cầu của Verve Biotech?",
                ("Coral Terrace", "Marina Ballroom", "Pacific Grand Hall", "Harbor Lounge"),
                "Email (Passage 2) cho biết công ty có 145 khách (vượt sức chứa 80 khách của Coral Terrace) và yêu cầu 'a built-in stage and professional lighting'. Trên bảng Passage 1, sảnh duy nhất có 'Built-in stage & lighting rig' (sức chứa 180 khách) là Marina Ballroom.",
                "Marina Ballroom | Up to 180 guests | $4,000 | Built-in stage & lighting rig",
                0, "p7-d9-s1",
                ("Loại — Chỉ chứa tối đa 80 khách (không đủ cho 145 người) và không có sân khấu.", "ĐÚNG — Đủ sức chứa 145/180 khách và có sẵn sân khấu + dàn đèn.", "Loại — Điểm nổi bật là vách ngăn cách âm, không nhắc sân khấu sẵn.", "Loại — Tên không có trong bài."),
                "145 guests + built-in stage & lighting → Marina Ballroom",
                "Chỉ kiểm tra sức chứa mà quên đối chiếu yêu cầu 'built-in stage'.",
                ("built-in stage and professional lighting", "Built-in stage & lighting rig", "sân khấu cố định và dàn đèn"),
                "Khi Passage 2 nêu từ 2 tiêu chí trở lên (số khách + tiện ích), đối chiếu cả hai cột trên bảng Passage 1.",
                ("Passage 2 (Yêu cầu khách hàng)", "145 employees and regional partners + need a hall with a built-in stage and professional lighting.", "Passage 1 (Bảng sảnh sự kiện)", "Marina Ballroom | Up to 180 guests | $4,000 | Built-in stage & lighting rig.", "Sảnh đáp ứng cả sức chứa lẫn sân khấu & đèn là Marina Ballroom → Chọn (B).")
            ),
            make_q(
                "p7-d9-q3", 178, "Liên kết chéo & Tính toán (Cross-Passage Math)",
                "How much will Verve Biotech pay for the hall rental fee after the discount?",
                ("$2,040", "$3,400", "$4,000", "$5,780"), "B",
                "Part 7 — Liên kết chéo tính giá sau chiết khấu 15% (Passage 1 + 2)",
                "Sự kiện diễn ra vào Thursday, October 15 (trong khung Monday–Thursday → được giảm 15%). Giá gốc Marina Ballroom là $4,000 → giảm 15% ($600) còn $3,400!",
                "Verve Biotech sẽ trả bao nhiêu tiền thuê sảnh sau khi áp dụng giảm giá?",
                ("$2,040", "$3,400", "$4,000", "$5,780"),
                "Sảnh phù hợp là Marina Ballroom có giá gốc $4,000 (Passage 1). Vì sự kiện tổ chức vào Thứ Năm 15/10 (Passage 2), đủ điều kiện hưởng giảm giá 15% ngày thường (Mon–Thu): $4,000 × 0.85 = $3,400.",
                "Events booked Monday through Thursday qualify for a 15% weekday discount off the base hall rental fee.",
                0, "p7-d9-s3",
                ("Loại — $2,040 là giá sau giảm của Coral Terrace ($2,400 × 0.85).", "ĐÚNG — $4,000 - 15% ($600) = $3,400.", "Loại — $4,000 là giá chưa trừ 15% ngày thường.", "Loại — $5,780 là giá sau giảm của Pacific Grand Hall ($6,800 × 0.85)."),
                "Thursday (Mon–Thu) → 15% off Marina Ballroom ($4,000) = $3,400",
                "Bẫy (C) quên trừ 15% giảm giá cho ngày thứ Năm!",
                ("15% weekday discount off the base hall rental fee", "$3,400 ($4,000 × 85%)", "giá thuê sảnh sau giảm 15%"),
                "Luôn kiểm tra THỨ TRONG TUẦN của sự kiện ở Passage 2 xem có khớp chính sách giảm giá ngày thường ở Passage 1 không!",
                ("Passage 2 (Ngày tổ chức & Sảnh)", "Thursday, October 15 → Marina Ballroom ($4,000).", "Passage 1 (Ưu đãi ngày thường)", "Monday through Thursday qualify for a 15% weekday discount.", "$4,000 × (1 - 0.15) = $3,400 → Chọn (B).")
            ),
            make_q(
                "p7-d9-q4", 179, "Thông tin chi tiết (Detail)",
                "Why does Ms. Lind mention SweetPeak Artisan Bakery?",
                ("To complain about a delayed cake order", "To ask about documentation needed to bring an outside cake", "To request that Bayfront hire SweetPeak for dinner catering", "To recommend a new bakery in the Harbor District"), "B",
                "Part 7 — Mục đích nhắc tên đối tác (Passage 2)",
                "Ms. Lind định mang bánh kỷ niệm từ SweetPeak và hỏi xem tiệm có cần nộp trước bằng chứng giấy phép vệ sinh thực phẩm không.",
                "Vì sao bà Lind nhắc tới Tiệm bánh SweetPeak Artisan?",
                ("Để phàn nàn về đơn bánh bị trễ", "Để hỏi về giấy tờ cần nộp khi mang bánh từ bên ngoài vào", "Để yêu cầu Bayfront thuê SweetPeak nấu tiệc tối", "Để giới thiệu một tiệm bánh mới ở khu Harbor"),
                "Đoạn 2 email viết: 'let us know whether SweetPeak needs to submit proof of its food-handling license in advance?' — hỏi về giấy tờ cần thiết để đáp ứng quy định 'licensed bakeries' ở Passage 1.",
                "let us know whether SweetPeak needs to submit proof of its food-handling license in advance?",
                1, "p7-d9-s8",
                ("Loại — Không có khiếu nại nào.", "ĐÚNG — Hỏi liệu tiệm bánh có cần nộp trước giấy phép hay không.", "Loại — Tiệc tối dùng gói $65 nội bộ của Bayfront.", "Loại — Không phải thư giới thiệu."),
                "submit proof of its food-handling license = documentation needed",
                "Quên đọc câu hỏi cuối email.",
                ("proof of its food-handling license", "documentation needed", "giấy tờ chứng minh giấy phép cần nộp"),
                "Câu hỏi 'Why does X mention Y?' luôn kiểm tra động từ ngay quanh tên Y trong đoạn đó."
            ),
            make_q(
                "p7-d9-q5", 180, "Suy luận (Inference)",
                "What is true about Verve Biotech's catering plan?",
                ("It violates Bayfront Pavilion's outside food policy.", "It is allowed if SweetPeak holds a valid license.", "It costs less than $65 per guest.", "It excludes regional partners from dinner."), "B",
                "Part 7 — Liên kết chéo kiểm tra tính hợp lệ chính sách (Passage 1 + 2)",
                "Passage 1 cho phép ngoại lệ duy nhất: 'specialty celebration cakes from licensed bakeries'. Verve Biotech dùng tiệc tối nội bộ + mang bánh từ tiệm SweetPeak → hoàn toàn hợp lệ nếu SweetPeak có giấy phép!",
                "Điều nào đúng về kế hoạch ẩm thực của Verve Biotech?",
                ("Nó vi phạm chính sách đồ ăn bên ngoài của Bayfront Pavilion.", "Nó được phép nếu SweetPeak có giấy phép hợp lệ.", "Nó có giá dưới 65 đô la mỗi khách.", "Nó không bao gồm đối tác khu vực trong bữa tối."),
                "Kết hợp quy định Passage 1 ('outside caterers are not permitted except for specialty celebration cakes from licensed bakeries') với kế hoạch Passage 2 (đặt tiệc tối nội bộ $65 + mang bánh kỷ niệm từ SweetPeak) → hoàn toàn được phép miễn tiệm bánh có giấy phép.",
                "outside caterers are not permitted except for specialty celebration cakes from licensed bakeries.",
                0, "p7-d9-s4",
                ("Loại — Không vi phạm vì rơi đúng vào ngoại lệ bánh chúc mừng.", "ĐÚNG — Hợp lệ khi SweetPeak có giấy phép ('licensed bakeries').", "Loại — Gói chọn đúng mức $65 mỗi khách.", "Loại — Email nói chọn gói cho 'all guests' (gồm cả nhân viên và đối tác)."),
                "not permitted except for cakes from licensed bakeries → allowed if licensed",
                "Chỉ đọc 'outside caterers are not permitted' mà bỏ qua phần ngoại lệ 'except for...'!",
                ("except for specialty celebration cakes from licensed bakeries", "allowed if SweetPeak holds a valid license", "được phép nếu tiệm bánh có giấy phép"),
                "Cực kỳ cảnh giác với từ 'except for / unless' trong các quy định của Passage 1!",
                ("Passage 1 (Ngoại lệ đồ ăn ngoài)", "outside caterers are not permitted except for specialty celebration cakes from licensed bakeries.", "Passage 2 (Kế hoạch Verve Biotech)", "select your $65 in-house dinner package + bring a custom anniversary cake from SweetPeak.", "Kế hoạch hợp lệ nếu SweetPeak có giấy phép → Chọn (B).")
            ),
        ],
    },

    # Double 10: Staff Memo + Leadership Workshop Schedule
    {
        "id": "p7-double-10",
        "title": "Double 10: Bản Ghi nhớ Đào tạo Quản lý & Lịch Hội thảo Nâng cao Năng lực",
        "passageCountType": "double",
        "topic": "Đào tạo Nhân sự (Memo + Schedule Table)",
        "passages": [
            make_passage_doc(
                "p7-d10-doc1",
                "Passage 1: HR Memo",
                "Memo",
                "Mandatory Leadership Development Series for New Supervisors",
                [("To", "All Newly Promoted Team Leads"), ("From", "Alicia Gomez, Director of Learning & Development"), ("Date", "February 3")],
                [
                    [
                        ("p7-d10-s1", "Congratulations again on your recent promotion to team lead at Northstar Logistics. To help you succeed in your new role, Human Resources requires all newly promoted supervisors to complete two leadership workshops before the end of March.", "Một lần nữa chúc mừng bạn vừa được thăng chức trưởng nhóm tại Northstar Logistics. Để giúp bạn thành công ở vai trò mới, Phòng Nhân sự yêu cầu toàn bộ quản lý mới thăng chức hoàn thành hai buổi hội thảo lãnh đạo trước cuối tháng Ba."),
                        ("p7-d10-s2", "Every participant must take Module A (Effective Performance Coaching), which is mandatory, plus one elective workshop chosen from Modules B, C, or D.", "Mỗi học viên bắt buộc tham gia Học phần A (Huấn luyện Hiệu suất Hiệu quả), cộng thêm một buổi tự chọn từ Học phần B, C hoặc D."),
                    ],
                    [
                        ("p7-d10-s3", "Registration closes 48 hours before each session so trainers can prepare printed case-study binders. Note that sessions held in the Virtual Studio are open to both remote and on-site staff, whereas classroom sessions are limited to 16 attendees.", "Đăng ký đóng trước mỗi buổi học 48 giờ để giảng viên chuẩn bị tài liệu tình huống bản in. Lưu ý rằng các buổi tại Phòng Ảo mở cho cả nhân viên từ xa lẫn tại văn phòng, trong khi lớp học trực tiếp giới hạn 16 học viên."),
                        ("p7-d10-s4", "Because Module D involves budget-forecasting spreadsheets, participants enrolling in that session must bring a company laptop installed with FinancePro 4.0.", "Vì Học phần D sử dụng bảng tính dự báo ngân sách, học viên đăng ký buổi đó phải mang theo laptop công ty đã cài sẵn FinancePro 4.0."),
                    ],
                ],
            ),
            make_passage_doc(
                "p7-d10-doc2",
                "Passage 2: Workshop Schedule",
                "Schedule",
                "March Leadership Workshop Calendar — Northstar Logistics",
                [("Registration Portal", "intranet.northstarlogistics.com/learning"), ("Support", "learning@northstarlogistics.com")],
                [
                    [
                        ("p7-d10-s5", "All workshop times are listed in Central Standard Time (CST). Certificates are issued automatically once attendance is verified by the facilitator.", "Tất cả giờ hội thảo được ghi theo giờ Chuẩn Miền Trung (CST). Chứng chỉ được cấp tự động ngay khi giảng viên xác nhận điểm danh."),
                        ("p7-d10-s6", "Note: Due to trainer travel, the March 18 session of Module C has been moved from Room 302 to the Virtual Studio.", "Lưu ý: Do lịch công tác của giảng viên, buổi Học phần C ngày 18/3 đã được chuyển từ Phòng 302 sang Phòng Ảo (Virtual Studio)."),
                    ],
                ],
                make_table(
                    "March Training Sessions",
                    ["Module", "Workshop Title", "Date & Time", "Location", "Facilitator"],
                    [
                        ("p7-d10-r1", ["Module A", "Effective Performance Coaching", "March 10 • 9:00–12:00", "Room 204", "Dr. Owen Grant"], "Học phần A (Bắt buộc): 10/3, Phòng 204, TS. Owen Grant"),
                        ("p7-d10-r2", ["Module B", "Cross-Department Conflict Resolution", "March 14 • 1:00–4:00", "Virtual Studio", "Mei-Hua Zhou"], "Học phần B: 14/3, Phòng Ảo, Mei-Hua Zhou"),
                        ("p7-d10-r3", ["Module C", "Leading Hybrid Warehouse Teams", "March 18 • 9:00–12:00", "Room 302*", "Carlos Reyes"], "Học phần C: 18/3, Phòng 302* (đã chuyển sang Virtual Studio), Carlos Reyes"),
                        ("p7-d10-r4", ["Module D", "Departmental Budget Planning", "March 25 • 1:00–4:00", "Room 204", "Priya Deshmukh"], "Học phần D: 25/3, Phòng 204, Priya Deshmukh"),
                    ],
                ),
            ),
        ],
        "questions": [
            make_q(
                "p7-d10-q1", 181, "Thông tin chi tiết (Detail)",
                "Who is the memo addressed to?",
                ("External training facilitators", "Recently promoted team leads", "FinancePro software engineers", "All warehouse delivery drivers"), "B",
                "Part 7 — Đối tượng nhận memo (Passage 1)",
                "Header 'To: All Newly Promoted Team Leads' và câu đầu chúc mừng mới thăng chức trưởng nhóm.",
                "Bản ghi nhớ gửi tới đối tượng nào?",
                ("Các giảng viên đào tạo bên ngoài", "Các trưởng nhóm mới được thăng chức gần đây", "Các kỹ sư phần mềm FinancePro", "Tất cả tài xế giao hàng kho"),
                "Mục 'To' và câu 1 ghi rõ: 'All Newly Promoted Team Leads' = Recently promoted team leads.",
                "Congratulations again on your recent promotion to team lead at Northstar Logistics.",
                0, "p7-d10-s1",
                ("Loại — Không gửi giảng viên ngoài.", "ĐÚNG — Các trưởng nhóm mới được thăng chức.", "Loại — FinancePro chỉ là phần mềm dùng trong Module D.", "Loại — Không gửi toàn bộ tài xế."),
                "Newly Promoted Team Leads = Recently promoted team leads",
                "Câu mở điểm nhanh từ dòng To và câu đầu.",
                ("All Newly Promoted Team Leads", "Recently promoted team leads", "các trưởng nhóm mới thăng chức"),
                "Luôn kiểm tra dòng To/From ở đầu Memo cho câu hỏi đầu tiên."
            ),
            make_q(
                "p7-d10-q2", 182, "Liên kết chéo (Cross-Passage)",
                "Which facilitator leads the workshop that every new supervisor MUST attend?",
                ("Dr. Owen Grant", "Mei-Hua Zhou", "Carlos Reyes", "Priya Deshmukh"), "A",
                "Part 7 — Liên kết chéo học phần bắt buộc & tên giảng viên (Passage 1 + 2)",
                "Passage 1: Module A là bắt buộc ('mandatory'). Passage 2: Người dạy Module A là Dr. Owen Grant.",
                "Giảng viên nào dẫn dắt buổi hội thảo mà mọi quản lý mới BẮT BUỘC phải tham gia?",
                ("TS. Owen Grant", "Mei-Hua Zhou", "Carlos Reyes", "Priya Deshmukh"),
                "Memo (Passage 1) quy định mọi học viên bắt buộc học Module A. Tra bảng lịch (Passage 2), giảng viên phụ trách Module A là Dr. Owen Grant.",
                "Module A | Effective Performance Coaching | March 10 • 9:00–12:00 | Room 204 | Dr. Owen Grant",
                1, "p7-d10-s5",
                ("ĐÚNG — Dr. Owen Grant giảng dạy Module A (bắt buộc).", "Loại — Dạy Module B (tự chọn).", "Loại — Dạy Module C (tự chọn).", "Loại — Dạy Module D (tự chọn)."),
                "Mandatory = Module A (Passage 1) → Facilitator = Dr. Owen Grant (Passage 2)",
                "Bỏ qua việc ghép thông tin hai đoạn và đoán tên giảng viên.",
                ("Module A ... is mandatory", "Dr. Owen Grant", "TS. Owen Grant dạy học phần bắt buộc"),
                "Tìm danh mục bắt buộc ở Passage 1 rồi tra cột Facilitator tương ứng ở Passage 2.",
                ("Passage 1 (Quy định bắt buộc)", "Every participant must take Module A (Effective Performance Coaching), which is mandatory.", "Passage 2 (Bảng giảng viên)", "Module A | Effective Performance Coaching | Dr. Owen Grant.", "Giảng viên dạy học phần bắt buộc là Dr. Owen Grant → Chọn (A).")
            ),
            make_q(
                "p7-d10-q3", 183, "Liên kết chéo (Cross-Passage)",
                "What should attendees bring to Priya Deshmukh's workshop?",
                ("A printed case-study binder", "A company laptop with specific software", "A wireless microphone", "A written conflict report"), "B",
                "Part 7 — Liên kết chéo tên giảng viên & yêu cầu chuẩn bị (Passage 1 + 2)",
                "Passage 2: Priya Deshmukh dạy Module D. Passage 1: Học viên đăng ký Module D phải mang 'a company laptop installed with FinancePro 4.0'.",
                "Học viên nên mang gì tới buổi hội thảo của Priya Deshmukh?",
                ("Tập tài liệu tình huống in sẵn", "Laptop công ty có cài phần mềm cụ thể", "Micro không dây", "Báo cáo xung đột bằng văn bản"),
                "Bảng Passage 2 cho thấy Priya Deshmukh dạy Module D. Theo câu 4 Passage 1, người học Module D bắt buộc mang laptop công ty có sẵn FinancePro 4.0.",
                "participants enrolling in that session must bring a company laptop installed with FinancePro 4.0.",
                0, "p7-d10-s4",
                ("Loại — Tập tài liệu tình huống là do giảng viên chuẩn bị ('so trainers can prepare').", "ĐÚNG — Laptop công ty cài sẵn FinancePro 4.0.", "Loại — Không nhắc tới micro.", "Loại — Không nhắc tới báo cáo xung đột."),
                "Priya Deshmukh → Module D → company laptop with FinancePro 4.0",
                "Chọn nhầm (A) vì thấy chữ 'printed case-study binders' nhưng đó là việc của giảng viên!",
                ("a company laptop installed with FinancePro 4.0", "a company laptop with specific software", "laptop công ty cài phần mềm chuyên dụng"),
                "Kết nối theo chuỗi: Tên giảng viên (P2) → Mã học phần (P2) → Yêu cầu riêng của học phần (P1).",
                ("Passage 2 (Giảng viên & Học phần)", "Module D | Departmental Budget Planning | Priya Deshmukh.", "Passage 1 (Yêu cầu Module D)", "participants enrolling in that session must bring a company laptop installed with FinancePro 4.0.", "Học viên lớp Priya Deshmukh phải mang laptop cài FinancePro 4.0 → Chọn (B).")
            ),
            make_q(
                "p7-d10-q4", 184, "Liên kết chéo (Cross-Passage)",
                "Which two workshops can remote employees attend?",
                ("Modules A and B", "Modules B and C", "Modules C and D", "Modules A and D"), "B",
                "Part 7 — Liên kết chéo + Chú thích đổi phòng (Passage 1 + 2)",
                "Passage 1: Chỉ buổi tại Virtual Studio mới mở cho nhân viên remote. Passage 2: Module B ở Virtual Studio + Ghi chú chuyển Module C từ Room 302 sang Virtual Studio → Modules B and C!",
                "Hai buổi hội thảo nào mà nhân viên làm việc từ xa có thể tham dự?",
                ("Học phần A và B", "Học phần B và C", "Học phần C và D", "Học phần A và D"),
                "Memo (P1) nêu các buổi tại 'Virtual Studio' mở cho nhân viên làm việc từ xa. Trên bảng (P2), Module B vốn ở Virtual Studio, và dòng Note cuối P2 thông báo Module C ngày 18/3 vừa chuyển sang Virtual Studio → cả B và C đều mở cho nhân viên remote!",
                "the March 18 session of Module C has been moved from Room 302 to the Virtual Studio.",
                1, "p7-d10-s6",
                ("Loại — Module A học trực tiếp tại Room 204.", "ĐÚNG — Module B (sẵn ở Virtual Studio) + Module C (mới chuyển sang Virtual Studio theo Note).", "Loại — Module D học tại Room 204.", "Loại — Cả A và D đều ở Room 204."),
                "Virtual Studio = open to remote staff (P1) + Module B & moved Module C (P2) → B & C",
                "Bẫy cực đỉnh: quên đọc dòng 'Note' có dấu hoa thị (*) dưới bảng nên chỉ thấy mỗi Module B ở Virtual Studio!",
                ("moved from Room 302 to the Virtual Studio", "remote employees can attend Module C", "chuyển sang phòng ảo cho nhân viên từ xa"),
                "Trong TOEIC Part 7, DẤU HOA THỊ (*) hoặc dòng 'Note:' dưới bảng gần như 100% là đáp án của một câu hỏi!",
                ("Passage 1 (Điều kiện học từ xa)", "sessions held in the Virtual Studio are open to both remote and on-site staff.", "Passage 2 (Bảng + Note đổi địa điểm)", "Module B (Virtual Studio) + Note: Module C moved from Room 302 to Virtual Studio.", "Hai học phần mở cho nhân viên từ xa là Modules B và C → Chọn (B).")
            ),
            make_q(
                "p7-d10-q5", 185, "Suy luận (Inference)",
                "By when must a supervisor register for Module D?",
                ("March 10", "March 18", "March 23", "March 25"), "C",
                "Part 7 — Liên kết chéo tính hạn chót đăng ký (48 hours before)",
                "Passage 1: Đóng đăng ký 48 giờ (2 ngày) trước buổi học. Passage 2: Module D học ngày March 25 → hạn chót đăng ký là March 23!",
                "Quản lý phải đăng ký Học phần D muộn nhất vào ngày nào?",
                ("Ngày 10 tháng Ba", "Ngày 18 tháng Ba", "Ngày 23 tháng Ba", "Ngày 25 tháng Ba"),
                "Memo (P1) nêu 'Registration closes 48 hours before each session'. Bảng lịch (P2) ghi Module D diễn ra ngày 25/3 lúc 1:00 chiều → trừ đi 48 giờ (2 ngày) là ngày 23/3.",
                "Registration closes 48 hours before each session",
                0, "p7-d10-s3",
                ("Loại — Ngày học Module A.", "Loại — Ngày học Module C.", "ĐÚNG — 25/3 trừ 48 giờ (2 ngày) = 23/3.", "Loại — 25/3 là ngày diễn ra lớp học, đã quá hạn đăng ký."),
                "March 25 - 48 hours (2 days) = March 23",
                "Chọn nhầm ngày diễn ra buổi học (March 25) thay vì trừ đi 48 giờ!",
                ("closes 48 hours before each session", "register by March 23", "hạn đăng ký trước 48 giờ là 23/3"),
                "Gặp con số '48 hours / 3 days in advance', luôn trừ ngược từ ngày sự kiện trên bảng lịch.",
                ("Passage 1 (Hạn đóng đăng ký)", "Registration closes 48 hours before each session.", "Passage 2 (Ngày học Module D)", "Module D | March 25 • 1:00–4:00.", "25/3 trừ 2 ngày = hạn chót đăng ký ngày 23/3 → Chọn (C).")
            ),
        ],
    },

    # Double 11: Studio Equipment Invoice + Customer Support Email
    {
        "id": "p7-double-11",
        "title": "Double 11: Hóa đơn Thiết bị Phòng thu & Email Khiếu nại Giao thiếu Phụ kiện",
        "passageCountType": "double",
        "topic": "Mua sắm & Khiếu nại Đơn hàng (Invoice + Email)",
        "passages": [
            make_passage_doc(
                "p7-d11-doc1",
                "Passage 1: Order Invoice",
                "Invoice / Form",
                "SoundWave Pro Audio — Order Confirmation & Invoice #SW-4419",
                [("Customer", "Bayside Podcast Studio (Attn: Leo Martin)"), ("Order Date", "September 4"), ("Shipping Method", "Standard Ground — Free on orders over $1,000")],
                [
                    [
                        ("p7-d11-s1", "Thank you for shopping with SoundWave Pro Audio. All items listed below have been inspected and packed at our Chicago distribution center.", "Cảm ơn quý khách đã mua hàng tại SoundWave Pro Audio. Mọi sản phẩm dưới đây đã được kiểm tra và đóng gói tại trung tâm phân phối Chicago của chúng tôi."),
                        ("p7-d11-s2", "Any damaged or missing items must be reported within 7 calendar days of delivery so we can ship complimentary express replacements.", "Mọi mặt hàng hư hỏng hoặc giao thiếu phải được báo cáo trong vòng 7 ngày kể từ lúc nhận hàng để chúng tôi gửi hàng thay thế chuyển phát nhanh miễn phí."),
                    ],
                ],
                make_table(
                    "Itemized Purchase Summary — Invoice #SW-4419",
                    ["SKU", "Item Description", "Qty", "Unit Price", "Subtotal"],
                    [
                        ("p7-d11-r1", ["MIC-900", "StudioCardioid Condenser Microphone", "2", "$320.00", "$640.00"], "2 micro phòng thu StudioCardioid: $640"),
                        ("p7-d11-r2", ["ARM-210", "Heavy-Duty Boom Mic Arm", "2", "$85.00", "$170.00"], "2 tay đỡ micro chịu lực: $170"),
                        ("p7-d11-r3", ["INT-404", "4-Channel USB Audio Interface", "1", "$290.00", "$290.00"], "1 bộ giao diện âm thanh USB 4 kênh: $290"),
                        ("p7-d11-r4", ["CBL-15X", "Shielded XLR Cable (3m)", "4", "$25.00", "$100.00"], "4 dây cáp XLR chống nhiễu: $100 | Tổng đơn = $1,200"),
                    ],
                ),
            ),
            make_passage_doc(
                "p7-d11-doc2",
                "Passage 2: Customer Email",
                "Email",
                "Missing Items from Invoice #SW-4419",
                [("From", "Leo Martin <leo@baysidepodcast.com>"), ("To", "support@soundwavepro.com"), ("Date", "September 11"), ("Subject", "Incomplete Delivery — Order #SW-4419")],
                [
                    [
                        ("p7-d11-s3", "Dear SoundWave Support Team, Our studio received the shipment for Invoice #SW-4419 yesterday, September 10, and most of the equipment arrived in excellent condition.", "Kính gửi Đội Hỗ trợ SoundWave, Phòng thu của chúng tôi đã nhận lô hàng của Hóa đơn #SW-4419 vào hôm qua ngày 10/9, và hầu hết thiết bị đều ở tình trạng rất tốt."),
                        ("p7-d11-s4", "However, when we opened the accessory box, we discovered that only two of the four 3-meter XLR cables were enclosed, and one of the heavy-duty boom arms had a cracked desk clamp.", "Tuy nhiên, khi mở hộp phụ kiện, chúng tôi phát hiện chỉ có hai trong số bốn sợi cáp XLR dài 3 mét được đóng kèm, và một trong hai tay đỡ micro chịu lực bị nứt ngàm kẹp bàn."),
                    ],
                    [
                        ("p7-d11-s5", "We are launching a new daily interview series on Monday, September 14, so we urgently need the two missing cables and a replacement clamp—or a full replacement arm—sent as quickly as possible.", "Chúng tôi sẽ khai sóng loạt phỏng vấn hằng ngày mới vào thứ Hai ngày 14/9, nên chúng tôi rất cần hai sợi cáp còn thiếu và một ngàm kẹp thay thế—hoặc nguyên một tay đỡ mới—được gửi sớm nhất có thể."),
                        ("p7-d11-s6", "I have attached photos of the cracked clamp and the packing slip for your verification. Please confirm whether we need to ship the damaged arm back to Chicago.", "Tôi đã đính kèm ảnh chụp ngàm kẹp bị nứt và phiếu đóng gói để quý công ty xác minh. Vui lòng xác nhận xem chúng tôi có cần gửi trả tay đỡ bị hỏng về Chicago hay không."),
                    ],
                ],
            ),
        ],
        "questions": [
            make_q(
                "p7-d11-q1", 186, "Suy luận (Inference)",
                "Why did Bayside Podcast Studio qualify for free ground shipping?",
                ("It placed the order before September 1.", "Its total purchase exceeded $1,000.", "It is located in Chicago.", "It enrolled in a studio loyalty membership."), "B",
                "Part 7 — Suy luận từ tổng hóa đơn (Passage 1)",
                "Header ghi 'Free on orders over $1,000'. Cộng cột Subtotal: $640 + $170 + $290 + $100 = $1,200 (> $1,000).",
                "Vì sao Bayside Podcast Studio đủ điều kiện miễn phí giao hàng tiêu chuẩn?",
                ("Đặt hàng trước ngày 1 tháng Chín.", "Tổng giá trị đơn hàng vượt quá 1.000 đô la.", "Nằm ngay tại thành phố Chicago.", "Đăng ký gói thành viên thân thiết."),
                "Hóa đơn ghi rõ điều kiện miễn phí vận chuyển: 'Free on orders over $1,000'. Tổng 4 dòng sản phẩm là $1,200, vượt ngưỡng $1,000.",
                "Shipping Method: Standard Ground — Free on orders over $1,000",
                0, "p7-d11-s1",
                ("Loại — Đơn đặt ngày 4/9.", "ĐÚNG — Tổng hóa đơn là $1,200, vượt mức $1,000.", "Loại — Kho của người bán ở Chicago, không phải khách hàng.", "Loại — Không nhắc tới thẻ thành viên."),
                "$640 + $170 + $290 + $100 = $1,200 > $1,000 → Free shipping",
                "Quên cộng nhẩm cột Subtotal trên hóa đơn.",
                ("Free on orders over $1,000", "total purchase exceeded $1,000", "tổng đơn hàng vượt 1.000 đô la"),
                "Khi hóa đơn không in sẵn dòng Total mà có điều kiện 'over $X', hãy cộng nhanh cột Subtotal!"
            ),
            make_q(
                "p7-d11-q2", 187, "Liên kết chéo (Cross-Passage)",
                "Which SKU corresponds to the item that arrived with a physical defect?",
                ("MIC-900", "ARM-210", "INT-404", "CBL-15X"), "B",
                "Part 7 — Liên kết chéo lỗi sản phẩm & mã SKU (Passage 1 + 2)",
                "Passage 2: 'one of the heavy-duty boom arms had a cracked desk clamp'. Passage 1: Heavy-Duty Boom Mic Arm có mã SKU là ARM-210.",
                "Mã SKU nào tương ứng với sản phẩm giao tới bị lỗi hư hỏng vật lý?",
                ("MIC-900", "ARM-210", "INT-404", "CBL-15X"),
                "Email (Passage 2) báo 'one of the heavy-duty boom arms had a cracked desk clamp'. Đối chiếu bảng hóa đơn (Passage 1), Heavy-Duty Boom Mic Arm mang mã SKU ARM-210.",
                "ARM-210 | Heavy-Duty Boom Mic Arm | 2 | $85.00 | $170.00",
                0, "p7-d11-s1",
                ("Loại — Micro không bị báo lỗi.", "ĐÚNG — ARM-210 (Heavy-Duty Boom Mic Arm) bị nứt ngàm kẹp.", "Loại — Audio Interface không bị lỗi.", "Loại — CBL-15X là cáp bị giao THIẾU, không phải bị nứt hỏng."),
                "cracked desk clamp on boom arm (P2) → ARM-210 (P1)",
                "Nhầm giữa mặt hàng giao thiếu (CBL-15X) và mặt hàng bị hư hỏng vật lý (ARM-210).",
                ("one of the heavy-duty boom arms had a cracked desk clamp", "ARM-210", "tay đỡ micro bị nứt ngàm kẹp"),
                "Phân biệt kỹ hai nhóm sự cố trong email: missing (thiếu) vs. damaged/cracked (hỏng vật lý).",
                ("Passage 2 (Sự cố hư hỏng)", "one of the heavy-duty boom arms had a cracked desk clamp.", "Passage 1 (Bảng mã SKU)", "ARM-210 | Heavy-Duty Boom Mic Arm.", "Mã SKU của sản phẩm bị lỗi vật lý là ARM-210 → Chọn (B).")
            ),
            make_q(
                "p7-d11-q3", 188, "Liên kết chéo & Tính toán (Cross-Passage Math)",
                "What is the total value of the missing XLR cables?",
                ("$25.00", "$50.00", "$85.00", "$100.00"), "B",
                "Part 7 — Liên kết chéo tính giá trị hàng giao thiếu (Passage 1 + 2)",
                "Passage 2: Chỉ nhận 2 trong 4 dây cáp → thiếu 2 dây cáp. Passage 1: Đơn giá 1 dây CBL-15X là $25.00 → 2 × $25.00 = $50.00!",
                "Tổng giá trị của số dây cáp XLR bị giao thiếu là bao nhiêu?",
                ("$25.00", "$50.00", "$85.00", "$100.00"),
                "Đơn hàng mua 4 dây cáp XLR giá $25/dây (Passage 1). Leo báo chỉ nhận được 2 dây, tức thiếu 2 dây (Passage 2) → giá trị số cáp thiếu là 2 × $25.00 = $50.00.",
                "only two of the four 3-meter XLR cables were enclosed",
                1, "p7-d11-s4",
                ("Loại — Giá của 1 sợi cáp.", "ĐÚNG — Thiếu 2 sợi × $25.00 = $50.00.", "Loại — Giá của 1 tay đỡ micro.", "Loại — Tổng giá của cả 4 sợi cáp."),
                "Missing 2 cables × $25.00 unit price = $50.00",
                "Nhìn cột Subtotal thấy $100.00 rồi chọn vội (D) mà quên trừ 2 sợi đã nhận!",
                ("two missing cables", "$50.00 (2 × $25.00)", "hai dây cáp thiếu trị giá 50 đô la"),
                "Đọc kỹ đề hỏi giá trị của phần BỊ THIẾU ('missing'), không phải cả dòng hóa đơn.",
                ("Passage 2 (Số lượng thiếu)", "only two of the four 3-meter XLR cables were enclosed (thiếu 2 dây).", "Passage 1 (Đơn giá)", "CBL-15X | Shielded XLR Cable (3m) | Unit Price: $25.00.", "2 × $25.00 = $50.00 → Chọn (B).")
            ),
            make_q(
                "p7-d11-q4", 189, "Liên kết chéo (Cross-Passage)",
                "What will SoundWave Pro Audio likely do for Bayside Podcast Studio?",
                ("Charge an extra fee for express shipping", "Send replacements via free express shipping", "Refuse the claim because the 7-day window passed", "Refund the entire $1,200 invoice automatically"), "B",
                "Part 7 — Liên kết chéo kiểm tra thời hạn báo lỗi 7 ngày (Passage 1 + 2)",
                "Nhận hàng 10/9, báo lỗi ngay 11/9 (chỉ 1 ngày — nằm gọn trong hạn 7 ngày của Passage 1) → đủ điều kiện nhận 'complimentary express replacements'!",
                "SoundWave Pro Audio nhiều khả năng sẽ làm gì cho Bayside Podcast Studio?",
                ("Tính thêm phí chuyển phát nhanh", "Gửi hàng thay thế qua chuyển phát nhanh miễn phí", "Từ chối yêu cầu vì đã quá hạn 7 ngày", "Tự động hoàn toàn bộ hóa đơn $1,200"),
                "Hóa đơn (P1) cam kết gửi hàng thay thế chuyển phát nhanh miễn phí ('complimentary express replacements') nếu báo trong 7 ngày kể từ ngày nhận. Leo nhận hàng 10/9 và gửi email ngày 11/9 (mới 1 ngày) → chắc chắn được gửi bù chuyển phát nhanh miễn phí.",
                "Any damaged or missing items must be reported within 7 calendar days of delivery so we can ship complimentary express replacements.",
                0, "p7-d11-s2",
                ("Loại — Chính sách miễn phí ('complimentary') khi báo đúng hạn.", "ĐÚNG — Báo sau 1 ngày (10/9 → 11/9), đủ điều kiện nhận thay thế chuyển phát nhanh miễn phí.", "Loại — Bẫy ngày đặt 4/9 vs ngày gửi 11/9! Hạn 7 ngày tính từ ngày NHẬN HÀNG (delivery = Sept 10).", "Loại — Leo chỉ cần gửi bù cáp và tay đỡ, không yêu cầu hủy cả đơn."),
                "Delivery Sept 10 → Report Sept 11 (1 day ≤ 7 days) → complimentary express replacements",
                "Bẫy tính nhầm mốc 7 ngày từ ngày đặt hàng (4/9) thay vì ngày nhận hàng (10/9)!",
                ("complimentary express replacements", "replacements via free express shipping", "hàng thay thế chuyển phát nhanh miễn phí"),
                "Luôn kiểm tra kỹ hạn bảo hành/khiếu nại tính từ 'order date' hay 'delivery date'!",
                ("Passage 1 (Chính sách đổi bù)", "reported within 7 calendar days of delivery → complimentary express replacements.", "Passage 2 (Ngày nhận & ngày báo)", "Received September 10, reported September 11 (sau 1 ngày).", "Đủ điều kiện gửi hàng thay thế chuyển phát nhanh miễn phí → Chọn (B).")
            ),
            make_q(
                "p7-d11-q5", 190, "Thông tin chi tiết (Detail)",
                "Why is the replacement shipment urgent for Mr. Martin?",
                ("His studio is moving to Chicago next week.", "A new daily interview show begins on September 14.", "The manufacturer warranty expires on September 12.", "He needs to return the entire order by Friday."), "B",
                "Part 7 — Lý do gấp trong Email (Passage 2)",
                "Câu 5 email nêu rõ: 'We are launching a new daily interview series on Monday, September 14'.",
                "Vì sao lô hàng thay thế lại cấp bách đối với ông Martin?",
                ("Phòng thu sắp chuyển tới Chicago tuần tới.", "Một loạt phỏng vấn hằng ngày mới bắt đầu vào ngày 14/9.", "Bảo hành nhà sản xuất hết hạn ngày 12/9.", "Ông cần trả toàn bộ đơn trước thứ Sáu."),
                "Đoạn 2 email giải thích lý do cần hàng gấp là vì phòng thu chuẩn bị khai sóng chuỗi phỏng vấn hằng ngày mới vào thứ Hai 14/9.",
                "We are launching a new daily interview series on Monday, September 14, so we urgently need the two missing cables",
                1, "p7-d11-s5",
                ("Loại — Kho của SoundWave mới ở Chicago.", "ĐÚNG — Ra mắt loạt phỏng vấn hằng ngày vào thứ Hai 14/9.", "Loại — Không nhắc hết hạn bảo hành ngày 12/9.", "Loại — Chỉ hỏi có cần gửi trả tay đỡ hỏng không."),
                "launching a new daily interview series = new daily interview show begins",
                "Đọc lướt bỏ qua vế nguyên nhân trước từ 'so'.",
                ("launching a new daily interview series", "new daily interview show begins", "loạt phỏng vấn hằng ngày mới bắt đầu"),
                "Tìm từ khóa 'urgently / as quickly as possible' trong Passage 2 và đọc ngay vế trước nó."
            ),
        ],
    },
]

# ==================== +4 TRIPLE PASSAGE SETS (06..09) ====================
NEW_TRIPLES = [
    # Triple 6: Conference Brochure + Registration Form + Follow-up Email
    {
        "id": "p7-triple-06",
        "title": "Triple 6: Tờ rơi Hội nghị Kiến trúc Xanh, Đơn Đăng ký & Email Xác nhận Lịch Workshop",
        "passageCountType": "triple",
        "topic": "Hội nghị Quốc tế (Brochure + Registration Form + Email)",
        "passages": [
            make_passage_doc(
                "p7-t6-doc1",
                "Passage 1: Event Brochure",
                "Advertisement",
                "EuroGreen Architecture Forum — Milan • November 12–13",
                [("Venue", "Palazzo delle Arti, Milan"), ("Website", "www.eurogreenforum.eu")],
                [
                    [
                        ("p7-t6-s1", "Join 600 urban planners, civil engineers, and sustainability directors at the 10th Annual EuroGreen Architecture Forum.", "Hãy cùng 600 nhà quy hoạch đô thị, kỹ sư xây dựng và giám đốc phát triển bền vững tham dự Diễn đàn Kiến trúc Xanh EuroGreen thường niên lần thứ 10."),
                        ("p7-t6-s2", "Registration passes grant full entry to keynote lectures and the exhibition hall; hands-on technical workshops on Day 2 require separate seat selection at no extra fee for Full-Pass holders.", "Thẻ đăng ký cho phép vào cửa toàn bộ các bài phát biểu chính và khu triển lãm; các buổi thực hành kỹ thuật Ngày 2 yêu cầu chọn chỗ riêng và hoàn toàn miễn phí cho người giữ Vé Trọn gói."),
                    ],
                ],
                make_table(
                    "Registration Pass Options",
                    ["Pass Type", "Early-Bird (by Oct 15)", "Standard (after Oct 15)", "Included Perks"],
                    [
                        ("p7-t6-r1", ["One-Day Pass", "€240", "€290", "Lectures + Exhibit Hall (1 day)"], "Vé 1 ngày: €240 sớm / €290 chuẩn"),
                        ("p7-t6-r2", ["Full Forum Pass", "€420", "€510", "Both days + Day 2 Workshop + Networking Dinner"], "Vé Trọn gói: €420 sớm / €510 chuẩn + Workshop Ngày 2 + Tiệc tối"),
                        ("p7-t6-r3", ["Student / Academic", "€180", "€220", "Both days lectures + Exhibit Hall (valid ID required)"], "Vé Sinh viên/Học giả: €180 sớm / €220 chuẩn"),
                    ],
                ),
            ),
            make_passage_doc(
                "p7-t6-doc2",
                "Passage 2: Registration Form",
                "Invoice / Form",
                "EuroGreen Forum — Online Registration Summary #EG-704",
                [("Attendee", "Matteo Conti — UrbanEdge Architects (Turin)"), ("Submitted On", "October 11"), ("Pass Selected", "Full Forum Pass")],
                [
                    [
                        ("p7-t6-s3", "Day 2 Workshop Selection (1st Choice): Timber Skyscraper Structural Modeling (2:00 P.M. – 4:30 P.M., Studio B).", "Lựa chọn Workshop Ngày 2 (Nguyện vọng 1): Mô phỏng Kết cấu Nhà chọc trời bằng Gỗ (14:00 – 16:30, Phòng B)."),
                        ("p7-t6-s4", "Day 2 Workshop Selection (Backup Choice): Passive Cooling Facade Systems (2:00 P.M. – 4:30 P.M., Studio D). Dietary Preference for Networking Dinner: Vegetarian.", "Lựa chọn Workshop Ngày 2 (Dự phòng): Hệ thống Mặt dựng Làm mát Thụ động (14:00 – 16:30, Phòng D). Yêu cầu ăn uống Tiệc tối Kết nối: Ăn chay."),
                    ],
                ],
            ),
            make_passage_doc(
                "p7-t6-doc3",
                "Passage 3: Organizer Email",
                "Email",
                "Update on Your Day 2 Workshop Seat — Registration #EG-704",
                [("From", "Sofia Rossi <srossi@eurogreenforum.eu>"), ("To", "Matteo Conti <mconti@urbanedge.it>"), ("Date", "October 29"), ("Subject", "Important Workshop Schedule Update (#EG-704)")],
                [
                    [
                        ("p7-t6-s5", "Dear Mr. Conti, Thank you for registering early for the EuroGreen Architecture Forum and for your prompt payment. We are writing to inform you that due to overwhelming interest, the Timber Skyscraper workshop reached full capacity yesterday.", "Kính gửi ông Conti, Cảm ơn ông đã đăng ký sớm cho Diễn đàn Kiến trúc Xanh EuroGreen và thanh toán nhanh chóng. Chúng tôi viết thư này để thông báo rằng do lượng quan tâm quá lớn, buổi workshop Nhà chọc trời bằng Gỗ đã kín chỗ vào hôm qua."),
                        ("p7-t6-s6", "We have automatically placed you in your backup workshop, which will now be led by visiting professor Henrik Lindholm from Copenhagen in Studio D.", "Chúng tôi đã tự động xếp ông vào buổi workshop dự phòng, vốn sẽ do giáo sư thỉnh giảng Henrik Lindholm đến từ Copenhagen hướng dẫn tại Phòng D."),
                    ],
                    [
                        ("p7-t6-s7", "In addition, our catering chef has noted your dietary request for the November 12 evening banquet. Please pick up your printed name badge at the Palazzo delle Arti lobby starting at 8:00 A.M. on November 12.", "Ngoài ra, bếp trưởng tiệc của chúng tôi đã ghi nhận yêu cầu ẩm thực của ông cho tiệc tối ngày 12/11. Vui lòng nhận thẻ tên bản in tại sảnh Palazzo delle Arti bắt đầu từ 8:00 sáng ngày 12/11."),
                    ],
                ],
            ),
        ],
        "questions": [
            make_q(
                "p7-t6-q1", 191, "Liên kết chéo (Cross-Passage)",
                "How much did Mr. Conti pay for his conference registration?",
                ("€180", "€240", "€420", "€510"), "C",
                "Part 7 — Liên kết chéo loại vé + ngày đăng ký (Passage 1 + 2)",
                "Passage 2: Matteo Conti chọn 'Full Forum Pass' vào ngày 'October 11' (trước hạn Early-Bird Oct 15 trên Passage 1) → €420!",
                "Ông Conti đã trả bao nhiêu tiền đăng ký hội nghị?",
                ("€180", "€240", "€420", "€510"),
                "Đơn đăng ký (P2) cho thấy ông Conti đặt Full Forum Pass ngày 11/10 — sớm hơn hạn Early-Bird (15/10) ghi ở bảng P1. Mức giá ưu đãi sớm của Full Forum Pass là €420.",
                "Full Forum Pass | Early-Bird (by Oct 15): €420",
                0, "p7-t6-s2",
                ("Loại — Giá vé sinh viên.", "Loại — Giá vé 1 ngày.", "ĐÚNG — Full Forum Pass đăng ký trước 15/10 (11/10) có giá €420.", "Loại — €510 là giá chuẩn sau ngày 15/10."),
                "Full Forum Pass + Oct 11 (≤ Oct 15 Early-Bird) = €420",
                "Bẫy (D) quên kiểm tra ngày nộp đơn 11/10 so với hạn ưu đãi 15/10!",
                ("Submitted On: October 11 (Early-Bird by Oct 15)", "€420", "giá vé trọn gói đăng ký sớm 420 euro"),
                "Luôn kiểm tra NGÀY ĐĂNG KÝ ở Passage 2 đối chiếu với hạn Early-Bird ở Passage 1.",
                ("Passage 2 (Đơn đăng ký)", "Submitted On: October 11 | Pass Selected: Full Forum Pass.", "Passage 1 (Bảng giá)", "Full Forum Pass: Early-Bird (by Oct 15) = €420.", "Đăng ký ngày 11/10 hưởng giá Early-Bird €420 → Chọn (C).")
            ),
            make_q(
                "p7-t6-q2", 192, "Liên kết chéo (Cross-Passage)",
                "Which workshop will Professor Henrik Lindholm teach?",
                ("Urban Transit Greening", "Timber Skyscraper Structural Modeling", "Passive Cooling Facade Systems", "Net-Zero Concrete Engineering"), "C",
                "Part 7 — Liên kết chéo 2 đoạn (Backup Choice + Email)",
                "Passage 3: Ông Conti được xếp vào 'backup workshop' do GS. Henrik Lindholm dạy ở Studio D. Passage 2: Backup Choice là 'Passive Cooling Facade Systems' (Studio D)!",
                "Giáo sư Henrik Lindholm sẽ giảng dạy buổi workshop nào?",
                ("Xanh hóa Giao thông Đô thị", "Mô phỏng Kết cấu Nhà chọc trời bằng Gỗ", "Hệ thống Mặt dựng Làm mát Thụ động", "Kỹ thuật Bê tông Phát thải Ròng Bằng Không"),
                "Email (P3) cho biết GS. Henrik Lindholm dẫn dắt 'backup workshop' tại Studio D. Tra đơn đăng ký (P2), lựa chọn dự phòng ở Studio D là 'Passive Cooling Facade Systems'.",
                "Day 2 Workshop Selection (Backup Choice): Passive Cooling Facade Systems (2:00 P.M. – 4:30 P.M., Studio D).",
                1, "p7-t6-s4",
                ("Loại — Không có trong bài.", "Loại — Đây là nguyện vọng 1 đã kín chỗ.", "ĐÚNG — Passive Cooling Facade Systems là workshop dự phòng tại Studio D.", "Loại — Không có trong bài."),
                "backup workshop in Studio D (P3) → Passive Cooling Facade Systems (P2)",
                "Nhầm với nguyện vọng 1 (Timber Skyscraper) vì tên đó xuất hiện trực tiếp trong Email P3!",
                ("your backup workshop ... in Studio D", "Passive Cooling Facade Systems", "workshop Hệ thống Mặt dựng Làm mát Thụ động"),
                "Khi Passage 3 chỉ nói chung chung ('your backup choice'), lập tức quay về Passage 2 tra đúng tên cụ thể!",
                ("Passage 3 (Email BTC)", "placed you in your backup workshop, led by Prof. Henrik Lindholm in Studio D.", "Passage 2 (Đơn đăng ký)", "Backup Choice: Passive Cooling Facade Systems (Studio D).", "GS. Henrik Lindholm dạy Passive Cooling Facade Systems → Chọn (C).")
            ),
            make_q(
                "p7-t6-q3", 193, "Suy luận (Inference)",
                "On what date will Mr. Conti attend the Passive Cooling Facade Systems workshop?",
                ("October 11", "October 29", "November 12", "November 13"), "D",
                "Part 7 — Liên kết chéo cả 3 đoạn (Ngày sự kiện Day 2)",
                "Passage 1: Hội nghị diễn ra 'November 12–13' và workshop tổ chức vào 'Day 2' → Ngày 2 chính là November 13!",
                "Ông Conti sẽ tham dự buổi workshop Hệ thống Mặt dựng Làm mát Thụ động vào ngày nào?",
                ("Ngày 11 tháng Mười", "Ngày 29 tháng Mười", "Ngày 12 tháng Mười Một", "Ngày 13 tháng Mười Một"),
                "Tiêu đề Passage 1 ghi diễn đàn diễn ra ngày 12–13/11, và các buổi thực hành kỹ thuật diễn ra vào 'Day 2' (ngày thứ hai) → chính là ngày 13/11.",
                "EuroGreen Architecture Forum — Milan • November 12–13 ... hands-on technical workshops on Day 2",
                0, "p7-t6-s2",
                ("Loại — Ngày nộp đơn đăng ký.", "Loại — Ngày gửi email xác nhận.", "Loại — Ngày 12/11 là Day 1 (ngày khai mạc và tiệc tối).", "ĐÚNG — Day 2 của chuỗi ngày 12–13/11 là ngày 13/11."),
                "Forum Nov 12–13 + Workshops on Day 2 → November 13",
                "Chọn nhầm ngày 12/11 vì thấy ngày này xuất hiện hai lần ở Email P3!",
                ("workshops on Day 2 (Nov 12–13)", "November 13", "ngày 13 tháng Mười Một"),
                "Luôn chuyển đổi các mốc tương đối ('Day 1', 'Day 2') sang ngày lịch thực tế ở tiêu đề Passage 1.",
                ("Passage 1 (Lịch diễn đàn)", "November 12–13 | hands-on technical workshops on Day 2.", "Passage 2 & 3 (Workshop dự phòng)", "Day 2 Workshop Selection → Passive Cooling Facade Systems.", "Day 2 là ngày 13/11 → Chọn (D).")
            ),
            make_q(
                "p7-t6-q4", 194, "Liên kết chéo (Cross-Passage)",
                "What special meal has been arranged for Mr. Conti on November 12?",
                ("A gluten-free lunch", "A vegetarian dinner", "A seafood platter", "A dairy-free breakfast"), "B",
                "Part 7 — Liên kết chéo yêu cầu ăn uống (Passage 2 + 3)",
                "Passage 3: Bếp trưởng đã ghi nhận 'your dietary request for the November 12 evening banquet'. Passage 2: 'Dietary Preference for Networking Dinner: Vegetarian'.",
                "Bữa ăn đặc biệt nào đã được chuẩn bị cho ông Conti vào ngày 12/11?",
                ("Bữa trưa không gluten", "Bữa tối ăn chay", "Đĩa hải sản", "Bữa sáng không sữa"),
                "Email (P3) xác nhận đã ghi nhận yêu cầu ăn uống cho tiệc tối 12/11 ('evening banquet'). Đối chiếu đơn đăng ký (P2), yêu cầu của ông Conti là 'Vegetarian' (ăn chay).",
                "Dietary Preference for Networking Dinner: Vegetarian.",
                1, "p7-t6-s4",
                ("Loại — Không nhắc gluten-free.", "ĐÚNG — Bữa tối ăn chay ('Vegetarian' cho tiệc tối 12/11).", "Loại — Không nhắc hải sản.", "Loại — Không nhắc bữa sáng."),
                "evening banquet (P3) + Dietary Preference: Vegetarian (P2) → vegetarian dinner",
                "Quên ghép 'evening banquet' ở P3 với 'Vegetarian' ở P2.",
                ("your dietary request for the evening banquet", "a vegetarian dinner", "bữa tối ăn chay"),
                "Cụm 'your dietary request' ở Passage 3 luôn chỉ ngược về mục Preferences trong đơn đăng ký ở Passage 2.",
                ("Passage 3 (Email xác nhận)", "catering chef has noted your dietary request for the November 12 evening banquet.", "Passage 2 (Đơn đăng ký)", "Dietary Preference for Networking Dinner: Vegetarian.", "Suất ăn đặc biệt là bữa tối ăn chay → Chọn (B).")
            ),
            make_q(
                "p7-t6-q5", 195, "Thông tin chi tiết (Detail)",
                "What does Ms. Rossi instruct Mr. Conti to do on the morning of November 12?",
                ("Pay an extra workshop fee", "Collect his name badge at the venue lobby", "Call Professor Lindholm to confirm his seat", "Show a student identification card"), "B",
                "Part 7 — Hướng dẫn hành động sáng 12/11 (Passage 3)",
                "Câu cuối Passage 3: 'Please pick up your printed name badge at the Palazzo delle Arti lobby starting at 8:00 A.M. on November 12.'",
                "Bà Rossi hướng dẫn ông Conti làm gì vào sáng ngày 12/11?",
                ("Đóng thêm phí workshop", "Nhận thẻ tên tại sảnh địa điểm tổ chức", "Gọi GS. Lindholm xác nhận chỗ", "Xuất trình thẻ sinh viên"),
                "Câu cuối Email P3 ghi rõ ông Conti cần lấy thẻ tên bản in tại sảnh Palazzo delle Arti từ 8:00 sáng ngày 12/11.",
                "Please pick up your printed name badge at the Palazzo delle Arti lobby starting at 8:00 A.M. on November 12.",
                2, "p7-t6-s7",
                ("Loại — Full Pass miễn phí workshop và ông đã thanh toán xong.", "ĐÚNG — 'pick up your printed name badge at the lobby' = Collect his name badge at the venue lobby.", "Loại — Chỗ đã được tự động xếp.", "Loại — Ông dùng Full Forum Pass, không phải Student Pass."),
                "pick up your printed name badge = collect his name badge",
                "Bẫy (D) trộn điều kiện của Student Pass vào người giữ Full Pass.",
                ("pick up your printed name badge", "Collect his name badge", "nhận thẻ tên của ông ấy"),
                "Câu cuối của Passage 3 trong Triple Passage thường chứa trực tiếp một yêu cầu hành động cho câu 195/200."
            ),
        ],
    },

    # Triple 7: Restaurant Review + Catering Menu + Event Coordinator Email
    {
        "id": "p7-triple-07",
        "title": "Triple 7: Bài đánh giá Nhà hàng, Thực đơn Tiệc lưu động & Email Đặt tiệc Hội nghị",
        "passageCountType": "triple",
        "topic": "Ẩm thực & Dịch vụ Đặt tiệc (Article + Menu Table + Email)",
        "passages": [
            make_passage_doc(
                "p7-t7-doc1",
                "Passage 1: Food Review",
                "Article",
                "Saffron & Olive Brings Mediterranean Flavors to Corporate Catering",
                [("Publication", "Chicago Culinary Weekly"), ("Byline", "Nora Alvarez • April 8")],
                [
                    [
                        ("p7-t7-s1", "Known for its bustling West Loop bistro, Saffron & Olive has quietly built one of Chicago's most reliable corporate catering divisions over the past two years.", "Nổi tiếng với quán ăn sôi động ở khu West Loop, Saffron & Olive đã âm thầm xây dựng một trong những bộ phận cung cấp tiệc doanh nghiệp đáng tin cậy nhất Chicago suốt hai năm qua."),
                        ("p7-t7-s2", "Chef Tariq Haddad prepares every catering dish the same morning using locally harvested herbs and olive oil imported directly from family groves in Crete.", "Đầu bếp Tariq Haddad chế biến mọi món tiệc ngay trong buổi sáng cùng ngày bằng thảo mộc thu hoạch tại địa phương và dầu ô-liu nhập trực tiếp từ các vườn gia đình ở đảo Crete."),
                    ],
                    [
                        ("p7-t7-s3", "Highlights from my recent tasting included the slow-roasted lemon herb chicken and a standout warm chickpea-and-spinach stew that easily steals the spotlight as a plant-based main course.", "Điểm nhấn trong buổi thử món gần đây của tôi gồm món gà nướng thảo mộc chanh chín chậm và món hầm đậu gà rau bina nóng hổi nổi bật hoàn toàn xứng đáng làm món chính thuần thực vật."),
                    ],
                ],
            ),
            make_passage_doc(
                "p7-t7-doc2",
                "Passage 2: Catering Menu",
                "Schedule",
                "Saffron & Olive — Corporate Catering Packages (Minimum 25 Guests)",
                [("Booking Lead Time", "At least 5 business days ahead"), ("Setup & Delivery", "$95 flat fee (waived for orders over $2,000)")],
                [
                    [
                        ("p7-t7-s4", "All buffet packages include biodegradable plates, cloth napkins, chafing warmers, and serving utensils. Beverage service (mint iced tea & sparkling water) may be added for $4 per person.", "Mọi gói buffet đều bao gồm đĩa phân hủy sinh học, khăn ăn vải, khay giữ nóng và dụng cụ gắp thức ăn. Gói đồ uống (trà đá bạc hà & nước khoáng có ga) có thể bổ sung với giá $4 mỗi người."),
                    ],
                ],
                make_table(
                    "Buffet Tier Options",
                    ["Package", "Price / Guest", "Main Entrées Included", "Sides & Desserts"],
                    [
                        ("p7-t7-r1", ["Executive Mezze", "$28", "Grilled Halloumi & Falafel Platter", "Hummus, pita, baklava bites"], "Executive Mezze: $28/khách (đồ chay phô mai nướng & falafel)"),
                        ("p7-t7-r2", ["Mediterranean Classic", "$36", "Lemon Herb Chicken + Chickpea-Spinach Stew", "Saffron rice, Greek salad, orange almond cake"], "Mediterranean Classic: $36/khách (Gà nướng thảo mộc + Đậu gà hầm rau bina)"),
                        ("p7-t7-r3", ["Harbor Feast", "$48", "Herb-Crusted Sea Bass + Braised Lamb", "Roasted vegetables, tabbouleh, pistachio tart"], "Harbor Feast: $48/khách (Cá vược + Cừu hầm)"),
                    ],
                ),
            ),
            make_passage_doc(
                "p7-t7-doc3",
                "Passage 3: Client Email",
                "Email",
                "Catering Order for May 21 — Midwest Design Forum",
                [("From", "Rachel Kim <rkim@midwestdesign.org>"), ("To", "catering@saffronandolive.com"), ("Date", "May 6"), ("Subject", "Buffet Booking for 60 Attendees")],
                [
                    [
                        ("p7-t7-s5", "Hello Chef Haddad and Team, After reading Nora Alvarez's glowing review in Chicago Culinary Weekly, our organizing committee would love to book Saffron & Olive for our luncheon on Thursday, May 21.", "Xin chào Đầu bếp Haddad và đội ngũ, Sau khi đọc bài đánh giá khen ngợi của Nora Alvarez trên Chicago Culinary Weekly, ban tổ chức chúng tôi rất muốn đặt Saffron & Olive cho bữa tiệc trưa vào thứ Năm ngày 21/5."),
                        ("p7-t7-s6", "We expect 60 guests and would like to order the package featuring the two signature entrées praised in Ms. Alvarez's article, along with the optional beverage service for everyone.", "Chúng tôi dự kiến có 60 khách và muốn đặt gói có hai món chính đặc trưng được khen trong bài báo của cô Alvarez, kèm theo dịch vụ đồ uống bổ sung cho tất cả mọi người."),
                    ],
                    [
                        ("p7-t7-s7", "Please confirm the total invoice amount and let us know whether your team can set up the chafing warmers in Conference Hall 2 by 11:30 A.M., thirty minutes before lunch begins.", "Vui lòng xác nhận tổng số tiền hóa đơn và cho chúng tôi biết đội ngũ của quý vị có thể bố trí khay giữ nóng tại Hội trường 2 trước 11:30 sáng, ba mươi phút trước giờ ăn trưa hay không."),
                    ],
                ],
            ),
        ],
        "questions": [
            make_q(
                "p7-t7-q1", 196, "Thông tin chi tiết (Detail)",
                "According to the article, what is special about Saffron & Olive's catering dishes?",
                ("They are cooked the same morning using imported Crete olive oil.", "They are prepared at a central kitchen in Crete.", "They are served exclusively at the West Loop bistro.", "They contain only plant-based ingredients."), "A",
                "Part 7 — Chi tiết bài đánh giá (Passage 1)",
                "Câu 2 P1 ghi đầu bếp nấu mọi món tiệc ngay trong buổi sáng cùng ngày với dầu ô-liu nhập trực tiếp từ Crete.",
                "Theo bài báo, món ăn tiệc của Saffron & Olive có điểm gì đặc biệt?",
                ("Được nấu ngay trong buổi sáng cùng ngày với dầu ô-liu nhập từ Crete.", "Được chế biến tại bếp trung tâm ở đảo Crete.", "Chỉ phục vụ độc quyền tại quán khu West Loop.", "Chỉ chứa nguyên liệu thuần thực vật."),
                "Câu 2 đoạn 1 nêu rõ: 'prepares every catering dish the same morning using locally harvested herbs and olive oil imported directly from family groves in Crete.'",
                "prepares every catering dish the same morning using locally harvested herbs and olive oil imported directly from family groves in Crete.",
                0, "p7-t7-s2",
                ("ĐÚNG — Nấu tươi ngay trong sáng đó bằng dầu ô-liu nhập từ Crete.", "Loại — Chỉ dầu ô-liu nhập từ Crete, nhà hàng ở Chicago.", "Loại — Phục vụ giao tiệc lưu động doanh nghiệp khắp Chicago.", "Loại — Có cả món gà, cá, thịt cừu."),
                "prepared the same morning + olive oil imported from Crete",
                "Bẫy địa điểm (B) đánh tráo nơi trồng ô-liu thành nơi đặt bếp.",
                ("prepares every catering dish the same morning", "cooked the same morning", "được nấu ngay buổi sáng cùng ngày"),
                "Đọc cẩn thận mối quan hệ giữa nơi nấu và xuất xứ nguyên liệu."
            ),
            make_q(
                "p7-t7-q2", 197, "Liên kết chéo 3 đoạn (Triple Cross-Passage)",
                "Which catering package does Ms. Kim want to order?",
                ("Executive Mezze", "Mediterranean Classic", "Harbor Feast", "West Loop Bistro Special"), "B",
                "Part 7 — Liên kết chéo cả 3 đoạn (Email → Article → Menu)",
                "P3: Muốn đặt gói có 2 món chính được khen trong bài báo của cô Alvarez. P1: 2 món đó là 'lemon herb chicken' & 'chickpea-and-spinach stew'. P2: Gói chứa đúng 2 món đó là 'Mediterranean Classic'!",
                "Cô Kim muốn đặt gói tiệc nào?",
                ("Executive Mezze", "Mediterranean Classic", "Harbor Feast", "West Loop Bistro Special"),
                "Chuỗi suy luận 3 đoạn: P3 (đặt gói gồm 2 món chính được Nora Alvarez khen) → P1 (Lemon Herb Chicken + Chickpea-Spinach Stew) → P2 (bảng thực đơn: gói Mediterranean Classic, $36/khách).",
                "Mediterranean Classic | $36 | Lemon Herb Chicken + Chickpea-Spinach Stew",
                1, "p7-t7-s4",
                ("Loại — Gồm Halloumi & Falafel.", "ĐÚNG — Mediterranean Classic gồm đúng 2 món chính trong bài đánh giá.", "Loại — Gồm cá vược & thịt cừu.", "Loại — Không tồn tại tên gói này."),
                "P3 (2 entrées in Alvarez's article) → P1 (Chicken + Chickpea Stew) → P2 (Mediterranean Classic)",
                "Không nối qua Passage 1 để tìm tên 2 món ăn trước khi tra bảng Passage 2.",
                ("two signature entrées praised in Ms. Alvarez's article", "Mediterranean Classic", "gói Mediterranean Classic"),
                "Bài Triple Passage kinh điển: P3 giấu tên món qua lời khen ở P1 → phải nối P3 → P1 → P2!",
                ("Passage 3 + Passage 1 (2 món được khen)", "P3: two signature entrées praised by Alvarez → P1: lemon herb chicken + chickpea-and-spinach stew.", "Passage 2 (Bảng thực đơn)", "Mediterranean Classic ($36): Lemon Herb Chicken + Chickpea-Spinach Stew.", "Gói cô Kim đặt là Mediterranean Classic → Chọn (B).")
            ),
            make_q(
                "p7-t7-q3", 198, "Liên kết chéo & Tính toán (Triple Math)",
                "How much will the catering order cost in total, including delivery if applicable?",
                ("$2,160", "$2,255", "$2,400", "$2,495"), "C",
                "Part 7 — Liên kết chéo tính tổng hóa đơn (60 khách × ($36 + $4) + phí ship miễn phí)",
                "60 khách × ($36 gói Mediterranean Classic + $4 đồ uống) = 60 × $40 = $2,400. Vì $2,400 > $2,000 nên phí giao hàng $95 ĐƯỢC MIỄN ('waived for orders over $2,000') → Tổng đúng $2,400!",
                "Tổng chi phí đơn đặt tiệc (bao gồm phí giao hàng nếu có) là bao nhiêu?",
                ("$2,160", "$2,255", "$2,400", "$2,495"),
                "Tính từng khoản: (1) Gói Mediterranean Classic $36 × 60 = $2,160; (2) Đồ uống bổ sung $4 × 60 = $240 → Tổng đồ ăn & uống = $2,400; (3) Passage 2 miễn phí giao hàng & setup $95 cho đơn trên $2,000 → Tổng cuối = $2,400.",
                "Setup & Delivery: $95 flat fee (waived for orders over $2,000)",
                1, "p7-t7-s4",
                ("Loại — Quên cộng tiền đồ uống $4 × 60 ($240).", "Loại — Quên cộng đồ uống và cộng nhầm phí ship $95.", "ĐÚNG — 60 × ($36 + $4) = $2,400, miễn phí giao hàng $95 vì vượt $2,000.", "Loại — Cộng nhầm thêm phí ship $95 dù đơn đã vượt ngưỡng $2,000!"),
                "60 × ($36 + $4) = $2,400 (> $2,000 → $0 delivery) = $2,400",
                "Hai bẫy siêu gắt: (1) quên cộng đồ uống $4/người; (2) quên miễn phí $95 khi đơn trên $2,000!",
                ("waived for orders over $2,000", "$2,400 total with free delivery", "tổng 2.400 đô la miễn phí giao hàng"),
                "Khi tính tổng tiền Triple Passage, lập bảng 3 dòng: Gói chính + Phụ phí chọn thêm (beverages) + Kiểm tra ngưỡng miễn phí ship!",
                ("Passage 2 (Bảng giá & Điều kiện ship)", "Mediterranean Classic $36 + Beverages $4 = $40/guest | Delivery $95 waived over $2,000.", "Passage 3 (Số lượng đặt)", "60 guests + optional beverage service for everyone.", "60 × $40 = $2,400 (> $2,000 nên miễn $95 ship) → Chọn (C).")
            ),
            make_q(
                "p7-t7-q4", 199, "Thông tin chi tiết (Detail)",
                "What time does the Midwest Design Forum luncheon begin?",
                ("11:00 A.M.", "11:30 A.M.", "12:00 P.M.", "12:30 P.M."), "C",
                "Part 7 — Suy luận giờ từ mốc '30 minutes before' (Passage 3)",
                "Câu cuối P3: bố trí xong trước 11:30 A.M., 'thirty minutes before lunch begins' → 11:30 + 30 phút = 12:00 P.M.!",
                "Bữa tiệc trưa của Diễn đàn Thiết kế Trung Tây bắt đầu lúc mấy giờ?",
                ("11:00 sáng", "11:30 sáng", "12:00 trưa", "12:30 trưa"),
                "Email P3 yêu cầu setup khay giữ nóng xong trước 11:30 A.M., tức 30 phút TRƯỚC khi bữa trưa bắt đầu → giờ bắt đầu ăn trưa là 12:00 P.M.",
                "set up the chafing warmers in Conference Hall 2 by 11:30 A.M., thirty minutes before lunch begins.",
                2, "p7-t7-s7",
                ("Loại — Trừ nhầm 30 phút thay vì cộng.", "Loại — 11:30 là giờ hoàn tất bố trí bàn tiệc.", "ĐÚNG — 11:30 A.M. + 30 phút = 12:00 P.M.", "Loại — Cộng sai 1 tiếng."),
                "11:30 A.M. = 30 minutes before lunch → Lunch = 12:00 P.M.",
                "Thấy con số '11:30 A.M.' rồi chọn vội (B) mà quên đọc cụm 'thirty minutes before'!",
                ("by 11:30 A.M., thirty minutes before lunch begins", "12:00 P.M.", "12 giờ trưa"),
                "Gặp mốc giờ kèm 'X minutes before/after', nhớ tính cộng/trừ cẩn thận."
            ),
            make_q(
                "p7-t7-q5", 200, "Suy luận (Inference)",
                "What is included in Ms. Kim's order without needing to pay extra?",
                ("Mint iced tea", "Pistachio tart", "Chafing warmers and cloth napkins", "Waitstaff cleanup until 4:00 P.M."), "C",
                "Part 7 — Chi tiết đã bao gồm trong gói (Passage 2)",
                "Đoạn mở đầu P2 ghi rõ: 'All buffet packages include biodegradable plates, cloth napkins, chafing warmers, and serving utensils.'",
                "Thứ gì đã bao gồm trong đơn đặt của cô Kim mà không phải trả thêm tiền?",
                ("Trà đá bạc hà", "Bánh tart hạt dẻ cười", "Khay giữ nóng và khăn ăn vải", "Nhân viên dọn dẹp đến 4:00 chiều"),
                "Menu P2 khẳng định mọi gói buffet đều đi kèm sẵn khăn ăn vải ('cloth napkins') và khay giữ nóng ('chafing warmers') mà không tính phụ phí.",
                "All buffet packages include biodegradable plates, cloth napkins, chafing warmers, and serving utensils.",
                1, "p7-t7-s4",
                ("Loại — Trà đá bạc hà nằm trong gói đồ uống trả thêm $4/người.", "Loại — Bánh pistachio tart thuộc gói Harbor Feast, không phải gói cô Kim chọn.", "ĐÚNG — Đã bao gồm miễn phí trong mọi gói buffet.", "Loại — Không nhắc tới dọn dẹp đến 4h chiều."),
                "All buffet packages include ... cloth napkins, chafing warmers",
                "Nhầm món tráng miệng của gói khác (Harbor Feast) sang gói Mediterranean Classic.",
                ("include ... cloth napkins, chafing warmers", "included without paying extra", "đã bao gồm khay giữ nóng và khăn vải"),
                "So sánh kỹ phần 'include' chung cho tất cả gói vs phần 'may be added for $X'."
            ),
        ],
    },

    # Triple 8: Airline Loyalty Notice + Flight Itinerary + Customer Service Email
    {
        "id": "p7-triple-08",
        "title": "Triple 8: Chính sách Hội viên Hãng bay, Vé Điện tử & Email Yêu cầu Đổi Chuyến",
        "passageCountType": "triple",
        "topic": "Hàng không & Công tác (Notice + Itinerary + Email)",
        "passages": [
            make_passage_doc(
                "p7-t8-doc1",
                "Passage 1: Loyalty Notice",
                "Notice",
                "SkyBridge Airlines — Updated MilePlus Tier Benefits",
                [("Effective", "January 1"), ("Program", "MilePlus Frequent Flyer")],
                [
                    [
                        ("p7-t8-s1", "SkyBridge Airlines has refreshed its MilePlus membership perks to give frequent business travelers greater flexibility when schedules shift unexpectedly.", "Hãng hàng không SkyBridge vừa làm mới các đặc quyền hội viên MilePlus nhằm mang lại sự linh hoạt cao hơn cho khách công tác thường xuyên khi lịch trình thay đổi đột xuất."),
                        ("p7-t8-s2", "Standard Economy tickets carry a $75 same-day flight change fee unless the passenger holds Gold or Platinum status, in which case one same-day change per trip is completely free.", "Vé Phổ thông Tiêu chuẩn chịu phí đổi chuyến trong ngày là 75 đô la trừ khi hành khách giữ hạng Vàng hoặc Bạch kim; trong trường hợp đó một lần đổi chuyến trong ngày mỗi hành trình được hoàn toàn miễn phí."),
                    ],
                ],
                make_table(
                    "MilePlus Annual Tier Summary",
                    ["Tier", "Qualifying Miles", "Checked Bags Free", "Lounge Access", "Same-Day Change Fee"],
                    [
                        ("p7-t8-r1", ["Silver", "25,000 miles", "1 bag", "Discounted ($25)", "$75"], "Hạng Bạc: 1 kiện, phòng chờ $25, đổi chuyến $75"),
                        ("p7-t8-r2", ["Gold", "50,000 miles", "2 bags", "Complimentary", "$0 (1 free/trip)"], "Hạng Vàng: 2 kiện, phòng chờ miễn phí, đổi chuyến miễn phí"),
                        ("p7-t8-r3", ["Platinum", "85,000 miles", "3 bags", "Complimentary + 1 guest", "$0 (1 free/trip)"], "Hạng Bạch kim: 3 kiện, phòng chờ miễn phí + 1 khách, đổi chuyến miễn phí"),
                    ],
                ),
            ),
            make_passage_doc(
                "p7-t8-doc2",
                "Passage 2: Flight Itinerary",
                "Invoice / Form",
                "SkyBridge Airlines — E-Ticket Confirmation #SB-99214",
                [("Passenger", "Hanna Lindstrom"), ("MilePlus Tier", "Gold Member (#MP-60481)"), ("Fare Class", "Standard Economy")],
                [
                    [
                        ("p7-t8-s3", "Outbound Flight SB 308: Thursday, March 19 • Depart Boston (BOS) 8:15 A.M. → Arrive Toronto (YYZ) 10:05 A.M. • Seat 14C (Aisle).", "Chuyến đi SB 308: Thứ Năm 19/3 • Khởi hành Boston (BOS) 8:15 sáng → Đến Toronto (YYZ) 10:05 sáng • Ghế 14C (Lối đi)."),
                        ("p7-t8-s4", "Return Flight SB 315: Friday, March 20 • Depart Toronto (YYZ) 4:30 P.M. → Arrive Boston (BOS) 6:15 P.M. • Seat 12A (Window).", "Chuyến về SB 315: Thứ Sáu 20/3 • Khởi hành Toronto (YYZ) 4:30 chiều → Đến Boston (BOS) 6:15 tối • Ghế 12A (Cửa sổ)."),
                    ],
                ],
            ),
            make_passage_doc(
                "p7-t8-doc3",
                "Passage 3: Customer Email",
                "Email",
                "Same-Day Return Flight Change Request (#SB-99214)",
                [("From", "Hanna Lindstrom <hlindstrom@beaconmed.com>"), ("To", "golddesk@skybridgeair.com"), ("Date", "March 19, 7:10 P.M."), ("Subject", "Rebooking Return Flight SB 315 on March 20")],
                [
                    [
                        ("p7-t8-s5", "Hello SkyBridge Gold Desk, My client audit in Toronto has been extended by three hours tomorrow afternoon, so I will not be able to reach Pearson Airport in time for Flight SB 315.", "Xin chào Quầy Hỗ trợ Hạng Vàng SkyBridge, Buổi kiểm toán khách hàng của tôi tại Toronto chiều mai bị kéo dài thêm ba giờ, nên tôi không thể ra kịp Sân bay Pearson cho Chuyến bay SB 315."),
                        ("p7-t8-s6", "Could you move my March 20 return booking to the later nonstop flight, SB 321, departing Toronto at 8:00 P.M.? If an aisle seat is available, I would prefer that over my original window seat.", "Quý vị có thể chuyển vé khứ hồi ngày 20/3 của tôi sang chuyến bay thẳng muộn hơn là SB 321, khởi hành từ Toronto lúc 8:00 tối không? Nếu còn ghế lối đi, tôi muốn chọn ghế đó thay cho ghế cửa sổ ban đầu."),
                    ],
                    [
                        ("p7-t8-s7", "Also, since I will be arriving at the airport early after my meeting wraps up, I plan to stop by your Toronto Maple Lounge for a couple of hours before boarding—please confirm my membership still covers entry.", "Ngoài ra, vì tôi sẽ ra sân bay sớm sau khi cuộc họp kết thúc, tôi dự định ghé Phòng chờ Toronto Maple của hãng vài tiếng trước giờ lên máy bay—vui lòng xác nhận thẻ hội viên của tôi vẫn bao gồm quyền vào phòng chờ."),
                    ],
                ],
            ),
        ],
        "questions": [
            make_q(
                "p7-t8-q1", 191, "Liên kết chéo (Cross-Passage)",
                "How much will Ms. Lindstrom have to pay to switch from Flight SB 315 to Flight SB 321?",
                ("$0", "$25", "$75", "$150"), "A",
                "Part 7 — Liên kết chéo hạng hội viên & phí đổi chuyến (Passage 1 + 2 + 3)",
                "P2: Ms. Lindstrom là 'Gold Member'. P3: Đổi sang chuyến muộn hơn cùng ngày March 20 ('same-day flight change'). P1: Hạng Gold được miễn phí ($0) cho 1 lần đổi chuyến trong ngày!",
                "Bà Lindstrom sẽ phải trả bao nhiêu tiền để đổi từ Chuyến SB 315 sang Chuyến SB 321?",
                ("$0 (Miễn phí)", "$25", "$75", "$150"),
                "Dù vé là Standard Economy (thường mất $75 đổi chuyến), Passage 2 ghi rõ bà Lindstrom là hội viên hạng Gold. Theo Passage 1, hội viên Gold được miễn phí ($0) cho một lần đổi chuyến trong ngày.",
                "Gold | 50,000 miles | 2 bags | Complimentary | $0 (1 free/trip)",
                0, "p7-t8-s2",
                ("ĐÚNG — Hội viên hạng Gold được miễn phí 1 lần đổi chuyến trong ngày ($0).", "Loại — $25 là phí phòng chờ giảm giá của hạng Silver.", "Loại — $75 là phí của khách thường/Silver (bẫy Standard Economy!).", "Loại — Không có mức $150."),
                "Gold Member (P2) + Same-Day Change (P3) → $0 fee (P1)",
                "Bẫy cực gắt: chỉ nhìn 'Standard Economy' ở P2 mà quên kiểm tra hạng hội viên 'Gold' ngay dòng phía trên!",
                ("Gold status ... one same-day change per trip is completely free", "$0", "miễn phí đổi chuyến"),
                "Trong bài vé máy bay, luôn kiểm tra đồng thời HAI dòng: Fare Class (hạng vé) VÀ Loyalty Tier (hạng hội viên)!",
                ("Passage 2 + 3 (Hạng thẻ & Yêu cầu)", "Gold Member + move March 20 flight SB 315 to later flight SB 321 on March 20.", "Passage 1 (Đặc quyền Gold)", "Gold Same-Day Change Fee: $0 (1 free/trip).", "Bà Lindstrom được đổi chuyến miễn phí ($0) → Chọn (A).")
            ),
            make_q(
                "p7-t8-q2", 192, "Liên kết chéo (Cross-Passage)",
                "Where is Ms. Lindstrom most likely located when she writes the e-mail on March 19?",
                ("In Boston", "In Toronto", "On board Flight SB 308", "At the Toronto Maple Lounge"), "B",
                "Part 7 — Suy luận vị trí theo ngày giờ (Passage 2 + 3)",
                "P2: Chuyến đi SB 308 hạ cánh tại Toronto lúc 10:05 sáng ngày 19/3. P3: Bà viết email lúc 7:10 tối ngày 19/3 về buổi kiểm toán ở Toronto chiều mai → bà đang ở Toronto!",
                "Nhiều khả năng bà Lindstrom đang ở đâu khi viết email vào ngày 19/3?",
                ("Ở Boston", "Ở Toronto", "Đang trên chuyến bay SB 308", "Đang tại Phòng chờ Toronto Maple"),
                "Vé điện tử (P2) cho thấy chuyến SB 308 đáp xuống Toronto từ 10:05 A.M. ngày 19/3. Bà gửi email lúc 7:10 P.M. cùng ngày 19/3 ('tomorrow afternoon' = 20/3) nên lúc đó bà đã có mặt tại Toronto.",
                "Outbound Flight SB 308: Thursday, March 19 • Depart Boston (BOS) 8:15 A.M. → Arrive Toronto (YYZ) 10:05 A.M.",
                1, "p7-t8-s3",
                ("Loại — Bà đã rời Boston từ sáng 19/3.", "ĐÚNG — Đã hạ cánh tại Toronto từ 10:05 sáng, viết email lúc 7:10 tối cùng ngày.", "Loại — Chuyến bay đã đáp cách đó 9 tiếng.", "Loại — Bà dự định ghé phòng chờ vào ngày mai 20/3 trước chuyến về."),
                "Arrived Toronto 10:05 A.M. Mar 19 → E-mail sent 7:10 P.M. Mar 19 → In Toronto",
                "Không đối chiếu mốc giờ bay ở P2 với dấu thời gian gửi email ở P3.",
                ("Arrive Toronto (YYZ) 10:05 A.M. ... Date: March 19, 7:10 P.M.", "In Toronto", "đang ở Toronto"),
                "Câu hỏi suy luận vị trí hành khách luôn so sánh ngày giờ hạ cánh (P2) với mốc Date/Time của Email (P3).",
                ("Passage 2 (Giờ hạ cánh)", "March 19: Arrive Toronto (YYZ) 10:05 A.M.", "Passage 3 (Thời điểm gửi thư)", "Date: March 19, 7:10 P.M.", "Lúc 7:10 tối ngày 19/3 bà đang ở Toronto → Chọn (B).")
            ),
            make_q(
                "p7-t8-q3", 193, "Thông tin chi tiết (Detail)",
                "Why can Ms. Lindstrom not take Flight SB 315?",
                ("The flight was canceled due to weather.", "Her business meeting in Toronto will run longer than planned.", "She wants to travel with a colleague who booked SB 321.", "She lost her checked baggage on the way to Toronto."), "B",
                "Part 7 — Lý do đổi chuyến bay (Passage 3)",
                "Câu 1 P3: 'My client audit in Toronto has been extended by three hours tomorrow afternoon'.",
                "Vì sao bà Lindstrom không thể đi Chuyến bay SB 315?",
                ("Chuyến bay bị hủy do thời tiết.", "Cuộc làm việc của bà tại Toronto kéo dài hơn dự kiến.", "Bà muốn đi cùng đồng nghiệp đặt chuyến SB 321.", "Bà bị thất lạc hành lý ký gửi trên đường tới Toronto."),
                "Email P3 giải thích rõ buổi kiểm toán khách hàng tại Toronto kéo dài thêm 3 tiếng nên bà không kịp ra sân bay cho chuyến 4:30 chiều.",
                "My client audit in Toronto has been extended by three hours tomorrow afternoon, so I will not be able to reach Pearson Airport in time for Flight SB 315.",
                2, "p7-t8-s5",
                ("Loại — Không có tin hủy chuyến.", "ĐÚNG — 'client audit ... extended by three hours' = business meeting will run longer than planned.", "Loại — Không nhắc đồng nghiệp nào.", "Loại — Không nhắc thất lạc hành lý."),
                "client audit has been extended = meeting will run longer than planned",
                "Câu trực tiếp ở đoạn đầu Passage 3.",
                ("client audit ... has been extended by three hours", "business meeting will run longer than planned", "buổi làm việc kéo dài hơn dự kiến"),
                "Tìm từ khóa 'so I will not be able to' trong Passage 3."
            ),
            make_q(
                "p7-t8-q4", 194, "Liên kết chéo (Cross-Passage)",
                "What is true about Ms. Lindstrom's planned visit to the Toronto Maple Lounge?",
                ("She must pay a $25 entry fee.", "She can enter for free, but cannot bring a free guest.", "She can bring one complimentary guest with her.", "Standard Economy passengers are barred from the lounge."), "B",
                "Part 7 — Liên kết chéo quyền lợi phòng chờ theo hạng Gold vs Platinum (Passage 1 + 2)",
                "P2: Hạng Gold. P1: Gold được 'Complimentary' (miễn phí cho bản thân), còn 'Complimentary + 1 guest' là đặc quyền của hạng Platinum!",
                "Điều nào đúng về dự định ghé Phòng chờ Toronto Maple của bà Lindstrom?",
                ("Bà phải trả phí vào cửa 25 đô la.", "Bà được vào miễn phí nhưng không kèm khách đi cùng miễn phí.", "Bà có thể dẫn thêm một khách miễn phí.", "Hành khách Phổ thông Tiêu chuẩn bị cấm vào phòng chờ."),
                "Tra bảng quyền lợi Passage 1 tại hàng Gold: 'Lounge Access: Complimentary' (chỉ riêng Platinum mới có '+ 1 guest', còn Silver mới phải trả $25).",
                "Gold | Lounge Access: Complimentary (vs. Platinum: Complimentary + 1 guest)",
                0, "p7-t8-s2",
                ("Loại — $25 là mức của hạng Silver.", "ĐÚNG — Hạng Gold vào phòng chờ miễn phí cho cá nhân (không kèm +1 khách miễn phí như Platinum).", "Loại — Bẫy đặc quyền của hạng Platinum!", "Loại — Quyền vào phòng chờ phụ thuộc hạng hội viên MilePlus."),
                "Gold = Complimentary lounge (solo) ≠ Platinum = Complimentary + 1 guest",
                "Nhầm quyền lợi '+ 1 guest' của Platinum sang Gold.",
                ("Lounge Access: Complimentary", "can enter for free, without a free guest", "được vào miễn phí cho cá nhân"),
                "Đọc đối chiếu cực kỹ hai hàng liền kề (Gold vs Platinum) trong bảng đặc quyền hội viên!",
                ("Passage 2 (Hạng hội viên)", "MilePlus Tier: Gold Member.", "Passage 1 (Bảng Lounge Access)", "Gold: Complimentary | Platinum: Complimentary + 1 guest.", "Hạng Gold được vào miễn phí cho cá nhân, không kèm khách miễn phí → Chọn (B).")
            ),
            make_q(
                "p7-t8-q5", 195, "Liên kết chéo (Cross-Passage)",
                "Which seat preference does Ms. Lindstrom request for Flight SB 321?",
                ("The same window seat (12A)", "An aisle seat similar to her outbound flight", "A front-row business-class seat", "An emergency-exit seat"), "B",
                "Part 7 — Liên kết chéo loại ghế chuyến đi & chuyến về (Passage 2 + 3)",
                "P3: Bà muốn 'an aisle seat ... over my original window seat'. P2: Chuyến đi SB 308 bà ngồi 'Seat 14C (Aisle)' → ghế lối đi giống chuyến đi!",
                "Bà Lindstrom yêu cầu loại ghế nào cho Chuyến bay SB 321?",
                ("Vẫn ghế cửa sổ cũ (12A)", "Một ghế lối đi giống như chuyến đi của bà", "Một ghế hạng thương gia hàng đầu", "Một ghế gần cửa thoát hiểm"),
                "Email P3 bà nêu rõ thích ghế lối đi ('aisle seat') thay cho ghế cửa sổ ban đầu (12A). Ở Passage 2, ghế chuyến đi SB 308 của bà là 14C (Aisle) — tức cùng loại ghế lối đi.",
                "If an aisle seat is available, I would prefer that over my original window seat.",
                2, "p7-t8-s6",
                ("Loại — Bà muốn ĐỔI khỏi ghế cửa sổ 12A.", "ĐÚNG — Yêu cầu 'aisle seat' (giống ghế 14C Aisle trên chuyến đi SB 308).", "Loại — Không yêu cầu nâng hạng thương gia.", "Loại — Không nhắc cửa thoát hiểm."),
                "aisle seat (P3) = same type as Seat 14C Aisle on outbound SB 308 (P2)",
                "Nhầm lẫn ghế chuyến đi (14C Aisle) với ghế chuyến về cũ (12A Window).",
                ("prefer an aisle seat", "aisle seat similar to her outbound flight", "ghế lối đi giống chuyến đi"),
                "Kiểm tra cả hai dòng Outbound và Return trên vé điện tử khi câu hỏi nhắc tới ghế ngồi.",
                ("Passage 3 (Yêu cầu ghế mới)", "If an aisle seat is available, I would prefer that over my original window seat.", "Passage 2 (Ghế chuyến đi)", "Outbound Flight SB 308: Seat 14C (Aisle).", "Bà muốn ghế lối đi giống chuyến đi → Chọn (B).")
            ),
        ],
    },

    # Triple 9: City Grant Notice + Approved Vendor Table + Contractor Proposal Email
    {
        "id": "p7-triple-09",
        "title": "Triple 9: Thông báo Trợ cấp Tiết kiệm Điện, Danh sách Nhà thầu & Email Báo giá Đèn LED",
        "passageCountType": "triple",
        "topic": "Đấu thầu & Năng lượng Xanh (Notice + Vendor List + Email)",
        "passages": [
            make_passage_doc(
                "p7-t9-doc1",
                "Passage 1: Grant Announcement",
                "Notice",
                "City of Portland — Commercial Green Lighting Rebate Program",
                [("Agency", "Portland Office of Energy Efficiency"), ("Application Window", "April 1 – June 30")],
                [
                    [
                        ("p7-t9-s1", "To help local businesses lower electricity costs, the City of Portland will reimburse 40 percent of total equipment and installation expenses for commercial LED lighting retrofits, up to a maximum rebate of $12,000 per building.", "Nhằm giúp các doanh nghiệp địa phương giảm chi phí điện, Thành phố Portland sẽ hoàn trả 40 phần trăm tổng chi phí thiết bị và lắp đặt cho các dự án nâng cấp đèn LED thương mại, tối đa 12.000 đô la mỗi tòa nhà."),
                        ("p7-t9-s2", "To qualify for the rebate, property owners must hire a contractor from the city's Approved Green Vendor Registry and submit a pre-approval cost quote before installation begins.", "Để đủ điều kiện nhận trợ cấp, chủ tòa nhà phải thuê một nhà thầu từ Danh sách Nhà cung cấp Xanh Được Phê duyệt của thành phố và nộp báo giá phê duyệt trước khi bắt đầu lắp đặt."),
                    ],
                ],
            ),
            make_passage_doc(
                "p7-t9-doc2",
                "Passage 2: Approved Vendor Registry",
                "Schedule",
                "City of Portland — Approved Green Lighting Contractors (2026 Registry)",
                [("Updated", "March 25"), ("Minimum Warranty Required", "5 years on LED fixtures")],
                [
                    [
                        ("p7-t9-s3", "All contractors listed below hold active state electrical licenses and meet city insurance benchmarks. Firms specializing in High-Bay Warehouses carry specialized lift equipment for ceilings above 8 meters.", "Tất cả nhà thầu dưới đây đều có giấy phép điện cấp bang còn hiệu lực và đạt chuẩn bảo hiểm thành phố. Các công ty chuyên về Kho trần cao có thiết bị nâng chuyên dụng cho trần trên 8 mét."),
                    ],
                ],
                make_table(
                    "Approved Lighting Contractors",
                    ["Company Name", "Specialty", "Warranty Offered", "Typical Lead Time"],
                    [
                        ("p7-t9-r1", ["BrightPath Electric", "Retail Stores & Showrooms", "5 years", "2 weeks"], "BrightPath: Cửa hàng bán lẻ, bảo hành 5 năm, chờ 2 tuần"),
                        ("p7-t9-r2", ["Cascade Lumen Systems", "High-Bay Warehouses & Factories", "7 years", "3 weeks"], "Cascade Lumen: Kho trần cao & nhà máy, bảo hành 7 năm, chờ 3 tuần"),
                        ("p7-t9-r3", ["Willamette Eco-Power", "Office Towers & Parking Garages", "6 years", "2 weeks"], "Willamette Eco-Power: Tòa văn phòng & nhà xe, bảo hành 6 năm, chờ 2 tuần"),
                    ],
                ),
            ),
            make_passage_doc(
                "p7-t9-doc3",
                "Passage 3: Contractor Quote Email",
                "Email",
                "Pre-Approval LED Retrofit Quote — Riverfront Cold Storage Warehouse",
                [("From", "Gavin Brooks <gbrooks@cascadelumen.com>"), ("To", "Maya Patel <mpatel@riverfrontstorage.com>"), ("Date", "April 14"), ("Subject", "LED Lighting Proposal for Building 2 (10-Meter Ceiling)")],
                [
                    [
                        ("p7-t9-s4", "Dear Ms. Patel, Following our on-site walkthrough of Riverfront Cold Storage's Building 2 yesterday, I am pleased to submit our turnkey LED retrofit quote for your 10-meter-high warehouse bays.", "Kính gửi bà Patel, Sau buổi khảo sát thực địa Tòa nhà 2 của Riverfront Cold Storage hôm qua, tôi xin gửi bảng báo giá trọn gói nâng cấp đèn LED cho các khoang kho cao 10 mét của quý công ty."),
                        ("p7-t9-s5", "The total cost for 160 industrial high-bay LED fixtures, scissor-lift rental, and certified electrical installation comes to $25,000, backed by our full seven-year fixture warranty.", "Tổng chi phí cho 160 bộ đèn LED công nghiệp trần cao, thuê xe nâng cắt kéo và lắp đặt điện có chứng chỉ là 25.000 đô la, kèm chế độ bảo hành đèn trọn vẹn bảy năm của chúng tôi."),
                    ],
                    [
                        ("p7-t9-s6", "Once you forward this quote to the Portland Office of Energy Efficiency and receive written pre-approval, our crew can begin installation after our standard scheduling lead time and finish within four nights so daytime forklift traffic is never disrupted.", "Ngay khi bà chuyển báo giá này cho Văn phòng Hiệu quả Năng lượng Portland và nhận chấp thuận bằng văn bản, đội ngũ của chúng tôi có thể khởi công sau thời gian chờ xếp lịch tiêu chuẩn và hoàn tất trong bốn đêm để không bao giờ làm gián đoạn lưu thông xe nâng ban ngày."),
                    ],
                ],
            ),
        ],
        "questions": [
            make_q(
                "p7-t9-q1", 196, "Liên kết chéo & Tính toán (Cross-Passage Math)",
                "How much rebate money can Riverfront Cold Storage expect from the City of Portland for Building 2?",
                ("$7,500", "$10,000", "$12,000", "$15,000"), "B",
                "Part 7 — Liên kết chéo tính mức trợ cấp 40% (Passage 1 + 3)",
                "P3: Tổng chi phí trọn gói của Building 2 là $25,000. P1: Thành phố hoàn trả 40% (tối đa $12,000) → 40% × $25,000 = $10,000 (chưa chạm trần $12,000)!",
                "Riverfront Cold Storage có thể kỳ vọng nhận bao nhiêu tiền trợ cấp từ Thành phố Portland cho Tòa nhà 2?",
                ("$7,500", "$10,000", "$12,000", "$15,000"),
                "Báo giá từ Cascade Lumen (nhà thầu hợp lệ trên danh sách P2) có tổng chi phí là $25,000 (P3). Áp dụng tỷ lệ hoàn trả 40% của Thành phố (P1): $25,000 × 0.40 = $10,000 (nhỏ hơn mức trần $12,000 nên nhận đủ $10,000).",
                "reimburse 40 percent of total equipment and installation expenses ... up to a maximum rebate of $12,000 per building.",
                0, "p7-t9-s1",
                ("Loại — Tính nhầm 30%.", "ĐÚNG — 40% của $25,000 = $10,000 (dưới mức trần $12,000).", "Loại — $12,000 là mức TRẦN tối đa, không phải số tiền nhận mặc định!", "Loại — Vượt quá cả mức trần $12,000."),
                "40% × $25,000 = $10,000 (≤ $12,000 cap) → $10,000",
                "Bẫy kinh điển: thấy con số '$12,000' ở P1 rồi chọn vội (C) mà không tính 40% × $25,000!",
                ("40 percent of total ... up to $12,000", "$10,000 rebate", "khoản hoàn trả 10.000 đô la"),
                "Khi bài có công thức 'X% up to a maximum of $Y', luôn tính X% trước rồi so với trần $Y — lấy số NHỎ HƠN!",
                ("Passage 1 (Công thức trợ cấp)", "40% of total expenses, up to a maximum of $12,000 per building.", "Passage 3 (Tổng báo giá)", "Total cost for fixtures + installation = $25,000.", "40% × $25,000 = $10,000 (nhỏ hơn trần $12,000) → Chọn (B).")
            ),
            make_q(
                "p7-t9-q2", 197, "Liên kết chéo (Cross-Passage)",
                "Why is Cascade Lumen Systems well suited for Riverfront Cold Storage's Building 2?",
                ("It offers the shortest lead time on the registry.", "It specializes in high-bay warehouses with ceilings above 8 meters.", "It is the only firm holding a state electrical license.", "It charges no fee for pre-approval paperwork."), "B",
                "Part 7 — Liên kết chéo chuyên môn trần cao 10m > 8m (Passage 2 + 3)",
                "P3: Building 2 là kho lạnh có trần cao '10-meter-high'. P2: Cascade Lumen Systems chuyên 'High-Bay Warehouses' với thiết bị nâng chuyên dụng cho trần trên 8 mét!",
                "Vì sao Cascade Lumen Systems rất phù hợp với Tòa nhà 2 của Riverfront Cold Storage?",
                ("Có thời gian chờ ngắn nhất danh sách.", "Chuyên về kho trần cao có chiều cao trần trên 8 mét.", "Là công ty duy nhất có giấy phép điện cấp bang.", "Không tính phí làm hồ sơ phê duyệt trước."),
                "Passage 2 cho biết các hãng chuyên 'High-Bay Warehouses' (chính là Cascade Lumen Systems) có thiết bị nâng chuyên dụng cho trần trên 8m — khớp hoàn hảo với kho trần cao 10m của Riverfront Cold Storage ở Passage 3.",
                "Cascade Lumen Systems | High-Bay Warehouses & Factories | 7 years | 3 weeks",
                1, "p7-t9-s3",
                ("Loại — Lead time 3 tuần là DÀI NHẤT (2 hãng kia là 2 tuần).", "ĐÚNG — Chuyên kho trần cao (>8m), khớp trần 10m của Tòa 2.", "Loại — Cả 3 hãng trong bảng đều có giấy phép điện cấp bang.", "Loại — Không nhắc phí giấy tờ."),
                "10-meter ceiling warehouse (P3) ↔ High-Bay Warehouses >8m (P2)",
                "Chọn nhầm (A) khi không so cột Typical Lead Time (3 weeks > 2 weeks).",
                ("specialized lift equipment for ceilings above 8 meters", "specializes in high-bay warehouses with ceilings above 8 meters", "chuyên kho trần cao trên 8 mét"),
                "Đối chiếu thông số kỹ thuật giữa email (10-Meter Ceiling) và mô tả chuyên ngành ở bảng P2.",
                ("Passage 3 (Thông số tòa nhà)", "10-meter-high warehouse bays | Gavin Brooks (Cascade Lumen).", "Passage 2 (Chuyên môn nhà thầu)", "Cascade Lumen Systems: High-Bay Warehouses (ceilings above 8 meters).", "Cascade Lumen chuyên kho trần cao trên 8m → Chọn (B).")
            ),
            make_q(
                "p7-t9-q3", 198, "Liên kết chéo (Cross-Passage)",
                "How long after receiving city pre-approval will Cascade Lumen Systems be ready to start work?",
                ("Four days", "Two weeks", "Three weeks", "Five weeks"), "C",
                "Part 7 — Liên kết chéo 'standard scheduling lead time' (Passage 2 + 3)",
                "P3: Khởi công sau 'our standard scheduling lead time'. P2: Cột 'Typical Lead Time' của Cascade Lumen Systems là '3 weeks'!",
                "Sau khi nhận phê duyệt trước từ thành phố bao lâu thì Cascade Lumen Systems sẵn sàng khởi công?",
                ("Bốn ngày", "Hai tuần", "Ba tuần", "Năm tuần"),
                "Email P3 ghi đội thi công sẽ bắt đầu sau 'our standard scheduling lead time'. Tra bảng P2 tại dòng Cascade Lumen Systems, cột Typical Lead Time là '3 weeks'.",
                "our crew can begin installation after our standard scheduling lead time",
                2, "p7-t9-s6",
                ("Loại — 'four nights' là thời gian THI CÔNG, không phải thời gian chờ khởi công.", "Loại — 2 tuần là của hai công ty còn lại.", "ĐÚNG — Typical Lead Time của Cascade Lumen Systems trên bảng P2 là 3 weeks.", "Loại — Không có mốc 5 tuần."),
                "standard scheduling lead time (P3) → Typical Lead Time: 3 weeks (P2)",
                "Bẫy (A) nhầm thời gian thi công ('finish within four nights') với thời gian chờ khởi công ('lead time')!",
                ("standard scheduling lead time", "Typical Lead Time: 3 weeks", "thời gian chờ xếp lịch 3 tuần"),
                "Khi P3 dùng cụm chung ('our standard lead time'), tra ngay cột tương ứng trong bảng P2.",
                ("Passage 3 (Email báo giá)", "begin installation after our standard scheduling lead time (Cascade Lumen).", "Passage 2 (Bảng nhà thầu)", "Cascade Lumen Systems | Typical Lead Time: 3 weeks.", "Thời gian chờ khởi công là 3 tuần → Chọn (C).")
            ),
            make_q(
                "p7-t9-q4", 199, "Thông tin chi tiết (Detail)",
                "What must Ms. Patel do BEFORE installation starts in order to qualify for the rebate?",
                ("Pay the full $25,000 invoice upfront", "Submit the cost quote to the city energy office for pre-approval", "Close Building 2 for four consecutive days", "Purchase a separate five-year fixture warranty"), "B",
                "Part 7 — Điều kiện bắt buộc trước khi lắp đặt (Passage 1 + 3)",
                "P1 & P3 đều nhấn mạnh phải nộp báo giá cho Văn phòng Hiệu quả Năng lượng Portland và nhận chấp thuận trước ('pre-approval') rồi mới thi công.",
                "Bà Patel phải làm gì TRƯỚC khi bắt đầu lắp đặt để đủ điều kiện nhận trợ cấp?",
                ("Thanh toán trước toàn bộ hóa đơn $25,000", "Nộp báo giá cho văn phòng năng lượng thành phố để phê duyệt trước", "Đóng cửa Tòa nhà 2 trong bốn ngày liên tiếp", "Mua thêm gói bảo hành đèn 5 năm riêng"),
                "Cả Passage 1 ('submit a pre-approval cost quote before installation begins') và Passage 3 ('forward this quote to the Portland Office of Energy Efficiency and receive written pre-approval') đều khẳng định bước này.",
                "submit a pre-approval cost quote before installation begins.",
                0, "p7-t9-s2",
                ("Loại — Không yêu cầu trả trước 100% để nhận trợ cấp.", "ĐÚNG — Phải gửi báo giá lên văn phòng năng lượng thành phố xin phê duyệt trước.", "Loại — Thi công ban đêm ('four nights') nên ban ngày vẫn hoạt động bình thường.", "Loại — Bảo hành 7 năm đã kèm sẵn."),
                "forward this quote ... receive written pre-approval = submit cost quote for pre-approval",
                "Không có bẫy khó nếu đọc kỹ từ khóa 'before installation begins'.",
                ("submit a pre-approval cost quote before installation", "submit the cost quote ... for pre-approval", "nộp báo giá xin phê duyệt trước"),
                "Các câu hỏi về quy trình (BEFORE X) thường được nhắc lại nhất quán ở cả Passage 1 và Passage 3."
            ),
            make_q(
                "p7-t9-q5", 200, "Thông tin chi tiết (Detail)",
                "Why does Mr. Brooks propose completing the installation at night?",
                ("To take advantage of lower nighttime electricity rates", "To avoid interfering with daytime forklift operations", "Because scissor lifts cannot be rented during daytime hours", "Because the city requires commercial electrical work after dark"), "B",
                "Part 7 — Lý do thi công ban đêm (Passage 3)",
                "Câu cuối P3: 'finish within four nights so daytime forklift traffic is never disrupted'.",
                "Vì sao ông Brooks đề xuất hoàn tất việc lắp đặt vào ban đêm?",
                ("Để tận dụng giá điện ban đêm thấp hơn", "Để tránh làm gián đoạn hoạt động xe nâng ban ngày", "Vì không thể thuê xe nâng cắt kéo vào ban ngày", "Vì thành phố yêu cầu làm điện thương mại sau khi trời tối"),
                "Câu cuối Email P3 nêu lý do rất trực tiếp: làm trong 4 đêm để không làm gián đoạn lưu thông xe nâng ban ngày ('so daytime forklift traffic is never disrupted').",
                "finish within four nights so daytime forklift traffic is never disrupted.",
                2, "p7-t9-s6",
                ("Loại — Không nhắc tới biểu giá điện đêm.", "ĐÚNG — 'so daytime forklift traffic is never disrupted' = avoid interfering with daytime forklift operations.", "Loại — Không nhắc hạn chế thuê xe nâng.", "Loại — Không có quy định thành phố như vậy."),
                "daytime forklift traffic is never disrupted = avoid interfering with daytime forklift operations",
                "Câu kết bài rõ ràng, chỉ cần paraphrase 'disrupted' ↔ 'interfering with'.",
                ("so daytime forklift traffic is never disrupted", "avoid interfering with daytime forklift operations", "tránh làm gián đoạn hoạt động xe nâng ban ngày"),
                "Chú ý mệnh đề chỉ mục đích sau từ 'so / so that' ở cuối Passage 3."
            ),
        ],
    },
]


def merge_sets(path: Path, new_sets: list[dict]) -> list[dict]:
    existing = json.loads(path.read_text(encoding="utf-8"))
    new_ids = {s["id"] for s in new_sets}
    # Preserve all original sets untouched; replace only if re-running this script
    preserved = [s for s in existing if s["id"] not in new_ids]
    merged = preserved + new_sets
    path.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return merged


def update_reading_meta() -> None:
    p5_files = [
        ("part5_core", "Bộ cốt lõi (Core 30 câu)", "part5_core.json"),
        ("part5_batch1", "Bộ mở rộng 1 — Ngữ pháp cốt lõi & Mệnh đề (50 câu)", "part5_batch1.json"),
        ("part5_batch2", "Bộ mở rộng 2 — Liên từ, Câu phức & Từ vựng (50 câu)", "part5_batch2.json"),
        ("part5_batch3", "Bộ mở rộng 3 — Tổng hợp 9 chuyên đề ETS (70 câu)", "part5_batch3.json"),
    ]
    p5_batches = []
    p5_total = 0
    topic_order = [
        "Từ loại (Word Form)",
        "Thì & Hòa hợp chủ vị",
        "Thể bị động (Passive Voice)",
        "Mệnh đề quan hệ & Rút gọn",
        "Liên từ & Giới từ",
        "Phân từ / V-ing / To-V",
        "Câu điều kiện & So sánh",
        "Đại từ, Từ hạn định & Lượng từ",
        "Từ vựng & Collocations công sở",
    ]
    seen_topics: list[str] = list(topic_order)
    for bid, label, fn in p5_files:
        items = json.loads((READING_DIR / fn).read_text(encoding="utf-8"))
        for it in items:
            t = it.get("topic")
            if t and t not in seen_topics:
                seen_topics.append(t)
        cnt = len(items)
        p5_total += cnt
        p5_batches.append({"id": bid, "label": label, "file": fn, "count": cnt})

    p6_files = [
        ("part6_core", "Bộ cốt lõi (Core — 4 đoạn / 16 câu)", "part6_core.json"),
        ("part6_set1", "Bộ mở rộng 1 — Email & Memo (10 đoạn / 40 câu)", "part6_set1.json"),
        ("part6_set2", "Bộ mở rộng 2 — Notice, Quảng cáo & Bản tin (10 đoạn / 40 câu)", "part6_set2.json"),
        ("part6_set3", "Bộ mở rộng 3 — Đa thể loại ETS chuẩn (12 đoạn / 48 câu)", "part6_set3.json"),
    ]
    p6_batches = []
    p6_passages = 0
    p6_questions = 0
    for bid, label, fn in p6_files:
        items = json.loads((READING_DIR / fn).read_text(encoding="utf-8"))
        q_cnt = sum(len(x["questions"]) for x in items)
        p6_passages += len(items)
        p6_questions += q_cnt
        p6_batches.append({
            "id": bid,
            "label": label,
            "file": fn,
            "passageCount": len(items),
            "questionCount": q_cnt,
        })

    p7_files = [
        ("part7_single", "Đoạn đơn (Single Passage", "part7_single.json", "single"),
        ("part7_double", "Đoạn kép (Double Passage", "part7_double.json", "double"),
        ("part7_triple", "Đoạn ba (Triple Passage", "part7_triple.json", "triple"),
    ]
    p7_batches = []
    p7_sets = 0
    p7_questions = 0
    counts_by_type = {}
    for bid, base_label, fn, ptype in p7_files:
        items = json.loads((READING_DIR / fn).read_text(encoding="utf-8"))
        q_cnt = sum(len(x["questions"]) for x in items)
        p7_sets += len(items)
        p7_questions += q_cnt
        counts_by_type[ptype] = len(items)
        p7_batches.append({
            "id": bid,
            "label": f"{base_label} — {len(items)} bài)",
            "passageCountType": ptype,
            "file": fn,
            "setCount": len(items),
            "questionCount": q_cnt,
        })

    meta = {
        "updatedAt": date.today().isoformat(),
        "part5": {
            "totalQuestions": p5_total,
            "topics": seen_topics,
            "batches": p5_batches,
        },
        "part6": {
            "totalPassages": p6_passages,
            "totalQuestions": p6_questions,
            "batches": p6_batches,
        },
        "part7": {
            "totalSets": p7_sets,
            "totalQuestions": p7_questions,
            "singleCount": counts_by_type["single"],
            "doubleCount": counts_by_type["double"],
            "tripleCount": counts_by_type["triple"],
            "batches": p7_batches,
        },
    }
    (READING_DIR / "reading-meta.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print("=== UPDATED reading-meta.json ===")
    print(json.dumps(meta, ensure_ascii=False, indent=2))


def main() -> None:
    s = merge_sets(READING_DIR / "part7_single.json", NEW_SINGLES)
    d = merge_sets(READING_DIR / "part7_double.json", NEW_DOUBLES)
    t = merge_sets(READING_DIR / "part7_triple.json", NEW_TRIPLES)
    print(f"Part 7 totals: Single={len(s)}, Double={len(d)}, Triple={len(t)}, Total={len(s)+len(d)+len(t)}")
    update_reading_meta()


if __name__ == "__main__":
    main()
