# -*- coding: utf-8 -*-
"""Generate starter IELTS catalog + full-featured Computer-Delivered Reading (2 tests)
and Listening (2 tests) JSON files under public/data/ielts/.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IELTS_DIR = ROOT / "public" / "data" / "ielts"
READ_DIR = IELTS_DIR / "reading"
LIST_DIR = IELTS_DIR / "listening"


def write_json(path: Path, data: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


# ==================== READING TEST 1: CAMBRIDGE 19 TEST 1 ====================
CAM19_READING = {
    "id": "cam-19-test-1-reading",
    "title": "Cambridge IELTS 19 — Test 1 (Academic Reading)",
    "series": "Cambridge",
    "bookLabel": "Cambridge 19",
    "year": 2024,
    "moduleType": "Academic",
    "difficulty": "Band 6.5–7.5",
    "totalQuestions": 18,
    "durationMinutes": 60,
    "description": "Đề mẫu chuẩn Computer-Delivered IELTS Academic gồm 3 Passage với đủ 7 dạng bài cốt lõi: TFNG, Fill-in-the-blank, Matching Headings, Matching Features, YNNG, MCQ Single & MCQ Multi (Choose TWO).",
    "passages": [
        {
            "id": "c19-r1-p1",
            "passageNumber": 1,
            "title": "The Evolution of Urban Vertical Farming",
            "subtitle": "How indoor controlled-environment agriculture is reshaping metropolitan food supply",
            "topic": "Agriculture & Urban Innovation",
            "paragraphs": [
                {
                    "id": "c19-r1-p1-a",
                    "label": "A",
                    "sentences": [
                        {
                            "id": "c19-r1-p1-s1",
                            "text": "Although the phrase 'vertical farming' only entered mainstream media in 1999 through Columbia University ecologist Dickson Despommier, the core idea of stacking crops indoors dates back to the Hanging Gardens of Babylon and early twentieth-century greenhouse experiments in Europe.",
                            "vi": "Mặc dù cụm từ 'nông nghiệp thẳng đứng' chỉ mới xuất hiện trên truyền thông đại chúng năm 1999 qua nhà sinh thái học Dickson Despommier ở Đại học Columbia, ý tưởng cốt lõi về xếp tầng cây trồng trong nhà đã bắt nguồn từ Vườn treo Babylon và các thử nghiệm nhà kính đầu thế kỷ 20 ở châu Âu."
                        },
                        {
                            "id": "c19-r1-p1-s2",
                            "text": "Modern vertical farms abandon soil entirely, relying instead on hydroponic trays or aeroponic misting towers where nutrient-rich water is recirculated in a closed loop.",
                            "vi": "Các trang trại thẳng đứng hiện đại loại bỏ hoàn toàn đất trồng, thay vào đó dựa vào khay thủy canh hoặc tháp phun sương khí canh nơi nước giàu dinh dưỡng được tuần hoàn khép kín."
                        }
                    ]
                },
                {
                    "id": "c19-r1-p1-b",
                    "label": "B",
                    "sentences": [
                        {
                            "id": "c19-r1-p1-s3",
                            "text": "Water conservation represents the sector's most compelling ecological achievement: commercial aeroponic towers consume up to 95 percent less freshwater than conventional open-field lettuce cultivation.",
                            "vi": "Tiết kiệm nước là thành tựu sinh thái thuyết phục nhất của ngành: các tháp khí canh thương mại tiêu thụ ít hơn tới 95% lượng nước ngọt so với trồng xà lách ngoài đồng truyền thống."
                        },
                        {
                            "id": "c19-r1-p1-s4",
                            "text": "Because crops grow inside sealed, climate-regulated warehouses located within city boundaries, synthetic pesticides are unnecessary and freight distances shrink from thousands of kilometers to a short electric-van delivery.",
                            "vi": "Vì cây trồng phát triển trong các nhà kho kín điều hòa khí hậu ngay trong ranh giới thành phố, thuốc trừ sâu tổng hợp trở nên không cần thiết và quãng đường vận tải thu ngắn từ hàng nghìn km xuống một chuyến xe tải điện ngắn."
                        }
                    ]
                },
                {
                    "id": "c19-r1-p1-c",
                    "label": "C",
                    "sentences": [
                        {
                            "id": "c19-r1-p1-s5",
                            "text": "Nevertheless, high electricity bills for full-spectrum LED arrays remain a formidable economic barrier, causing several heavily funded startups in North America and Europe to scale back operations after energy prices surged in 2022.",
                            "vi": "Tuy nhiên, hóa đơn điện cao ngất cho dàn đèn LED toàn phổ vẫn là rào cản kinh tế đáng gờm, khiến nhiều startup từng nhận vốn lớn ở Bắc Mỹ và châu Âu phải thu hẹp hoạt động sau khi giá năng lượng tăng vọt năm 2022."
                        },
                        {
                            "id": "c19-r1-p1-s6",
                            "text": "Agronomists also emphasize that vertical farms are currently profitable only for fast-maturing leafy greens and culinary herbs, whereas staple calorie crops such as wheat, rice, and maize still require sunlight and expansive farmland.",
                            "vi": "Các nhà nông học cũng nhấn mạnh rằng trang trại thẳng đứng hiện chỉ có lãi với rau ăn lá ngắn ngày và thảo mộc gia vị, trong khi cây lương thực chủ lực như lúa mì, lúa gạo và ngô vẫn đòi hỏi ánh nắng tự nhiên và đất canh tác rộng lớn."
                        }
                    ]
                }
            ]
        },
        {
            "id": "c19-r1-p2",
            "passageNumber": 2,
            "title": "Hidden Compasses: How Migratory Birds Sense Magnetism",
            "subtitle": "Decades of behavioral and quantum biology research reveal an intricate avian navigation system",
            "topic": "Biology & Animal Behavior",
            "paragraphs": [
                {
                    "id": "c19-r1-p2-a",
                    "label": "A",
                    "sentences": [
                        {
                            "id": "c19-r1-p2-s1",
                            "text": "Every autumn, juvenile European robins embark on solitary nocturnal flights spanning thousands of kilometers without any adult guidance, arriving reliably at wintering grounds around the Mediterranean.",
                            "vi": "Mỗi mùa thu, những chú chim cổ đỏ châu Âu non bắt đầu chuyến bay đêm đơn độc kéo dài hàng nghìn km mà không có chim trưởng thành dẫn đường, nhưng vẫn đến chính xác vùng trú đông quanh Địa Trung Hải."
                        },
                        {
                            "id": "c19-r1-p2-s2",
                            "text": "Early ornithologists assumed birds relied primarily on coastal landmarks and star patterns, yet experiments in planetariums demonstrated that robins still oriented correctly even under featureless overcast skies.",
                            "vi": "Các nhà điểu học thời đầu cho rằng chim chủ yếu dựa vào địa hình ven biển và vị trí các vì sao, nhưng thí nghiệm trong cung thiên văn cho thấy chim cổ đỏ vẫn định hướng chính xác ngay cả dưới bầu trời u ám không có mốc."
                        }
                    ]
                },
                {
                    "id": "c19-r1-p2-b",
                    "label": "B",
                    "sentences": [
                        {
                            "id": "c19-r1-p2-s3",
                            "text": "In the 1970s, Wolfgang and Roswitha Wiltschko discovered that migratory robins detect not the polarity of magnetic north and south, but the inclination angle at which magnetic field lines dip toward Earth's surface.",
                            "vi": "Vào thập niên 1970, Wolfgang và Roswitha Wiltschko phát hiện chim cổ đỏ di cư không nhận biết cực Bắc–Nam từ tính, mà cảm nhận góc nghiêng nơi các đường sức từ đâm xuống bề mặt Trái Đất."
                        },
                        {
                            "id": "c19-r1-p2-s4",
                            "text": "Crucially, their experiments revealed that this inclination compass functions only in the presence of short-wavelength blue or green light, shutting down completely under pure red illumination.",
                            "vi": "Quan trọng hơn, thí nghiệm của họ tiết lộ la bàn góc nghiêng này chỉ hoạt động khi có ánh sáng xanh lam hoặc xanh lục bước sóng ngắn, và ngừng hẳn dưới ánh sáng đỏ thuần túy."
                        }
                    ]
                },
                {
                    "id": "c19-r1-p2-c",
                    "label": "C",
                    "sentences": [
                        {
                            "id": "c19-r1-p2-s5",
                            "text": "To explain this light dependency, biophysicist Thorsten Ritz proposed in 2000 that a retinal protein called cryptochrome-4 triggers quantum-entangled radical pairs whenever photons strike the bird's eye, overlaying subtle light-and-dark magnetic patterns across its normal vision.",
                            "vi": "Để giải thích sự phụ thuộc ánh sáng này, nhà lý sinh học Thorsten Ritz năm 2000 đề xuất rằng một protein võng mạc tên cryptochrome-4 tạo ra các cặp gốc tự do vướng víu lượng tử khi photon chiếu vào mắt chim, phủ lên tầm nhìn bình thường những hoa văn sáng–tối của từ trường."
                        },
                        {
                            "id": "c19-r1-p2-s6",
                            "text": "More recently, Henrik Mouritsen's team at the University of Oldenburg found that weak urban radio-frequency noise from AM transmitters and consumer electronics can disorient caged robins, raising fresh concerns about light and electromagnetic pollution along major flyways.",
                            "vi": "Gần đây hơn, nhóm của Henrik Mouritsen tại Đại học Oldenburg phát hiện nhiễu sóng vô tuyến đô thị yếu từ trạm phát AM và thiết bị điện tử tiêu dùng có thể làm chim cổ đỏ trong lồng mất phương hướng, dấy lên lo ngại mới về ô nhiễm ánh sáng và điện từ dọc các tuyến đường bay lớn."
                        }
                    ]
                }
            ]
        },
        {
            "id": "c19-r1-p3",
            "passageNumber": 3,
            "title": "Algorithmic Advice and the Paradox of Human Trust",
            "subtitle": "Why people readily forgive human error yet abandon statistical models after a single mistake",
            "topic": "Psychology & Artificial Intelligence",
            "paragraphs": [
                {
                    "id": "c19-r1-p3-a",
                    "label": "A",
                    "sentences": [
                        {
                            "id": "c19-r1-p3-s1",
                            "text": "Across fields ranging from credit underwriting to clinical radiology, predictive algorithms consistently match or surpass experienced human specialists in overall accuracy.",
                            "vi": "Trên nhiều lĩnh vực từ thẩm định tín dụng đến chẩn đoán hình ảnh lâm sàng, các thuật toán dự đoán luôn ngang bằng hoặc vượt qua các chuyên gia giàu kinh nghiệm về độ chính xác tổng thể."
                        },
                        {
                            "id": "c19-r1-p3-s2",
                            "text": "Yet behavioral economist Berkeley Dietvorst coined the term 'algorithm aversion' to describe a striking psychological asymmetry: once users witness an automated system make even one visible error, they lose confidence far more sharply than when a human colleague errs in the same task.",
                            "vi": "Tuy nhiên, nhà kinh tế học hành vi Berkeley Dietvorst đặt ra thuật ngữ 'ác cảm thuật toán' để mô tả sự bất đối xứng tâm lý nổi bật: một khi người dùng thấy hệ thống tự động mắc dù chỉ một lỗi rõ rệt, họ mất niềm tin mạnh hơn rất nhiều so với khi đồng nghiệp con người mắc lỗi tương tự."
                        }
                    ]
                },
                {
                    "id": "c19-r1-p3-b",
                    "label": "B",
                    "sentences": [
                        {
                            "id": "c19-r1-p3-s3",
                            "text": "Researchers attribute this reaction partly to unrealistic expectations of machine perfection and partly to a perceived lack of personal agency when opaque software dictates an outcome.",
                            "vi": "Các nhà nghiên cứu cho rằng phản ứng này một phần do kỳ vọng phi thực tế về sự hoàn hảo của máy móc và một phần do cảm giác thiếu quyền tự chủ khi phần mềm hộp đen áp đặt kết quả."
                        },
                        {
                            "id": "c19-r1-p3-s4",
                            "text": "Strikingly, follow-up trials showed that allowing decision-makers to adjust an algorithm's forecast—even by a tiny margin—dramatically increased adoption rates while preserving nearly all of the model's statistical advantage.",
                            "vi": "Đáng chú ý, các thử nghiệm tiếp theo cho thấy việc cho phép người ra quyết định tinh chỉnh dự báo của thuật toán—dù chỉ một biên độ rất nhỏ—đã tăng mạnh tỷ lệ chấp nhận sử dụng trong khi vẫn giữ gần trọn lợi thế thống kê của mô hình."
                        }
                    ]
                },
                {
                    "id": "c19-r1-p3-c",
                    "label": "C",
                    "sentences": [
                        {
                            "id": "c19-r1-p3-s5",
                            "text": "Consequently, organizational scholars argue that hospitals and banks should stop designing automated tools as rigid replacements for practitioners and instead build transparent collaborative interfaces that explain key risk factors clearly.",
                            "vi": "Do đó, các học giả tổ chức lập luận rằng bệnh viện và ngân hàng nên ngừng thiết kế công cụ tự động như vật thay thế cứng nhắc cho chuyên viên mà thay vào đó xây dựng giao diện cộng tác minh bạch giải thích rõ các yếu tố rủi ro chính."
                        },
                        {
                            "id": "c19-r1-p3-s6",
                            "text": "Only when human judgment and statistical precision operate as complementary partners can institutions capture the real productivity gains promised by modern artificial intelligence.",
                            "vi": "Chỉ khi phán đoán của con người và độ chính xác thống kê vận hành như hai đối tác bổ trợ thì các tổ chức mới khai thác được mức tăng năng suất thực sự mà trí tuệ nhân tạo hiện đại hứa hẹn."
                        }
                    ]
                }
            ]
        }
    ],
    "questionGroups": [
        {
            "id": "c19-r1-g1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–3 • True / False / Not Given",
            "questionRange": "1–3",
            "type": "tfng",
            "instruction": "Do the following statements agree with the information given in Reading Passage 1? Choose TRUE, FALSE, or NOT GIVEN.",
            "questions": [
                {
                    "id": "c19-r1-q1",
                    "number": 1,
                    "prompt": "Dickson Despommier was the first person in history to attempt growing crops indoors on stacked levels.",
                    "correctAnswer": "FALSE",
                    "explanation": {
                        "ruleOrType": "True / False / Not Given (Bẫy 'first person in history')",
                        "answerReasonVi": "Đoạn A nói rõ Dickson Despommier chỉ giúp phổ biến thuật ngữ 'vertical farming' năm 1999, còn ý tưởng xếp tầng cây trồng trong nhà đã có từ Vườn treo Babylon và các thí nghiệm nhà kính đầu thế kỷ 20 ở châu Âu → TRÁI NGƯỢC hoàn toàn (FALSE).",
                        "evidenceQuote": "the core idea of stacking crops indoors dates back to the Hanging Gardens of Babylon and early twentieth-century greenhouse experiments in Europe.",
                        "evidenceId": "c19-r1-p1-s1",
                        "passageOrPartIndex": 0,
                        "distractorNoteVi": "Cẩn thận bẫy từ khóa: tên 'Dickson Despommier' và '1999' có xuất hiện nhưng ông không phải người đầu tiên trong lịch sử.",
                        "paraphraseTable": [
                            {"inPassage": "dates back to the Hanging Gardens of Babylon", "inQuestion": "first person in history", "meaningVi": "có từ thời Babylon cổ đại ≠ người đầu tiên"}
                        ]
                    }
                },
                {
                    "id": "c19-r1-q2",
                    "number": 2,
                    "prompt": "Urban vertical farms eliminate the need for synthetic chemical pesticides inside their growing facilities.",
                    "correctAnswer": "TRUE",
                    "explanation": {
                        "ruleOrType": "True / False / Not Given (Paraphrase đồng nghĩa)",
                        "answerReasonVi": "Đoạn B khẳng định vì cây trồng nằm trong nhà kho kín điều hòa khí hậu nên 'synthetic pesticides are unnecessary' (= eliminate the need for synthetic chemical pesticides) → TRUE.",
                        "evidenceQuote": "Because crops grow inside sealed, climate-regulated warehouses located within city boundaries, synthetic pesticides are unnecessary",
                        "evidenceId": "c19-r1-p1-s4",
                        "passageOrPartIndex": 0,
                        "paraphraseTable": [
                            {"inPassage": "synthetic pesticides are unnecessary", "inQuestion": "eliminate the need for synthetic chemical pesticides", "meaningVi": "không cần thuốc trừ sâu tổng hợp"}
                        ]
                    }
                },
                {
                    "id": "c19-r1-q3",
                    "number": 3,
                    "prompt": "Consumers in North America are generally willing to pay higher retail prices for vertically farmed herbs than for field-grown herbs.",
                    "correctAnswer": "NOT GIVEN",
                    "explanation": {
                        "ruleOrType": "True / False / Not Given (Không có thông tin so sánh giá bán lẻ)",
                        "answerReasonVi": "Đoạn C có nhắc đến các startup ở Bắc Mỹ và việc rau ăn lá/thảo mộc có lãi, nhưng bài đọc KHÔNG HỀ đề cập mức độ sẵn sàng trả giá cao hơn của người tiêu dùng Bắc Mỹ → NOT GIVEN.",
                        "evidenceQuote": "vertical farms are currently profitable only for fast-maturing leafy greens and culinary herbs",
                        "evidenceId": "c19-r1-p1-s6",
                        "passageOrPartIndex": 0,
                        "distractorNoteVi": "Đừng suy diễn từ 'profitable' thành 'người tiêu dùng sẵn sàng trả giá cao hơn'!"
                    }
                }
            ]
        },
        {
            "id": "c19-r1-g2",
            "passageOrPartIndex": 0,
            "title": "Questions 4–6 • Note Completion (Fill in the blank)",
            "questionRange": "4–6",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Write ONE WORD AND/OR A NUMBER from Passage 1 for each answer.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                {
                    "id": "c19-r1-q4",
                    "number": 4,
                    "prompt": "Aeroponic towers can reduce freshwater consumption by up to _______ percent compared with traditional lettuce farming.",
                    "correctAnswer": "95",
                    "acceptedAnswers": ["95", "ninety-five", "ninety five"],
                    "explanation": {
                        "ruleOrType": "Note Completion — Con số phần trăm",
                        "answerReasonVi": "Đoạn B ghi trực tiếp 'consume up to 95 percent less freshwater than conventional open-field lettuce cultivation'. Vì chữ 'percent' đã nằm sẵn sau ô trống nên chỉ điền '95'.",
                        "evidenceQuote": "commercial aeroponic towers consume up to 95 percent less freshwater than conventional open-field lettuce cultivation.",
                        "evidenceId": "c19-r1-p1-s3",
                        "passageOrPartIndex": 0
                    }
                },
                {
                    "id": "c19-r1-q5",
                    "number": 5,
                    "prompt": "A sharp rise in energy costs in _______ forced multiple startups to reduce the size of their operations.",
                    "correctAnswer": "2022",
                    "acceptedAnswers": ["2022"],
                    "explanation": {
                        "ruleOrType": "Note Completion — Mốc năm",
                        "answerReasonVi": "Đoạn C ghi 'causing several heavily funded startups ... to scale back operations after energy prices surged in 2022' → điền '2022'.",
                        "evidenceQuote": "causing several heavily funded startups in North America and Europe to scale back operations after energy prices surged in 2022.",
                        "evidenceId": "c19-r1-p1-s5",
                        "passageOrPartIndex": 0
                    }
                },
                {
                    "id": "c19-r1-q6",
                    "number": 6,
                    "prompt": "Staple crops like wheat, rice, and _______ remain unsuitable for indoor vertical farms due to high sunlight and land needs.",
                    "correctAnswer": "maize",
                    "acceptedAnswers": ["maize"],
                    "explanation": {
                        "ruleOrType": "Note Completion — Danh từ song song",
                        "answerReasonVi": "Đoạn C liệt kê 3 cây lương thực chủ lực 'wheat, rice, and maize' → từ còn thiếu là 'maize'.",
                        "evidenceQuote": "whereas staple calorie crops such as wheat, rice, and maize still require sunlight and expansive farmland.",
                        "evidenceId": "c19-r1-p1-s6",
                        "passageOrPartIndex": 0
                    }
                }
            ]
        },
        {
            "id": "c19-r1-g3",
            "passageOrPartIndex": 1,
            "title": "Questions 7–9 • Matching Headings",
            "questionRange": "7–9",
            "type": "matching-headings",
            "instruction": "Choose the correct heading for Paragraphs A, B, and C in Passage 2 from the list of headings below.",
            "sharedOptions": [
                {"key": "i", "label": "i. Evidence that young birds navigate without relying on visual cues alone"},
                {"key": "ii", "label": "ii. How light colors activate an inclination-based magnetic sense"},
                {"key": "iii", "label": "iii. A proposed quantum mechanism and modern electromagnetic threats"},
                {"key": "iv", "label": "iv. Seasonal shifts in Mediterranean bird diets"},
                {"key": "v", "label": "v. Why adult robins abandon their offspring before autumn"}
            ],
            "questions": [
                {
                    "id": "c19-r1-q7",
                    "number": 7,
                    "prompt": "Paragraph A",
                    "correctAnswer": "i",
                    "explanation": {
                        "ruleOrType": "Matching Headings — Ý bao trùm cả đoạn A",
                        "answerReasonVi": "Đoạn A nêu việc chim cổ đỏ non bay đơn độc mà vẫn định hướng đúng ngay cả dưới bầu trời u ám không có sao/mốc cảnh quan trong thí nghiệm cung thiên văn → chọn heading (i).",
                        "evidenceQuote": "experiments in planetariums demonstrated that robins still oriented correctly even under featureless overcast skies.",
                        "evidenceId": "c19-r1-p2-s2",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c19-r1-q8",
                    "number": 8,
                    "prompt": "Paragraph B",
                    "correctAnswer": "ii",
                    "explanation": {
                        "ruleOrType": "Matching Headings — Ý bao trùm cả đoạn B",
                        "answerReasonVi": "Đoạn B tập trung vào phát hiện của vợ chồng Wiltschko: la bàn góc nghiêng (inclination compass) chỉ hoạt động dưới ánh sáng xanh lam/xanh lục và tắt hẳn dưới ánh sáng đỏ → chọn heading (ii).",
                        "evidenceQuote": "this inclination compass functions only in the presence of short-wavelength blue or green light, shutting down completely under pure red illumination.",
                        "evidenceId": "c19-r1-p2-s4",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c19-r1-q9",
                    "number": 9,
                    "prompt": "Paragraph C",
                    "correctAnswer": "iii",
                    "explanation": {
                        "ruleOrType": "Matching Headings — Ý bao trùm cả đoạn C",
                        "answerReasonVi": "Đoạn C trình bày cơ chế lượng tử của protein cryptochrome-4 (Thorsten Ritz) và mối đe dọa mới từ nhiễu điện từ đô thị (Henrik Mouritsen) → chọn heading (iii).",
                        "evidenceQuote": "triggers quantum-entangled radical pairs ... weak urban radio-frequency noise ... raising fresh concerns about light and electromagnetic pollution",
                        "evidenceId": "c19-r1-p2-s5",
                        "passageOrPartIndex": 1
                    }
                }
            ]
        },
        {
            "id": "c19-r1-g4",
            "passageOrPartIndex": 1,
            "title": "Questions 10–12 • Matching Researchers (Features)",
            "questionRange": "10–12",
            "type": "matching-info",
            "instruction": "Match each scientific finding (10–12) with the correct researcher(s) from Passage 2 (A–C).",
            "sharedOptions": [
                {"key": "A", "label": "A. Wolfgang and Roswitha Wiltschko"},
                {"key": "B", "label": "B. Thorsten Ritz"},
                {"key": "C", "label": "C. Henrik Mouritsen"}
            ],
            "questions": [
                {
                    "id": "c19-r1-q10",
                    "number": 10,
                    "prompt": "Demonstrated that radio waves from man-made urban devices can confuse migrating birds.",
                    "correctAnswer": "C",
                    "explanation": {
                        "ruleOrType": "Matching Features — Nối phát hiện với nhà khoa học",
                        "answerReasonVi": "Nhóm Henrik Mouritsen tại Đại học Oldenburg phát hiện nhiễu sóng vô tuyến từ trạm phát AM và thiết bị điện tử làm chim mất phương hướng → chọn C.",
                        "evidenceQuote": "Henrik Mouritsen's team at the University of Oldenburg found that weak urban radio-frequency noise from AM transmitters and consumer electronics can disorient caged robins",
                        "evidenceId": "c19-r1-p2-s6",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c19-r1-q11",
                    "number": 11,
                    "prompt": "Suggested that a light-sensitive protein in the retina lets birds visually perceive magnetic fields.",
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Matching Features — Nối giả thuyết với nhà khoa học",
                        "answerReasonVi": "Thorsten Ritz (2000) đề xuất protein võng mạc cryptochrome-4 tạo hoa văn sáng–tối phủ lên tầm nhìn của chim → chọn B.",
                        "evidenceQuote": "biophysicist Thorsten Ritz proposed in 2000 that a retinal protein called cryptochrome-4 ... overlaying subtle light-and-dark magnetic patterns across its normal vision.",
                        "evidenceId": "c19-r1-p2-s5",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c19-r1-q12",
                    "number": 12,
                    "prompt": "Showed that red light disables the magnetic orientation ability of European robins.",
                    "correctAnswer": "A",
                    "explanation": {
                        "ruleOrType": "Matching Features — Nối thí nghiệm với nhà khoa học",
                        "answerReasonVi": "Thí nghiệm của Wolfgang & Roswitha Wiltschko chứng minh la bàn từ tính ngừng hẳn dưới ánh sáng đỏ thuần túy → chọn A.",
                        "evidenceQuote": "Wolfgang and Roswitha Wiltschko ... shutting down completely under pure red illumination.",
                        "evidenceId": "c19-r1-p2-s4",
                        "passageOrPartIndex": 1
                    }
                }
            ]
        },
        {
            "id": "c19-r1-g5",
            "passageOrPartIndex": 2,
            "title": "Questions 13–15 • Yes / No / Not Given",
            "questionRange": "13–15",
            "type": "ynng",
            "instruction": "Do the following statements agree with the claims of the writer in Reading Passage 3? Choose YES, NO, or NOT GIVEN.",
            "questions": [
                {
                    "id": "c19-r1-q13",
                    "number": 13,
                    "prompt": "Users typically judge mistakes made by predictive software more harshly than equivalent mistakes made by humans.",
                    "correctAnswer": "YES",
                    "explanation": {
                        "ruleOrType": "Yes / No / Not Given — Xác nhận luận điểm chính",
                        "answerReasonVi": "Đoạn A nêu hiện tượng 'algorithm aversion': người dùng mất niềm tin mạnh hơn hẳn khi thấy hệ thống tự động mắc một lỗi so với đồng nghiệp con người mắc lỗi tương tự → YES.",
                        "evidenceQuote": "once users witness an automated system make even one visible error, they lose confidence far more sharply than when a human colleague errs in the same task.",
                        "evidenceId": "c19-r1-p3-s2",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "c19-r1-q14",
                    "number": 14,
                    "prompt": "Giving users minor control to tweak an algorithm's output destroys most of its statistical accuracy.",
                    "correctAnswer": "NO",
                    "explanation": {
                        "ruleOrType": "Yes / No / Not Given — Phản bác trực tiếp",
                        "answerReasonVi": "Đoạn B khẳng định ngược lại: cho phép tinh chỉnh nhỏ vẫn 'preserving nearly all of the model's statistical advantage' (giữ gần trọn lợi thế thống kê), KHÔNG phá hủy độ chính xác → NO.",
                        "evidenceQuote": "allowing decision-makers to adjust an algorithm's forecast—even by a tiny margin—dramatically increased adoption rates while preserving nearly all of the model's statistical advantage.",
                        "evidenceId": "c19-r1-p3-s4",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "c19-r1-q15",
                    "number": 15,
                    "prompt": "Younger radiologists display less algorithm aversion than senior doctors with over twenty years of experience.",
                    "correctAnswer": "NOT GIVEN",
                    "explanation": {
                        "ruleOrType": "Yes / No / Not Given — Không có so sánh theo độ tuổi/thâm niên",
                        "answerReasonVi": "Bài đọc có nhắc đến 'clinical radiology' và 'experienced human specialists', nhưng KHÔNG HỀ so sánh bác sĩ trẻ với bác sĩ có trên 20 năm kinh nghiệm → NOT GIVEN.",
                        "evidenceQuote": "Across fields ranging from credit underwriting to clinical radiology, predictive algorithms consistently match or surpass experienced human specialists",
                        "evidenceId": "c19-r1-p3-s1",
                        "passageOrPartIndex": 2
                    }
                }
            ]
        },
        {
            "id": "c19-r1-g6",
            "passageOrPartIndex": 2,
            "title": "Questions 16–18 • Multiple Choice (Single & Choose TWO)",
            "questionRange": "16–18",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, C, or D for Questions 16–17.",
            "questions": [
                {
                    "id": "c19-r1-q16",
                    "number": 16,
                    "prompt": "What do organizational scholars recommend in Paragraph C?",
                    "options": [
                        {"key": "A", "label": "Replacing clinical and banking staff completely with automated systems"},
                        {"key": "B", "label": "Designing transparent collaborative tools that clarify risk factors for practitioners"},
                        {"key": "C", "label": "Banning opaque algorithms from hospital radiology departments"},
                        {"key": "D", "label": "Hiding statistical forecasts so humans rely solely on intuition"}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Multiple Choice (Single)",
                        "answerReasonVi": "Đoạn C khuyên bệnh viện & ngân hàng ngừng thiết kế công cụ thay thế cứng nhắc mà xây dựng 'transparent collaborative interfaces that explain key risk factors clearly' → chọn B.",
                        "evidenceQuote": "instead build transparent collaborative interfaces that explain key risk factors clearly.",
                        "evidenceId": "c19-r1-p3-s5",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "c19-r1-q17",
                    "number": 17,
                    "prompt": "According to the writer's conclusion, how can institutions best realize AI productivity gains?",
                    "options": [
                        {"key": "A", "label": "By treating human judgment and statistical precision as complementary partners"},
                        {"key": "B", "label": "By eliminating human oversight to save labor costs"},
                        {"key": "C", "label": "By retraining algorithms exclusively on past mistakes"},
                        {"key": "D", "label": "By charging users lower fees for automated advice"}
                    ],
                    "correctAnswer": "A",
                    "explanation": {
                        "ruleOrType": "Multiple Choice (Single) — Câu kết bài",
                        "answerReasonVi": "Câu cuối đoạn C khẳng định chỉ khi phán đoán con người và độ chính xác thống kê hợp tác bổ trợ ('complementary partners') thì tổ chức mới thu được tăng trưởng năng suất thực sự → chọn A.",
                        "evidenceQuote": "Only when human judgment and statistical precision operate as complementary partners can institutions capture the real productivity gains",
                        "evidenceId": "c19-r1-p3-s6",
                        "passageOrPartIndex": 2
                    }
                }
            ]
        },
        {
            "id": "c19-r1-g7",
            "passageOrPartIndex": 2,
            "title": "Question 18 • Multiple Choice (Choose TWO Letters)",
            "questionRange": "18",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO factors are mentioned in Paragraph B as causes of algorithm aversion?",
            "questions": [
                {
                    "id": "c19-r1-q18",
                    "number": 18,
                    "prompt": "Select TWO causes of algorithm aversion identified by researchers in Paragraph B:",
                    "maxSelect": 2,
                    "options": [
                        {"key": "A", "label": "Unrealistic expectations that machines must be flawless"},
                        {"key": "B", "label": "High subscription fees charged by software vendors"},
                        {"key": "C", "label": "A feeling of losing personal control when opaque software decides outcomes"},
                        {"key": "D", "label": "Slow processing speeds on hospital computers"},
                        {"key": "E", "label": "Lack of legal regulations governing credit scoring"}
                    ],
                    "correctAnswer": ["A", "C"],
                    "explanation": {
                        "ruleOrType": "Multiple Choice — Choose TWO Letters",
                        "answerReasonVi": "Đoạn B nêu chính xác 2 nguyên nhân: (1) 'unrealistic expectations of machine perfection' (= A) và (2) 'a perceived lack of personal agency when opaque software dictates an outcome' (= C).",
                        "evidenceQuote": "Researchers attribute this reaction partly to unrealistic expectations of machine perfection and partly to a perceived lack of personal agency when opaque software dictates an outcome.",
                        "evidenceId": "c19-r1-p3-s3",
                        "passageOrPartIndex": 2,
                        "paraphraseTable": [
                            {"inPassage": "unrealistic expectations of machine perfection", "inQuestion": "machines must be flawless", "meaningVi": "kỳ vọng phi thực tế máy phải hoàn hảo"},
                            {"inPassage": "perceived lack of personal agency", "inQuestion": "losing personal control", "meaningVi": "cảm giác mất quyền tự chủ cá nhân"}
                        ]
                    }
                }
            ]
        }
    ]
}

# ==================== READING TEST 2: CAMBRIDGE 20 TEST 1 ====================
CAM20_READING = {
    "id": "cam-20-test-1-reading",
    "title": "Cambridge IELTS 20 — Test 1 (Academic Reading)",
    "series": "Cambridge",
    "bookLabel": "Cambridge 20",
    "year": 2025,
    "moduleType": "Academic",
    "difficulty": "Band 7.0–8.0",
    "totalQuestions": 15,
    "durationMinutes": 60,
    "description": "Đề Academic Reading chủ đề Khoa học vật liệu, Thần kinh học giấc ngủ & Phục hồi sinh thái đô thị — đầy đủ TFNG, Table/Fill-in Completion, Matching Info, MCQ Single, YNNG & Choose TWO.",
    "passages": [
        {
            "id": "c20-r1-p1",
            "passageNumber": 1,
            "title": "The Self-Healing Secret of Ancient Roman Marine Concrete",
            "subtitle": "Why two-thousand-year-old harbor piers outlast modern reinforced concrete",
            "topic": "Materials Science & History",
            "paragraphs": [
                {
                    "id": "c20-r1-p1-a",
                    "label": "A",
                    "sentences": [
                        {
                            "id": "c20-r1-p1-s1",
                            "text": "Modern Portland cement structures exposed to salty seawater typically begin corroding within fifty years as steel reinforcement bars rust and expand.",
                            "vi": "Các công trình xi măng Portland hiện đại tiếp xúc nước biển mặn thường bắt đầu xuống cấp trong vòng 50 năm khi thanh thép gia cố bị gỉ và giãn nở."
                        },
                        {
                            "id": "c20-r1-p1-s2",
                            "text": "By contrast, Roman breakwaters and piers built along the Italian coast two millennia ago remain remarkably intact, growing even stronger after centuries of pounding waves.",
                            "vi": "Ngược lại, các đê chắn sóng và cầu tàu La Mã xây dọc bờ biển Ý hai thiên niên kỷ trước vẫn nguyên vẹn đáng kinh ngạc, thậm chí bền chắc hơn sau nhiều thế kỷ sóng đánh."
                        }
                    ]
                },
                {
                    "id": "c20-r1-p1-b",
                    "label": "B",
                    "sentences": [
                        {
                            "id": "c20-r1-p1-s3",
                            "text": "For years, engineers attributed this durability solely to volcanic ash mined near Pozzuoli, dismissing tiny white mineral specks inside Roman concrete as sloppy mixing.",
                            "vi": "Suốt nhiều năm, kỹ sư cho rằng độ bền này hoàn toàn nhờ tro núi lửa khai thác gần Pozzuoli, và xem các đốm khoáng trắng nhỏ trong bê tông La Mã chỉ là lỗi trộn ẩu."
                        },
                        {
                            "id": "c20-r1-p1-s4",
                            "text": "In 2023, however, an MIT research group led by Admir Masic revealed that those white fragments—called lime clasts—were deliberately created by mixing quicklime at extremely high temperatures.",
                            "vi": "Tuy nhiên năm 2023, nhóm nghiên cứu MIT do Admir Masic dẫn đầu tiết lộ các mảnh trắng đó—gọi là hạt vôi (lime clasts)—được tạo chủ đích bằng cách trộn vôi sống ở nhiệt độ cực cao."
                        },
                        {
                            "id": "c20-r1-p1-s5",
                            "text": "Whenever microscopic cracks form and rainwater or seawater seeps in, the lime clasts dissolve and recrystallize as calcium carbonate, sealing the fractures automatically within two weeks.",
                            "vi": "Mỗi khi vết nứt siêu nhỏ hình thành và nước mưa hay nước biển thấm vào, hạt vôi hòa tan rồi tái kết tinh thành canxi cacbonat, tự động bịt kín vết nứt trong vòng hai tuần."
                        }
                    ]
                }
            ]
        },
        {
            "id": "c20-r1-p2",
            "passageNumber": 2,
            "title": "Sleep Architecture and Long-Term Memory Consolidation",
            "subtitle": "How alternating slow-wave and REM cycles reorganize daily learning",
            "topic": "Neuroscience & Learning",
            "paragraphs": [
                {
                    "id": "c20-r1-p2-a",
                    "label": "A",
                    "sentences": [
                        {
                            "id": "c20-r1-p2-s1",
                            "text": "Far from being a passive shutdown state, human sleep unfolds in roughly 90-minute cycles alternating between deep slow-wave sleep and rapid eye movement (REM) dreaming.",
                            "vi": "Không hề là trạng thái tắt máy thụ động, giấc ngủ con người diễn ra theo chu kỳ khoảng 90 phút luân phiên giữa giấc ngủ sóng chậm sâu và giai đoạn ngủ mơ mắt chuyển động nhanh (REM)."
                        },
                        {
                            "id": "c20-r1-p2-s2",
                            "text": "Neuroimaging reveals that during slow-wave sleep, newly acquired vocabulary and factual memories are replayed rapidly from the hippocampus to permanent storage networks in the neocortex.",
                            "vi": "Chụp ảnh thần kinh cho thấy trong giấc ngủ sóng chậm, từ vựng và ký ức sự kiện mới học được phát lại nhanh chóng từ hồi hải mã sang mạng lưới lưu trữ vĩnh viễn ở vỏ não mới."
                        }
                    ]
                },
                {
                    "id": "c20-r1-p2-b",
                    "label": "B",
                    "sentences": [
                        {
                            "id": "c20-r1-p2-s3",
                            "text": "REM sleep, which dominates the final two hours before morning waking, serves a distinct function: integrating new concepts with remote past knowledge to spark creative problem-solving.",
                            "vi": "Giấc ngủ REM, chiếm ưu thế trong hai giờ cuối trước khi thức dậy buổi sáng, giữ vai trò khác biệt: liên kết khái niệm mới với tri thức cũ để kích thích giải quyết vấn đề sáng tạo."
                        },
                        {
                            "id": "c20-r1-p2-s4",
                            "text": "Consequently, students who cut their night short from eight hours to six forfeit a disproportionate share of REM sleep, impairing both emotional regulation and complex analytical transfer.",
                            "vi": "Do đó, học sinh rút ngắn giấc ngủ từ tám giờ xuống sáu giờ sẽ mất đi tỷ lệ rất lớn giấc ngủ REM, làm suy giảm cả điều tiết cảm xúc lẫn khả năng vận dụng phân tích phức tạp."
                        }
                    ]
                }
            ]
        },
        {
            "id": "c20-r1-p3",
            "passageNumber": 3,
            "title": "Rewilding Former Industrial Zones",
            "subtitle": "Turning abandoned mines and rail yards into biodiverse urban corridors",
            "topic": "Ecology & Urban Planning",
            "paragraphs": [
                {
                    "id": "c20-r1-p3-a",
                    "label": "A",
                    "sentences": [
                        {
                            "id": "c20-r1-p3-s1",
                            "text": "Across Europe's former coal and steel belts, municipal planners are increasingly abandoning manicured lawns in favor of 'urban rewilding'—allowing native wildflowers, wetlands, and spontaneous woodlands to reclaim brownfield sites.",
                            "vi": "Khắp các vành đai than thép cũ ở châu Âu, các nhà quy hoạch đô thị ngày càng từ bỏ thảm cỏ cắt tỉa gọn gàng để chuyển sang 'tái hoang dã hóa đô thị'—cho phép hoa dại bản địa, đất ngập nước và rừng tự nhiên phủ lại các bãi đất công nghiệp cũ."
                        },
                        {
                            "id": "c20-r1-p3-s2",
                            "text": "Critics initially feared that unkempt vegetation would deter residents and foster crime, yet longitudinal surveys in Germany's Ruhr Valley recorded higher park visitation and stronger community pride once walking boardwalks and clear signage were installed.",
                            "vi": "Ban đầu giới phê bình lo ngại thảm thực vật mọc tự nhiên sẽ khiến cư dân ngại đến và tăng tội phạm, nhưng các khảo sát dài hạn ở thung lũng Ruhr (Đức) ghi nhận lượng khách công viên cao hơn và niềm tự hào cộng đồng mạnh hơn sau khi lắp lối đi gỗ và biển chỉ dẫn rõ ràng."
                        }
                    ]
                },
                {
                    "id": "c20-r1-p3-b",
                    "label": "B",
                    "sentences": [
                        {
                            "id": "c20-r1-p3-s3",
                            "text": "Beyond harboring endangered pollinators and migratory songbirds, restored floodplains absorb torrential summer storm runoff at a fraction of the cost of concrete drainage tunnels.",
                            "vi": "Ngoài việc che chở côn trùng thụ phấn quý hiếm và chim di cư, các vùng bãi bồi phục hồi còn hấp thụ nước mưa bão mùa hè với chi phí chỉ bằng một phần nhỏ so với cống thoát bê tông."
                        },
                        {
                            "id": "c20-r1-p3-s4",
                            "text": "Ecologists caution, however, that heavily contaminated industrial soil must still undergo targeted bioremediation before public access is permitted.",
                            "vi": "Tuy vậy các nhà sinh thái cảnh báo đất công nghiệp ô nhiễm nặng vẫn cần xử lý sinh học có mục tiêu trước khi cho phép người dân tiếp cận."
                        }
                    ]
                }
            ]
        }
    ],
    "questionGroups": [
        {
            "id": "c20-r1-g1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–5 • TFNG & Fill in the Blank (Passage 1)",
            "questionRange": "1–3",
            "type": "tfng",
            "instruction": "Choose TRUE, FALSE, or NOT GIVEN based on Passage 1.",
            "questions": [
                {
                    "id": "c20-r1-q1",
                    "number": 1,
                    "prompt": "Modern reinforced concrete piers in seawater usually start deteriorating within half a century.",
                    "correctAnswer": "TRUE",
                    "explanation": {
                        "ruleOrType": "True / False / Not Given",
                        "answerReasonVi": "Câu 1 đoạn A nêu 'typically begin corroding within fifty years' (= half a century) → TRUE.",
                        "evidenceQuote": "Modern Portland cement structures exposed to salty seawater typically begin corroding within fifty years",
                        "evidenceId": "c20-r1-p1-s1",
                        "passageOrPartIndex": 0
                    }
                },
                {
                    "id": "c20-r1-q2",
                    "number": 2,
                    "prompt": "Engineers previously believed that the white mineral flecks in Roman concrete were intentionally added to boost strength.",
                    "correctAnswer": "FALSE",
                    "explanation": {
                        "ruleOrType": "True / False / Not Given",
                        "answerReasonVi": "Đoạn B nói trước đây kỹ sư xem các đốm khoáng trắng đó chỉ là lỗi trộn ẩu ('dismissing ... as sloppy mixing'), mãi tới năm 2023 MIT mới chứng minh là cố ý → FALSE.",
                        "evidenceQuote": "dismissing tiny white mineral specks inside Roman concrete as sloppy mixing.",
                        "evidenceId": "c20-r1-p1-s3",
                        "passageOrPartIndex": 0
                    }
                },
                {
                    "id": "c20-r1-q3",
                    "number": 3,
                    "prompt": "Admir Masic's MIT team has already partnered with Italian ports to replace modern cement worldwide.",
                    "correctAnswer": "NOT GIVEN",
                    "explanation": {
                        "ruleOrType": "True / False / Not Given",
                        "answerReasonVi": "Bài chỉ nói nhóm MIT công bố phát hiện năm 2023, không hề nhắc tới hợp tác thương mại với cảng biển Ý hay thay thế xi măng toàn cầu → NOT GIVEN.",
                        "evidenceQuote": "In 2023, however, an MIT research group led by Admir Masic revealed that those white fragments—called lime clasts—were deliberately created",
                        "evidenceId": "c20-r1-p1-s4",
                        "passageOrPartIndex": 0
                    }
                }
            ]
        },
        {
            "id": "c20-r1-g2",
            "passageOrPartIndex": 0,
            "title": "Questions 4–5 • Summary Completion",
            "questionRange": "4–5",
            "type": "fill-blank",
            "instruction": "Complete the summary using ONE WORD AND/OR A NUMBER from Passage 1.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                {
                    "id": "c20-r1-q4",
                    "number": 4,
                    "prompt": "When water enters tiny cracks, the lime clasts dissolve and form calcium _______ to seal the gap.",
                    "correctAnswer": "carbonate",
                    "acceptedAnswers": ["carbonate"],
                    "explanation": {
                        "ruleOrType": "Summary Completion",
                        "answerReasonVi": "Đoạn B: 'recrystallize as calcium carbonate, sealing the fractures automatically' → điền 'carbonate'.",
                        "evidenceQuote": "the lime clasts dissolve and recrystallize as calcium carbonate, sealing the fractures automatically within two weeks.",
                        "evidenceId": "c20-r1-p1-s5",
                        "passageOrPartIndex": 0
                    }
                },
                {
                    "id": "c20-r1-q5",
                    "number": 5,
                    "prompt": "This self-healing chemical reaction typically closes cracks within _______ weeks.",
                    "correctAnswer": "two",
                    "acceptedAnswers": ["two", "2"],
                    "explanation": {
                        "ruleOrType": "Summary Completion — Số lượng",
                        "answerReasonVi": "Đoạn B ghi rõ 'within two weeks' → chấp nhận 'two' hoặc '2'.",
                        "evidenceQuote": "sealing the fractures automatically within two weeks.",
                        "evidenceId": "c20-r1-p1-s5",
                        "passageOrPartIndex": 0
                    }
                }
            ]
        },
        {
            "id": "c20-r1-g3",
            "passageOrPartIndex": 1,
            "title": "Questions 6–10 • Sleep Architecture (Passage 2)",
            "questionRange": "6–8",
            "type": "fill-blank",
            "instruction": "Complete the notes using ONE WORD AND/OR A NUMBER from Passage 2.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                {
                    "id": "c20-r1-q6",
                    "number": 6,
                    "prompt": "Each human sleep cycle lasts approximately _______ minutes.",
                    "correctAnswer": "90",
                    "acceptedAnswers": ["90", "ninety"],
                    "explanation": {
                        "ruleOrType": "Note Completion",
                        "answerReasonVi": "Đoạn A: 'unfolds in roughly 90-minute cycles' → điền '90'.",
                        "evidenceQuote": "human sleep unfolds in roughly 90-minute cycles alternating between deep slow-wave sleep and rapid eye movement (REM) dreaming.",
                        "evidenceId": "c20-r1-p2-s1",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c20-r1-q7",
                    "number": 7,
                    "prompt": "During slow-wave sleep, factual memories move from the _______ into long-term networks in the neocortex.",
                    "correctAnswer": "hippocampus",
                    "acceptedAnswers": ["hippocampus"],
                    "explanation": {
                        "ruleOrType": "Note Completion — Thuật ngữ khoa học",
                        "answerReasonVi": "Đoạn A ghi 'replayed rapidly from the hippocampus to permanent storage networks in the neocortex' → 'hippocampus'.",
                        "evidenceQuote": "newly acquired vocabulary and factual memories are replayed rapidly from the hippocampus to permanent storage networks in the neocortex.",
                        "evidenceId": "c20-r1-p2-s2",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c20-r1-q8",
                    "number": 8,
                    "prompt": "REM sleep is most concentrated during the last _______ hours before waking up.",
                    "correctAnswer": "two",
                    "acceptedAnswers": ["two", "2"],
                    "explanation": {
                        "ruleOrType": "Note Completion",
                        "answerReasonVi": "Đoạn B: 'dominates the final two hours before morning waking' → 'two' / '2'.",
                        "evidenceQuote": "REM sleep, which dominates the final two hours before morning waking",
                        "evidenceId": "c20-r1-p2-s3",
                        "passageOrPartIndex": 1
                    }
                }
            ]
        },
        {
            "id": "c20-r1-g4",
            "passageOrPartIndex": 1,
            "title": "Questions 9–10 • Multiple Choice (Passage 2)",
            "questionRange": "9–10",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, C, or D.",
            "questions": [
                {
                    "id": "c20-r1-q9",
                    "number": 9,
                    "prompt": "What is the primary role of REM sleep described in Paragraph B?",
                    "options": [
                        {"key": "A", "label": "Deleting outdated factual memories from the neocortex"},
                        {"key": "B", "label": "Connecting new ideas with prior knowledge to support creative thinking"},
                        {"key": "C", "label": "Shortening the total duration of slow-wave sleep"},
                        {"key": "D", "label": "Preventing vivid dreams in the early evening"}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Multiple Choice (Single)",
                        "answerReasonVi": "Đoạn B nêu rõ vai trò của REM là tích hợp khái niệm mới với tri thức cũ để kích thích giải quyết vấn đề sáng tạo → B.",
                        "evidenceQuote": "integrating new concepts with remote past knowledge to spark creative problem-solving.",
                        "evidenceId": "c20-r1-p2-s3",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c20-r1-q10",
                    "number": 10,
                    "prompt": "Why is sleeping six hours instead of eight particularly harmful for students?",
                    "options": [
                        {"key": "A", "label": "It eliminates slow-wave sleep completely."},
                        {"key": "B", "label": "It disproportionately cuts out the morning-heavy REM stage."},
                        {"key": "C", "label": "It prevents the hippocampus from functioning during daytime."},
                        {"key": "D", "label": "It lengthens each sleep cycle to over two hours."}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Multiple Choice (Single)",
                        "answerReasonVi": "Vì REM tập trung vào 2 giờ cuối trước lúc thức dậy nên cắt từ 8 giờ xuống 6 giờ làm mất đi tỷ lệ rất lớn REM → B.",
                        "evidenceQuote": "students who cut their night short from eight hours to six forfeit a disproportionate share of REM sleep",
                        "evidenceId": "c20-r1-p2-s4",
                        "passageOrPartIndex": 1
                    }
                }
            ]
        },
        {
            "id": "c20-r1-g5",
            "passageOrPartIndex": 2,
            "title": "Questions 11–14 • YNNG & Matching (Passage 3)",
            "questionRange": "11–14",
            "type": "ynng",
            "instruction": "Choose YES, NO, or NOT GIVEN based on Passage 3.",
            "questions": [
                {
                    "id": "c20-r1-q11",
                    "number": 11,
                    "prompt": "Surveys in Germany's Ruhr Valley confirmed critics' fears that wilder parks would reduce public attendance.",
                    "correctAnswer": "NO",
                    "explanation": {
                        "ruleOrType": "Yes / No / Not Given",
                        "answerReasonVi": "Khảo sát ở thung lũng Ruhr ghi nhận điều NGƯỢC LẠI: 'higher park visitation and stronger community pride' → NO.",
                        "evidenceQuote": "longitudinal surveys in Germany's Ruhr Valley recorded higher park visitation and stronger community pride",
                        "evidenceId": "c20-r1-p3-s2",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "c20-r1-q12",
                    "number": 12,
                    "prompt": "Restored floodplains manage heavy storm runoff more cheaply than concrete drainage tunnels.",
                    "correctAnswer": "YES",
                    "explanation": {
                        "ruleOrType": "Yes / No / Not Given",
                        "answerReasonVi": "Đoạn B nói rõ 'at a fraction of the cost of concrete drainage tunnels' (= rẻ hơn nhiều) → YES.",
                        "evidenceQuote": "restored floodplains absorb torrential summer storm runoff at a fraction of the cost of concrete drainage tunnels.",
                        "evidenceId": "c20-r1-p3-s3",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "c20-r1-q13",
                    "number": 13,
                    "prompt": "All abandoned industrial sites can safely open to hikers immediately without soil treatment.",
                    "correctAnswer": "NO",
                    "explanation": {
                        "ruleOrType": "Yes / No / Not Given",
                        "answerReasonVi": "Câu cuối cảnh báo đất ô nhiễm nặng bắt buộc phải xử lý sinh học ('targeted bioremediation') trước khi cho công chúng vào → NO.",
                        "evidenceQuote": "heavily contaminated industrial soil must still undergo targeted bioremediation before public access is permitted.",
                        "evidenceId": "c20-r1-p3-s4",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "c20-r1-q14",
                    "number": 14,
                    "prompt": "The European Union currently subsidizes 70 percent of urban rewilding budgets.",
                    "correctAnswer": "NOT GIVEN",
                    "explanation": {
                        "ruleOrType": "Yes / No / Not Given",
                        "answerReasonVi": "Bài viết không hề đề cập tỷ lệ trợ cấp ngân sách của Liên minh Châu Âu → NOT GIVEN.",
                        "evidenceQuote": "Across Europe's former coal and steel belts, municipal planners are increasingly abandoning manicured lawns",
                        "evidenceId": "c20-r1-p3-s1",
                        "passageOrPartIndex": 2
                    }
                }
            ]
        },
        {
            "id": "c20-r1-g6",
            "passageOrPartIndex": 2,
            "title": "Question 15 • Multiple Choice (Choose TWO Letters)",
            "questionRange": "15",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO features helped increase resident support for rewilded parks in the Ruhr Valley?",
            "questions": [
                {
                    "id": "c20-r1-q15",
                    "number": 15,
                    "prompt": "Select TWO additions mentioned in Paragraph A of Passage 3:",
                    "maxSelect": 2,
                    "options": [
                        {"key": "A", "label": "Elevated walking boardwalks"},
                        {"key": "B", "label": "24-hour security floodlights"},
                        {"key": "C", "label": "Clear informational signage"},
                        {"key": "D", "label": "Free bicycle rentals"},
                        {"key": "E", "label": "Indoor botanical cafes"}
                    ],
                    "correctAnswer": ["A", "C"],
                    "explanation": {
                        "ruleOrType": "Multiple Choice — Choose TWO Letters",
                        "answerReasonVi": "Đoạn A ghi rõ 'once walking boardwalks and clear signage were installed' → chọn A và C.",
                        "evidenceQuote": "once walking boardwalks and clear signage were installed.",
                        "evidenceId": "c20-r1-p3-s2",
                        "passageOrPartIndex": 2
                    }
                }
            ]
        }
    ]
}


# ==================== LISTENING TEST 1: CAMBRIDGE 19 TEST 1 ====================
CAM19_LISTENING = {
    "id": "cam-19-test-1-listening",
    "title": "Cambridge IELTS 19 — Test 1 (Listening)",
    "series": "Cambridge",
    "bookLabel": "Cambridge 19",
    "year": 2024,
    "difficulty": "Band 6.5–7.5",
    "totalQuestions": 16,
    "durationMinutes": 30,
    "description": "Đủ 4 Part chuẩn Computer-Delivered IELTS Listening (Form Completion, MCQ, Matching, Choose TWO & Lecture Notes) kèm Audio Script bôi sáng đáp án & bẫy Distractor kinh điển.",
    "parts": [
        {
            "id": "c19-l1-p1",
            "partNumber": 1,
            "title": "Part 1: Community Sports Centre Membership Enquiry",
            "context": "A new resident calls the Westside Community Sports Centre to ask about monthly membership options and swimming lessons.",
            "durationSec": 95,
            "script": [
                {"id": "c19-l1-p1-l1", "speaker": "Receptionist", "voiceGender": "female", "accent": "en-GB", "text": "Good morning, Westside Community Sports Centre, Hannah speaking. How can I help you today?", "vi": "Chào buổi sáng, Trung tâm Thể thao Cộng đồng Westside, Hannah nghe máy. Tôi có thể giúp gì cho anh hôm nay?"},
                {"id": "c19-l1-p1-l2", "speaker": "Caller", "voiceGender": "male", "accent": "en-GB", "text": "Hi Hannah, I just moved into the neighborhood and I'd like to sign up for an off-peak gym and pool membership. My surname is Whitaker—that's W-H-I-T-A-K-E-R.", "vi": "Chào Hannah, tôi mới chuyển tới khu này và muốn đăng ký gói tập gym và bơi giờ thấp điểm. Họ tôi là Whitaker—đánh vần W-H-I-T-A-K-E-R.", "isAnswerCue": True, "questionNumbers": [1]},
                {"id": "c19-l1-p1-l3", "speaker": "Receptionist", "voiceGender": "female", "accent": "en-GB", "text": "Got it, Mr. Whitaker. Normally the standard full-access plan is fifty-eight pounds a month, though our off-peak plan—valid weekdays from six thirty A.M. to four P.M.—is thirty-nine pounds per month.", "vi": "Tôi đã ghi nhận, anh Whitaker. Thông thường gói toàn thời gian là 58 bảng một tháng, nhưng gói giờ thấp điểm—áp dụng ngày thường từ 6:30 sáng đến 4:00 chiều—là 39 bảng mỗi tháng.", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [2]},
                {"id": "c19-l1-p1-l4", "speaker": "Caller", "voiceGender": "male", "accent": "en-GB", "text": "Thirty-nine pounds sounds ideal since I work from home. Does that include a free fitness induction?", "vi": "39 bảng nghe quá hợp lý vì tôi làm việc tại nhà. Gói đó có bao gồm buổi hướng dẫn tập miễn phí không?"},
                {"id": "c19-l1-p1-l5", "speaker": "Receptionist", "voiceGender": "female", "accent": "en-GB", "text": "Yes, absolutely! We had a slot open on Tuesday morning, oh sorry, that's just been taken—how about Thursday at ten fifteen?", "vi": "Có chứ ạ! Chúng tôi vốn có một suất sáng thứ Ba, ồ xin lỗi, suất đó vừa có người đặt mất—vậy thứ Năm lúc 10:15 có được không ạ?", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [3]},
                {"id": "c19-l1-p1-l6", "speaker": "Caller", "voiceGender": "male", "accent": "en-GB", "text": "Thursday at ten fifteen works nicely. Should I bring anything besides trainers and a towel?", "vi": "Thứ Năm lúc 10:15 rất ổn. Tôi có cần mang gì ngoài giày thể thao và khăn không?"},
                {"id": "c19-l1-p1-l7", "speaker": "Receptionist", "voiceGender": "female", "accent": "en-GB", "text": "Just a padlock for the changing-room lockers, as we switched away from coin-operated ones last month.", "vi": "Chỉ cần một chiếc ổ khóa nhỏ cho tủ phòng thay đồ, vì tháng trước chúng tôi đã bỏ loại tủ nhét xu.", "isAnswerCue": True, "questionNumbers": [4]}
            ]
        },
        {
            "id": "c19-l1-p2",
            "partNumber": 2,
            "title": "Part 2: Orientation Talk — Harbor Botanical Gardens",
            "context": "A garden coordinator welcomes new weekend volunteers and outlines recent upgrades across the grounds.",
            "durationSec": 90,
            "script": [
                {"id": "c19-l1-p2-l1", "speaker": "Coordinator", "voiceGender": "female", "accent": "en-GB", "text": "Welcome everyone to Harbor Botanical Gardens! Before we hand out your volunteer vests, let me share a few updates about our site.", "vi": "Chào mừng mọi người đến với Vườn Bách thảo Harbor! Trước khi phát áo tình nguyện viên, tôi xin cập nhật vài thông tin về khuôn viên."},
                {"id": "c19-l1-p2-l2", "speaker": "Coordinator", "voiceGender": "female", "accent": "en-GB", "text": "First, many visitors ask why the Victorian Glasshouse is partly fenced off. People assume we're expanding the café inside, but actually we're installing automated humidity vents to protect our rare tropical orchids.", "vi": "Trước hết, nhiều du khách hỏi sao Nhà kính Victoria bị rào một phần. Mọi người tưởng chúng tôi mở rộng quán cà phê bên trong, nhưng thực ra chúng tôi đang lắp cửa thông gió độ ẩm tự động để bảo vệ các loài lan nhiệt đới quý hiếm.", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [5]},
                {"id": "c19-l1-p2-l3", "speaker": "Coordinator", "voiceGender": "female", "accent": "en-GB", "text": "As for your duties today: the Rose Pavilion needs guides to answer visitor questions about organic composting, while the Alpine Rockery has just received forty newly labeled mountain shrubs and needs volunteers to check the weatherproof signs.", "vi": "Về nhiệm vụ hôm nay: Khu Vườn Hồng cần hướng dẫn viên giải đáp câu hỏi về ủ phân hữu cơ, còn Vườn Đá Núi Cao vừa nhận 40 bụi cây núi mới gắn nhãn và cần tình nguyện viên kiểm tra biển báo chống thấm.", "isAnswerCue": True, "questionNumbers": [6, 7]},
                {"id": "c19-l1-p2-l4", "speaker": "Coordinator", "voiceGender": "female", "accent": "en-GB", "text": "Finally, the lakeside Seed Library—which used to close at three—now stays open until five P.M. so families can borrow heirloom vegetable seeds after school.", "vi": "Cuối cùng, Thư viện Hạt giống ven hồ—trước kia đóng cửa lúc 3 giờ—nay mở tới 5 giờ chiều để các gia đình có thể mượn hạt giống rau bản địa sau giờ học.", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [8]}
            ]
        },
        {
            "id": "c19-l1-p3",
            "partNumber": 3,
            "title": "Part 3: University Tutorial — Microplastics Research Project",
            "context": "Two marine biology students, Liam and Priya, discuss their fieldwork findings with their tutor.",
            "durationSec": 95,
            "script": [
                {"id": "c19-l1-p3-l1", "speaker": "Liam", "voiceGender": "male", "accent": "en-GB", "text": "Priya, have you finished comparing the sediment samples from the estuary and the open beach?", "vi": "Priya, cậu đã so sánh xong mẫu trầm tích từ cửa sông và bãi biển mở chưa?"},
                {"id": "c19-l1-p3-l2", "speaker": "Priya", "voiceGender": "female", "accent": "en-US", "text": "Yes, and the result surprised me. I expected plastic bottle fragments to dominate, yet over seventy percent of the fibers under the microscope came from synthetic laundry textiles!", "vi": "Rồi, và kết quả làm mình bất ngờ lắm. Mình cứ nghĩ mảnh chai nhựa sẽ chiếm đa số, nhưng hơn 70% sợi dưới kính hiển vi lại đến từ vải sợi tổng hợp giặt giũ!", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [9]},
                {"id": "c19-l1-p3-l3", "speaker": "Liam", "voiceGender": "male", "accent": "en-GB", "text": "That's a strong headline for our presentation. Speaking of the methodology section, what two weaknesses should we honestly flag for Dr. Patel?", "vi": "Đó là điểm nhấn rất mạnh cho bài thuyết trình. Nói về phần phương pháp, chúng ta nên trung thực nêu hai điểm yếu nào với Tiến sĩ Patel?"},
                {"id": "c19-l1-p3-l4", "speaker": "Priya", "voiceGender": "female", "accent": "en-US", "text": "Well, our laboratory microscope was perfectly calibrated, so no issue there. However, we only sampled during dry weather, and our sample size of twelve jars was fairly small.", "vi": "Kính hiển vi phòng lab được hiệu chuẩn hoàn hảo nên không có vấn đề. Tuy nhiên, chúng ta chỉ lấy mẫu vào thời tiết khô ráo, và cỡ mẫu 12 lọ thì khá nhỏ.", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [10]},
                {"id": "c19-l1-p3-l5", "speaker": "Liam", "voiceGender": "male", "accent": "en-GB", "text": "Good catch. For the literature review, let's summarize Henderson's 2021 paper—not because his equations were simple, they were actually brutal—but because his coastal mapping technique directly matches our estuary layout.", "vi": "Bắt ý chuẩn đấy. Về phần tổng quan tài liệu, hãy tóm tắt bài báo năm 2021 của Henderson—không phải vì công thức dễ đâu, thực ra cực khó—mà vì kỹ thuật lập bản đồ ven biển của ông khớp trực tiếp với cấu trúc cửa sông của chúng ta.", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [11, 12]}
            ]
        },
        {
            "id": "c19-l1-p4",
            "partNumber": 4,
            "title": "Part 4: Academic Lecture — Acoustic Design in Ancient Greek Theatres",
            "context": "An architectural acoustics professor explains why unamplified voices carried clearly across open-air stone amphitheatres.",
            "durationSec": 100,
            "script": [
                {"id": "c19-l1-p4-l1", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-GB", "text": "Today we examine one of architectural history's most celebrated puzzles: how an actor whispering on the stage of the fourth-century theatre at Epidaurus could be heard clearly sixty meters away.", "vi": "Hôm nay chúng ta tìm hiểu một trong những bí ẩn nổi tiếng nhất lịch sử kiến trúc: làm sao diễn viên nói thì thầm trên sân khấu nhà hát thế kỷ thứ 4 ở Epidaurus vẫn nghe rõ từ cách 60 mét."},
                {"id": "c19-l1-p4-l2", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-GB", "text": "Popular tour guides often claim that prevailing hillside winds carried the actors' voices upward, yet wind-tunnel tests have thoroughly disproved that myth.", "vi": "Hướng dẫn viên du lịch hay nói gió đồi thịnh hành đẩy giọng diễn viên lên cao, nhưng thử nghiệm hầm gió đã bác bỏ hoàn toàn giả thuyết đó.", "isDistractor": True},
                {"id": "c19-l1-p4-l3", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-GB", "text": "In 2007, acoustic physicist Nico Declercq proved that the stepped rows of carved limestone seats act as a natural acoustic filter, suppressing low-frequency background noise such as crowd murmur and rustling trees.", "vi": "Năm 2007, nhà vật lý âm học Nico Declercq chứng minh các bậc ghế đá vôi xếp tầng đóng vai trò bộ lọc âm thanh tự nhiên, triệt tiêu tiếng ồn nền tần số thấp như tiếng xì xào đám đông và lá cây xào xạc.", "isAnswerCue": True, "questionNumbers": [13, 14]},
                {"id": "c19-l1-p4-l4", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-GB", "text": "Interestingly, while the limestone removes lower frequencies of human speech too, the human brain reconstructs the missing pitch automatically—a psychoacoustic effect known as virtual pitch.", "vi": "Thú vị là dù đá vôi cũng lọc bớt tần số thấp trong giọng người, bộ não tự động tái tạo cao độ bị thiếu—hiệu ứng tâm lý âm học gọi là cao độ ảo.", "isAnswerCue": True, "questionNumbers": [15]},
                {"id": "c19-l1-p4-l5", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-GB", "text": "Modern stadium designers have struggled to replicate Epidaurus precisely because padded plastic seats absorb the very mid-range reflections that bare stone preserves.", "vi": "Các kiến trúc sư sân vận động hiện đại gặp khó khăn khi tái tạo Epidaurus chính vì ghế nhựa bọc đệm hấp thụ mất đúng sóng phản xạ tầm trung mà đá trần giữ lại được.", "isAnswerCue": True, "questionNumbers": [16]}
            ]
        }
    ],
    "questionGroups": [
        {
            "id": "c19-l1-g1",
            "passageOrPartIndex": 0,
            "title": "Part 1 • Questions 1–4 (Form Completion)",
            "questionRange": "1–4",
            "type": "fill-blank",
            "instruction": "Write ONE WORD AND/OR A NUMBER for each answer.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                {
                    "id": "c19-l1-q1",
                    "number": 1,
                    "prompt": "Applicant's surname: Mr. _______",
                    "correctAnswer": "Whitaker",
                    "acceptedAnswers": ["Whitaker"],
                    "explanation": {
                        "ruleOrType": "Part 1 — Nghe đánh vần tên riêng (Spelling)",
                        "answerReasonVi": "Người gọi đánh vần rõ từng chữ cái: W-H-I-T-A-K-E-R.",
                        "evidenceQuote": "My surname is Whitaker—that's W-H-I-T-A-K-E-R.",
                        "evidenceId": "c19-l1-p1-l2",
                        "passageOrPartIndex": 0
                    }
                },
                {
                    "id": "c19-l1-q2",
                    "number": 2,
                    "prompt": "Monthly fee for chosen off-peak membership: £ _______",
                    "correctAnswer": "39",
                    "acceptedAnswers": ["39", "thirty-nine", "thirty nine"],
                    "explanation": {
                        "ruleOrType": "Part 1 — Bẫy Distractor giá tiền (£58 vs £39)",
                        "answerReasonVi": "£58 là gói toàn thời gian (distractor); người gọi chọn gói off-peak giá £39/tháng.",
                        "evidenceQuote": "our off-peak plan ... is thirty-nine pounds per month.",
                        "evidenceId": "c19-l1-p1-l3",
                        "passageOrPartIndex": 0,
                        "distractorNoteVi": "Đừng ghi £58 — đó là mức giá gói standard full-access, không phải gói off-peak khách chọn!"
                    }
                },
                {
                    "id": "c19-l1-q3",
                    "number": 3,
                    "prompt": "Fitness induction booked for: _______ at 10:15 A.M.",
                    "correctAnswer": "Thursday",
                    "acceptedAnswers": ["Thursday"],
                    "explanation": {
                        "ruleOrType": "Part 1 — Bẫy tự sửa lịch (Self-Correction Distractor)",
                        "answerReasonVi": "Lễ tân nhắc Tuesday trước nhưng sửa ngay ('oh sorry, that's just been taken') rồi chốt lịch vào Thursday lúc 10:15.",
                        "evidenceQuote": "We had a slot open on Tuesday morning, oh sorry, that's just been taken—how about Thursday at ten fifteen?",
                        "evidenceId": "c19-l1-p1-l5",
                        "passageOrPartIndex": 0,
                        "distractorNoteVi": "Tuesday là bẫy kinh điển tự sửa lời ('oh sorry, that's just been taken')!"
                    }
                },
                {
                    "id": "c19-l1-q4",
                    "number": 4,
                    "prompt": "Item required for changing-room lockers: a _______",
                    "correctAnswer": "padlock",
                    "acceptedAnswers": ["padlock"],
                    "explanation": {
                        "ruleOrType": "Part 1 — Chi tiết vật dụng cần mang",
                        "answerReasonVi": "Lễ tân dặn mang 'a padlock' vì tủ không còn dùng tiền xu nữa.",
                        "evidenceQuote": "Just a padlock for the changing-room lockers",
                        "evidenceId": "c19-l1-p1-l7",
                        "passageOrPartIndex": 0
                    }
                }
            ]
        },
        {
            "id": "c19-l1-g2",
            "passageOrPartIndex": 1,
            "title": "Part 2 • Questions 5–8 (MCQ & Matching)",
            "questionRange": "5–8",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, or C.",
            "questions": [
                {
                    "id": "c19-l1-q5",
                    "number": 5,
                    "prompt": "Why is the Victorian Glasshouse currently partially fenced off?",
                    "options": [
                        {"key": "A", "label": "To expand the indoor visitor café"},
                        {"key": "B", "label": "To install automated humidity vents for rare orchids"},
                        {"key": "C", "label": "To repair storm damage on the glass roof"}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 2 — Bẫy giả định sai ('People assume... but actually...')",
                        "answerReasonVi": "Đáp án A là bẫy 'People assume we're expanding the café'; lý do thật đứng sau 'but actually': lắp cửa thông gió độ ẩm tự động cho lan nhiệt đới → B.",
                        "evidenceQuote": "but actually we're installing automated humidity vents to protect our rare tropical orchids.",
                        "evidenceId": "c19-l1-p2-l2",
                        "passageOrPartIndex": 1,
                        "distractorNoteVi": "Cụm 'People assume...' báo hiệu thông tin ngay sau đó là BẪY!"
                    }
                },
                {
                    "id": "c19-l1-q6",
                    "number": 6,
                    "prompt": "What task will volunteers perform at the Rose Pavilion?",
                    "options": [
                        {"key": "A", "label": "Answer visitor questions about organic composting"},
                        {"key": "B", "label": "Plant forty new mountain shrubs"},
                        {"key": "C", "label": "Hand out free vegetable seeds"}
                    ],
                    "correctAnswer": "A",
                    "explanation": {
                        "ruleOrType": "Part 2 — Nối địa điểm với nhiệm vụ",
                        "answerReasonVi": "Tại Rose Pavilion cần hướng dẫn viên trả lời câu hỏi về 'organic composting' → A.",
                        "evidenceQuote": "the Rose Pavilion needs guides to answer visitor questions about organic composting",
                        "evidenceId": "c19-l1-p2-l3",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c19-l1-q7",
                    "number": 7,
                    "prompt": "What do volunteers need to check at the Alpine Rockery?",
                    "options": [
                        {"key": "A", "label": "Watering hoses"},
                        {"key": "B", "label": "Weatherproof plant labels/signs"},
                        {"key": "C", "label": "Volunteer vests"}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 2 — Chi tiết khu Alpine Rockery",
                        "answerReasonVi": "Vườn Đá Núi Cao cần tình nguyện viên kiểm tra 'the weatherproof signs' → B.",
                        "evidenceQuote": "the Alpine Rockery ... needs volunteers to check the weatherproof signs.",
                        "evidenceId": "c19-l1-p2-l3",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "c19-l1-q8",
                    "number": 8,
                    "prompt": "What is the NEW closing time of the lakeside Seed Library?",
                    "options": [
                        {"key": "A", "label": "3:00 P.M."},
                        {"key": "B", "label": "4:00 P.M."},
                        {"key": "C", "label": "5:00 P.M."}
                    ],
                    "correctAnswer": "C",
                    "explanation": {
                        "ruleOrType": "Part 2 — Bẫy giờ cũ vs giờ mới ('used to... now...')",
                        "answerReasonVi": "3:00 P.M. là giờ đóng cửa CŨ ('used to close at three'); giờ MỚI là 'now stays open until five P.M.' → C.",
                        "evidenceQuote": "which used to close at three—now stays open until five P.M.",
                        "evidenceId": "c19-l1-p2-l4",
                        "passageOrPartIndex": 1,
                        "distractorNoteVi": "'used to' chỉ quá khứ đã thay đổi — luôn chờ thông tin sau chữ 'now'!"
                    }
                }
            ]
        },
        {
            "id": "c19-l1-g3",
            "passageOrPartIndex": 2,
            "title": "Part 3 • Questions 9–12 (Tutorial Discussion)",
            "questionRange": "9, 11–12",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, or C.",
            "questions": [
                {
                    "id": "c19-l1-q9",
                    "number": 9,
                    "prompt": "What surprised Priya most about the estuary sediment samples?",
                    "options": [
                        {"key": "A", "label": "Plastic bottle fragments made up most of the waste."},
                        {"key": "B", "label": "Over 70% of fibers originated from synthetic laundry textiles."},
                        {"key": "C", "label": "No microplastics were found in the open beach samples."}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 3 — Bẫy kỳ vọng ngược ('I expected... yet...')",
                        "answerReasonVi": "Priya vốn nghĩ mảnh chai nhựa chiếm đa số (A — distractor), nhưng thực tế trên 70% là sợi từ vải tổng hợp giặt giũ → B.",
                        "evidenceQuote": "I expected plastic bottle fragments to dominate, yet over seventy percent of the fibers under the microscope came from synthetic laundry textiles!",
                        "evidenceId": "c19-l1-p3-l2",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "c19-l1-q11",
                    "number": 11,
                    "prompt": "Why do Liam and Priya decide to include Henderson's 2021 paper?",
                    "options": [
                        {"key": "A", "label": "Its mathematical equations are very easy to explain."},
                        {"key": "B", "label": "Its coastal mapping method matches their estuary layout."},
                        {"key": "C", "label": "Dr. Patel was a co-author on the paper."}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 3 — Bẫy phủ định ('not because... but because...')",
                        "answerReasonVi": "Liam bác bỏ A ('not because his equations were simple, they were actually brutal') và chọn B ('his coastal mapping technique directly matches our estuary layout').",
                        "evidenceQuote": "because his coastal mapping technique directly matches our estuary layout.",
                        "evidenceId": "c19-l1-p3-l5",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "c19-l1-q12",
                    "number": 12,
                    "prompt": "How does Liam describe the equations in Henderson's 2021 paper?",
                    "options": [
                        {"key": "A", "label": "Outdated"},
                        {"key": "B", "label": "Extremely difficult"},
                        {"key": "C", "label": "Incomplete"}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 3 — Paraphrase thái độ ('brutal' = extremely difficult)",
                        "answerReasonVi": "Liam nhận xét các công thức của Henderson 'were actually brutal' (= extremely difficult) → B.",
                        "evidenceQuote": "not because his equations were simple, they were actually brutal",
                        "evidenceId": "c19-l1-p3-l5",
                        "passageOrPartIndex": 2
                    }
                }
            ]
        },
        {
            "id": "c19-l1-g4",
            "passageOrPartIndex": 2,
            "title": "Part 3 • Question 10 (Choose TWO Letters)",
            "questionRange": "10",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO methodology weaknesses do the students decide to report?",
            "questions": [
                {
                    "id": "c19-l1-q10",
                    "number": 10,
                    "prompt": "Select TWO weaknesses mentioned by Priya:",
                    "maxSelect": 2,
                    "options": [
                        {"key": "A", "label": "Poorly calibrated laboratory microscope"},
                        {"key": "B", "label": "Samples were collected only in dry weather"},
                        {"key": "C", "label": "A relatively small sample size (12 jars)"},
                        {"key": "D", "label": "Missing estuary tide charts"},
                        {"key": "E", "label": "Contaminated plastic collection bags"}
                    ],
                    "correctAnswer": ["B", "C"],
                    "explanation": {
                        "ruleOrType": "Part 3 — Choose TWO Letters (loại bẫy A)",
                        "answerReasonVi": "Priya khẳng định kính hiển vi hoàn hảo (loại A), còn 2 điểm yếu là chỉ lấy mẫu lúc trời khô (B) và cỡ mẫu nhỏ 12 lọ (C).",
                        "evidenceQuote": "we only sampled during dry weather, and our sample size of twelve jars was fairly small.",
                        "evidenceId": "c19-l1-p3-l4",
                        "passageOrPartIndex": 2
                    }
                }
            ]
        },
        {
            "id": "c19-l1-g5",
            "passageOrPartIndex": 3,
            "title": "Part 4 • Questions 13–16 (Lecture Note Completion)",
            "questionRange": "13–16",
            "type": "fill-blank",
            "instruction": "Complete the lecture notes below. Write ONE WORD ONLY for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                {
                    "id": "c19-l1-q13",
                    "number": 13,
                    "prompt": "In 2007, physicist Nico Declercq showed that stepped rows of _______ seats act as a natural acoustic filter.",
                    "correctAnswer": "limestone",
                    "acceptedAnswers": ["limestone"],
                    "explanation": {
                        "ruleOrType": "Part 4 — Lecture Note Completion",
                        "answerReasonVi": "Giảng viên nhấn mạnh vật liệu bậc ghế là 'carved limestone seats' → 'limestone'.",
                        "evidenceQuote": "the stepped rows of carved limestone seats act as a natural acoustic filter",
                        "evidenceId": "c19-l1-p4-l3",
                        "passageOrPartIndex": 3
                    }
                },
                {
                    "id": "c19-l1-q14",
                    "number": 14,
                    "prompt": "The stepped rows suppress low-frequency background noise like crowd murmur and rustling _______.",
                    "correctAnswer": "trees",
                    "acceptedAnswers": ["trees"],
                    "explanation": {
                        "ruleOrType": "Part 4 — Danh từ song song",
                        "answerReasonVi": "Bài giảng nêu 'crowd murmur and rustling trees' → 'trees'.",
                        "evidenceQuote": "suppressing low-frequency background noise such as crowd murmur and rustling trees.",
                        "evidenceId": "c19-l1-p4-l3",
                        "passageOrPartIndex": 3
                    }
                },
                {
                    "id": "c19-l1-q15",
                    "number": 15,
                    "prompt": "The human brain automatically restores missing low speech frequencies via an effect called _______ pitch.",
                    "correctAnswer": "virtual",
                    "acceptedAnswers": ["virtual"],
                    "explanation": {
                        "ruleOrType": "Part 4 — Thuật ngữ học thuật ('known as ...')",
                        "answerReasonVi": "Cụm báo hiệu 'known as virtual pitch' → điền 'virtual'.",
                        "evidenceQuote": "a psychoacoustic effect known as virtual pitch.",
                        "evidenceId": "c19-l1-p4-l4",
                        "passageOrPartIndex": 3
                    }
                },
                {
                    "id": "c19-l1-q16",
                    "number": 16,
                    "prompt": "Modern stadiums cannot easily copy this clarity because padded _______ seats absorb mid-range sound reflections.",
                    "correctAnswer": "plastic",
                    "acceptedAnswers": ["plastic"],
                    "explanation": {
                        "ruleOrType": "Part 4 — Nguyên nhân đối lập",
                        "answerReasonVi": "Giảng viên nêu rõ 'padded plastic seats absorb the very mid-range reflections' → 'plastic'.",
                        "evidenceQuote": "padded plastic seats absorb the very mid-range reflections that bare stone preserves.",
                        "evidenceId": "c19-l1-p4-l5",
                        "passageOrPartIndex": 3
                    }
                }
            ]
        }
    ]
}

# ==================== LISTENING TEST 2: RECENT ACTUAL 2025 TEST 1 ====================
ACTUAL2025_LISTENING = {
    "id": "actual-2025-test-1-listening",
    "title": "Recent Actual IELTS 2025 — Test 1 (Listening)",
    "series": "Recent Actual",
    "bookLabel": "Actual 2025",
    "year": 2025,
    "difficulty": "Band 7.0–8.0",
    "totalQuestions": 12,
    "durationMinutes": 30,
    "description": "Đề Listening xu hướng thi thật 2025 gồm 4 Part (Đặt phòng Eco-Lodge, Bảo tàng Hàng hải, Thảo luận Giáo dục Song ngữ, Bài giảng Robot Mô phỏng Sinh học Biển sâu).",
    "parts": [
        {
            "id": "a25-l1-p1",
            "partNumber": 1,
            "title": "Part 1: Pinecrest Eco-Lodge Weekend Reservation",
            "context": "A traveler calls an eco-lodge in Scotland to book a cabin and ask about guided forest walks.",
            "durationSec": 80,
            "script": [
                {"id": "a25-l1-p1-l1", "speaker": "Manager", "voiceGender": "male", "accent": "en-GB", "text": "Pinecrest Eco-Lodge, Gavin speaking. How may I help?", "vi": "Pinecrest Eco-Lodge, Gavin nghe máy. Tôi có thể giúp gì ạ?"},
                {"id": "a25-l1-p1-l2", "speaker": "Guest", "voiceGender": "female", "accent": "en-GB", "text": "Hello, I'd like to reserve a timber cabin for two nights starting Friday the fourteenth of August. Originally we planned on the seventh, but my sister couldn't get leave.", "vi": "Xin chào, tôi muốn đặt một căn nhà gỗ hai đêm bắt đầu từ thứ Sáu ngày 14 tháng Tám. Ban đầu chúng tôi tính đi ngày 7 nhưng em gái tôi không xin nghỉ phép được.", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [1]},
                {"id": "a25-l1-p1-l3", "speaker": "Manager", "voiceGender": "male", "accent": "en-GB", "text": "No problem, the fourteenth is available. Our Riverside Cabin is one hundred and forty pounds per night, which covers organic breakfast and bicycle hire.", "vi": "Không vấn đề gì, ngày 14 còn phòng. Nhà gỗ Ven Sông giá 140 bảng một đêm, đã gồm bữa sáng hữu cơ và thuê xe đạp.", "isAnswerCue": True, "questionNumbers": [2]},
                {"id": "a25-l1-p1-l4", "speaker": "Guest", "voiceGender": "female", "accent": "en-GB", "text": "Lovely! Do we need to pay a deposit right away?", "vi": "Tuyệt quá! Chúng tôi có cần đặt cọc ngay không?"},
                {"id": "a25-l1-p1-l5", "speaker": "Manager", "voiceGender": "male", "accent": "en-GB", "text": "Just a fifty-pound refundable deposit, and our postcode for your sat-nav is PH22 1RT—near the stone bridge.", "vi": "Chỉ cần đặt cọc hoàn lại 50 bảng, và mã bưu chính cho định vị xe là PH22 1RT—gần cây cầu đá.", "isAnswerCue": True, "questionNumbers": [3]}
            ]
        },
        {
            "id": "a25-l1-p2",
            "partNumber": 2,
            "title": "Part 2: Maritime Heritage Exhibition Audio Guide",
            "context": "A museum curator introduces three newly renovated galleries inside the National Maritime Wing.",
            "durationSec": 75,
            "script": [
                {"id": "a25-l1-p2-l1", "speaker": "Curator", "voiceGender": "female", "accent": "en-GB", "text": "Welcome to the newly renovated Maritime Heritage Wing. In Gallery One, you'll find authentic nineteenth-century brass compasses salvaged from merchant vessels—note that flash photography is strictly forbidden here to preserve original parchment charts.", "vi": "Chào mừng đến khu Di sản Hàng hải mới cải tạo. Tại Phòng 1 có các la bàn đồng thế kỷ 19 trục vớt từ tàu buôn—lưu ý tuyệt đối cấm chụp đèn flash để bảo quản hải đồ da dê gốc.", "isAnswerCue": True, "questionNumbers": [4]},
                {"id": "a25-l1-p2-l2", "speaker": "Curator", "voiceGender": "female", "accent": "en-GB", "text": "Moving to Gallery Two, our interactive storm simulator used to be restricted to school groups, but starting this spring it is open to all ticket holders every half hour.", "vi": "Sang Phòng 2, phòng mô phỏng bão tương tác trước đây chỉ dành cho đoàn học sinh, nhưng từ mùa xuân này đã mở cho mọi khách có vé mỗi nửa giờ.", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [5]},
                {"id": "a25-l1-p2-l3", "speaker": "Curator", "voiceGender": "female", "accent": "en-GB", "text": "Before leaving, visit the Harbor Rooftop Deck—the view of the working dry docks is complimentary with your general admission wristband.", "vi": "Trước khi ra về, hãy ghé Sân thượng Cảng—tầm nhìn xuống ụ tàu đang hoạt động được miễn phí kèm vòng tay vé phổ thông.", "isAnswerCue": True, "questionNumbers": [6]}
            ]
        },
        {
            "id": "a25-l1-p3",
            "partNumber": 3,
            "title": "Part 3: Seminar — Bilingual Primary Education Study",
            "context": "Two education postgraduates discuss designing classroom interviews for their dissertation.",
            "durationSec": 75,
            "script": [
                {"id": "a25-l1-p3-l1", "speaker": "Maya", "voiceGender": "female", "accent": "en-US", "text": "Sam, Dr. Lin suggested we trim our teacher questionnaire from forty questions down to twenty so staff actually complete it before half-term.", "vi": "Sam ơi, Tiến sĩ Lin khuyên rút bảng hỏi giáo viên từ 40 xuống 20 câu để thầy cô thực sự làm hết trước kỳ nghỉ giữa kỳ.", "isAnswerCue": True, "questionNumbers": [7]},
                {"id": "a25-l1-p3-l2", "speaker": "Sam", "voiceGender": "male", "accent": "en-GB", "text": "Makes sense. Also, rather than filming eight-year-olds in class—which requires complex parental consent—let's record audio-only reading sessions and keep every student's name anonymous.", "vi": "Hợp lý đấy. Ngoài ra, thay vì quay phim học sinh 8 tuổi trong lớp—vốn cần giấy đồng thuận phức tạp của phụ huynh—hãy chỉ ghi âm buổi đọc và ẩn danh tên mọi học sinh.", "isAnswerCue": True, "isDistractor": True, "questionNumbers": [8, 9]}
            ]
        },
        {
            "id": "a25-l1-p4",
            "partNumber": 4,
            "title": "Part 4: Lecture — Bio-Inspired Deep-Sea Robotics",
            "context": "A marine engineering lecturer explains how jellyfish and octopus anatomy inspires soft underwater robots.",
            "durationSec": 85,
            "script": [
                {"id": "a25-l1-p4-l1", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-US", "text": "Conventional steel submarines are heavy, noisy, and frighten shy marine species during coral-reef surveys.", "vi": "Tàu ngầm thép truyền thống nặng nề, ồn ào và làm hoảng sợ các loài sinh vật biển nhút nhát trong lúc khảo sát rạn san hô."},
                {"id": "a25-l1-p4-l2", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-US", "text": "To solve this, marine engineers have turned to soft silicone robots modeled on the graceful pulsing motion of jellyfish, allowing silent propulsion through delicate reefs.", "vi": "Để giải quyết vấn đề này, kỹ sư biển đã chuyển sang robot silicon mềm mô phỏng chuyển động co bóp uyển chuyển của sứa biển, giúp di chuyển êm ái qua các rạn san hô mong manh.", "isAnswerCue": True, "questionNumbers": [10]},
                {"id": "a25-l1-p4-l3", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-US", "text": "Unlike rigid metal hulls that risk crushing under extreme abyssal pressure, fluid-filled soft actuators equalize internal pressure naturally, eliminating bulky titanium casings.", "vi": "Khác với vỏ kim loại cứng dễ bị ép nát dưới áp suất đáy sâu cực lớn, cơ cấu mềm chứa chất lỏng tự cân bằng áp suất bên trong, loại bỏ lớp vỏ titan cồng kềnh.", "isAnswerCue": True, "questionNumbers": [11]},
                {"id": "a25-l1-p4-l4", "speaker": "Lecturer", "voiceGender": "male", "accent": "en-US", "text": "The remaining engineering bottleneck is battery endurance, since lithium cells lose efficiency rapidly in near-freezing deep-ocean water.", "vi": "Nút thắt kỹ thuật còn lại là thời lượng pin, vì pin lithium giảm hiệu suất nhanh chóng trong nước biển sâu gần đóng băng.", "isAnswerCue": True, "questionNumbers": [12]}
            ]
        }
    ],
    "questionGroups": [
        {
            "id": "a25-l1-g1",
            "passageOrPartIndex": 0,
            "title": "Part 1 • Questions 1–3 (Booking Notes)",
            "questionRange": "1–3",
            "type": "fill-blank",
            "instruction": "Write ONE WORD AND/OR A NUMBER for each answer.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                {
                    "id": "a25-l1-q1",
                    "number": 1,
                    "prompt": "Check-in date confirmed: August _______",
                    "correctAnswer": "14",
                    "acceptedAnswers": ["14", "14th", "fourteenth"],
                    "explanation": {
                        "ruleOrType": "Part 1 — Bẫy ngày dự định cũ (7th vs 14th)",
                        "answerReasonVi": "Ngày 7/8 là dự định cũ bị hủy ('Originally we planned on the seventh'); ngày đặt chính thức là 14/8.",
                        "evidenceQuote": "starting Friday the fourteenth of August. Originally we planned on the seventh",
                        "evidenceId": "a25-l1-p1-l2",
                        "passageOrPartIndex": 0,
                        "distractorNoteVi": "Cẩn thận bẫy 'Originally we planned on the seventh'!"
                    }
                },
                {
                    "id": "a25-l1-q2",
                    "number": 2,
                    "prompt": "Nightly rate (£140) includes organic breakfast and _______ hire.",
                    "correctAnswer": "bicycle",
                    "acceptedAnswers": ["bicycle", "bike"],
                    "explanation": {
                        "ruleOrType": "Part 1 — Dịch vụ bao gồm",
                        "answerReasonVi": "Quản lý nêu rõ 'covers organic breakfast and bicycle hire' → 'bicycle'.",
                        "evidenceQuote": "covers organic breakfast and bicycle hire.",
                        "evidenceId": "a25-l1-p1-l3",
                        "passageOrPartIndex": 0
                    }
                },
                {
                    "id": "a25-l1-q3",
                    "number": 3,
                    "prompt": "Refundable deposit required: £ _______",
                    "correctAnswer": "50",
                    "acceptedAnswers": ["50", "fifty"],
                    "explanation": {
                        "ruleOrType": "Part 1 — Số tiền đặt cọc",
                        "answerReasonVi": "Tiền cọc hoàn lại là 'fifty-pound refundable deposit' → '50'.",
                        "evidenceQuote": "Just a fifty-pound refundable deposit",
                        "evidenceId": "a25-l1-p1-l5",
                        "passageOrPartIndex": 0
                    }
                }
            ]
        },
        {
            "id": "a25-l1-g2",
            "passageOrPartIndex": 1,
            "title": "Part 2 • Questions 4–6 (Maritime Museum)",
            "questionRange": "4–6",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, or C.",
            "questions": [
                {
                    "id": "a25-l1-q4",
                    "number": 4,
                    "prompt": "Why is flash photography banned in Gallery One?",
                    "options": [
                        {"key": "A", "label": "To protect fragile original parchment charts"},
                        {"key": "B", "label": "To prevent glare off the brass compasses"},
                        {"key": "C", "label": "To avoid distracting school tour guides"}
                    ],
                    "correctAnswer": "A",
                    "explanation": {
                        "ruleOrType": "Part 2 — Mục đích quy định bảo tàng",
                        "answerReasonVi": "Cấm đèn flash 'to preserve original parchment charts' → A.",
                        "evidenceQuote": "flash photography is strictly forbidden here to preserve original parchment charts.",
                        "evidenceId": "a25-l1-p2-l1",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "a25-l1-q5",
                    "number": 5,
                    "prompt": "Who can now access the Gallery Two storm simulator?",
                    "options": [
                        {"key": "A", "label": "Only booked school groups"},
                        {"key": "B", "label": "All museum ticket holders every 30 minutes"},
                        {"key": "C", "label": "Annual museum members only"}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 2 — Bẫy quy định cũ ('used to be restricted')",
                        "answerReasonVi": "Trước kia chỉ cho đoàn học sinh (A — distractor), từ mùa xuân này mở cho mọi khách có vé mỗi nửa giờ → B.",
                        "evidenceQuote": "starting this spring it is open to all ticket holders every half hour.",
                        "evidenceId": "a25-l1-p2-l2",
                        "passageOrPartIndex": 1
                    }
                },
                {
                    "id": "a25-l1-q6",
                    "number": 6,
                    "prompt": "What is stated about the Harbor Rooftop Deck?",
                    "options": [
                        {"key": "A", "label": "It requires a £5 upgrade ticket."},
                        {"key": "B", "label": "It is free with a general admission wristband."},
                        {"key": "C", "label": "It closes during dry-dock repairs."}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 2 — Paraphrase ('complimentary' = free)",
                        "answerReasonVi": "Sân thượng cảng 'is complimentary with your general admission wristband' → B.",
                        "evidenceQuote": "the view of the working dry docks is complimentary with your general admission wristband.",
                        "evidenceId": "a25-l1-p2-l3",
                        "passageOrPartIndex": 1
                    }
                }
            ]
        },
        {
            "id": "a25-l1-g3",
            "passageOrPartIndex": 2,
            "title": "Part 3 • Questions 7–9 (Research Planning)",
            "questionRange": "7–9",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, or C.",
            "questions": [
                {
                    "id": "a25-l1-q7",
                    "number": 7,
                    "prompt": "Why did Dr. Lin advise shortening the teacher questionnaire to 20 questions?",
                    "options": [
                        {"key": "A", "label": "To reduce printing expenses"},
                        {"key": "B", "label": "To improve completion rates before half-term"},
                        {"key": "C", "label": "Because twenty questions were irrelevant"}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 3 — Lý do rút gọn bảng hỏi",
                        "answerReasonVi": "Rút xuống 20 câu 'so staff actually complete it before half-term' → B.",
                        "evidenceQuote": "trim our teacher questionnaire from forty questions down to twenty so staff actually complete it before half-term.",
                        "evidenceId": "a25-l1-p3-l1",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "a25-l1-q8",
                    "number": 8,
                    "prompt": "Why do the students decide NOT to film children in class?",
                    "options": [
                        {"key": "A", "label": "The school lacks video cameras."},
                        {"key": "B", "label": "Filming requires complicated parental consent paperwork."},
                        {"key": "C", "label": "Children refuse to speak on camera."}
                    ],
                    "correctAnswer": "B",
                    "explanation": {
                        "ruleOrType": "Part 3 — Biện pháp nghiên cứu",
                        "answerReasonVi": "Sam giải thích không quay phim vì 'requires complex parental consent' → B.",
                        "evidenceQuote": "rather than filming eight-year-olds in class—which requires complex parental consent",
                        "evidenceId": "a25-l1-p3-l2",
                        "passageOrPartIndex": 2
                    }
                },
                {
                    "id": "a25-l1-q9",
                    "number": 9,
                    "prompt": "What method will they use instead for student reading sessions?",
                    "options": [
                        {"key": "A", "label": "Audio-only recordings with anonymous names"},
                        {"key": "B", "label": "Written essays graded by parents"},
                        {"key": "C", "label": "Online video calls after school"}
                    ],
                    "correctAnswer": "A",
                    "explanation": {
                        "ruleOrType": "Part 3 — Phương án thay thế",
                        "answerReasonVi": "Sam đề xuất 'record audio-only reading sessions and keep every student's name anonymous' → A.",
                        "evidenceQuote": "let's record audio-only reading sessions and keep every student's name anonymous.",
                        "evidenceId": "a25-l1-p3-l2",
                        "passageOrPartIndex": 2
                    }
                }
            ]
        },
        {
            "id": "a25-l1-g4",
            "passageOrPartIndex": 3,
            "title": "Part 4 • Questions 10–12 (Deep-Sea Robotics Lecture)",
            "questionRange": "10–12",
            "type": "fill-blank",
            "instruction": "Complete the lecture notes below. Write ONE WORD ONLY for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                {
                    "id": "a25-l1-q10",
                    "number": 10,
                    "prompt": "Soft silicone robots imitate the pulsing propulsion of _______ to move silently over reefs.",
                    "correctAnswer": "jellyfish",
                    "acceptedAnswers": ["jellyfish"],
                    "explanation": {
                        "ruleOrType": "Part 4 — Lecture Note Completion",
                        "answerReasonVi": "Bài giảng nêu 'modeled on the graceful pulsing motion of jellyfish' → 'jellyfish'.",
                        "evidenceQuote": "soft silicone robots modeled on the graceful pulsing motion of jellyfish",
                        "evidenceId": "a25-l1-p4-l2",
                        "passageOrPartIndex": 3
                    }
                },
                {
                    "id": "a25-l1-q11",
                    "number": 11,
                    "prompt": "Fluid-filled actuators equalize pressure naturally, removing the need for heavy _______ casings.",
                    "correctAnswer": "titanium",
                    "acceptedAnswers": ["titanium"],
                    "explanation": {
                        "ruleOrType": "Part 4 — Vật liệu",
                        "answerReasonVi": "Giảng viên nói 'eliminating bulky titanium casings' → 'titanium'.",
                        "evidenceQuote": "eliminating bulky titanium casings.",
                        "evidenceId": "a25-l1-p4-l3",
                        "passageOrPartIndex": 3
                    }
                },
                {
                    "id": "a25-l1-q12",
                    "number": 12,
                    "prompt": "The main unresolved technical challenge is _______ endurance in near-freezing water.",
                    "correctAnswer": "battery",
                    "acceptedAnswers": ["battery"],
                    "explanation": {
                        "ruleOrType": "Part 4 — Hạn chế kỹ thuật",
                        "answerReasonVi": "Câu cuối nêu 'The remaining engineering bottleneck is battery endurance' → 'battery'.",
                        "evidenceQuote": "The remaining engineering bottleneck is battery endurance, since lithium cells lose efficiency rapidly",
                        "evidenceId": "a25-l1-p4-l4",
                        "passageOrPartIndex": 3
                    }
                }
            ]
        }
    ]
}

# ==================== CATALOG (CAMBRIDGE 10-21 & RECENT ACTUAL) ====================
CATALOG = [
    {
        "id": "cam-19-test-1-reading",
        "title": "Cambridge IELTS 19 — Test 1 (Academic Reading)",
        "series": "Cambridge",
        "bookLabel": "Cambridge 19",
        "bookNumber": 19,
        "year": 2024,
        "skill": "reading",
        "moduleType": "Academic",
        "difficulty": "Band 6.5–7.5",
        "questionCount": 18,
        "durationMinutes": 60,
        "topics": ["Vertical Farming", "Bird Navigation", "Algorithm Aversion"],
        "status": "ready",
        "file": "reading/cam-19-test-1-reading.json"
    },
    {
        "id": "cam-20-test-1-reading",
        "title": "Cambridge IELTS 20 — Test 1 (Academic Reading)",
        "series": "Cambridge",
        "bookLabel": "Cambridge 20",
        "bookNumber": 20,
        "year": 2025,
        "skill": "reading",
        "moduleType": "Academic",
        "difficulty": "Band 7.0–8.0",
        "questionCount": 15,
        "durationMinutes": 60,
        "topics": ["Roman Concrete", "Sleep & Memory", "Urban Rewilding"],
        "status": "ready",
        "file": "reading/cam-20-test-1-reading.json"
    },
    {
        "id": "cam-19-test-1-listening",
        "title": "Cambridge IELTS 19 — Test 1 (Listening)",
        "series": "Cambridge",
        "bookLabel": "Cambridge 19",
        "bookNumber": 19,
        "year": 2024,
        "skill": "listening",
        "difficulty": "Band 6.5–7.5",
        "questionCount": 16,
        "durationMinutes": 30,
        "topics": ["Sports Centre", "Botanical Gardens", "Microplastics", "Greek Theatres"],
        "status": "ready",
        "file": "listening/cam-19-test-1-listening.json"
    },
    {
        "id": "actual-2025-test-1-listening",
        "title": "Recent Actual IELTS 2025 — Test 1 (Listening)",
        "series": "Recent Actual",
        "bookLabel": "Actual 2025",
        "year": 2025,
        "skill": "listening",
        "difficulty": "Band 7.0–8.0",
        "questionCount": 12,
        "durationMinutes": 30,
        "topics": ["Eco-Lodge", "Maritime Museum", "Bilingual Study", "Deep-Sea Robotics"],
        "status": "ready",
        "file": "listening/actual-2025-test-1-listening.json"
    },
    {
        "id": "ielts-writing-bank",
        "title": "IELTS Writing Bank — Task 1 & Task 2 (16 đề chấm AI Band 9.0)",
        "series": "Recent Actual",
        "bookLabel": "Actual 2024–2026",
        "year": 2026,
        "skill": "writing",
        "moduleType": "Academic",
        "difficulty": "Band 6.0–8.0+",
        "questionCount": 16,
        "durationMinutes": 60,
        "topics": ["Charts & Tables", "Process & Maps", "5 Essay Types"],
        "status": "ready"
    },
    {
        "id": "cam-21-test-1-reading",
        "title": "Cambridge IELTS 21 — Test 1 (Academic Reading)",
        "series": "Cambridge",
        "bookLabel": "Cambridge 21",
        "bookNumber": 21,
        "year": 2026,
        "skill": "reading",
        "moduleType": "Academic",
        "difficulty": "Band 7.0–8.5",
        "questionCount": 40,
        "durationMinutes": 60,
        "topics": ["Bioluminescent Architecture", "Arctic Shipping", "Cognitive Load"],
        "status": "coming-soon"
    },
    {
        "id": "cam-18-test-2-reading",
        "title": "Cambridge IELTS 18 — Test 2 (Academic Reading)",
        "series": "Cambridge",
        "bookLabel": "Cambridge 18",
        "bookNumber": 18,
        "year": 2023,
        "skill": "reading",
        "moduleType": "Academic",
        "difficulty": "Band 6.5–7.5",
        "questionCount": 40,
        "durationMinutes": 60,
        "topics": ["Stonehenge Builders", "Living with AI", "Ideal City Planning"],
        "status": "coming-soon"
    },
    {
        "id": "cam-17-test-1-listening",
        "title": "Cambridge IELTS 17 — Test 1 (Listening)",
        "series": "Cambridge",
        "bookLabel": "Cambridge 17",
        "bookNumber": 17,
        "year": 2022,
        "skill": "listening",
        "difficulty": "Band 6.0–7.0",
        "questionCount": 40,
        "durationMinutes": 30,
        "topics": ["Buckworth Conservation", "Boat Trip", "Work Experience", "Labyrinths"],
        "status": "coming-soon"
    },
    {
        "id": "cam-15-test-1-reading",
        "title": "Cambridge IELTS 15 — Test 1 (Academic Reading)",
        "series": "Cambridge",
        "bookLabel": "Cambridge 15",
        "bookNumber": 15,
        "year": 2020,
        "skill": "reading",
        "moduleType": "Academic",
        "difficulty": "Band 6.0–7.0",
        "questionCount": 40,
        "durationMinutes": 60,
        "topics": ["Nutmeg Trade", "Driverless Cars", "What is Exploration?"],
        "status": "coming-soon"
    },
    {
        "id": "cam-10-test-1-listening",
        "title": "Cambridge IELTS 10 — Test 1 (Listening)",
        "series": "Cambridge",
        "bookLabel": "Cambridge 10",
        "bookNumber": 10,
        "year": 2015,
        "skill": "listening",
        "difficulty": "Band 5.5–6.5",
        "questionCount": 40,
        "durationMinutes": 30,
        "topics": ["Self-Drive Tours", "Fitness Club", "Global Design", "Spirit Bear"],
        "status": "coming-soon"
    }
]


def main() -> None:
    write_json(IELTS_DIR / "ielts-catalog.json", CATALOG)
    write_json(READ_DIR / "cam-19-test-1-reading.json", CAM19_READING)
    write_json(READ_DIR / "cam-20-test-1-reading.json", CAM20_READING)
    write_json(LIST_DIR / "cam-19-test-1-listening.json", CAM19_LISTENING)
    write_json(LIST_DIR / "actual-2025-test-1-listening.json", ACTUAL2025_LISTENING)
    print(f"Generated IELTS catalog ({len(CATALOG)} entries) + 2 Reading tests + 2 Listening tests!")


if __name__ == "__main__":
    main()
