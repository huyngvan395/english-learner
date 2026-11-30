# -*- coding: utf-8 -*-
"""Generate 7 lazy-loaded IELTS Reading practice topic JSON files under public/data/ielts/practice/.
Each topic includes a 3-step strategy box + 2-3 Academic passages with 10-12 deep questions.
Every question includes: id, number, type, prompt, answer, evidenceQuote, evidenceSentenceId,
paraphraseMap, explanation, and trapNoteVi.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "data" / "ielts" / "practice"


def para(pid: str, label: str | None, sents: list[tuple[str, str, str]]) -> dict:
    p = {
        "id": pid,
        "sentences": [{"id": sid, "en": en, "vi": vi} for sid, en, vi in sents],
    }
    if label:
        p["label"] = label
    return p


def q(
    qid: str,
    num: int,
    qtype: str,
    prompt: str,
    answer: str,
    quote: str,
    sid: str,
    pmap: list[tuple[str, str, str]],
    expl: str,
    trap: str = "",
    options: list[tuple[str, str]] | None = None,
    accepted: list[str] | None = None,
    word_limit: str | None = None,
) -> dict:
    item: dict = {
        "id": qid,
        "number": num,
        "type": qtype,
        "prompt": prompt,
        "answer": answer,
        "evidenceQuote": quote,
        "evidenceSentenceId": sid,
        "paraphraseMap": [
            {"inQuestion": iq, "inPassage": ip, "meaningVi": mv} for iq, ip, mv in pmap
        ],
        "explanation": expl,
    }
    if trap:
        item["trapNoteVi"] = trap
    if options:
        item["options"] = [{"key": k, "label": l} for k, l in options]
    if accepted:
        item["acceptedAnswers"] = accepted
    if word_limit:
        item["wordLimit"] = word_limit
    return item


# ==================== 1. TRUE / FALSE / NOT GIVEN (3 passages, 12 Qs) ====================
READING_TFNG = {
    "id": "reading-tfng",
    "skill": "reading",
    "order": 1,
    "title": "True / False / Not Given (Sự thật khách quan)",
    "shortTitle": "True / False / Not Given",
    "badge": "Reading • Dạng 1/7",
    "subtitle": "Rèn kỹ năng phân biệt rạch ròi giữa FALSE (trái ngược) và NOT GIVEN (không đủ dữ liệu)",
    "file": "reading-tfng.json",
    "strategy": {
        "summary5s": "Đối chiếu SỰ THẬT trong câu phát biểu với thông tin thực tế trong bài đọc. FALSE phải có bằng chứng mâu thuẫn trực tiếp; NOT GIVEN là thiếu dữ kiện so sánh hoặc không được nhắc tới.",
        "inOrder": True,
        "orderNoteVi": "Đáp án luôn xuất hiện THEO ĐÚNG THỨ TỰ từ trên xuống dưới trong bài đọc — câu 2 luôn nằm giữa câu 1 và câu 3.",
        "steps": [
            {"title": "Bước 1 — Khoanh từ khóa định vị & từ cực đoan", "detailVi": "Gạch chân tên riêng, con số, mốc thời gian để tìm nhanh vùng đọc; đặc biệt cảnh giác với từ tuyệt đối (only, all, never, first, always, solely)."},
            {"title": "Bước 2 — Đọc trọn câu dẫn chứng & kiểm tra Paraphrase", "detailVi": "Không chỉ khớp từ giống mặt chữ; dịch đúng nghĩa cả vế câu gốc để xem có đồng nghĩa (TRUE) hay đảo ngược nghĩa (FALSE)."},
            {"title": "Bước 3 — Kiểm định FALSE vs NOT GIVEN bằng phép đảo ngược", "detailVi": "Tự hỏi: nếu đảo ngược câu hỏi thành phủ định, bài đọc có chứng minh câu đảo đó đúng không? Nếu CÓ → FALSE; nếu bài không đủ thông tin → NOT GIVEN."}
        ],
        "classicTraps": [
            {"title": "Bẫy từ tuyệt đối (only / all / never / first)", "detailVi": "Bài viết ghi 'several factors' hoặc 'mainly used for', nhưng câu hỏi đổi thành 'the only factor' hoặc 'exclusively used for' → chốt ngay FALSE."},
            {"title": "Bẫy so sánh khống (Fake Comparison)", "detailVi": "Bài nói 'A rất tốn kém' nhưng không hề so sánh giá của A với B → phát biểu 'A đắt hơn B' là NOT GIVEN chứ KHÔNG phải FALSE!"},
            {"title": "Bẫy kiến thức nền cá nhân", "detailVi": "Tuyệt đối chỉ dựa vào nội dung trong đoạn văn; không suy luận thêm bằng kiến thức ngoài đời thực."}
        ],
        "keySignals": ["only / solely / exclusively", "all / every / never", "more than / faster than / earlier than", "the first / originally"]
    },
    "passages": [
        {
            "id": "pt-tfng-p1",
            "title": "Passage 1: The Silk Road's Forgotten Paper Trade",
            "topic": "History & Trade",
            "instruction": "Do the following statements agree with the information in Passage 1? Choose TRUE, FALSE, or NOT GIVEN.",
            "paragraphs": [
                para("pt-tfng-p1-a", "A", [
                    ("pt-tfng-p1-s1", "Although silk gave the ancient Eurasian trade network its modern name, historians increasingly emphasize that papermaking technology had an equally profound impact on the civilizations linked by those caravan routes.", "Mặc dù lụa mang lại tên gọi hiện đại cho mạng lưới thương mại Á–Âu cổ đại, các sử gia ngày càng nhấn mạnh rằng công nghệ làm giấy có tác động sâu sắc không kém tới các nền văn minh gắn kết bởi những tuyến đường lữ hành đó."),
                    ("pt-tfng-p1-s2", "Originating in Han Dynasty China around 105 CE, rag-and-mulberry paper reached Samarkand in Central Asia by the mid-eighth century, where local workshops adapted the craft using linen and hemp fibers abundant in the region.", "Bắt nguồn từ Trung Quốc thời nhà Hán khoảng năm 105 SCN, giấy làm từ vải vụn và vỏ dâu tằm đã tới Samarkand ở Trung Á vào giữa thế kỷ thứ 8, nơi các xưởng địa phương cải tiến nghề bằng sợi lanh và gai dầu sẵn có trong vùng.")
                ]),
                para("pt-tfng-p1-b", "B", [
                    ("pt-tfng-p1-s3", "Compared with Egyptian papyrus, which grew brittle in dry climates, and European parchment, which required costly animal skins, Central Asian paper was lightweight, durable, and far cheaper to produce in bulk.", "So với giấy cói Ai Cập dễ giòn gãy ở khí hậu khô và giấy da cừu châu Âu đòi hỏi da động vật đắt đỏ, giấy Trung Á nhẹ, bền và rẻ hơn nhiều khi sản xuất hàng loạt."),
                    ("pt-tfng-p1-s4", "By the tenth century, paper mills in Baghdad and Damascus supplied scholars, tax collectors, and merchants across the Islamic world, accelerating record-keeping and scientific translation.", "Đến thế kỷ thứ 10, các xưởng giấy ở Baghdad và Damascus cung cấp cho học giả, quan thu thuế và thương nhân khắp thế giới Hồi giáo, đẩy nhanh việc lưu trữ sổ sách và dịch thuật khoa học.")
                ])
            ],
            "questions": [
                q("pt-tfng-q1", 1, "tfng", "Historians agree that silk was far more influential than paper along the ancient Eurasian trade routes.", "FALSE",
                  "historians increasingly emphasize that papermaking technology had an equally profound impact", "pt-tfng-p1-s1",
                  [("far more influential than paper", "equally profound impact", "tác động sâu sắc ngang nhau ≠ vượt trội hơn hẳn")],
                  "Đoạn A khẳng định các sử gia nhấn mạnh công nghệ làm giấy có tác động sâu sắc NGANG BẰNG ('equally profound impact') với lụa, không phải lụa ảnh hưởng vượt trội hơn hẳn → FALSE.",
                  "Bẫy so sánh: đổi 'equally profound' thành 'far more influential'."),
                q("pt-tfng-q2", 2, "tfng", "Artisans in Samarkand modified Chinese papermaking techniques to utilize locally available plant fibers.", "TRUE",
                  "local workshops adapted the craft using linen and hemp fibers abundant in the region.", "pt-tfng-p1-s2",
                  [("modified techniques", "adapted the craft", "cải tiến kỹ thuật"), ("locally available plant fibers", "linen and hemp fibers abundant in the region", "sợi thực vật sẵn có trong vùng")],
                  "Đoạn A nêu rõ các xưởng địa phương ở Samarkand đã cải tiến nghề ('adapted the craft') dùng sợi lanh và gai dầu dồi dào tại vùng đó → khớp hoàn toàn → TRUE."),
                q("pt-tfng-q3", 3, "tfng", "European parchment was more resistant to dry weather than Egyptian papyrus.", "NOT GIVEN",
                  "Compared with Egyptian papyrus, which grew brittle in dry climates, and European parchment, which required costly animal skins", "pt-tfng-p1-s3",
                  [("Egyptian papyrus", "grew brittle in dry climates", "giòn gãy ở khí hậu khô"), ("European parchment", "required costly animal skins", "đòi hỏi da động vật đắt đỏ")],
                  "Bài chỉ nêu giấy cói Ai Cập giòn ở khí hậu khô và giấy da châu Âu đắt vì cần da thú; bài KHÔNG HỀ so sánh độ chịu khô giữa giấy da châu Âu với giấy cói Ai Cập → NOT GIVEN.",
                  "Bẫy so sánh khống giữa 2 đối tượng cùng xuất hiện trong 1 câu!"),
                q("pt-tfng-q4", 4, "tfng", "In the tenth century, paper produced in Baghdad and Damascus was used exclusively by academic scholars.", "FALSE",
                  "paper mills in Baghdad and Damascus supplied scholars, tax collectors, and merchants across the Islamic world", "pt-tfng-p1-s4",
                  [("exclusively by academic scholars", "supplied scholars, tax collectors, and merchants", "phục vụ cả học giả, người thu thuế và thương nhân")],
                  "Câu hỏi dùng từ cực đoan 'exclusively' (chỉ dành riêng cho học giả), nhưng đoạn B liệt kê tới 3 nhóm: học giả, quan thu thuế và thương nhân → FALSE.",
                  "Bẫy từ tuyệt đối kinh điển: 'exclusively' trái ngược danh sách nhiều đối tượng.")
            ]
        },
        {
            "id": "pt-tfng-p2",
            "title": "Passage 2: How Mangrove Forests Shield Coastal Cities",
            "topic": "Ecology & Climate",
            "instruction": "Do the following statements agree with the information in Passage 2? Choose TRUE, FALSE, or NOT GIVEN.",
            "paragraphs": [
                para("pt-tfng-p2-a", "A", [
                    ("pt-tfng-p2-s1", "Thriving in brackish tidal zones across tropical coastlines, mangrove trees anchor themselves with dense webs of aerial roots that trap sediment and absorb up to 66 percent of incoming storm-surge wave energy.", "Phát triển mạnh ở vùng nước lợ ven biển nhiệt đới, cây đước bám trụ nhờ mạng rễ chằng chịt trên không giúp giữ phù sa và hấp thụ tới 66% năng lượng sóng triều cường."),
                    ("pt-tfng-p2-s2", "Field measurements from coastal Vietnam and Indonesia indicate that restoring a 500-meter-wide mangrove belt can cut seawall maintenance costs by more than half.", "Các đo đạc thực địa tại ven biển Việt Nam và Indonesia cho thấy phục hồi dải rừng đước rộng 500 mét có thể cắt giảm hơn một nửa chi phí bảo trì đê biển.")
                ]),
                para("pt-tfng-p2-b", "B", [
                    ("pt-tfng-p2-s3", "In addition to flood defense, mangrove soils lock away up to four times as much carbon per hectare as upland tropical rainforests because waterlogged mud slows bacterial decay.", "Ngoài chắn lũ, đất rừng ngập mặn giữ lượng carbon trên mỗi hecta cao gấp tới bốn lần rừng mưa nhiệt đới trên cạn vì bùn ngập nước làm chậm quá trình phân hủy của vi khuẩn."),
                    ("pt-tfng-p2-s4", "Nevertheless, global mangrove coverage shrank by roughly one-third during the late twentieth century, driven primarily by shrimp-farm expansion and coastal urban reclamation.", "Tuy vậy, diện tích rừng ngập mặn toàn cầu đã thu hẹp khoảng một phần ba trong cuối thế kỷ 20, chủ yếu do mở rộng đầm nuôi tôm và lấn biển đô thị.")
                ])
            ],
            "questions": [
                q("pt-tfng-q5", 5, "tfng", "A 500-meter mangrove belt can reduce expenses for maintaining seawalls by over 50 percent.", "TRUE",
                  "restoring a 500-meter-wide mangrove belt can cut seawall maintenance costs by more than half.", "pt-tfng-p2-s2",
                  [("reduce expenses by over 50 percent", "cut seawall maintenance costs by more than half", "cắt giảm hơn một nửa chi phí bảo trì đê biển")],
                  "'more than half' đồng nghĩa chính xác với 'over 50 percent' và 'cut costs' = 'reduce expenses' → TRUE."),
                q("pt-tfng-q6", 6, "tfng", "Vietnam currently restores more hectares of mangrove forest each year than Indonesia does.", "NOT GIVEN",
                  "Field measurements from coastal Vietnam and Indonesia indicate that restoring a 500-meter-wide mangrove belt", "pt-tfng-p2-s2",
                  [("Vietnam ... more than Indonesia", "Field measurements from coastal Vietnam and Indonesia", "chỉ nêu số liệu chung từ cả hai nước")],
                  "Bài chỉ nêu đo đạc thực địa từ cả Việt Nam và Indonesia, hoàn toàn không so sánh nước nào phục hồi nhiều hecta hơn → NOT GIVEN.",
                  "Bẫy so sánh hai quốc gia cùng xuất hiện trong bài!"),
                q("pt-tfng-q7", 7, "tfng", "Mangrove soils store substantially less carbon per hectare than inland tropical rainforests.", "FALSE",
                  "mangrove soils lock away up to four times as much carbon per hectare as upland tropical rainforests", "pt-tfng-p2-s3",
                  [("substantially less carbon", "up to four times as much carbon", "nhiều gấp tới 4 lần ≠ ít hơn đáng kể")],
                  "Đất rừng ngập mặn giữ lượng carbon CAO GẤP TỚI 4 LẦN ('four times as much') rừng mưa trên cạn, trái ngược hoàn toàn với 'less carbon' → FALSE."),
                q("pt-tfng-q8", 8, "tfng", "Shrimp-farm expansion was a major contributor to mangrove loss in the late twentieth century.", "TRUE",
                  "global mangrove coverage shrank by roughly one-third during the late twentieth century, driven primarily by shrimp-farm expansion and coastal urban reclamation.", "pt-tfng-p2-s4",
                  [("major contributor to mangrove loss", "driven primarily by shrimp-farm expansion", "nguyên nhân hàng đầu gây suy giảm rừng ngập mặn")],
                  "Đoạn B nêu rõ 'driven primarily by shrimp-farm expansion and coastal urban reclamation' → TRUE.")
            ]
        },
        {
            "id": "pt-tfng-p3",
            "title": "Passage 3: Why Cold-Water Swimming Gained Medical Interest",
            "topic": "Health & Physiology",
            "instruction": "Do the following statements agree with the information in Passage 3? Choose TRUE, FALSE, or NOT GIVEN.",
            "paragraphs": [
                para("pt-tfng-p3-a", "A", [
                    ("pt-tfng-p3-s1", "Immersion in unheated lakes and seas below 15 degrees Celsius triggers an immediate surge in norepinephrine and dopamine, which small observational studies link to improved mood lasting several hours.", "Ngâm mình trong hồ và biển không sưởi ấm dưới 15°C kích hoạt sự tăng vọt tức thì của norepinephrine và dopamine, điều mà các nghiên cứu quan sát nhỏ liên kết với cải thiện tâm trạng kéo dài vài giờ."),
                    ("pt-tfng-p3-s2", "However, cardiologists warn that sudden cold-water shock causes involuntary gasping and spikes in blood pressure, posing genuine risks for anyone with undiagnosed heart arrhythmias.", "Tuy nhiên, các bác sĩ tim mạch cảnh báo sốc nước lạnh đột ngột gây thở hổn hển không tự chủ và tăng vọt huyết áp, tiềm ẩn rủi ro thực sự với người mắc rối loạn nhịp tim chưa được chẩn đoán.")
                ]),
                para("pt-tfng-p3-b", "B", [
                    ("pt-tfng-p3-s3", "Physiologist Mike Tipton notes that habituation occurs surprisingly quickly: as few as six three-minute immersions over two weeks can halve the initial cold-shock heart-rate spike.", "Nhà sinh lý học Mike Tipton lưu ý rằng sự thích nghi diễn ra nhanh đáng ngạc nhiên: chỉ cần sáu lần ngâm ba phút trong hai tuần có thể giảm một nửa mức tăng nhịp tim sốc lạnh ban đầu."),
                    ("pt-tfng-p3-s4", "Even so, large-scale randomized clinical trials are still lacking, meaning doctors cannot yet prescribe cold swimming as a proven treatment for clinical depression.", "Dù vậy, các thử nghiệm lâm sàng ngẫu nhiên quy mô lớn vẫn còn thiếu, đồng nghĩa bác sĩ chưa thể kê bơi nước lạnh như phương pháp điều trị đã được chứng minh cho bệnh trầm cảm lâm sàng.")
                ])
            ],
            "questions": [
                q("pt-tfng-q9", 9, "tfng", "Cold-water immersion can trigger a rapid release of mood-related neurotransmitters such as dopamine.", "TRUE",
                  "triggers an immediate surge in norepinephrine and dopamine, which small observational studies link to improved mood", "pt-tfng-p3-s1",
                  [("rapid release", "immediate surge", "tăng vọt tức thì")],
                  "Đoạn A khẳng định ngâm nước lạnh kích hoạt tăng vọt tức thì norepinephrine và dopamine liên quan tới cải thiện tâm trạng → TRUE."),
                q("pt-tfng-q10", 10, "tfng", "Cold-water swimming carries no cardiovascular dangers for people who have not previously been diagnosed with heart disease.", "FALSE",
                  "posing genuine risks for anyone with undiagnosed heart arrhythmias.", "pt-tfng-p3-s2",
                  [("no cardiovascular dangers", "posing genuine risks for anyone with undiagnosed heart arrhythmias", "rủi ro thực sự ngay cả với người chưa được chẩn đoán rối loạn nhịp tim")],
                  "Bác sĩ tim mạch cảnh báo rủi ro thực sự ('genuine risks') với người có rối loạn nhịp tim CHƯA ĐƯỢC CHẨN ĐOÁN ('undiagnosed'), trái với 'no dangers' → FALSE.",
                  "Bẫy chữ 'undiagnosed' (chưa chẩn đoán ≠ không mắc bệnh)!"),
                q("pt-tfng-q11", 11, "tfng", "Women adapt to cold-shock heart-rate spikes faster than men during the first two weeks.", "NOT GIVEN",
                  "as few as six three-minute immersions over two weeks can halve the initial cold-shock heart-rate spike.", "pt-tfng-p3-s3",
                  [("Women ... faster than men", "six three-minute immersions over two weeks", "không hề phân biệt giới tính")],
                  "Bài chỉ nêu tốc độ thích nghi chung sau 6 lần ngâm trong 2 tuần, không hề so sánh giữa phụ nữ và nam giới → NOT GIVEN."),
                q("pt-tfng-q12", 12, "tfng", "Doctors currently lack large randomized trials proving that cold swimming cures clinical depression.", "TRUE",
                  "large-scale randomized clinical trials are still lacking, meaning doctors cannot yet prescribe cold swimming as a proven treatment for clinical depression.", "pt-tfng-p3-s4",
                  [("currently lack large randomized trials", "large-scale randomized clinical trials are still lacking", "vẫn thiếu các thử nghiệm lâm sàng ngẫu nhiên quy mô lớn")],
                  "Đoạn B khẳng định trực tiếp vẫn thiếu các thử nghiệm ngẫu nhiên quy mô lớn để chứng minh điều trị trầm cảm lâm sàng → TRUE.")
            ]
        }
    ]
}

# ==================== 2. YES / NO / NOT GIVEN (3 passages, 12 Qs) ====================
READING_YNNG = {
    "id": "reading-ynng",
    "skill": "reading",
    "order": 2,
    "title": "Yes / No / Not Given (Quan điểm & Lập luận Tác giả)",
    "shortTitle": "Yes / No / Not Given",
    "badge": "Reading • Dạng 2/7",
    "subtitle": "Nhận diện đúng thái độ, đánh giá và lập luận của tác giả (thường xuất hiện ở Passage 3)",
    "file": "reading-ynng.json",
    "strategy": {
        "summary5s": "Tập trung vào THÁI ĐỘ & QUAN ĐIỂM CỦA TÁC GIẢ (writer's claims/views), tách bạch rõ giữa điều tác giả đồng tình với ý kiến của người khác mà tác giả chỉ trích dẫn để phản biện.",
        "inOrder": True,
        "orderNoteVi": "Đáp án đi THEO THỨ TỰ đoạn văn. Rất hay xuất hiện ở Passage 3 nơi tác giả trình bày lập luận phức tạp.",
        "steps": [
            {"title": "Bước 1 — Phân biệt 'Ý kiến người khác' vs 'Quan điểm tác giả'", "detailVi": "Các cụm 'Critics argue...', 'Many assume...' là ý của người khác; hãy đọc tiếp chữ 'However / Yet / In reality' để tìm lập trường thật của tác giả."},
            {"title": "Bước 2 — Đọc kỹ động từ tình thái & trạng từ đánh giá", "detailVi": "Chú ý sắc thái của 'merely, overstated, misguided, compelling, indispensable, premature' — chỉ 1 tính từ có thể đảo YES thành NO."},
            {"title": "Bước 3 — Kiểm tra phạm vi cam kết của tác giả", "detailVi": "Nếu tác giả chỉ nêu 1 hiện tượng mà không đánh giá tốt/xấu hay không dự đoán tương lai như câu hỏi đặt ra → chọn NOT GIVEN."}
        ],
        "classicTraps": [
            {"title": "Bẫy trích dẫn ý kiến đối lập", "detailVi": "Câu hỏi trích đúng ý của 'Some economists claim...' nhưng tác giả ngay câu sau bác bỏ nó → quan điểm tác giả là NO!"},
            {"title": "Bẫy sắc thái mức độ (unlikely vs impossible)", "detailVi": "Tác giả nói 'unlikely to succeed soon' nhưng câu hỏi khẳng định 'completely impossible' → NO."},
            {"title": "Điền nhầm TRUE/FALSE thay vì YES/NO", "detailVi": "Trong phòng thi thật, đề yêu cầu YES/NO/NOT GIVEN nhưng thí sinh viết TRUE/FALSE sẽ mất điểm — hệ thống này khóa đúng nút YES/NO/NOT GIVEN để rèn phản xạ."}
        ],
        "keySignals": ["However / Yet / Nevertheless", "unfortunately / arguably / misguided", "fails to account for", "it is premature to conclude"]
    },
    "passages": [
        {
            "id": "pt-ynng-p1",
            "title": "Passage 1: Are Open-Plan Offices Helping Collaboration?",
            "topic": "Workplace Psychology",
            "instruction": "Do the following statements agree with the views of the writer? Choose YES, NO, or NOT GIVEN.",
            "paragraphs": [
                para("pt-ynng-p1-a", "A", [
                    ("pt-ynng-p1-s1", "For two decades, corporate architects championed wall-free open-plan offices on the assumption that removing partitions would spark spontaneous creativity.", "Suốt hai thập kỷ, các kiến trúc sư doanh nghiệp cổ vũ văn phòng mở không vách ngăn dựa trên giả định rằng dỡ bỏ vách ngăn sẽ khơi dậy sáng tạo tự phát."),
                    ("pt-ynng-p1-s2", "In practice, however, empirical tracking studies paint a far less flattering picture: when walls disappear, face-to-face dialogue actually drops by roughly 70 percent as employees put on noise-canceling headphones and retreat into instant messaging.", "Tuy nhiên trên thực tế, các nghiên cứu thực nghiệm vẽ nên bức tranh kém tươi sáng hơn nhiều: khi vách ngăn biến mất, trao đổi trực diện thực chất giảm khoảng 70% vì nhân viên đeo tai nghe chống ồn và thu mình vào tin nhắn nhanh.")
                ]),
                para("pt-ynng-p1-b", "B", [
                    ("pt-ynng-p1-s3", "This does not mean companies must return to dreary 1980s cubicles; rather, sensible workplace design should offer acoustic variety—quiet libraries for deep focus alongside small huddle rooms for genuine teamwork.", "Điều này không có nghĩa các công ty phải quay lại các ô bàn buồn tẻ thập niên 1980; thay vào đó, thiết kế văn phòng hợp lý cần đa dạng âm học—thư viện yên tĩnh cho tập trung sâu bên cạnh phòng họp nhỏ cho làm việc nhóm thực sự."),
                    ("pt-ynng-p1-s4", "Until executives stop prioritizing real-estate density over cognitive ergonomics, dissatisfaction with office environments will remain widespread.", "Chừng nào lãnh đạo chưa ngừng đặt mật độ mặt bằng lên trên công thái học nhận thức, sự bất mãn với môi trường văn phòng sẽ vẫn phổ biến.")
                ])
            ],
            "questions": [
                q("pt-ynng-q1", 1, "ynng", "Open-plan offices have successfully achieved the collaborative benefits that architects originally promised.", "NO",
                  "when walls disappear, face-to-face dialogue actually drops by roughly 70 percent", "pt-ynng-p1-s2",
                  [("successfully achieved collaborative benefits", "paint a far less flattering picture ... dialogue drops by 70%", "thực tế trao đổi trực diện giảm tới 70%")],
                  "Tác giả bác bỏ giả định của kiến trúc sư bằng 'In practice, however... face-to-face dialogue actually drops by roughly 70 percent' → NO.",
                  "Bẫy trích dẫn ý kiến kiến trúc sư ở câu 1!"),
                q("pt-ynng-q2", 2, "ynng", "Organizations should revert to traditional 1980s-style cubicles to restore productivity.", "NO",
                  "This does not mean companies must return to dreary 1980s cubicles", "pt-ynng-p1-s3",
                  [("revert to traditional 1980s-style cubicles", "does not mean companies must return to dreary 1980s cubicles", "không có nghĩa phải quay lại ô bàn thập niên 1980")],
                  "Tác giả nói thẳng 'This does not mean companies must return to dreary 1980s cubicles' mà khuyên tạo đa dạng không gian âm học → NO."),
                q("pt-ynng-q3", 3, "ynng", "Providing both quiet focus zones and small meeting rooms is a smarter approach to office layout.", "YES",
                  "sensible workplace design should offer acoustic variety—quiet libraries for deep focus alongside small huddle rooms for genuine teamwork.", "pt-ynng-p1-s3",
                  [("smarter approach", "sensible workplace design", "thiết kế văn phòng hợp lý")],
                  "Tác giả dùng tính từ đánh giá tích cực 'sensible workplace design' cho mô hình kết hợp khu yên tĩnh và phòng họp nhỏ → YES."),
                q("pt-ynng-q4", 4, "ynng", "Noise-canceling headphones are significantly more expensive for companies to subsidize than soundproof booths.", "NOT GIVEN",
                  "employees put on noise-canceling headphones and retreat into instant messaging.", "pt-ynng-p1-s2",
                  [("more expensive ... than soundproof booths", "put on noise-canceling headphones", "không hề nhắc chi phí tai nghe hay buồng cách âm")],
                  "Bài chỉ nhắc nhân viên tự đeo tai nghe chống ồn, không hề đề cập hay so sánh chi phí tài trợ tai nghe với buồng cách âm → NOT GIVEN.")
            ]
        },
        {
            "id": "pt-ynng-p2",
            "title": "Passage 2: Should Museums Return Cultural Artifacts?",
            "topic": "Culture & Ethics",
            "instruction": "Do the following statements agree with the claims of the writer? Choose YES, NO, or NOT GIVEN.",
            "paragraphs": [
                para("pt-ynng-p2-a", "A", [
                    ("pt-ynng-p2-s1", "Defenders of encyclopedic museums often contend that keeping historic artifacts in major Western capitals guarantees superior conservation and global visibility.", "Những người bảo vệ các bảo tàng bách khoa thường cho rằng giữ hiện vật lịch sử tại các thủ đô lớn phương Tây đảm bảo bảo quản tốt hơn và độ phủ toàn cầu."),
                    ("pt-ynng-p2-s2", "Yet this argument grows increasingly hollow as countries of origin build state-of-the-art climate-controlled museums fully capable of safeguarding their own heritage.", "Nhưng lập luận này ngày càng trở nên sáo rỗng khi các quốc gia nguồn xây dựng những bảo tàng điều hòa khí hậu tối tân hoàn toàn đủ năng lực bảo vệ di sản của chính họ.")
                ]),
                para("pt-ynng-p2-b", "B", [
                    ("pt-ynng-p2-s3", "Long-term digital sharing and rotating international loans offer a constructive middle ground, allowing source communities to reclaim legal ownership while still sharing masterpieces with overseas audiences.", "Chia sẻ số hóa dài hạn và cho mượn luân phiên quốc tế mang lại điểm cân bằng mang tính xây dựng, cho phép cộng đồng gốc lấy lại quyền sở hữu pháp lý trong khi vẫn chia sẻ kiệt tác với công chúng nước ngoài."),
                    ("pt-ynng-p2-s4", "Ignoring repatriation requests altogether risks eroding public trust in the very institutions meant to celebrate human history.", "Phớt lờ hoàn toàn các yêu cầu hồi hương cổ vật có nguy cơ làm xói mòn lòng tin công chúng đối với chính các thiết chế vốn sinh ra để tôn vinh lịch sử nhân loại.")
                ])
            ],
            "questions": [
                q("pt-ynng-q5", 5, "ynng", "The writer finds the conservation argument for keeping artifacts in Western capitals increasingly unconvincing.", "YES",
                  "Yet this argument grows increasingly hollow as countries of origin build state-of-the-art climate-controlled museums", "pt-ynng-p2-s2",
                  [("increasingly unconvincing", "grows increasingly hollow", "ngày càng trở nên sáo rỗng / thiếu thuyết phục")],
                  "Từ 'increasingly hollow' thể hiện trực tiếp thái độ đánh giá lập luận bảo quản của các bảo tàng phương Tây là ngày càng thiếu sức thuyết phục → YES."),
                q("pt-ynng-q6", 6, "ynng", "Returning legal ownership to source countries makes it impossible for overseas visitors to ever view those artworks.", "NO",
                  "allowing source communities to reclaim legal ownership while still sharing masterpieces with overseas audiences.", "pt-ynng-p2-s3",
                  [("makes it impossible", "while still sharing masterpieces with overseas audiences", "vẫn có thể chia sẻ qua hình thức cho mượn luân phiên")],
                  "Tác giả nêu rõ giải pháp cho mượn luân phiên quốc tế giúp cộng đồng gốc giữ quyền sở hữu pháp lý mà vẫn chia sẻ tác phẩm với khán giả quốc tế → NO."),
                q("pt-ynng-q7", 7, "ynng", "Digital 3D scans of historic statues attract larger online audiences than physical gallery exhibitions.", "NOT GIVEN",
                  "Long-term digital sharing and rotating international loans offer a constructive middle ground", "pt-ynng-p2-s3",
                  [("attract larger online audiences", "Long-term digital sharing", "không có số liệu so sánh lượng khán giả online vs trực tiếp")],
                  "Tác giả nhắc 'digital sharing' như một giải pháp tích cực nhưng không hề so sánh lượng người xem bản quét 3D với triển lãm trực tiếp → NOT GIVEN."),
                q("pt-ynng-q8", 8, "ynng", "Refusing to engage with repatriation requests could damage the credibility of major museums.", "YES",
                  "Ignoring repatriation requests altogether risks eroding public trust in the very institutions meant to celebrate human history.", "pt-ynng-p2-s4",
                  [("damage the credibility", "risks eroding public trust", "có nguy cơ làm xói mòn lòng tin công chúng")],
                  "Tác giả cảnh báo phớt lờ yêu cầu hồi hương có nguy cơ xói mòn niềm tin công chúng vào các bảo tàng → YES.")
            ]
        },
        {
            "id": "pt-ynng-p3",
            "title": "Passage 3: The Myth of Endless Multitasking",
            "topic": "Cognitive Science",
            "instruction": "Do the following statements agree with the views of the writer? Choose YES, NO, or NOT GIVEN.",
            "paragraphs": [
                para("pt-ynng-p3-a", "A", [
                    ("pt-ynng-p3-s1", "Modern job advertisements routinely praise 'skilled multitaskers,' yet cognitive neuroscientists have known for years that the human prefrontal cortex does not execute two demanding mental tasks simultaneously.", "Các tin tuyển dụng hiện đại thường xuyên ca ngợi 'người đa nhiệm giỏi', nhưng các nhà khoa học thần kinh nhận thức từ lâu biết rằng vỏ não trước trán của con người không thực hiện đồng thời hai tác vụ trí óc đòi hỏi cao."),
                    ("pt-ynng-p3-s2", "What feels like seamless multitasking is actually rapid task-switching, and every switch imposes an invisible 'attention residue' penalty that slows comprehension and multiplies errors.", "Điều tưởng như đa nhiệm mượt mà thực chất là chuyển đổi tác vụ liên tục, và mỗi lần chuyển gây ra khoản tổn thất vô hình gọi là 'dư lượng chú ý' làm chậm khả năng hiểu và nhân lên lỗi sai.")
                ]),
                para("pt-ynng-p3-b", "B", [
                    ("pt-ynng-p3-s3", "Ironically, chronic heavy multitaskers consistently overestimate their own efficiency while performing worse on memory-filtering tests than peers who work on one project at a time.", "Trớ trêu thay, những người thường xuyên đa nhiệm nặng lại luôn đánh giá quá cao hiệu suất bản thân trong khi đạt điểm kém hơn ở bài kiểm tra lọc trí nhớ so với người làm từng việc một."),
                    ("pt-ynng-p3-s4", "Employers would therefore gain far more by rewarding uninterrupted deep work than by expecting instantaneous replies to every chat notification.", "Do đó doanh nghiệp sẽ thu lợi nhiều hơn hẳn bằng cách khen thưởng làm việc sâu không gián đoạn thay vì kỳ vọng phản hồi tức thì mọi thông báo chat.")
                ])
            ],
            "questions": [
                q("pt-ynng-q9", 9, "ynng", "Job descriptions that celebrate multitasking reflect how the human brain genuinely handles complex cognitive work.", "NO",
                  "the human prefrontal cortex does not execute two demanding mental tasks simultaneously.", "pt-ynng-p3-s1",
                  [("genuinely handles", "does not execute two demanding mental tasks simultaneously", "não không xử lý đồng thời hai việc đòi hỏi cao")],
                  "Tác giả đối lập tin tuyển dụng với sự thật thần kinh học ('yet... does not execute simultaneously') → NO."),
                q("pt-ynng-q10", 10, "ynng", "People who frequently multitask tend to have an inflated impression of how productive they really are.", "YES",
                  "chronic heavy multitaskers consistently overestimate their own efficiency", "pt-ynng-p3-s3",
                  [("inflated impression of how productive they are", "consistently overestimate their own efficiency", "luôn đánh giá quá cao hiệu suất của chính mình")],
                  "'overestimate their own efficiency' khớp 100% với 'inflated impression of how productive they really are' → YES."),
                q("pt-ynng-q11", 11, "ynng", "Software engineers suffer greater attention residue from chat notifications than marketing professionals do.", "NOT GIVEN",
                  "expecting instantaneous replies to every chat notification.", "pt-ynng-p3-s4",
                  [("Software engineers vs marketing", "every chat notification", "không so sánh hai ngành nghề này")],
                  "Bài viết nói chung cho nhân viên công sở, không hề so sánh kỹ sư phần mềm với nhân viên tiếp thị → NOT GIVEN."),
                q("pt-ynng-q12", 12, "ynng", "Companies should value focused uninterrupted work more than instant responses to chat messages.", "YES",
                  "Employers would therefore gain far more by rewarding uninterrupted deep work than by expecting instantaneous replies to every chat notification.", "pt-ynng-p3-s4",
                  [("value focused work more than instant responses", "gain far more by rewarding uninterrupted deep work than by expecting instantaneous replies", "khen thưởng làm việc sâu thay vì ép trả lời chat tức thì")],
                  "Câu kết thể hiện rõ lời khuyên trực tiếp của tác giả dành cho doanh nghiệp → YES.")
            ]
        }
    ]
}

# ==================== 3. MATCHING HEADINGS (2 passages A-E, 10 Qs) ====================
READING_HEADINGS = {
    "id": "reading-matching-headings",
    "skill": "reading",
    "order": 3,
    "title": "Matching Headings (Nối Tiêu đề Đoạn văn)",
    "shortTitle": "Matching Headings",
    "badge": "Reading • Dạng 3/7",
    "subtitle": "Phân biệt ý chính bao trùm cả đoạn văn với chi tiết phụ gây nhiễu",
    "file": "reading-matching-headings.json",
    "strategy": {
        "summary5s": "Mỗi Heading tóm tắt MỤC ĐÍCH & Ý CHÍNH BAO TRÙM cả đoạn văn (Topic Sentence + câu chuyển ý 'However' + câu chốt), tuyệt đối không chọn vì thấy trùng 1–2 danh từ nhỏ.",
        "inOrder": False,
        "orderNoteVi": "Danh sách Headings được xáo trộn (thường thừa 2–3 tiêu đề nhiễu). Nên làm dạng này TRƯỚC các dạng chi tiết để nắm luôn bản đồ toàn bài!",
        "steps": [
            {"title": "Bước 1 — Đọc list Headings và gạch chân 'từ khóa phân biệt'", "detailVi": "Đánh dấu danh từ lõi mang tính khái quát (causes, financial obstacles, early origins, unexpected side effects) để phân biệt các heading na ná nhau."},
            {"title": "Bước 2 — Đọc đoạn ngắn nhất trước, tự tóm tắt trong 1 cụm từ", "detailVi": "Đọc kỹ câu đầu, câu cuối và mọi câu sau 'However / Yet / By contrast' rồi tự đặt nhãn tiếng Việt ngắn gọn trước khi nhìn lại list Headings."},
            {"title": "Bước 3 — Gạch bỏ heading đã dùng & đối chiếu cặp phân vân", "detailVi": "Mỗi heading chỉ dùng TỐI ĐA 1 LẦN; nếu 2 heading đều hợp 1 đoạn, so xem heading nào bao phủ toàn đoạn thay vì chỉ 1 câu ví dụ."}
        ],
        "classicTraps": [
            {"title": "Bẫy trùng từ bề mặt (Exact Word Trap)", "detailVi": "Một từ cụ thể như 'tourism' xuất hiện trong 1 ví dụ phụ nhưng lại bị đưa lên làm tiêu đề nhiễu — ý chính thực sự được diễn đạt bằng paraphrase!"},
            {"title": "Bẫy chỉ đọc câu đầu đoạn", "detailVi": "Nhiều đoạn IELTS mở bằng 1 câu giới thiệu cũ rồi lật ngược bằng 'However' ở câu 2 — ý chính nằm ở phần sau 'However'."},
            {"title": "Nhầm nguyên nhân (reasons) với hệ quả (consequences)", "detailVi": "Kiểm tra kỹ chiều nhân–quả của đoạn văn trước khi chốt heading."}
        ],
        "keySignals": ["Topic sentence (câu 1–2)", "Pivot words: However / Yet / Nevertheless", "Concluding summary sentence"]
    },
    "passages": [
        {
            "id": "pt-mh-p1",
            "title": "Passage 1: Rethinking Urban Street Trees (Paragraphs A–E)",
            "topic": "Urban Ecology",
            "instruction": "Choose the correct heading (i–vii) for each Paragraph A–E. Two headings will NOT be used.",
            "sharedOptions": [
                {"key": "i", "label": "i. Measurable cooling and public health benefits in hot neighborhoods"},
                {"key": "ii", "label": "ii. Why early city planting schemes often suffered high sapling mortality"},
                {"key": "iii", "label": "iii. Engineering underground soil crates to protect pavements and roots"},
                {"key": "iv", "label": "iv. How unequal tree distribution mirrors urban income gaps"},
                {"key": "v", "label": "v. Selecting drought-resilient species for future climate extremes"},
                {"key": "vi", "label": "vi. A ban on private backyard gardening in coastal cities"},
                {"key": "vii", "label": "vii. Comparing timber prices across European forestry markets"}
            ],
            "paragraphs": [
                para("pt-mh-p1-a", "A", [
                    ("pt-mh-p1-s1", "Thermal satellite imaging across dozens of cities shows that tree-lined boulevards regularly record surface temperatures up to six degrees Celsius cooler than treeless asphalt blocks just streets away.", "Ảnh vệ tinh nhiệt tại hàng chục thành phố cho thấy các đại lộ rợp bóng cây thường có nhiệt độ bề mặt mát hơn tới 6°C so với các khu nhựa đường không cây ngay kế bên."),
                    ("pt-mh-p1-s2", "Epidemiologists further connect dense urban canopy to lower rates of heat-stroke hospitalizations and reduced childhood asthma flare-ups near busy roads.", "Các nhà dịch tễ học còn liên kết tán cây đô thị dày với tỷ lệ nhập viện do sốc nhiệt thấp hơn và giảm cơn hen suyễn trẻ em gần đường lớn.")
                ]),
                para("pt-mh-p1-b", "B", [
                    ("pt-mh-p1-s3", "Despite ambitious 'million-tree' pledges in the 1990s, municipal audits later revealed that nearly forty percent of newly planted street saplings died within five years.", "Bất chấp các cam kết 'một triệu cây xanh' tham vọng thập niên 1990, kiểm toán thành phố sau đó tiết lộ gần 40% cây non mới trồng ven đường chết trong vòng năm năm."),
                    ("pt-mh-p1-s4", "Crews had frequently squeezed roots into cramped pits filled with compacted construction rubble and neglected watering during the critical first two summers.", "Đội trồng thường nhồi rễ vào các hố chật hẹp đầy xà bần xây dựng nén chặt và bỏ bê tưới nước trong hai mùa hè đầu tiên mang tính sống còn.")
                ]),
                para("pt-mh-p1-c", "C", [
                    ("pt-mh-p1-s5", "To solve that underground crisis, landscape engineers developed modular plastic 'Silva cells' buried beneath sidewalks that support heavy pedestrian loads while leaving loose, uncompacted soil for roots to expand horizontally.", "Để giải quyết khủng hoảng dưới lòng đất đó, kỹ sư cảnh quan phát triển các khung nhựa mô-đun 'Silva cells' chôn dưới vỉa hè chịu tải người đi bộ nặng đồng thời giữ đất tơi xốp cho rễ lan ngang."),
                    ("pt-mh-p1-s6", "This structural grid simultaneously prevents mature roots from buckling concrete flagstones—saving cities millions in sidewalk repair claims.", "Hệ lưới kết cấu này đồng thời ngăn rễ già làm phồng nứt gạch lát vỉa hè—tiết kiệm cho thành phố hàng triệu đô la chi phí sửa chữa.")
                ]),
                para("pt-mh-p1-d", "D", [
                    ("pt-mh-p1-s7", "Mapping canopy cover against census data uncovers a stark socioeconomic pattern: affluent residential districts consistently boast double or triple the shade of lower-income neighborhoods.", "Đối chiếu độ phủ tán cây với dữ liệu điều tra dân số phơi bày một quy luật kinh tế–xã hội rõ rệt: các khu dân cư giàu có luôn sở hữu độ che bóng gấp hai đến ba lần các khu thu nhập thấp."),
                    ("pt-mh-p1-s8", "As a result, cities such as Melbourne and Phoenix now weight their planting budgets specifically toward heat-vulnerable working-class wards.", "Do đó các thành phố như Melbourne và Phoenix nay ưu tiên phân bổ ngân sách trồng cây cho các phường lao động dễ tổn thương vì nắng nóng.")
                ]),
                para("pt-mh-p1-e", "E", [
                    ("pt-mh-p1-s9", "Arborists are also phasing out thirsty ornamental maples in favor of hardy Mediterranean oaks and native elms bred to survive prolonged droughts and invasive beetles.", "Các chuyên gia cây xanh cũng đang thay thế dần cây phong cảnh ưa nước bằng sồi Địa Trung Hải chịu hạn và cây du bản địa lai tạo để sống sót qua hạn hán kéo dài và bọ cánh cứng xâm lấn."),
                    ("pt-mh-p1-s10", "Diversifying each street with at least five distinct genera ensures that no single pest outbreak can strip an entire avenue bare.", "Đa dạng hóa mỗi tuyến phố với ít nhất năm chi cây khác nhau đảm bảo không dịch sâu bệnh đơn lẻ nào có thể xóa sổ cả đại lộ.")
                ])
            ],
            "questions": [
                q("pt-mh-q1", 1, "matching-headings", "Paragraph A", "i",
                  "surface temperatures up to six degrees Celsius cooler ... lower rates of heat-stroke hospitalizations and reduced childhood asthma", "pt-mh-p1-s1",
                  [("cooling and public health benefits", "six degrees cooler + lower heat-stroke & asthma", "lợi ích làm mát và sức khỏe cộng đồng")],
                  "Đoạn A tập trung vào số liệu hạ nhiệt 6°C và lợi ích sức khỏe (giảm sốc nhiệt & hen suyễn) → chọn heading i."),
                q("pt-mh-q2", 2, "matching-headings", "Paragraph B", "ii",
                  "nearly forty percent of newly planted street saplings died within five years ... cramped pits ... neglected watering", "pt-mh-p1-s3",
                  [("high sapling mortality", "forty percent of newly planted street saplings died", "tỷ lệ cây non chết cao")],
                  "Đoạn B giải thích lý do các chiến dịch trồng cây thập niên 1990 có tới 40% cây non chết (hố chật, đất nén, thiếu tưới) → heading ii."),
                q("pt-mh-q3", 3, "matching-headings", "Paragraph C", "iii",
                  "modular plastic 'Silva cells' buried beneath sidewalks ... prevents mature roots from buckling concrete flagstones", "pt-mh-p1-s5",
                  [("underground soil crates to protect pavements and roots", "Silva cells buried beneath sidewalks ... loose soil + prevents buckling", "khung đất ngầm bảo vệ cả rễ lẫn vỉa hè")],
                  "Đoạn C mô tả giải pháp kỹ thuật Silva cells dưới vỉa hè vừa tạo đất xốp cho rễ vừa tránh nứt vỡ vỉa hè → heading iii."),
                q("pt-mh-q4", 4, "matching-headings", "Paragraph D", "iv",
                  "affluent residential districts consistently boast double or triple the shade of lower-income neighborhoods.", "pt-mh-p1-s7",
                  [("unequal tree distribution mirrors income gaps", "affluent districts boast double or triple shade of lower-income neighborhoods", "phân bổ cây không đều phản ánh khoảng cách thu nhập")],
                  "Đoạn D nêu sự bất bình đẳng tán cây giữa khu giàu và khu thu nhập thấp → heading iv."),
                q("pt-mh-q5", 5, "matching-headings", "Paragraph E", "v",
                  "hardy Mediterranean oaks and native elms bred to survive prolonged droughts and invasive beetles.", "pt-mh-p1-s9",
                  [("drought-resilient species", "hardy oaks ... survive prolonged droughts", "chọn giống cây chịu hạn cho cực đoan khí hậu")],
                  "Đoạn E nói về việc chuyển sang các giống cây chịu hạn, chống sâu bệnh và đa dạng hóa chi loài → heading v.")
            ]
        },
        {
            "id": "pt-mh-p2",
            "title": "Passage 2: The Science of Underwater Soundscapes (Paragraphs A–E)",
            "topic": "Marine Biology",
            "instruction": "Choose the correct heading (i–vii) for each Paragraph A–E. Two headings will NOT be used.",
            "sharedOptions": [
                {"key": "i", "label": "i. Why sound travels much more effectively than light in the ocean"},
                {"key": "ii", "label": "ii. How reef noises guide baby fish back to healthy habitats"},
                {"key": "iii", "label": "iii. Disruptive effects of commercial shipping noise on marine mammals"},
                {"key": "iv", "label": "iv. Using underwater loudspeakers to speed up coral reef recovery"},
                {"key": "v", "label": "v. Quiet propeller engineering and slower vessel speed limits"},
                {"key": "vi", "label": "vi. Deep-sea mining regulations in the Arctic Circle"},
                {"key": "vii", "label": "vii. How ocean tides generate hydroelectric power"}
            ],
            "paragraphs": [
                para("pt-mh-p2-a", "A", [
                    ("pt-mh-p2-s1", "Sunlight fades into pitch darkness barely two hundred meters beneath the ocean surface, leaving vision practically useless across most of Earth's marine volume.", "Ánh sáng mặt trời tắt dần vào bóng tối mịt chỉ khoảng 200 mét dưới mặt biển, khiến thị giác gần như vô dụng trong phần lớn thể tích đại dương."),
                    ("pt-mh-p2-s2", "Sound waves, however, propagate nearly four times faster in seawater than in air and can carry across entire ocean basins with minimal energy loss.", "Tuy nhiên sóng âm truyền nhanh gần gấp bốn lần trong nước biển so với không khí và có thể đi xuyên cả lưu vực đại dương với hao hụt năng lượng tối thiểu.")
                ]),
                para("pt-mh-p2-b", "B", [
                    ("pt-mh-p2-s3", "Healthy coral reefs crackle continuously with snapping shrimp and grunting damselfish, creating an acoustic beacon detectable kilometers offshore.", "Các rạn san hô khỏe mạnh phát tiếng lách tách liên tục từ tôm gõ càng và cá thia, tạo thành ngọn hải đăng âm thanh có thể nghe từ cách nhiều km ngoài khơi."),
                    ("pt-mh-p2-s4", "Microscopic fish larvae drifting in the open ocean actively swim toward these bustling reef choruses to find shelter and food, whereas silent degraded reefs fail to attract new settlers.", "Ấu trùng cá siêu nhỏ trôi dạt ngoài biển khơi chủ động bơi về phía dàn hợp xướng rạn san hô sôi động đó để tìm chỗ trú và thức ăn, trong khi rạn suy thoái im ắng không thu hút được sinh vật mới.")
                ]),
                para("pt-mh-p2-c", "C", [
                    ("pt-mh-p2-s5", "Over the past half-century, container ships and oil tankers have doubled low-frequency ambient ocean noise every decade along major maritime corridors.", "Trong nửa thế kỷ qua, tàu container và tàu chở dầu đã làm tiếng ồn nền tần số thấp dưới biển tăng gấp đôi mỗi thập kỷ dọc các tuyến hàng hải lớn."),
                    ("pt-mh-p2-s6", "This persistent rumble shrinks the communication range of baleen whales by up to 80 percent, separating mothers from calves and elevating stress hormones.", "Tiếng ầm ì kéo dài này thu hẹp phạm vi liên lạc của cá voi tấm sừng tới 80%, chia cắt mẹ con cá voi và làm tăng hormone căng thẳng.")
                ]),
                para("pt-mh-p2-d", "D", [
                    ("pt-mh-p2-s7", "In an ingenious experiment on Australia's Great Barrier Reef, marine biologists played recordings of vibrant reef audio through waterproof speakers placed on dead coral patches.", "Trong một thí nghiệm khéo léo tại Rạn San hô Great Barrier của Úc, các nhà sinh vật biển phát bản ghi âm thanh rạn sống động qua loa chống nước đặt tại vùng san hô chết."),
                    ("pt-mh-p2-s8", "Within six weeks, acoustically enriched patches attracted twice as many juvenile fish as silent control sites, helping graze away choking algae so fresh coral polyps could regrow.", "Chỉ trong sáu tuần, các mảng được bổ sung âm thanh thu hút lượng cá con gấp đôi khu đối chứng im lặng, giúp ăn sạch tảo gây ngạt để san hô mới mọc lại.")
                ]),
                para("pt-mh-p2-e", "E", [
                    ("pt-mh-p2-s9", "Encouragingly, reducing ocean noise requires neither banning trade nor decades of waiting: voluntary slowdowns of just eleven percent near Vancouver ports cut underwater shipping noise intensity by nearly half.", "Đáng khích lệ là việc giảm ồn đại dương không cần cấm thương mại hay chờ nhiều thập kỷ: giảm tốc tự nguyện chỉ 11% gần cảng Vancouver đã cắt gần một nửa cường độ ồn tàu thủy."),
                    ("pt-mh-p2-s10", "Combined with redesigned cavitation-free propellers, quieter fleets can restore marine acoustic habitats almost immediately.", "Kết hợp với chân vịt thiết kế lại không tạo bọt khí xâm thực, các đội tàu êm hơn có thể phục hồi môi trường âm học biển gần như tức thì.")
                ])
            ],
            "questions": [
                q("pt-mh-q6", 6, "matching-headings", "Paragraph A", "i",
                  "Sunlight fades into pitch darkness barely two hundred meters ... Sound waves, however, propagate nearly four times faster in seawater", "pt-mh-p2-s2",
                  [("sound travels more effectively than light", "Sunlight fades ... Sound waves propagate four times faster across ocean basins", "âm thanh truyền hiệu quả hơn hẳn ánh sáng dưới biển")],
                  "Đoạn A đối chiếu ánh sáng tắt sau 200m với sóng âm truyền nhanh gấp 4 lần đi xuyên đại dương → heading i."),
                q("pt-mh-q7", 7, "matching-headings", "Paragraph B", "ii",
                  "Microscopic fish larvae ... actively swim toward these bustling reef choruses to find shelter and food", "pt-mh-p2-s4",
                  [("reef noises guide baby fish", "fish larvae actively swim toward bustling reef choruses", "âm thanh rạn dẫn đường cho cá con về nơi ở khỏe mạnh")],
                  "Đoạn B giải thích âm thanh rạn san hô khỏe dẫn đường cho ấu trùng cá con tìm về nơi trú ẩn → heading ii."),
                q("pt-mh-q8", 8, "matching-headings", "Paragraph C", "iii",
                  "container ships ... shrinks the communication range of baleen whales by up to 80 percent", "pt-mh-p2-s6",
                  [("disruptive effects of shipping noise on marine mammals", "container ships ... shrinks communication range of baleen whales", "tác động gây nhiễu của tiếng ồn tàu thương mại lên cá voi")],
                  "Đoạn C nêu tác hại của tiếng ồn tàu hàng làm thu hẹp 80% phạm vi giao tiếp của cá voi → heading iii."),
                q("pt-mh-q9", 9, "matching-headings", "Paragraph D", "iv",
                  "played recordings of vibrant reef audio through waterproof speakers ... attracted twice as many juvenile fish ... so fresh coral polyps could regrow.", "pt-mh-p2-s7",
                  [("underwater loudspeakers to speed up coral recovery", "waterproof speakers ... fresh coral polyps could regrow", "dùng loa dưới nước thúc đẩy phục hồi rạn san hô")],
                  "Đoạn D mô tả thí nghiệm đặt loa chống nước phát âm thanh rạn để hút cá con và phục hồi san hô → heading iv."),
                q("pt-mh-q10", 10, "matching-headings", "Paragraph E", "v",
                  "voluntary slowdowns of just eleven percent ... redesigned cavitation-free propellers", "pt-mh-p2-s9",
                  [("quiet propeller engineering and slower speed limits", "voluntary slowdowns + cavitation-free propellers", "giảm tốc độ tàu và thiết kế chân vịt êm")],
                  "Đoạn E trình bày 2 giải pháp công nghệ & vận hành giảm tiếng ồn tàu: giảm tốc 11% và chân vịt không xâm thực → heading v.")
            ]
        }
    ]
}

# ==================== 4. MATCHING PARAGRAPH INFORMATION (2 passages, 10 Qs) ====================
READING_MATCH_INFO = {
    "id": "reading-matching-info",
    "skill": "reading",
    "order": 4,
    "title": "Matching Paragraph Information (Định vị Chi tiết trong Đoạn)",
    "shortTitle": "Matching Info",
    "badge": "Reading • Dạng 4/7",
    "subtitle": "Luyện kỹ năng Scanning thông tin KHÔNG THEO THỨ TỰ & nhận diện Paraphrase chi tiết nhỏ",
    "file": "reading-matching-info.json",
    "strategy": {
        "summary5s": "Khác với Matching Headings (ý chính cả đoạn), Matching Information tìm một CHI TIẾT CỤ THỂ (ví dụ, con số, lý do, so sánh) ẩn trong bất kỳ đoạn nào — và đáp án KHÔNG theo thứ tự.",
        "inOrder": False,
        "orderNoteVi": "Câu hỏi KHÔNG đi theo thứ tự bài đọc; đôi khi một đoạn văn (ví dụ Paragraph B) có thể được chọn HƠN 1 LẦN (NB: You may use any letter more than once).",
        "steps": [
            {"title": "Bước 1 — Phân loại danh từ định danh trong câu hỏi", "detailVi": "Khoanh ngay loại thông tin cần săn: 'a financial barrier', 'an example of...', 'a comparison between...', 'a historical explanation'."},
            {"title": "Bước 2 — Đọc bài theo từng đoạn A → E (thay vì quét loạn cho từng câu hỏi)", "detailVi": "Đọc kỹ xong đoạn A rồi đối chiếu 1 lượt tất cả 5 câu hỏi xem câu nào nằm trong đoạn A — tiết kiệm tới 50% thời gian đọc lại!"},
            {"title": "Bước 3 — Xác nhận đúng Paraphrase, tránh bẫy từ khóa lẻ", "detailVi": "Kiểm tra xem câu trong đoạn có thực sự chứa ĐÚNG hành động/mối quan hệ câu hỏi yêu cầu hay chỉ trùng 1 danh từ."}
        ],
        "classicTraps": [
            {"title": "Quét ngược từng câu hỏi làm tốn giờ", "detailVi": "Đọc đi đọc lại cả bài 5 lần cho 5 câu dễ cháy giờ; luôn đọc từng đoạn A–E và chốt luôn các câu thuộc đoạn đó."},
            {"title": "Sợ chọn trùng 1 chữ cái 2 lần", "detailVi": "Khi đề ghi 'You may use any letter more than once', thường chắc chắn có 1 đoạn chứa 2 đáp án!"},
            {"title": "Nhầm 'a reason for' với 'a result of'", "detailVi": "Đọc kỹ cấu trúc nguyên nhân vs kết quả trước khi chốt đoạn."}
        ],
        "keySignals": ["a reference to...", "an explanation of why...", "a comparison between...", "an example of..."]
    },
    "passages": [
        {
            "id": "pt-mi-p1",
            "title": "Passage 1: Inside the World of Geothermal District Heating (Paragraphs A–D)",
            "topic": "Clean Energy",
            "instruction": "Which paragraph (A–D) contains the following information? NB: You may use any letter more than once.",
            "sharedOptions": [
                {"key": "A", "label": "Paragraph A"},
                {"key": "B", "label": "Paragraph B"},
                {"key": "C", "label": "Paragraph C"},
                {"key": "D", "label": "Paragraph D"}
            ],
            "paragraphs": [
                para("pt-mi-p1-a", "A", [
                    ("pt-mi-p1-s1", "In Reykjavik, Iceland, nearly ninety percent of residential buildings stay warm through winter using naturally heated volcanic groundwater pumped through insulated underground mains.", "Tại Reykjavik (Iceland), gần 90% nhà ở được giữ ấm suốt mùa đông nhờ nước ngầm núi lửa nóng tự nhiên bơm qua các đường ống cách nhiệt ngầm."),
                    ("pt-mi-p1-s2", "Even downtown sidewalks and public swimming pools are heated by leftover return water before it is reinjected into deep rock reservoirs.", "Ngay cả vỉa hè trung tâm và bể bơi công cộng cũng được sưởi bằng nước hồi lưu dư trước khi bơm trả lại tầng đá sâu.")
                ]),
                para("pt-mi-p1-b", "B", [
                    ("pt-mi-p1-s3", "Many non-volcanic regions once assumed geothermal heating was geographically impossible for them, yet Paris has quietly heated over 250,000 apartments since the 1970s using warm sedimentary aquifers located two kilometers beneath the city.", "Nhiều vùng không có núi lửa từng cho rằng sưởi địa nhiệt là bất khả thi về mặt địa lý, nhưng Paris đã âm thầm sưởi hơn 250.000 căn hộ từ thập niên 1970 bằng tầng nước trầm tích ấm nằm sâu 2 km dưới thành phố."),
                    ("pt-mi-p1-s4", "Unlike wind or solar panels whose output fluctuates with clouds and calm days, deep geothermal heat operates around the clock regardless of weather.", "Khác với điện gió hay pin mặt trời có sản lượng biến động theo mây và ngày lặng gió, nhiệt địa nhiệt sâu vận hành suốt ngày đêm bất kể thời tiết.")
                ]),
                para("pt-mi-p1-c", "C", [
                    ("pt-mi-p1-s5", "The chief obstacle slowing wider adoption across Europe is hefty upfront drilling expenditure: sinking a pair of two-kilometer boreholes can cost six million euros before a single home receives heat.", "Rào cản chính làm chậm việc nhân rộng khắp châu Âu là chi phí khoan ban đầu nặng nề: khoan một cặp giếng sâu 2 km có thể tốn sáu triệu euro trước khi bất kỳ hộ gia đình nào nhận được nhiệt."),
                    ("pt-mi-p1-s6", "Furthermore, exploratory wells occasionally encounter impermeable rock with insufficient water flow, leaving municipalities hesitant to bear the geological risk alone.", "Hơn nữa, giếng thăm dò đôi khi gặp lớp đá không thấm có lưu lượng nước không đủ, khiến chính quyền địa phương ngại gánh rủi ro địa chất một mình.")
                ]),
                para("pt-mi-p1-d", "D", [
                    ("pt-mi-p1-s7", "To unlock investment, France established a public-private geological guarantee fund that reimburses up to ninety percent of drilling losses if a newly bored well comes up dry.", "Để khơi thông đầu tư, Pháp thành lập quỹ bảo lãnh địa chất công–tư hoàn trả tới 90% thiệt hại khoan nếu giếng mới khoan không ra nước."),
                    ("pt-mi-p1-s8", "Energy analysts credit this insurance mechanism with turning geothermal district heating into one of France's fastest-growing urban decarbonization tools.", "Các nhà phân tích năng lượng ghi nhận cơ chế bảo hiểm này đã biến sưởi địa nhiệt khu vực thành một trong những công cụ khử carbon đô thị tăng nhanh nhất nước Pháp.")
                ])
            ],
            "questions": [
                q("pt-mi-q1", 1, "matching-info", "A comparison between geothermal heat reliability and weather-dependent renewable energy", "B",
                  "Unlike wind or solar panels whose output fluctuates with clouds and calm days, deep geothermal heat operates around the clock regardless of weather.", "pt-mi-p1-s4",
                  [("weather-dependent renewable energy", "wind or solar panels whose output fluctuates with clouds", "năng lượng tái tạo phụ thuộc thời tiết")],
                  "Đoạn B so sánh tính ổn định 24/7 của địa nhiệt với sự dao động theo thời tiết của điện gió & mặt trời → chọn B."),
                q("pt-mi-q2", 2, "matching-info", "Examples of secondary public uses for residual warm water", "A",
                  "Even downtown sidewalks and public swimming pools are heated by leftover return water", "pt-mi-p1-s2",
                  [("secondary public uses for residual water", "downtown sidewalks and public swimming pools ... leftover return water", "sưởi vỉa hè và bể bơi công cộng bằng nước hồi lưu")],
                  "Đoạn A nêu ví dụ tận dụng nước hồi lưu dư để sưởi vỉa hè trung tâm và bể bơi công cộng → chọn A."),
                q("pt-mi-q3", 3, "matching-info", "A financial scheme designed to protect local authorities from failed drilling attempts", "D",
                  "France established a public-private geological guarantee fund that reimburses up to ninety percent of drilling losses if a newly bored well comes up dry.", "pt-mi-p1-s7",
                  [("financial scheme to protect from failed drilling", "geological guarantee fund that reimburses up to 90% of drilling losses", "quỹ bảo lãnh hoàn trả 90% thiệt hại khi khoan khô")],
                  "Đoạn D mô tả quỹ bảo lãnh địa chất công–tư của Pháp hoàn tới 90% tổn thất nếu giếng khô → chọn D."),
                q("pt-mi-q4", 4, "matching-info", "A specific monetary figure showing the high initial cost of boring deep wells", "C",
                  "sinking a pair of two-kilometer boreholes can cost six million euros before a single home receives heat.", "pt-mi-p1-s5",
                  [("specific monetary figure / high initial cost", "hefty upfront drilling expenditure ... six million euros", "chi phí khoan ban đầu 6 triệu euro")],
                  "Đoạn C nêu con số cụ thể 6 triệu euro cho một cặp giếng khoan sâu 2 km → chọn C."),
                q("pt-mi-q5", 5, "matching-info", "Evidence that cities without volcanic activity can still utilize geothermal heating", "B",
                  "Many non-volcanic regions once assumed geothermal heating was geographically impossible for them, yet Paris has quietly heated over 250,000 apartments", "pt-mi-p1-s3",
                  [("cities without volcanic activity", "non-volcanic regions ... Paris", "thành phố không có núi lửa như Paris")],
                  "Đoạn B dùng ví dụ Paris (vùng không có núi lửa) sưởi hơn 250.000 căn hộ suốt từ thập niên 1970 → chọn B (dùng lại chữ B lần 2!).",
                  "Lưu ý NB: chữ B được dùng 2 lần cho Câu 1 và Câu 5!")
            ]
        },
        {
            "id": "pt-mi-p2",
            "title": "Passage 2: How Crowdsourcing Transformed Astronomy (Paragraphs A–D)",
            "topic": "Science & Citizen Research",
            "instruction": "Which paragraph (A–D) contains the following information? NB: You may use any letter more than once.",
            "sharedOptions": [
                {"key": "A", "label": "Paragraph A"},
                {"key": "B", "label": "Paragraph B"},
                {"key": "C", "label": "Paragraph C"},
                {"key": "D", "label": "Paragraph D"}
            ],
            "paragraphs": [
                para("pt-mi-p2-a", "A", [
                    ("pt-mi-p2-s1", "When the Sloan Digital Sky Survey captured images of nearly one million distant galaxies in 2007, astronomers faced a bottleneck: classifying every galaxy's spiral or elliptical shape by hand would have taken a single graduate student more than five years working nonstop.", "Khi Khảo sát Bầu trời Kỹ thuật số Sloan chụp gần một triệu thiên hà xa xôi năm 2007, các nhà thiên văn gặp nút thắt: phân loại thủ công hình xoắn ốc hay elip của từng thiên hà sẽ tốn của một nghiên cứu sinh hơn năm năm làm không nghỉ."),
                    ("pt-mi-p2-s2", "Early computer-vision algorithms struggled with faint overlapping galaxies, prompting Oxford astrophysicists to invite ordinary volunteers online through a website called Galaxy Zoo.", "Thuật toán thị giác máy tính thời đầu chật vật với các thiên hà mờ chồng lấn, thúc đẩy các nhà vật lý thiên văn Oxford mời tình nguyện viên đại chúng qua trang web Galaxy Zoo.")
                ]),
                para("pt-mi-p2-b", "B", [
                    ("pt-mi-p2-s3", "Within twenty-four hours of launch, public enthusiasm crashed the university servers as volunteers submitted seventy thousand classifications per hour.", "Chỉ trong 24 giờ sau khi ra mắt, sự hào hứng của công chúng làm sập máy chủ đại học khi tình nguyện viên gửi tới 70.000 lượt phân loại mỗi giờ."),
                    ("pt-mi-p2-s4", "To guarantee scientific reliability, each galaxy photograph was independently rated by at least forty different volunteers, producing consensus accuracy rivaling professional astronomers.", "Để đảm bảo độ tin cậy khoa học, mỗi bức ảnh thiên hà được đánh giá độc lập bởi ít nhất bốn mươi tình nguyện viên khác nhau, tạo ra độ chính xác đồng thuận ngang ngửa nhà thiên văn chuyên nghiệp.")
                ]),
                para("pt-mi-p2-c", "C", [
                    ("pt-mi-p2-s5", "Citizen scientists did more than handle routine sorting; Dutch schoolteacher Hanny van Arkel spotted a bizarre glowing green gas cloud later named 'Hanny's Voorwerp,' a rare cosmic phenomenon that automated filters had completely ignored.", "Các nhà khoa học công dân không chỉ làm công việc phân loại thường nhật; giáo viên Hà Lan Hanny van Arkel phát hiện đám mây khí phát sáng xanh kỳ lạ sau này gọi là 'Hanny's Voorwerp', một hiện tượng vũ trụ hiếm mà bộ lọc tự động hoàn toàn bỏ qua.")
                ]),
                para("pt-mi-p2-d", "D", [
                    ("pt-mi-p2-s6", "Today, deep-learning models can sort millions of routine galaxy images in minutes, yet astronomers still rely on citizen-science platforms to flag unexpected anomalies and generate labeled training datasets for next-generation telescopes.", "Ngày nay mô hình học sâu có thể phân loại hàng triệu ảnh thiên hà thông thường trong vài phút, nhưng các nhà thiên văn vẫn dựa vào nền tảng khoa học công dân để đánh dấu các hiện tượng bất thường và tạo bộ dữ liệu gán nhãn cho kính thiên văn thế hệ mới.")
                ])
            ],
            "questions": [
                q("pt-mi-q6", 6, "matching-info", "A notable astronomical discovery made by an amateur volunteer", "C",
                  "Dutch schoolteacher Hanny van Arkel spotted a bizarre glowing green gas cloud later named 'Hanny's Voorwerp'", "pt-mi-p2-s5",
                  [("amateur volunteer", "Dutch schoolteacher", "giáo viên không chuyên"), ("notable astronomical discovery", "spotted a bizarre glowing green gas cloud", "phát hiện hiện tượng vũ trụ hiếm")],
                  "Đoạn C kể phát hiện đám mây khí xanh 'Hanny's Voorwerp' bởi cô giáo Hà Lan Hanny van Arkel → chọn C."),
                q("pt-mi-q7", 7, "matching-info", "An explanation of the quality-control method used to verify volunteer ratings", "B",
                  "each galaxy photograph was independently rated by at least forty different volunteers, producing consensus accuracy", "pt-mi-p2-s4",
                  [("quality-control method", "guarantee scientific reliability ... independently rated by at least forty volunteers", "cơ chế kiểm soát chất lượng bằng đánh giá độc lập từ 40 người")],
                  "Đoạn B giải thích mỗi ảnh được ít nhất 40 tình nguyện viên chấm độc lập để đảm bảo độ tin cậy khoa học → chọn B."),
                q("pt-mi-q8", 8, "matching-info", "Why modern AI has not eliminated the need for citizen-science volunteers", "D",
                  "astronomers still rely on citizen-science platforms to flag unexpected anomalies and generate labeled training datasets", "pt-mi-p2-s6",
                  [("has not eliminated the need", "still rely on citizen-science platforms", "vẫn cần nền tảng khoa học công dân để phát hiện bất thường và tạo dữ liệu huấn luyện")],
                  "Đoạn D giải thích dù deep learning rất nhanh, nhà thiên văn vẫn cần con người phát hiện bất thường và gán nhãn dữ liệu huấn luyện → chọn D."),
                q("pt-mi-q9", 9, "matching-info", "An estimate of how long manual classification would have taken one researcher", "A",
                  "classifying every galaxy's spiral or elliptical shape by hand would have taken a single graduate student more than five years working nonstop.", "pt-mi-p2-s1",
                  [("one researcher", "a single graduate student", "một nghiên cứu sinh"), ("how long manual classification would have taken", "more than five years working nonstop", "hơn 5 năm làm không nghỉ")],
                  "Đoạn A ước tính một nghiên cứu sinh làm thủ công sẽ mất hơn 5 năm không nghỉ → chọn A."),
                q("pt-mi-q10", 10, "matching-info", "A technical problem caused by unexpectedly high public participation", "B",
                  "Within twenty-four hours of launch, public enthusiasm crashed the university servers", "pt-mi-p2-s3",
                  [("technical problem", "crashed the university servers", "làm sập máy chủ đại học"), ("unexpectedly high public participation", "public enthusiasm ... seventy thousand classifications per hour", "lượng người tham gia khổng lồ")],
                  "Đoạn B nêu sự cố sập máy chủ đại học trong vòng 24 giờ vì lượng tham gia quá lớn → chọn B.")
            ]
        }
    ]
}

# ==================== 5. MATCHING FEATURES / NAMES (2 passages, 10 Qs) ====================
READING_FEATURES = {
    "id": "reading-matching-features",
    "skill": "reading",
    "order": 5,
    "title": "Matching Features / Names (Nối Nhân vật, Địa điểm & Mốc thời gian)",
    "shortTitle": "Matching Features",
    "badge": "Reading • Dạng 5/7",
    "subtitle": "Kỹ thuật quét tên riêng / mốc thời gian siêu nhanh và đối chiếu phát hiện chuẩn xác",
    "file": "reading-matching-features.json",
    "strategy": {
        "summary5s": "Tên riêng (nhà nghiên cứu, tổ chức, thành phố, thời kỳ) KHÔNG THỂ paraphrase nên cực dễ quét bằng mắt! Hãy khoanh toàn bộ vị trí xuất hiện của từng tên riêng trước khi đọc câu hỏi.",
        "inOrder": False,
        "orderNoteVi": "Câu hỏi KHÔNG đi theo thứ tự bài đọc. Một tên riêng xuất hiện nhiều chỗ trong bài có thể là đáp án của nhiều câu khác nhau.",
        "steps": [
            {"title": "Bước 1 — Quét toàn bài khoanh vị trí tất cả tên A, B, C, D", "detailVi": "Đọc lướt cực nhanh tìm tên viết hoa (ví dụ: Dr. Chen, Prof. Alvarez, 19th century). Đừng bỏ sót tên xuất hiện lần thứ 2 ở đoạn sau!"},
            {"title": "Bước 2 — Đọc trọn phần phát ngôn/phát hiện gắn với tên ít xuất hiện nhất trước", "detailVi": "Nếu tên C chỉ xuất hiện đúng 1 lần, kiểm tra ngay xem nó khớp câu hỏi nào để loại trừ dần."},
            {"title": "Bước 3 — Đối chiếu động từ dẫn lời & thái độ", "detailVi": "Cẩn thận khi bài nhắc 2 nhà khoa học trong cùng 1 câu ('Unlike Smith, Patel concluded...') — xác định rõ ai ủng hộ và ai phản bác!"}
        ],
        "classicTraps": [
            {"title": "Bẫy tên xuất hiện ở 2 đoạn khác nhau", "detailVi": "Chỉ đọc lần xuất hiện đầu tiên của một tác giả mà bỏ qua phát biểu quan trọng hơn của họ ở đoạn cuối."},
            {"title": "Bẫy 'Unlike A, B argues...'", "detailVi": "Đọc vội dễ gắn nhầm phát hiện của B cho A vì tên A đứng ngay phía trước."},
            {"title": "Bẫy đại từ thay thế (He / She / The former / Her team)", "detailVi": "Quan điểm nằm ở câu thứ 2 sau tên riêng và chỉ được gọi bằng 'She' hoặc 'Their findings'."}
        ],
        "keySignals": ["According to...", "Unlike X, Y argues...", "X's team discovered...", "By the [period]..."]
    },
    "passages": [
        {
            "id": "pt-mf-p1",
            "title": "Passage 1: Perspectives on Bilingualism and the Aging Brain",
            "topic": "Linguistics & Neuroscience",
            "instruction": "Match each finding or view (1–5) with the correct researcher (A–D). NB: You may use any letter more than once.",
            "sharedOptions": [
                {"key": "A", "label": "A. Ellen Bialystok"},
                {"key": "B", "label": "B. Kenneth Paap"},
                {"key": "C", "label": "C. Thomas Bak"},
                {"key": "D", "label": "D. Gigi Luk"}
            ],
            "paragraphs": [
                para("pt-mf-p1-a", "A", [
                    ("pt-mf-p1-s1", "Over three decades of clinical studies in Toronto, psychologist Ellen Bialystok reported that lifelong bilingual patients developed symptoms of dementia an average of four to five years later than monolinguals with comparable education.", "Qua hơn ba thập kỷ nghiên cứu lâm sàng tại Toronto, nhà tâm lý học Ellen Bialystok báo cáo rằng bệnh nhân song ngữ trọn đời xuất hiện triệu chứng sa sút trí tuệ muộn hơn trung bình 4–5 năm so với người đơn ngữ cùng trình độ học vấn."),
                    ("pt-mf-p1-s2", "She attributed this protective 'cognitive reserve' to the constant mental workout of suppressing one language while speaking another.", "Bà lý giải 'nguồn dự trữ nhận thức' bảo vệ này là nhờ bài tập tinh thần liên tục khi ức chế một ngôn ngữ trong lúc nói ngôn ngữ kia.")
                ]),
                para("pt-mf-p1-b", "B", [
                    ("pt-mf-p1-s3", "Cognitive psychologist Kenneth Paap, however, challenged the universal 'bilingual advantage,' arguing that many early experiments suffered from small sample sizes and publication bias favoring positive outcomes.", "Tuy nhiên nhà tâm lý học nhận thức Kenneth Paap thách thức khái niệm 'lợi thế song ngữ' phổ quát, lập luận rằng nhiều thí nghiệm đầu tiên có cỡ mẫu nhỏ và thiên lệch xuất bản ưu ái kết quả tích cực."),
                    ("pt-mf-p1-s4", "In his own large-scale university trials measuring reaction speed on color-word tasks, Paap found no statistically significant gap between bilingual and monolingual undergraduates.", "Trong các thử nghiệm đại học quy mô lớn của chính ông đo tốc độ phản xạ trên bài tập màu–chữ, Paap không tìm thấy chênh lệch có ý nghĩa thống kê giữa sinh viên song ngữ và đơn ngữ.")
                ]),
                para("pt-mf-p1-c", "C", [
                    ("pt-mf-p1-s5", "Adding an encouraging twist for adult learners, Edinburgh neurologist Thomas Bak analyzed Scottish cohorts tracked since childhood and found that even people who learned a second language in adulthood showed sharper attention and reading fluency in their seventies.", "Mang lại tín hiệu tích cực cho người học trưởng thành, nhà thần kinh học Thomas Bak ở Edinburgh phân tích các nhóm người Scotland theo dõi từ nhỏ và thấy ngay cả người học ngoại ngữ khi trưởng thành vẫn có khả năng tập trung và đọc trôi chảy sắc bén hơn ở tuổi bảy mươi."),
                    ("pt-mf-p1-s6", "Meanwhile, Harvard researcher Gigi Luk emphasizes that bilingualism should not be treated as a simple yes-or-no label; instead, brain benefits depend heavily on how frequently a speaker switches languages across daily social settings.", "Trong khi đó, nhà nghiên cứu Gigi Luk tại Harvard nhấn mạnh song ngữ không nên bị coi là nhãn có–hay–không đơn giản; thay vào đó lợi ích não bộ phụ thuộc mạnh vào tần suất người nói chuyển đổi ngôn ngữ trong các bối cảnh xã hội hằng ngày.")
                ])
            ],
            "questions": [
                q("pt-mf-q1", 1, "matching-features", "Found that acquiring a second language later in life still benefits cognitive sharpness in old age.", "C",
                  "Edinburgh neurologist Thomas Bak ... found that even people who learned a second language in adulthood showed sharper attention and reading fluency in their seventies.", "pt-mf-p1-s5",
                  [("later in life", "in adulthood", "khi trưởng thành"), ("in old age", "in their seventies", "ở tuổi bảy mươi")],
                  "Thomas Bak chứng minh ngay cả người học ngôn ngữ thứ hai ở tuổi trưởng thành vẫn sắc bén hơn ở tuổi 70 → chọn C."),
                q("pt-mf-q2", 2, "matching-features", "Questioned earlier positive findings due to small test groups and selective academic publishing.", "B",
                  "Kenneth Paap ... arguing that many early experiments suffered from small sample sizes and publication bias favoring positive outcomes.", "pt-mf-p1-s3",
                  [("small test groups", "small sample sizes", "cỡ mẫu nhỏ"), ("selective academic publishing", "publication bias favoring positive outcomes", "thiên lệch xuất bản")],
                  "Kenneth Paap chỉ trích các thí nghiệm ban đầu vì cỡ mẫu nhỏ và thiên lệch xuất bản → chọn B."),
                q("pt-mf-q3", 3, "matching-features", "Argues that the degree of brain benefit depends on how often a person switches between languages daily.", "D",
                  "Gigi Luk emphasizes that ... brain benefits depend heavily on how frequently a speaker switches languages across daily social settings.", "pt-mf-p1-s6",
                  [("how often a person switches daily", "how frequently a speaker switches languages across daily social settings", "tần suất chuyển đổi ngôn ngữ hằng ngày")],
                  "Gigi Luk cho rằng lợi ích não bộ phụ thuộc nhiều vào tần suất chuyển đổi ngôn ngữ hằng ngày → chọn D."),
                q("pt-mf-q4", 4, "matching-features", "Linked lifelong bilingualism to a four-to-five-year delay in the onset of dementia symptoms.", "A",
                  "Ellen Bialystok reported that lifelong bilingual patients developed symptoms of dementia an average of four to five years later", "pt-mf-p1-s1",
                  [("delay in the onset of dementia", "developed symptoms of dementia ... four to five years later", "xuất hiện triệu chứng sa sút trí tuệ muộn hơn 4–5 năm")],
                  "Ellen Bialystok công bố kết quả bệnh nhân song ngữ xuất hiện triệu chứng sa sút trí tuệ muộn hơn 4–5 năm → chọn A."),
                q("pt-mf-q5", 5, "matching-features", "Observed no meaningful difference in color-word reaction speed among college students.", "B",
                  "In his own large-scale university trials measuring reaction speed on color-word tasks, Paap found no statistically significant gap", "pt-mf-p1-s4",
                  [("no meaningful difference", "no statistically significant gap", "không có chênh lệch có ý nghĩa thống kê"), ("college students", "undergraduates", "sinh viên đại học")],
                  "Kenneth Paap không tìm thấy chênh lệch đáng kể về tốc độ phản xạ bài tập màu–chữ ở sinh viên đại học → chọn B (dùng lại chữ B!).")
            ]
        },
        {
            "id": "pt-mf-p2",
            "title": "Passage 2: Milestones in Timekeeping Technology",
            "topic": "History of Science",
            "instruction": "Match each innovation or outcome (6–10) with the correct historical era (A–D).",
            "sharedOptions": [
                {"key": "A", "label": "A. Ancient Egypt & Greece"},
                {"key": "B", "label": "B. Fourteenth-Century Europe"},
                {"key": "C", "label": "C. Eighteenth-Century Britain"},
                {"key": "D", "label": "D. Mid-Twentieth Century"}
            ],
            "paragraphs": [
                para("pt-mf-p2-a", "A", [
                    ("pt-mf-p2-s1", "Long before gears existed, ancient Egyptian and Greek engineers measured nighttime intervals using stone water clocks (clepsydras), tracking how steadily water dripped from a narrow aperture.", "Rất lâu trước khi bánh răng ra đời, các kỹ sư Ai Cập và Hy Lạp cổ đại đo khoảng thời gian ban đêm bằng đồng hồ nước bằng đá (clepsydras), theo dõi lượng nước nhỏ giọt đều từ một lỗ hẹp."),
                    ("pt-mf-p2-s2", "In fourteenth-century Europe, towering mechanical cathedral clocks introduced the verge-and-foliot escapement, ringing bells across market towns even though they had no minute hands and drifted by fifteen minutes daily.", "Ở châu Âu thế kỷ 14, các đồng hồ cơ khí khổng lồ trên tháp nhà thờ đưa vào cơ cấu hồi trục–thanh ngang, gióng chuông khắp phố chợ dù chưa có kim phút và sai số 15 phút mỗi ngày.")
                ]),
                para("pt-mf-p2-b", "B", [
                    ("pt-mf-p2-s3", "Precision at sea remained an urgent maritime crisis until eighteenth-century British carpenter John Harrison built the H4 marine chronometer, which resisted pitching waves and temperature swings well enough to determine longitude accurately.", "Độ chính xác trên biển vẫn là cuộc khủng hoảng hàng hải cấp bách cho tới khi thợ mộc Anh thế kỷ 18 John Harrison chế tạo đồng hồ hàng hải H4 chống chọi sóng lắc và biến đổi nhiệt độ đủ chuẩn để xác định kinh độ chính xác."),
                    ("pt-mf-p2-s4", "Finally, in 1955—the mid-twentieth century—physicists Louis Essen and Jack Parry built the first caesium atomic clock in England, inaugurating sub-second accuracy that now underpins GPS satellites and global banking networks.", "Cuối cùng vào năm 1955—giữa thế kỷ 20—hai nhà vật lý Louis Essen và Jack Parry chế tạo chiếc đồng hồ nguyên tử caesium đầu tiên tại Anh, mở ra độ chính xác dưới giây làm nền tảng cho vệ tinh GPS và mạng ngân hàng toàn cầu hiện nay.")
                ])
            ],
            "questions": [
                q("pt-mf-q6", 6, "matching-features", "Solved the navigational problem of calculating longitude aboard rolling ships.", "C",
                  "eighteenth-century British carpenter John Harrison built the H4 marine chronometer ... determine longitude accurately.", "pt-mf-p2-s3",
                  [("calculating longitude aboard rolling ships", "resisted pitching waves ... determine longitude accurately", "xác định kinh độ chính xác trên tàu lắc")],
                  "Thế kỷ 18 tại Anh (John Harrison chế tạo H4) giải quyết bài toán đo kinh độ trên biển → chọn C."),
                q("pt-mf-q7", 7, "matching-features", "Enabled nighttime time measurement by monitoring a steady flow of water.", "A",
                  "ancient Egyptian and Greek engineers measured nighttime intervals using stone water clocks", "pt-mf-p2-s1",
                  [("steady flow of water", "how steadily water dripped from a narrow aperture", "dòng nước nhỏ giọt đều")],
                  "Ai Cập & Hy Lạp cổ đại dùng đồng hồ nước (clepsydras) đo giờ ban đêm → chọn A."),
                q("pt-mf-q8", 8, "matching-features", "Introduced the atomic standard essential to modern GPS satellite navigation.", "D",
                  "in 1955—the mid-twentieth century—... built the first caesium atomic clock ... underpins GPS satellites", "pt-mf-p2-s4",
                  [("modern GPS satellite navigation", "underpins GPS satellites", "làm nền tảng cho vệ tinh GPS")],
                  "Giữa thế kỷ 20 (1955) ra đời đồng hồ nguyên tử caesium làm nền tảng cho GPS → chọn D."),
                q("pt-mf-q9", 9, "matching-features", "Public tower clocks sounded bells for townspeople despite losing up to a quarter-hour per day.", "B",
                  "fourteenth-century Europe ... ringing bells across market towns even though they ... drifted by fifteen minutes daily.", "pt-mf-p2-s2",
                  [("a quarter-hour per day", "fifteen minutes daily", "15 phút mỗi ngày")],
                  "Châu Âu thế kỷ 14 có đồng hồ tháp nhà thờ gióng chuông nhưng sai số 15 phút (quarter-hour) mỗi ngày → chọn B."),
                q("pt-mf-q10", 10, "matching-features", "Produced gear-driven public timepieces that lacked minute hands.", "B",
                  "fourteenth-century Europe, towering mechanical cathedral clocks ... even though they had no minute hands", "pt-mf-p2-s2",
                  [("lacked minute hands", "had no minute hands", "chưa có kim phút")],
                  "Đồng hồ cơ khí tháp nhà thờ châu Âu thế kỷ 14 chưa có kim phút → chọn B (dùng lại chữ B!).")
            ]
        }
    ]
}

# ==================== 6. SUMMARY / SENTENCE / NOTE COMPLETION (3 passages, 12 Qs) ====================
READING_COMPLETION = {
    "id": "reading-completion",
    "skill": "reading",
    "order": 6,
    "title": "Summary / Sentence / Note Completion (Điền từ giới hạn)",
    "shortTitle": "Summary & Note Completion",
    "badge": "Reading • Dạng 6/7",
    "subtitle": "Xác định đúng từ loại cần điền, giữ đúng chính tả & tuân thủ NO MORE THAN TWO WORDS",
    "file": "reading-completion.json",
    "strategy": {
        "summary5s": "Đọc kỹ GIỚI HẠN SỐ TỪ trước tiên, dự đoán TỪ LOẠI (danh từ số ít/nhiều, tính từ, con số) của ô trống rồi chép NGUYÊN VĂN từ trong đoạn đọc (không thừa từ đã in sẵn quanh ô trống).",
        "inOrder": True,
        "orderNoteVi": "Sentence & Note Completion luôn theo đúng thứ tự; Summary Completion thường gói gọn trong 1–2 đoạn liên tiếp của bài đọc.",
        "steps": [
            {"title": "Bước 1 — Khoanh giới hạn từ (Word Limit) & đoán từ loại", "detailVi": "Nhìn ngay 'ONE WORD ONLY' hoặc 'NO MORE THAN TWO WORDS AND/OR A NUMBER'. Dựa vào mạo từ 'a/an/the' hoặc giới từ để chốt danh từ/động từ/số."},
            {"title": "Bước 2 — Định vị câu chứa đáp án qua từ khóa bất biến", "detailVi": "Tìm năm, tên riêng, thuật ngữ chuyên ngành ở quanh ô trống trong bản tóm tắt rồi đối chiếu sang câu tương ứng trong bài."},
            {"title": "Bước 3 — Kiểm tra chính tả, số ít/nhiều và trùng lặp từ", "detailVi": "Đảm bảo không gõ lặp lại từ đã có ngay trước/sau ô trống (ví dụ đề có sẵn 'in ___' hoặc '___ percent')."}
        ],
        "classicTraps": [
            {"title": "Vượt quá giới hạn số từ (Word Limit Violation)", "detailVi": "Đề yêu cầu ONE WORD ONLY nhưng thí sinh điền 'two words' → mất trắng điểm dù đúng nghĩa."},
            {"title": "Quên đuôi số nhiều '-s' hoặc sai chính tả", "detailVi": "Kiểm tra động từ chia số nhiều/ít quanh ô trống để không bỏ sót '-s'."},
            {"title": "Gõ lặp lại từ đã in sẵn trong câu hỏi", "detailVi": "Ví dụ câu hỏi ghi 'a sharp decline in ___ levels' mà thí sinh gõ 'oxygen levels' → thừa chữ 'levels'!"}
        ],
        "keySignals": ["ONE WORD ONLY", "NO MORE THAN TWO WORDS AND/OR A NUMBER", "a/an + N số ít", "between ___ and ___"]
    },
    "passages": [
        {
            "id": "pt-comp-p1",
            "title": "Passage 1: Biochar and Tropical Soil Restoration",
            "topic": "Agronomy",
            "instruction": "Complete the summary below. Write ONE WORD ONLY from Passage 1 for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "paragraphs": [
                para("pt-comp-p1-a", "A", [
                    ("pt-comp-p1-s1", "More than two thousand years ago, indigenous farmers in the Amazon basin created remarkably fertile dark earth—known locally as terra preta—by smoldering crop residues in low-oxygen pits.", "Hơn hai nghìn năm trước, nông dân bản địa lưu vực Amazon đã tạo ra loại đất đen màu mỡ đáng kinh ngạc—gọi là terra preta—bằng cách đốt âm ỉ phụ phẩm cây trồng trong các hố ít oxy."),
                    ("pt-comp-p1-s2", "Modern soil scientists replicate this material as 'biochar,' a porous form of charcoal produced through a heating process called pyrolysis.", "Các nhà khoa học đất hiện đại tái tạo vật liệu này thành 'than sinh học' (biochar), một dạng than xốp tạo ra qua quy trình gia nhiệt gọi là nhiệt phân (pyrolysis).")
                ]),
                para("pt-comp-p1-b", "B", [
                    ("pt-comp-p1-s3", "Under a microscope, biochar resembles a sponge packed with microscopic cavities that retain rainwater and shelter beneficial soil microbes.", "Dưới kính hiển vi, than sinh học giống một miếng bọt biển chứa đầy khoang siêu nhỏ giúp giữ nước mưa và tạo nơi trú cho vi sinh vật đất có lợi."),
                    ("pt-comp-p1-s4", "Because biochar resists decomposition for centuries, mixing it into degraded fields simultaneously boosts harvest yields and stores carbon underground.", "Vì than sinh học chống phân hủy suốt nhiều thế kỷ, trộn nó vào đồng ruộng bạc màu vừa giúp tăng năng suất thu hoạch vừa lưu giữ carbon dưới lòng đất.")
                ])
            ],
            "questions": [
                q("pt-comp-q1", 1, "fill-blank", "Indigenous Amazonian farmers made fertile dark soil by burning agricultural waste in pits with very little _______.", "oxygen",
                  "by smoldering crop residues in low-oxygen pits.", "pt-comp-p1-s1",
                  [("agricultural waste", "crop residues", "phụ phẩm nông nghiệp"), ("very little ___", "low-oxygen", "ít oxy")],
                  "Cụm 'low-oxygen pits' được diễn đạt lại thành 'pits with very little oxygen' → điền 'oxygen'.",
                  "Chú ý 'ONE WORD ONLY': không điền 'low oxygen'.", accepted=["oxygen"], word_limit="ONE WORD ONLY"),
                q("pt-comp-q2", 2, "fill-blank", "Scientists today produce biochar using a specialized heating technique known as _______.", "pyrolysis",
                  "produced through a heating process called pyrolysis.", "pt-comp-p1-s2",
                  [("heating technique known as", "heating process called", "quy trình gia nhiệt gọi là")],
                  "Đoạn A nêu trực tiếp tên kỹ thuật 'called pyrolysis' → điền 'pyrolysis'.", accepted=["pyrolysis"], word_limit="ONE WORD ONLY"),
                q("pt-comp-q3", 3, "fill-blank", "Tiny pores inside biochar hold moisture and provide habitats for helpful soil _______.", "microbes",
                  "microscopic cavities that retain rainwater and shelter beneficial soil microbes.", "pt-comp-p1-s3",
                  [("helpful", "beneficial", "có lợi"), ("provide habitats for", "shelter", "tạo nơi trú cho")],
                  "Đoạn B ghi 'shelter beneficial soil microbes' → giữ nguyên số nhiều 'microbes'.",
                  "Đừng quên đuôi số nhiều '-s' của 'microbes'!", accepted=["microbes"], word_limit="ONE WORD ONLY"),
                q("pt-comp-q4", 4, "fill-blank", "Because biochar breaks down extremely slowly, adding it to poor farmland locks _______ beneath the surface for hundreds of years.", "carbon",
                  "mixing it into degraded fields simultaneously boosts harvest yields and stores carbon underground.", "pt-comp-p1-s4",
                  [("poor farmland", "degraded fields", "đất bạc màu"), ("locks ___ beneath the surface", "stores carbon underground", "lưu giữ carbon dưới lòng đất")],
                  "Đoạn B: 'stores carbon underground' → điền 'carbon'.", accepted=["carbon"], word_limit="ONE WORD ONLY")
            ]
        },
        {
            "id": "pt-comp-p2",
            "title": "Passage 2: How Honeybees Cool Their Hives",
            "topic": "Zoology",
            "instruction": "Complete the notes below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.",
            "wordLimit": "NO MORE THAN TWO WORDS AND/OR A NUMBER",
            "paragraphs": [
                para("pt-comp-p2-a", "A", [
                    ("pt-comp-p2-s1", "To keep developing larvae alive during blistering summer heatwaves, honeybee colonies maintain their central brood comb within a strict temperature window around 35 degrees Celsius.", "Để giữ ấu trùng sống sót trong các đợt nắng nóng mùa hè gay gắt, đàn ong mật duy trì tầng ấu trùng trung tâm trong khung nhiệt độ nghiêm ngặt quanh 35°C."),
                    ("pt-comp-p2-s2", "When hive thermometers climb higher, dozens of worker bees line up along the entrance and beat their wings in unison, creating a steady directional draft that draws hot air outward.", "Khi nhiệt độ tổ tăng cao hơn, hàng chục ong thợ xếp hàng dọc lối vào và vỗ cánh đồng loạt, tạo luồng khí định hướng ổn định hút khí nóng ra ngoài.")
                ]),
                para("pt-comp-p2-b", "B", [
                    ("pt-comp-p2-s3", "During extreme heat, foraging bees shift away from collecting nectar and instead gather fresh water droplets, spreading them across wax cells for evaporative cooling.", "Trong nắng nóng cực đoan, ong kiếm ăn ngừng thu mật hoa mà đi lấy các giọt nước mát, trải lên các ô sáp để làm mát bằng bay hơi."),
                    ("pt-comp-p2-s4", "Architectural researchers studying termite mounds and bee colonies have applied these passive ventilation strategies to office towers in Harare and Melbourne, trimming summer cooling energy by up to 40 percent.", "Các nhà nghiên cứu kiến trúc tìm hiểu ụ mối và tổ ong đã áp dụng các chiến lược thông gió thụ động này cho cao ốc văn phòng ở Harare và Melbourne, giảm năng lượng làm mát mùa hè tới 40%.")
                ])
            ],
            "questions": [
                q("pt-comp-q5", 5, "fill-blank", "Honeybees keep the central brood area close to _______ degrees Celsius so larvae can survive.", "35",
                  "maintain their central brood comb within a strict temperature window around 35 degrees Celsius.", "pt-comp-p2-s1",
                  [("close to", "around", "quanh mức")],
                  "Đoạn A ghi 'around 35 degrees Celsius' → điền '35'.", accepted=["35", "thirty-five", "thirty five"], word_limit="NO MORE THAN TWO WORDS AND/OR A NUMBER"),
                q("pt-comp-q6", 6, "fill-blank", "Worker bees positioned at the _______ flap their wings together to pull warm air out of the hive.", "entrance",
                  "worker bees line up along the entrance and beat their wings in unison", "pt-comp-p2-s2",
                  [("positioned at", "line up along", "xếp hàng dọc"), ("flap their wings together", "beat their wings in unison", "vỗ cánh đồng loạt")],
                  "Đoạn A: 'line up along the entrance' → điền 'entrance'.", accepted=["entrance", "hive entrance"], word_limit="NO MORE THAN TWO WORDS AND/OR A NUMBER"),
                q("pt-comp-q7", 7, "fill-blank", "In extreme heat, foragers switch from gathering _______ to fetching water for evaporative cooling.", "nectar",
                  "foraging bees shift away from collecting nectar and instead gather fresh water droplets", "pt-comp-p2-s3",
                  [("switch from gathering", "shift away from collecting", "chuyển từ việc thu thập")],
                  "Đoạn B: 'shift away from collecting nectar' → điền 'nectar'.", accepted=["nectar"], word_limit="NO MORE THAN TWO WORDS AND/OR A NUMBER"),
                q("pt-comp-q8", 8, "fill-blank", "Office buildings modeled on insect _______ have lowered summer cooling energy consumption by up to 40 percent.", "passive ventilation",
                  "applied these passive ventilation strategies to office towers ... trimming summer cooling energy by up to 40 percent.", "pt-comp-p2-s4",
                  [("lowered energy consumption", "trimming cooling energy", "cắt giảm năng lượng làm mát")],
                  "Đoạn B: 'applied these passive ventilation strategies' → chấp nhận 'passive ventilation' hoặc 'ventilation'.", accepted=["passive ventilation", "ventilation"], word_limit="NO MORE THAN TWO WORDS AND/OR A NUMBER")
            ]
        },
        {
            "id": "pt-comp-p3",
            "title": "Passage 3: Why Paper Receipts Are Going Digital",
            "topic": "Retail & Environment",
            "instruction": "Complete the sentences below. Write ONE WORD ONLY from Passage 3 for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "paragraphs": [
                para("pt-comp-p3-a", "A", [
                    ("pt-comp-p3-s1", "Most supermarket checkout receipts are printed on thermal paper coated with chemical developers that turn black when exposed to heat rather than conventional ink.", "Hầu hết hóa đơn thanh toán siêu thị in trên giấy nhiệt phủ chất hiện màu hóa học chuyển đen khi gặp nhiệt thay vì mực in thông thường."),
                    ("pt-comp-p3-s2", "Because these coatings contaminate recycled pulp, environmental agencies advise consumers to dispose of thermal slips in general landfill bins instead of paper recycling.", "Vì lớp phủ này làm bẩn bột giấy tái chế, các cơ quan môi trường khuyên người tiêu dùng bỏ giấy nhiệt vào thùng rác thường thay vì thùng tái chế giấy.")
                ]),
                para("pt-comp-p3-b", "B", [
                    ("pt-comp-p3-s3", "In 2023, France became the first European country to outlaw automatic printing of paper receipts for small purchases, asking cashiers to issue them only upon customer request.", "Năm 2023, Pháp trở thành nước châu Âu đầu tiên cấm tự động in hóa đơn giấy cho giao dịch nhỏ, yêu cầu thu ngân chỉ in khi khách hàng đề nghị."),
                    ("pt-comp-p3-s4", "Retailers adopting e-mail or QR-code receipts report substantial savings on paper rolls while gaining faster warranty tracking for electronics buyers.", "Các nhà bán lẻ áp dụng hóa đơn qua email hoặc mã QR báo cáo tiết kiệm đáng kể chi phí cuộn giấy đồng thời theo dõi bảo hành nhanh hơn cho người mua đồ điện tử.")
                ])
            ],
            "questions": [
                q("pt-comp-q9", 9, "fill-blank", "Thermal receipt paper uses heat-sensitive chemical coatings instead of traditional _______.", "ink",
                  "turn black when exposed to heat rather than conventional ink.", "pt-comp-p3-s1",
                  [("traditional", "conventional", "thông thường"), ("instead of", "rather than", "thay vì")],
                  "Đoạn A: 'rather than conventional ink' → điền 'ink'.", accepted=["ink"], word_limit="ONE WORD ONLY"),
                q("pt-comp-q10", 10, "fill-blank", "Chemical coatings on thermal receipts can spoil recycled _______, preventing them from being recycled normally.", "pulp",
                  "Because these coatings contaminate recycled pulp", "pt-comp-p3-s2",
                  [("spoil", "contaminate", "làm nhiễm bẩn/hỏng")],
                  "Đoạn A: 'contaminate recycled pulp' → điền 'pulp'.", accepted=["pulp"], word_limit="ONE WORD ONLY"),
                q("pt-comp-q11", 11, "fill-blank", "Since 2023, French stores only print paper receipts for minor purchases when a shopper makes a _______.", "request",
                  "asking cashiers to issue them only upon customer request.", "pt-comp-p3-s3",
                  [("minor purchases", "small purchases", "giao dịch nhỏ"), ("shopper", "customer", "khách hàng")],
                  "Đoạn B: 'only upon customer request' → điền 'request'.", accepted=["request"], word_limit="ONE WORD ONLY"),
                q("pt-comp-q12", 12, "fill-blank", "Digital receipts also streamline _______ tracking for customers purchasing electronic goods.", "warranty",
                  "gaining faster warranty tracking for electronics buyers.", "pt-comp-p3-s4",
                  [("streamline", "gaining faster", "nhanh gọn hơn"), ("electronic goods", "electronics", "đồ điện tử")],
                  "Đoạn B: 'faster warranty tracking for electronics buyers' → điền 'warranty'.", accepted=["warranty"], word_limit="ONE WORD ONLY")
            ]
        }
    ]
}

# ==================== 7. MULTIPLE CHOICE & MATCHING SENTENCE ENDINGS (2 passages, 10 Qs) ====================
READING_MCQ_ENDINGS = {
    "id": "reading-mcq-endings",
    "skill": "reading",
    "order": 7,
    "title": "Multiple Choice & Matching Sentence Endings",
    "shortTitle": "MCQ & Sentence Endings",
    "badge": "Reading • Dạng 7/7",
    "subtitle": "Kỹ thuật loại trừ 3 phương án nhiễu (quá hẹp / quá rộng / ngược nghĩa) và nối vế câu học thuật",
    "file": "reading-mcq-endings.json",
    "strategy": {
        "summary5s": "Đừng đọc 4 đáp án trước khi hiểu ý câu gốc trong bài — hãy tự trả lời bằng lời của mình từ đoạn văn trước, rồi mới loại trừ 3 phương án nhiễu (đảo ngược, suy diễn quá đà, hay ghép sai đối tượng).",
        "inOrder": True,
        "orderNoteVi": "Cả Multiple Choice và Matching Sentence Endings đều đi THEO ĐÚNG THỨ TỰ bài đọc.",
        "steps": [
            {"title": "Bước 1 — Chỉ đọc thân câu hỏi (Stem), khoanh vùng đoạn đọc", "detailVi": "Tránh đọc 4 đáp án quá sớm kẻo bị nhiễu trí nhớ bởi thông tin sai; định vị chính xác câu trả lời trong đoạn văn."},
            {"title": "Bước 2 — Kiểm tra ngữ pháp + nghĩa với Matching Sentence Endings", "detailVi": "Ghép thử đầu câu với từng vế cuối: loại ngay các vế sai ngữ pháp hoặc sai chủ ngữ, rồi đối chiếu nghĩa với đoạn văn."},
            {"title": "Bước 3 — Loại trừ 3 loại bẫy kinh điển của MCQ", "detailVi": "(1) Đúng 1 nửa nhưng sai vế sau; (2) Quá cực đoan (always/only); (3) Có xuất hiện từ giống bài nhưng ghép sai nguyên nhân–kết quả."}
        ],
        "classicTraps": [
            {"title": "Bẫy 'Đúng một nửa' (Half-True Distractor)", "detailVi": "Vế đầu đáp án khớp 100% bài đọc nhưng vế sau chèn thêm chi tiết không hề có trong bài."},
            {"title": "Bẫy đảo ngược nguyên nhân–kết quả", "detailVi": "Bài nói A gây ra B, nhưng đáp án nhiễu viết B gây ra A."},
            {"title": "Bẫy chỉ khớp ngữ pháp ở Sentence Endings", "detailVi": "Hai vế cuối đều trôi chảy ngữ pháp nhưng chỉ 1 vế phản ánh đúng ý đoạn văn."}
        ],
        "keySignals": ["What does the writer suggest about...", "Why did...", "Main purpose of paragraph...", "Complete each sentence with the correct ending A–G"]
    },
    "passages": [
        {
            "id": "pt-me-p1",
            "title": "Passage 1: The Revival of Night Trains Across Europe (Multiple Choice)",
            "topic": "Transport & Policy",
            "instruction": "Choose the correct letter, A, B, C, or D for Questions 1–5.",
            "paragraphs": [
                para("pt-me-p1-a", "A", [
                    ("pt-me-p1-s1", "After budget airlines pushed overnight sleeper trains to the brink of extinction during the 2000s, Austria's state operator ÖBB defied industry skepticism in 2016 by buying discarded sleeper carriages from Germany and launching its Nightjet network.", "Sau khi các hãng hàng không giá rẻ đẩy tàu ngủ đêm tới bờ vực biến mất trong thập niên 2000, hãng đường sắt nhà nước Áo ÖBB đã đi ngược hoài nghi của ngành vào năm 2016 bằng cách mua lại các toa tàu ngủ bị Đức loại bỏ và ra mắt mạng lưới Nightjet."),
                    ("pt-me-p1-s2", "Rather than competing solely on rock-bottom ticket prices, ÖBB targeted business travelers and climate-conscious families with private lockable cabins, USB power, and city-center morning arrivals that save a hotel night.", "Thay vì chỉ cạnh tranh bằng giá vé rẻ mạt, ÖBB nhắm tới khách công tác và gia đình quan tâm khí hậu với khoang riêng có khóa, cổng sạc USB và giờ đến trung tâm thành phố vào sáng sớm giúp tiết kiệm một đêm khách sạn.")
                ]),
                para("pt-me-p1-b", "B", [
                    ("pt-me-p1-s3", "Still, expanding cross-border night trains faces steep structural hurdles: European railways operate on four different electrical voltages and incompatible national signaling systems, forcing operators to purchase expensive multi-system locomotives.", "Tuy nhiên, mở rộng tàu đêm xuyên biên giới gặp rào cản kết cấu lớn: đường sắt châu Âu vận hành trên bốn mức điện áp khác nhau và các hệ thống tín hiệu quốc gia không tương thích, buộc nhà khai thác mua đầu máy đa hệ thống đắt đỏ."),
                    ("pt-me-p1-s4", "In addition, track-access charges paid by rail operators remain far higher than the untaxed aviation kerosene enjoyed by short-haul flights.", "Ngoài ra, phí sử dụng đường ray mà hãng tàu phải trả vẫn cao hơn nhiều so với nhiên liệu hàng không miễn thuế mà các chuyến bay chặng ngắn được hưởng."),
                    ("pt-me-p1-s5", "Transport economists therefore argue that without harmonized EU signaling and fairer aviation fuel taxes, night trains will stay a niche premium option rather than replacing short-haul flying at scale.", "Do đó các nhà kinh tế giao thông lập luận rằng nếu không có tín hiệu EU đồng bộ và thuế nhiên liệu hàng không công bằng hơn, tàu đêm sẽ chỉ là lựa chọn cao cấp ngách chứ không thay thế bay chặng ngắn ở quy mô lớn.")
                ])
            ],
            "questions": [
                q("pt-me-q1", 1, "mcq-single", "How did Austria's ÖBB launch its Nightjet network in 2016?", "B",
                  "by buying discarded sleeper carriages from Germany and launching its Nightjet network.", "pt-me-p1-s1",
                  [("discarded sleeper carriages", "secondhand carriages retired by Germany", "toa tàu ngủ cũ Đức loại bỏ")],
                  "Đoạn A nói rõ ÖBB mua lại các toa tàu ngủ cũ bị Đức thải loại ('discarded sleeper carriages') để khởi chạy Nightjet → B.",
                  options=[("A", "By building ultra-fast magnetic levitation tracks across Austria"), ("B", "By purchasing retired sleeper carriages from Germany"), ("C", "By merging with several European budget airlines"), ("D", "By eliminating daytime commuter trains to free up tracks")]),
                q("pt-me-q2", 2, "mcq-single", "What strategy helped Nightjet attract business travelers and families?", "C",
                  "private lockable cabins, USB power, and city-center morning arrivals that save a hotel night.", "pt-me-p1-s2",
                  [("save a hotel night", "convenience and privacy rather than lowest fares alone", "tiện nghi, riêng tư và tiết kiệm đêm khách sạn")],
                  "ÖBB không chỉ đua giá rẻ mà nhấn mạnh khoang riêng có khóa, sạc USB và đến trung tâm buổi sáng giúp tiết kiệm 1 đêm khách sạn → C.",
                  options=[("A", "Offering tickets cheaper than every budget airline"), ("B", "Providing complimentary luxury five-course dinners"), ("C", "Offering private cabins and convenient morning city-center arrivals"), ("D", "Running nonstop routes exclusively between Austria and Italy")]),
                q("pt-me-q3", 3, "mcq-single", "Why must cross-border rail operators buy costly multi-system locomotives?", "A",
                  "European railways operate on four different electrical voltages and incompatible national signaling systems", "pt-me-p1-s3",
                  [("incompatible technical standards", "four different voltages and incompatible signaling systems", "điện áp và hệ thống tín hiệu không tương thích giữa các nước")],
                  "Vì đường sắt châu Âu dùng 4 mức điện áp và hệ tín hiệu quốc gia không tương thích nên bắt buộc phải mua đầu máy đa hệ thống đắt tiền → A.",
                  options=[("A", "Because national rail networks use differing voltages and signaling standards"), ("B", "Because mountain tunnels prohibit standard electric engines"), ("C", "Because passengers demand faster speeds than 300 km/h"), ("D", "Because older carriages cannot connect to USB power outlets")]),
                q("pt-me-q4", 4, "mcq-single", "What financial disadvantage do rail operators face compared with short-haul airlines?", "D",
                  "track-access charges paid by rail operators remain far higher than the untaxed aviation kerosene enjoyed by short-haul flights.", "pt-me-p1-s4",
                  [("untaxed aviation kerosene", "airlines benefit from tax-free jet fuel while rail pays heavy track fees", "nhiên liệu bay miễn thuế vs phí đường ray cao")],
                  "Đoạn B nêu rõ hãng tàu chịu phí đường ray cao trong khi máy bay chặng ngắn dùng dầu hỏa hàng không miễn thuế → D.",
                  options=[("A", "Railways pay higher airport landing fees"), ("B", "Rail operators are banned from advertising online"), ("C", "Train crews receive double the salary of airline pilots"), ("D", "Railways face steep track fees while aviation fuel remains untaxed")]),
                q("pt-me-q5", 5, "mcq-single", "What do transport economists predict if current EU rail and aviation policies remain unchanged?", "B",
                  "night trains will stay a niche premium option rather than replacing short-haul flying at scale.", "pt-me-p1-s5",
                  [("stay a niche premium option", "remain a limited specialty service", "chỉ là lựa chọn cao cấp ngách")],
                  "Câu cuối kết luận nếu không đồng bộ tín hiệu và đánh thuế nhiên liệu bay công bằng, tàu đêm sẽ chỉ là phân khúc ngách cao cấp → B.",
                  options=[("A", "Budget airlines will go bankrupt within five years"), ("B", "Night trains will remain a limited niche service rather than replacing short flights"), ("C", "ÖBB will sell all of its sleeper carriages back to Germany"), ("D", "All European cities will close their central train stations")])
            ]
        },
        {
            "id": "pt-me-p2",
            "title": "Passage 2: How Behavioral Nudges Cut Food Waste (Matching Sentence Endings)",
            "topic": "Behavioral Economics",
            "instruction": "Complete each sentence (6–10) with the correct ending, A–G below. Two endings will NOT be used.",
            "sharedOptions": [
                {"key": "A", "label": "A. reduced leftover plate waste by roughly one-fifth without lowering diner satisfaction."},
                {"key": "B", "label": "B. led many households to throw away safe items prematurely out of caution."},
                {"key": "C", "label": "C. prompted supermarkets to remove date labels on uncut fresh produce."},
                {"key": "D", "label": "D. increased total kitchen labor costs by over forty percent."},
                {"key": "E", "label": "E. helped cafeteria staff adjust batch cooking volumes for low-demand dishes."},
                {"key": "F", "label": "F. proved far more effective than handing out printed environmental leaflets."},
                {"key": "G", "label": "G. forced university dining halls to ban all buffet-style meals permanently."}
            ],
            "paragraphs": [
                para("pt-me-p2-a", "A", [
                    ("pt-me-p2-s1", "Roughly one-third of all food produced globally is never eaten, and in high-income countries a major share is discarded at the retail and consumer stages.", "Khoảng một phần ba tổng lượng thực phẩm sản xuất toàn cầu không bao giờ được ăn, và ở các nước thu nhập cao phần lớn bị vứt bỏ ở khâu bán lẻ và tiêu dùng."),
                    ("pt-me-p2-s2", "In university dining halls across Scandinavia, simply shrinking buffet plate diameters by three centimeters and removing carrying trays cut untouched plate waste by about 20 percent while leaving guest satisfaction scores unchanged.", "Tại các nhà ăn đại học khắp vùng Scandinavia, chỉ cần thu nhỏ đường kính đĩa buffet đi 3 cm và bỏ khay bưng đã giảm khoảng 20% thức ăn thừa mà điểm hài lòng của thực khách không đổi.")
                ]),
                para("pt-me-p2-b", "B", [
                    ("pt-me-p2-s3", "Psychologists found that subtle choice-architecture tweaks like smaller plates consistently outperformed educational posters and printed flyers reminding students to protect the planet.", "Các nhà tâm lý học nhận thấy những tinh chỉnh kiến trúc lựa chọn tinh tế như đĩa nhỏ luôn hiệu quả vượt trội so với áp phích giáo dục và tờ rơi in sẵn nhắc sinh viên bảo vệ hành tinh."),
                    ("pt-me-p2-s4", "Meanwhile, confusing 'best before' quality dates—frequently mistaken for strict safety deadlines—caused millions of families to discard perfectly edible yogurt and dry pasta.", "Trong khi đó, nhãn ngày chất lượng 'tốt nhất trước khi' gây nhầm lẫn—thường bị hiểu nhầm thành hạn an toàn nghiêm ngặt—khiến hàng triệu gia đình vứt bỏ sữa chua và mì khô hoàn toàn ăn được.")
                ]),
                para("pt-me-p2-c", "C", [
                    ("pt-me-p2-s5", "In response, several major UK grocery chains dropped 'best before' stamps from uncut fruits and vegetables, encouraging shoppers to rely on sight and smell instead.", "Trước thực tế đó, nhiều chuỗi siêu thị lớn ở Anh đã bỏ đóng dấu 'best before' khỏi trái cây và rau củ nguyên quả, khuyến khích người mua dùng mắt nhìn và mùi hương thay thế."),
                    ("pt-me-p2-s6", "Behind the scenes, commercial kitchens are also deploying smart AI scales above trash bins that photograph discarded food, giving chefs daily feedback to scale back overproduced side dishes.", "Ở hậu trường, các bếp thương mại cũng triển khai cân AI thông minh phía trên thùng rác chụp ảnh thức ăn thừa, cung cấp phản hồi hằng ngày giúp đầu bếp giảm lượng nấu các món phụ hay bị dư.")
                ])
            ],
            "questions": [
                q("pt-me-q6", 6, "matching-endings", "Replacing large buffet plates and removing trays in Scandinavian universities", "A",
                  "shrinking buffet plate diameters by three centimeters and removing carrying trays cut untouched plate waste by about 20 percent while leaving guest satisfaction scores unchanged.", "pt-me-p2-s2",
                  [("roughly one-fifth", "about 20 percent", "khoảng 20% (1/5)"), ("without lowering diner satisfaction", "leaving guest satisfaction scores unchanged", "không làm giảm sự hài lòng")],
                  "Đoạn A: thu nhỏ đĩa 3cm & bỏ khay giảm 20% (~1/5) thức ăn thừa mà vẫn giữ nguyên điểm hài lòng → nối với A."),
                q("pt-me-q7", 7, "matching-endings", "Small physical design changes inside cafeterias", "F",
                  "subtle choice-architecture tweaks like smaller plates consistently outperformed educational posters and printed flyers", "pt-me-p2-s3",
                  [("proved far more effective than printed leaflets", "consistently outperformed educational posters and printed flyers", "hiệu quả vượt trội so với áp phích & tờ rơi")],
                  "Đoạn B: tinh chỉnh thiết kế nhỏ vượt trội hơn hẳn việc phát tờ rơi/áp phích tuyên truyền → nối với F."),
                q("pt-me-q8", 8, "matching-endings", "Widespread misunderstanding of 'best before' food labels", "B",
                  "confusing 'best before' quality dates—frequently mistaken for strict safety deadlines—caused millions of families to discard perfectly edible yogurt", "pt-me-p2-s4",
                  [("throw away safe items prematurely", "discard perfectly edible yogurt and dry pasta", "vứt bỏ thực phẩm vẫn ăn ngon lành quá sớm")],
                  "Đoạn B: hiểu nhầm nhãn 'best before' khiến nhiều hộ gia đình vứt bỏ thực phẩm an toàn quá sớm → nối với B."),
                q("pt-me-q9", 9, "matching-endings", "Consumer confusion over unnecessary freshness stamps", "C",
                  "several major UK grocery chains dropped 'best before' stamps from uncut fruits and vegetables", "pt-me-p2-s5",
                  [("remove date labels on uncut fresh produce", "dropped 'best before' stamps from uncut fruits and vegetables", "bỏ nhãn ngày trên rau quả tươi nguyên quả")],
                  "Đoạn C: nhiều chuỗi siêu thị Anh đã bỏ dấu 'best before' trên rau củ quả nguyên trái → nối với C."),
                q("pt-me-q10", 10, "matching-endings", "Installing camera-equipped smart scales over kitchen waste bins", "E",
                  "smart AI scales above trash bins ... giving chefs daily feedback to scale back overproduced side dishes.", "pt-me-p2-s6",
                  [("adjust batch cooking volumes for low-demand dishes", "scale back overproduced side dishes", "giảm lượng nấu các món phụ bị thừa nhiều")],
                  "Đoạn C: cân AI chụp ảnh thức ăn thừa giúp đầu bếp điều chỉnh giảm lượng nấu món hay dư → nối với E.")
            ]
        }
    ]
}

ALL_READING_TOPICS = [
    READING_TFNG,
    READING_YNNG,
    READING_HEADINGS,
    READING_MATCH_INFO,
    READING_FEATURES,
    READING_COMPLETION,
    READING_MCQ_ENDINGS,
]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    total_q = 0
    for topic in ALL_READING_TOPICS:
        p_cnt = len(topic["passages"])
        q_cnt = sum(len(p["questions"]) for p in topic["passages"])
        topic["drillCount"] = p_cnt
        topic["questionCount"] = q_cnt
        total_q += q_cnt
        out_path = OUT_DIR / topic["file"]
        out_path.write_text(json.dumps(topic, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {topic['file']}: {p_cnt} passages, {q_cnt} questions")
    print(f"TOTAL IELTS Reading Practice: {len(ALL_READING_TOPICS)} topics, {total_q} questions")


if __name__ == "__main__":
    main()
