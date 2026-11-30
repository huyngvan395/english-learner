#!/usr/bin/env python3
"""
Generate 4 IELTS Listening practice topic JSON files (Part 1-4) and build
public/data/ielts/practice/practice-meta.json aggregating all 11 topics
(7 Reading + 4 Listening).
"""
import json
import os
from pathlib import Path

OUT_DIR = Path("public/data/ielts/practice")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def build_listening_topics():
    # =========================================================================
    # LISTENING PART 1: FORM & NOTE COMPLETION (3 drills, 12 questions)
    # =========================================================================
    part1 = {
        "id": "listening-part1",
        "skill": "listening",
        "order": 1,
        "title": "Part 1: Form & Note Completion (Bẫy sửa thông tin)",
        "shortTitle": "Part 1: Form & Bẫy sửa lời",
        "badge": "PART 1 • DỄ GHI ĐIỂM",
        "subtitle": "Hội thoại đời sống 2 người: điền tên đánh vần, mã bưu điện, ngày tháng, giá tiền và tránh bẫy tự sửa lời phút chót.",
        "file": "listening-part1.json",
        "drillCount": 3,
        "questionCount": 12,
        "strategy": {
            "summary5s": "Nghe chính xác chi tiết thực tế (tên, số, ngày, giá) và LUÔN chờ thêm 1–2 giây đề phòng người nói tự sửa lại thông tin vừa nêu.",
            "inOrder": True,
            "orderNoteVi": "100% đáp án xuất hiện đúng theo thứ tự từ trên xuống dưới của biểu mẫu (Form).",
            "steps": [
                {
                    "title": "Bước 1: Dự đoán loại từ & giới hạn từ (Word Limit)",
                    "detailVi": "Đọc kỹ giới hạn (ví dụ: ONE WORD AND/OR A NUMBER). Nhìn từ trước/sau chỗ trống để đoán sẵn cần nghe tên riêng, ngày tháng, giá tiền hay danh từ."
                },
                {
                    "title": "Bước 2: Bắt tín hiệu đánh vần & chữ số dễ nhầm",
                    "detailVi": "Cảnh giác cặp chữ dễ nhầm: A/E/I, G/J, M/N, B/P, và double letters (double L = LL). Chú ý 'oh' = số 0 trong số điện thoại/mã số."
                },
                {
                    "title": "Bước 3: Chờ xác nhận cuối cùng (Distractor Check)",
                    "detailVi": "Khi nghe thấy một con số hoặc ngày tháng, ĐỪNG vội bỏ qua câu tiếp theo — rất hay có 'Oh sorry, I meant...' hoặc 'Actually, that one is full'."
                }
            ],
            "classicTraps": [
                {
                    "title": "Bẫy tự sửa thông tin (Self-correction)",
                    "detailVi": "Người nói đưa ra ngày/giá/mã đầu tiên rồi lập tức đính chính bằng 'Oh wait', 'Actually', 'Sorry, that's my old postcode'."
                },
                {
                    "title": "Bẫy đánh vần gần giống",
                    "detailVi": "Nhân viên đoán cách viết phổ biến ('Is that K-E-L-L-Y?') và khách sửa lại ('Actually, there is an E before the Y: K-E-L-L-E-Y')."
                },
                {
                    "title": "Bẫy giá gốc vs giá ưu đãi / tiền cọc",
                    "detailVi": "Câu hỏi hỏi 'Deposit' (tiền cọc) hoặc 'Discounted rate' (giá giảm), nhưng băng đọc cả giá gốc để gây nhiễu."
                }
            ],
            "keySignals": [
                "Actually, sorry...",
                "Oh wait, that was...",
                "With a double...",
                "No, I meant...",
                "That's fully booked"
            ]
        },
        "drills": [
            {
                "id": "lp1-d1",
                "title": "Bài nghe 1: Đăng ký hội viên Lakeside Sports Centre",
                "context": "Một khách hàng gọi điện đăng ký gói tập thể thao mới với nhân viên lễ tân.",
                "accentLabel": "UK & US Voices",
                "instruction": "Write ONE WORD AND/OR A NUMBER for each answer.",
                "wordLimit": "ONE WORD AND/OR A NUMBER",
                "script": [
                    {
                        "id": "lp1-d1-s1",
                        "speaker": "Receptionist",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Good morning, Lakeside Sports Centre. How can I help you today?",
                        "vi": "Chào buổi sáng, Trung tâm Thể thao Lakeside. Tôi có thể giúp gì cho anh hôm nay?"
                    },
                    {
                        "id": "lp1-d1-s2",
                        "speaker": "Caller",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Hi, I'd like to sign up for an annual gym and swimming membership, please.",
                        "vi": "Chào chị, tôi muốn đăng ký gói hội viên phòng gym và bơi lội theo năm."
                    },
                    {
                        "id": "lp1-d1-s3",
                        "speaker": "Receptionist",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Certainly. Can I take your surname first? Is that Kelly, K-E-L-L-Y?",
                        "vi": "Chắc chắn rồi. Tôi xin họ của anh trước nhé? Là Kelly, K-E-L-L-Y phải không?",
                        "isDistractor": True,
                        "questionNumbers": [1]
                    },
                    {
                        "id": "lp1-d1-s4",
                        "speaker": "Caller",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Nearly, but there's an extra E before the Y. So it's K-E-L-L-E-Y, Daniel Kelley.",
                        "vi": "Gần đúng rồi, nhưng có thêm chữ E trước chữ Y nữa. Nên là K-E-L-L-E-Y, Daniel Kelley.",
                        "isAnswerCue": True,
                        "questionNumbers": [1]
                    },
                    {
                        "id": "lp1-d1-s5",
                        "speaker": "Receptionist",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Got it, thank you. And what is your current postcode for our registration form?",
                        "vi": "Tôi ghi nhận rồi, cảm ơn anh. Và mã bưu điện hiện tại của anh cho mẫu đăng ký là gì ạ?"
                    },
                    {
                        "id": "lp1-d1-s6",
                        "speaker": "Caller",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "It's NW4 6PR. Oh, hang on, sorry — that's my old flat! I moved last month, so my new postcode is NW4 8TR.",
                        "vi": "Là NW4 6PR. Ồ, khoan đã, xin lỗi — đó là căn hộ cũ của tôi! Tôi chuyển nhà tháng trước nên mã bưu điện mới là NW4 8TR.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [2]
                    },
                    {
                        "id": "lp1-d1-s7",
                        "speaker": "Receptionist",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "No problem at all, NW4 8TR. Now, when would you like your induction session? We had a slot on the eleventh of October, but someone just took it. The next available date is the eighteenth of October.",
                        "vi": "Không sao đâu ạ, NW4 8TR. Giờ anh muốn buổi hướng dẫn ban đầu vào ngày nào? Bên tôi có một suất ngày 11 tháng 10 nhưng vừa có người đặt mất. Ngày trống tiếp theo là 18 tháng 10.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [3]
                    },
                    {
                        "id": "lp1-d1-s8",
                        "speaker": "Caller",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "The eighteenth of October works great for me. And how much is the annual fee? I saw three hundred and ninety pounds on your poster.",
                        "vi": "Ngày 18 tháng 10 rất tiện cho tôi. Và phí thường niên là bao nhiêu ạ? Tôi thấy ghi 390 bảng trên áp phích.",
                        "isDistractor": True,
                        "questionNumbers": [4]
                    },
                    {
                        "id": "lp1-d1-s9",
                        "speaker": "Receptionist",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "That's our standard rate, yes, but because you live in the local borough, you qualify for the resident discount, bringing the total down to three hundred and forty-five pounds.",
                        "vi": "Đó là mức giá tiêu chuẩn ạ, nhưng vì anh sống trong quận địa phương nên anh đủ điều kiện hưởng ưu đãi cư dân, giảm tổng cộng còn 345 bảng.",
                        "isAnswerCue": True,
                        "questionNumbers": [4]
                    }
                ],
                "questions": [
                    {
                        "id": "lp1-q1",
                        "number": 1,
                        "type": "fill-blank",
                        "prompt": "Member Surname: Daniel ______",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "Kelley",
                        "acceptedAnswers": ["Kelley", "KELLEY", "kelley"],
                        "evidenceQuote": "there's an extra E before the Y. So it's K-E-L-L-E-Y, Daniel Kelley.",
                        "evidenceSentenceId": "lp1-d1-s4",
                        "paraphraseMap": [
                            {"inQuestion": "Member Surname", "inPassage": "take your surname... K-E-L-L-E-Y", "meaningVi": "Họ của hội viên (chú ý chữ E trước Y)"}
                        ],
                        "explanation": "Nhân viên đoán là K-E-L-L-Y (bẫy), nhưng khách hàng đính chính ngay rằng có thêm chữ E trước chữ Y → **Kelley**.",
                        "trapNoteVi": "Bẫy đánh vần: Không ghi theo phỏng đoán đầu tiên 'Kelly' của lễ tân mà phải nghe trọn vẹn phần khách đánh vần lại."
                    },
                    {
                        "id": "lp1-q2",
                        "number": 2,
                        "type": "fill-blank",
                        "prompt": "Current Postcode: ______",
                        "wordLimit": "A POSTCODE",
                        "answer": "NW4 8TR",
                        "acceptedAnswers": ["NW4 8TR", "NW48TR", "nw4 8tr", "nw48tr"],
                        "evidenceQuote": "I moved last month, so my new postcode is NW4 8TR.",
                        "evidenceSentenceId": "lp1-d1-s6",
                        "paraphraseMap": [
                            {"inQuestion": "Current Postcode", "inPassage": "my new postcode is NW4 8TR", "meaningVi": "Mã bưu điện hiện tại = mã bưu điện mới sau khi chuyển nhà"}
                        ],
                        "explanation": "Khách hàng lỡ đọc mã cũ `NW4 6PR` rồi tự sửa bằng cụm báo hiệu `'Oh, hang on, sorry — that's my old flat!'` và cung cấp mã mới **NW4 8TR**.",
                        "trapNoteVi": "Bẫy tự sửa lời (Self-correction): Tín hiệu 'Oh, hang on, sorry' phủ định hoàn toàn thông tin ngay trước đó."
                    },
                    {
                        "id": "lp1-q3",
                        "number": 3,
                        "type": "fill-blank",
                        "prompt": "Induction Session Date: ______ October",
                        "wordLimit": "A NUMBER / ORDINAL",
                        "answer": "18",
                        "acceptedAnswers": ["18", "18th", "eighteenth"],
                        "evidenceQuote": "The next available date is the eighteenth of October.",
                        "evidenceSentenceId": "lp1-d1-s7",
                        "paraphraseMap": [
                            {"inQuestion": "Induction Session Date", "inPassage": "next available date is the eighteenth of October", "meaningVi": "Ngày trống tiếp theo cho buổi hướng dẫn là 18/10"}
                        ],
                        "explanation": "Ngày 11/10 (`eleventh`) đã có người đặt mất (`someone just took it`), nên ngày được chốt là **18** (hoặc `18th`). Chú ý câu hỏi đã có sẵn từ `October` nên chỉ điền số ngày.",
                        "trapNoteVi": "Bẫy suất đã hết: Luôn nghe xem ngày nhắc đầu tiên còn trống hay đã bị đặt rồi."
                    },
                    {
                        "id": "lp1-q4",
                        "number": 4,
                        "type": "fill-blank",
                        "prompt": "Total Annual Fee to Pay: £______",
                        "wordLimit": "A NUMBER",
                        "answer": "345",
                        "acceptedAnswers": ["345", "£345"],
                        "evidenceQuote": "bringing the total down to three hundred and forty-five pounds.",
                        "evidenceSentenceId": "lp1-d1-s9",
                        "paraphraseMap": [
                            {"inQuestion": "Total Annual Fee to Pay", "inPassage": "bringing the total down to three hundred and forty-five pounds", "meaningVi": "Tổng phí thực đóng sau giảm giá cư dân"}
                        ],
                        "explanation": "Mức `£390` là giá tiêu chuẩn trên poster, nhưng anh được giảm giá cư dân địa phương nên tổng thực đóng là **345**.",
                        "trapNoteVi": "Bẫy giá gốc vs giá sau ưu đãi: Phí phải trả cuối cùng mới là đáp án."
                    }
                ]
            },
            {
                "id": "lp1-d2",
                "title": "Bài nghe 2: Đặt lịch khám tại Oakwood Dental Clinic",
                "context": "Bệnh nhân gọi điện đặt lịch khám răng và cung cấp địa chỉ, mã hồ sơ cùng yêu cầu điều trị.",
                "accentLabel": "UK & US Voices",
                "instruction": "Write ONE WORD AND/OR A NUMBER for each answer.",
                "wordLimit": "ONE WORD AND/OR A NUMBER",
                "script": [
                    {
                        "id": "lp1-d2-s1",
                        "speaker": "Clinic Staff",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Oakwood Dental Clinic, Mark speaking. How may I assist you?",
                        "vi": "Phòng khám Nha khoa Oakwood, Mark nghe máy. Tôi có thể giúp gì cho chị?"
                    },
                    {
                        "id": "lp1-d2-s2",
                        "speaker": "Patient",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Hello, I'm a new patient and I need to book an appointment this week. My address is twenty-four Brampton Road — that's B-R-A-M-P-T-O-N.",
                        "vi": "Xin chào, tôi là bệnh nhân mới và cần đặt lịch hẹn tuần này. Địa chỉ của tôi là số 24 đường Brampton — đánh vần là B-R-A-M-P-T-O-N.",
                        "isAnswerCue": True,
                        "questionNumbers": [5]
                    },
                    {
                        "id": "lp1-d2-s3",
                        "speaker": "Clinic Staff",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Thanks. Let me generate a patient reference code for you. It starts with D-C, followed by seven, four, two. Wait — let me check the screen... yes, D-C-7-4-2.",
                        "vi": "Cảm ơn chị. Để tôi tạo mã hồ sơ bệnh nhân cho chị. Bắt đầu bằng D-C, theo sau là 7, 4, 2. Khoan để tôi xem lại màn hình... đúng rồi, DC742.",
                        "isAnswerCue": True,
                        "questionNumbers": [6]
                    },
                    {
                        "id": "lp1-d2-s4",
                        "speaker": "Patient",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Great, I've noted that down. Could I come in around nine thirty on Friday morning?",
                        "vi": "Tuyệt, tôi đã ghi lại. Tôi có thể đến khoảng 9 giờ 30 sáng thứ Sáu được không?",
                        "isDistractor": True,
                        "questionNumbers": [7]
                    },
                    {
                        "id": "lp1-d2-s5",
                        "speaker": "Clinic Staff",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Dr. Patel is in surgery until ten fifteen, so nine thirty isn't possible. However, she has an opening at ten forty-five.",
                        "vi": "Bác sĩ Patel có ca tiểu phẫu đến 10 giờ 15, nên 9 giờ 30 không được. Tuy nhiên, bác sĩ trống lịch lúc 10 giờ 45.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [7]
                    },
                    {
                        "id": "lp1-d2-s6",
                        "speaker": "Patient",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Ten forty-five is fine. Just so you know, I originally wanted a routine cleaning, but one of my back teeth chipped yesterday, so I actually need a filling.",
                        "vi": "10 giờ 45 ổn ạ. Báo trước để anh biết, ban đầu tôi chỉ định lấy cao răng định kỳ, nhưng hôm qua một chiếc răng hàm bị mẻ nên thực ra tôi cần trám răng.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [8]
                    }
                ],
                "questions": [
                    {
                        "id": "lp1-q5",
                        "number": 5,
                        "type": "fill-blank",
                        "prompt": "Patient Address: 24 ______ Road",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "Brampton",
                        "acceptedAnswers": ["Brampton", "brampton"],
                        "evidenceQuote": "My address is twenty-four Brampton Road — that's B-R-A-M-P-T-O-N.",
                        "evidenceSentenceId": "lp1-d2-s2",
                        "paraphraseMap": [
                            {"inQuestion": "24 ______ Road", "inPassage": "twenty-four Brampton Road", "meaningVi": "Số 24 đường Brampton"}
                        ],
                        "explanation": "Bệnh nhân đọc rõ tên đường và đánh vần từng chữ `B-R-A-M-P-T-O-N` → **Brampton**. Chú ý chữ `M` và `P` liền nhau.",
                        "trapNoteVi": "Cảnh giác cụm phụ âm 'MP' dễ bị nghe nhầm thành 'N' (Branton)."
                    },
                    {
                        "id": "lp1-q6",
                        "number": 6,
                        "type": "fill-blank",
                        "prompt": "Patient Reference Code: ______",
                        "wordLimit": "LETTERS AND NUMBERS",
                        "answer": "DC742",
                        "acceptedAnswers": ["DC742", "dc742", "DC 742"],
                        "evidenceQuote": "yes, D-C-7-4-2.",
                        "evidenceSentenceId": "lp1-d2-s3",
                        "paraphraseMap": [
                            {"inQuestion": "Patient Reference Code", "inPassage": "patient reference code... D-C-7-4-2", "meaningVi": "Mã hồ sơ bệnh nhân"}
                        ],
                        "explanation": "Nhân viên đọc rõ mã gồm hai chữ cái `D-C` và ba chữ số `7-4-2` → **DC742**.",
                        "trapNoteVi": "Ghi liền mã chữ + số chính xác, cẩn thận không nhầm chữ D với B hoặc T."
                    },
                    {
                        "id": "lp1-q7",
                        "number": 7,
                        "type": "fill-blank",
                        "prompt": "Confirmed Appointment Time (Friday): ______ a.m.",
                        "wordLimit": "A TIME",
                        "answer": "10:45",
                        "acceptedAnswers": ["10:45", "10.45", "1045", "ten forty-five"],
                        "evidenceQuote": "However, she has an opening at ten forty-five.",
                        "evidenceSentenceId": "lp1-d2-s5",
                        "paraphraseMap": [
                            {"inQuestion": "Confirmed Appointment Time", "inPassage": "an opening at ten forty-five... Ten forty-five is fine", "meaningVi": "Giờ hẹn được xác nhận là 10:45"}
                        ],
                        "explanation": "Có 3 mốc giờ xuất hiện: `9:30` (khách đề xuất nhưng bị từ chối), `10:15` (giờ bác sĩ xong ca tiểu phẫu — bẫy), và **10:45** (giờ trống duy nhất được hai bên chốt).",
                        "trapNoteVi": "Bẫy nhiều mốc giờ: Loại trừ giờ bận (9:30) và giờ kết thúc việc khác (10:15)."
                    },
                    {
                        "id": "lp1-q8",
                        "number": 8,
                        "type": "fill-blank",
                        "prompt": "Treatment Needed: a ______",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "filling",
                        "acceptedAnswers": ["filling", "Filling"],
                        "evidenceQuote": "I originally wanted a routine cleaning, but... I actually need a filling.",
                        "evidenceSentenceId": "lp1-d2-s6",
                        "paraphraseMap": [
                            {"inQuestion": "Treatment Needed", "inPassage": "actually need a filling", "meaningVi": "Dịch vụ thực sự cần là trám răng"}
                        ],
                        "explanation": "Bệnh nhân nhắc `'originally wanted a routine cleaning'` (bẫy dự định ban đầu), sau đó dùng `'but... actually need'` để chốt đáp án **filling**.",
                        "trapNoteVi": "Bẫy 'originally... but actually...': Luôn chọn vế sau từ 'but / actually'."
                    }
                ]
            },
            {
                "id": "lp1-d3",
                "title": "Bài nghe 3: Đặt phòng Riverside Homestay",
                "context": "Sinh viên quốc tế gọi điện đặt chỗ ở homestay và thống nhất chế độ ăn, ngày đến và tiền cọc.",
                "accentLabel": "UK & US Voices",
                "instruction": "Write ONE WORD AND/OR A NUMBER for each answer.",
                "wordLimit": "ONE WORD AND/OR A NUMBER",
                "script": [
                    {
                        "id": "lp1-d3-s1",
                        "speaker": "Coordinator",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Hello, Riverside Homestay Agency. Let's finalise your booking form. First, do you have any dietary requirements? Your email mentioned vegan.",
                        "vi": "Xin chào, Đại lý Homestay Riverside. Hãy hoàn tất đơn đặt phòng nhé. Đầu tiên, bạn có yêu cầu ăn uống đặc biệt nào không? Email của bạn có nhắc đến thuần chay (vegan).",
                        "isDistractor": True,
                        "questionNumbers": [9]
                    },
                    {
                        "id": "lp1-d3-s2",
                        "speaker": "Student",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Oh, that was a typo on my part! I still eat dairy and eggs, so I'm actually vegetarian, not vegan.",
                        "vi": "Ồ, đó là lỗi gõ nhầm của tôi! Tôi vẫn ăn sữa và trứng, nên thực ra tôi ăn chay thường (vegetarian), không phải thuần chay.",
                        "isAnswerCue": True,
                        "questionNumbers": [9]
                    },
                    {
                        "id": "lp1-d3-s3",
                        "speaker": "Coordinator",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Noted — vegetarian. And you're scheduled to arrive next Wednesday, correct?",
                        "vi": "Đã ghi nhận — ăn chay thường. Và bạn dự kiến đến vào thứ Tư tuần sau, đúng không?",
                        "isDistractor": True,
                        "questionNumbers": [10]
                    },
                    {
                        "id": "lp1-d3-s4",
                        "speaker": "Student",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "My airline just rescheduled my flight, so I won't land until Thursday afternoon now.",
                        "vi": "Hãng hàng không vừa đổi lịch chuyến bay của tôi, nên giờ tôi phải đến chiều thứ Năm mới hạ cánh.",
                        "isAnswerCue": True,
                        "questionNumbers": [10]
                    },
                    {
                        "id": "lp1-d3-s5",
                        "speaker": "Coordinator",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "No worries, I'll inform the host family. For the bedroom, they don't have a garden view left, but they can offer you a bright upstairs room with a balcony.",
                        "vi": "Đừng lo, tôi sẽ báo gia đình chủ nhà. Về phòng ngủ, họ không còn phòng nhìn ra vườn, nhưng có thể xếp cho bạn một phòng tầng trên sáng sủa có ban công.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [11]
                    },
                    {
                        "id": "lp1-d3-s6",
                        "speaker": "Student",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "A balcony sounds lovely! Finally, do I pay the full weekly rent of two hundred and fifty pounds today?",
                        "vi": "Có ban công nghe tuyệt quá! Cuối cùng, hôm nay tôi có phải trả toàn bộ tiền thuê tuần 250 bảng không?",
                        "isDistractor": True,
                        "questionNumbers": [12]
                    },
                    {
                        "id": "lp1-d3-s7",
                        "speaker": "Coordinator",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Not today — to reserve the room, you only need to transfer a refundable deposit of one hundred and eighty pounds.",
                        "vi": "Không cần hôm nay đâu — để giữ phòng, bạn chỉ cần chuyển khoản tiền đặt cọc có hoàn lại là 180 bảng thôi.",
                        "isAnswerCue": True,
                        "questionNumbers": [12]
                    }
                ],
                "questions": [
                    {
                        "id": "lp1-q9",
                        "number": 9,
                        "type": "fill-blank",
                        "prompt": "Dietary Requirement: ______",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "vegetarian",
                        "acceptedAnswers": ["vegetarian", "Vegetarian"],
                        "evidenceQuote": "I'm actually vegetarian, not vegan.",
                        "evidenceSentenceId": "lp1-d3-s2",
                        "paraphraseMap": [
                            {"inQuestion": "Dietary Requirement", "inPassage": "actually vegetarian, not vegan", "meaningVi": "Chế độ ăn thực tế là vegetarian"}
                        ],
                        "explanation": "Nhân viên đọc thông tin sai từ email (`vegan`), sinh viên sửa ngay do gõ nhầm (`typo`) → đáp án đúng là **vegetarian**.",
                        "trapNoteVi": "Cẩn thận chính tả từ 'vegetarian' (v-e-g-e-t-a-r-i-a-n) — rất hay viết sai thành 'vegeterian'."
                    },
                    {
                        "id": "lp1-q10",
                        "number": 10,
                        "type": "fill-blank",
                        "prompt": "New Arrival Day: ______",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "Thursday",
                        "acceptedAnswers": ["Thursday", "thursday"],
                        "evidenceQuote": "I won't land until Thursday afternoon now.",
                        "evidenceSentenceId": "lp1-d3-s4",
                        "paraphraseMap": [
                            {"inQuestion": "New Arrival Day", "inPassage": "rescheduled my flight... land until Thursday", "meaningVi": "Ngày đến mới sau khi đổi chuyến bay"}
                        ],
                        "explanation": "Lịch cũ là `Wednesday`, nhưng chuyến bay bị đổi lịch sang chiều **Thursday**.",
                        "trapNoteVi": "Phân biệt kỹ phát âm giữa Tuesday / Thursday và chính tả chuẩn của các thứ trong tuần."
                    },
                    {
                        "id": "lp1-q11",
                        "number": 11,
                        "type": "fill-blank",
                        "prompt": "Room Feature Available: a ______",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "balcony",
                        "acceptedAnswers": ["balcony", "Balcony"],
                        "evidenceQuote": "they can offer you a bright upstairs room with a balcony.",
                        "evidenceSentenceId": "lp1-d3-s5",
                        "paraphraseMap": [
                            {"inQuestion": "Room Feature Available", "inPassage": "can offer you a bright upstairs room with a balcony", "meaningVi": "Tiện ích phòng hiện có là ban công"}
                        ],
                        "explanation": "Phòng nhìn ra vườn (`garden view`) đã hết (`don't have... left`), tiện ích hiện có là **balcony**.",
                        "trapNoteVi": "Bẫy phủ định 'don't have X left, but can offer Y'."
                    },
                    {
                        "id": "lp1-q12",
                        "number": 12,
                        "type": "fill-blank",
                        "prompt": "Booking Deposit Required Today: £______",
                        "wordLimit": "A NUMBER",
                        "answer": "180",
                        "acceptedAnswers": ["180", "£180"],
                        "evidenceQuote": "you only need to transfer a refundable deposit of one hundred and eighty pounds.",
                        "evidenceSentenceId": "lp1-d3-s7",
                        "paraphraseMap": [
                            {"inQuestion": "Booking Deposit Required Today", "inPassage": "transfer a refundable deposit of one hundred and eighty pounds", "meaningVi": "Tiền cọc cần chuyển hôm nay"}
                        ],
                        "explanation": "`£250` là tiền thuê cả tuần (`full weekly rent`), không phải trả hôm nay. Tiền đặt cọc cần chuyển là **180**.",
                        "trapNoteVi": "Đọc kỹ danh từ khóa 'Deposit' vs 'Weekly rent' để không ghi nhầm số 250."
                    }
                ]
            }
        ]
    }

    # =========================================================================
    # LISTENING PART 2: MAP LABELLING & MULTIPLE CHOICE (2 drills, 10 questions)
    # =========================================================================
    part2 = {
        "id": "listening-part2",
        "skill": "listening",
        "order": 2,
        "title": "Part 2: Map Labelling & Multiple Choice (Chỉ đường & Độc thoại)",
        "shortTitle": "Part 2: Map & MCQ",
        "badge": "PART 2 • BẢN ĐỒ & ĐỘC THOẠI",
        "subtitle": "Bài giới thiệu địa điểm/tour 1 người nói: thành thạo ngôn ngữ phương hướng (opposite, adjacent to, head north) và loại trừ bẫy cũ–mới.",
        "file": "listening-part2.json",
        "drillCount": 2,
        "questionCount": 10,
        "strategy": {
            "summary5s": "Với bản đồ (Map), luôn định vị điểm xuất phát ('You are here / Main Entrance') + la bàn Bắc–Nam–Đông–Tây trước khi băng chạy.",
            "inOrder": True,
            "orderNoteVi": "Người hướng dẫn sẽ đi lần lượt theo thứ tự câu hỏi 1 → 5 (nhưng các chữ cái A–F trên bản đồ thì không theo thứ tự).",
            "steps": [
                {
                    "title": "Bước 1: Xác định điểm gốc & 4 hướng la bàn",
                    "detailVi": "Tìm chữ 'Entrance' (Lối vào) và mũi tên North (Bắc). Nhớ nhanh: North = trên, South = dưới, West = trái, East = phải."
                },
                {
                    "title": "Bước 2: Thuộc lòng cụm chỉ vị trí kinh điển",
                    "detailVi": "Opposite (đối diện qua đường), adjacent to / next to (sát cạnh), at the far end (cuối đường), take the second turning on the right (rẽ phải ở ngã rẽ thứ 2), just beyond (ngay phía sau/qua khỏi)."
                },
                {
                    "title": "Bước 3: Tránh bẫy 'used to be' (Vị trí cũ vs mới)",
                    "detailVi": "Trong Part 2, hướng dẫn viên rất hay nói 'This building used to be the gift shop, which has now moved across the pond...' — luôn chọn vị trí HIỆN TẠI."
                }
            ],
            "classicTraps": [
                {
                    "title": "Bẫy vị trí cũ ('used to be / formerly')",
                    "detailVi": "Nhắc tới một chữ cái trên bản đồ để kể lịch sử cũ của nó, rồi mới dẫn đến địa điểm hiện tại."
                },
                {
                    "title": "Bẫy nhầm trái/phải theo hướng đi",
                    "detailVi": "Khi đi từ Nam lên Bắc (từ dưới lên trên bản đồ), 'on your left' là phía Tây (trái), nhưng nếu quay đầu lại thì ngược lại."
                },
                {
                    "title": "Bẫy MCQ: Nhắc cả 3 đáp án A, B, C",
                    "detailVi": "Cả 3 lựa chọn đều xuất hiện trong bài nghe, nhưng 2 phương án bị phủ định, trì hoãn sang năm sau, hoặc chỉ áp dụng trong quá khứ."
                }
            ],
            "keySignals": [
                "Head north along...",
                "Opposite the...",
                "Adjacent to...",
                "Take the second turning...",
                "Just beyond the bridge",
                "Used to be... now..."
            ]
        },
        "drills": [
            {
                "id": "lp2-d1",
                "title": "Bài nghe 1: Bản đồ Vườn Bách thảo Greenfield (Map Labelling)",
                "context": "Hướng dẫn viên giới thiệu sơ đồ các khu vực mới tại Vườn Bách thảo Greenfield tính từ Cổng Chính phía Nam.",
                "accentLabel": "UK Voice (Tour Guide)",
                "instruction": "Listen to the guide and choose the correct letter (A–F) on the map for each facility.",
                "sharedOptions": [
                    {"key": "A", "label": "Vị trí A (Góc Tây Nam — ngay bên trái Cổng Chính)"},
                    {"key": "B", "label": "Vị trí B (Phía Tây — đối diện Hồ trung tâm, sát Nhà Kính)"},
                    {"key": "C", "label": "Vị trí C (Góc Tây Bắc — qua khỏi Cầu Gỗ phía Bắc Hồ)"},
                    {"key": "D", "label": "Vị trí D (Góc Đông Bắc — cuối nhánh rẽ thứ 2 bên phải)"},
                    {"key": "E", "label": "Vị trí E (Phía Đông — ngay bên phải Hồ trung tâm, cạnh Rừng Tre)"},
                    {"key": "F", "label": "Vị trí F (Góc Đông Nam — ngay bên phải Cổng Chính)"}
                ],
                "mapLayout": {
                    "title": "Sơ đồ Vườn Bách thảo Greenfield (Nhìn từ trên xuống — Bắc ở trên)",
                    "compassNote": "↑ NORTH (Bắc) | ↓ SOUTH (Nam — Main Entrance) | ← WEST (Tây) | → EAST (Đông)",
                    "landmarks": [
                        {"label": "C — Khu Tây Bắc (qua Cầu Gỗ / Footbridge)", "position": "Góc Tây Bắc (North-West)", "isTarget": True},
                        {"label": "Cầu Gỗ (Wooden Footbridge)", "position": "Phía Bắc Hồ trung tâm"},
                        {"label": "D — Khu Đông Bắc (cuối nhánh rẽ phải thứ 2)", "position": "Góc Đông Bắc (North-East)", "isTarget": True},
                        {"label": "B — Khu Tây (sát Nhà Kính / Glasshouse)", "position": "Giữa phía Tây (West)", "isTarget": True},
                        {"label": "Hồ Trung Tâm (Central Pond) + Trục Đường Chính (Main Path)", "position": "Trung tâm bản đồ"},
                        {"label": "E — Khu Đông (cạnh Rừng Tre / Bamboo Grove)", "position": "Giữa phía Đông (East)", "isTarget": True},
                        {"label": "A — Khu Tây Nam (ngay trái Cổng Chính)", "position": "Góc Tây Nam (South-West)", "isTarget": True},
                        {"label": "MAIN ENTRANCE (Cổng Chính — Bạn đang ở đây ↑)", "position": "Giữa phía Nam (South)"},
                        {"label": "F — Khu Đông Nam (ngay phải Cổng Chính)", "position": "Góc Đông Nam (South-East)", "isTarget": True}
                    ]
                },
                "script": [
                    {
                        "id": "lp2-d1-s1",
                        "speaker": "Guide",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Welcome everyone to Greenfield Botanical Gardens! Please look at your map. We are standing at the Main Entrance on the southern edge, facing north along the Main Path.",
                        "vi": "Chào mừng mọi người đến với Vườn Bách thảo Greenfield! Hãy nhìn vào bản đồ. Chúng ta đang đứng ở Cổng Chính ở rìa phía Nam, hướng mặt lên phía Bắc dọc theo Trục Đường Chính.",
                        "isSignpost": True
                    },
                    {
                        "id": "lp2-d1-s2",
                        "speaker": "Guide",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "First, if you need the Visitor Information Desk, don't head to the building immediately on your left at the gate — that used to be information, but it's now a cloakroom. Instead, look immediately to your right as you enter; the new Visitor Information Desk is right there in the south-east corner.",
                        "vi": "Đầu tiên, nếu cần Quầy Thông Tin Khách Tham Quan, đừng đi vào tòa nhà ngay bên trái cổng — đó từng là quầy thông tin nhưng giờ là phòng gửi đồ. Thay vào đó, hãy nhìn ngay bên phải khi vừa bước vào; Quầy Thông Tin mới nằm ngay góc Đông Nam đó.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [1]
                    },
                    {
                        "id": "lp2-d1-s3",
                        "speaker": "Guide",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Now, head north along the Main Path towards the Central Pond. On the western side, directly adjacent to the Glasshouse and opposite the pond, you'll find our new Rose Conservatory.",
                        "vi": "Giờ hãy đi về hướng Bắc dọc Trục Đường Chính tới Hồ Trung Tâm. Ở phía Tây, ngay sát cạnh Nhà Kính và đối diện hồ, bạn sẽ thấy Nhà Hoa Hồng mới của chúng tôi.",
                        "isAnswerCue": True,
                        "questionNumbers": [2]
                    },
                    {
                        "id": "lp2-d1-s4",
                        "speaker": "Guide",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Continuing north past the pond, cross the Wooden Footbridge. Just beyond the bridge, tucked into the north-west corner, is the Organic Café — a lovely quiet spot for lunch.",
                        "vi": "Tiếp tục đi lên hướng Bắc qua khỏi hồ, băng qua Cầu Gỗ. Ngay phía sau cây cầu, nằm gọn ở góc Tây Bắc, chính là Quán Cà phê Hữu cơ — một góc yên tĩnh tuyệt đẹp cho bữa trưa.",
                        "isAnswerCue": True,
                        "questionNumbers": [3]
                    },
                    {
                        "id": "lp2-d1-s5",
                        "speaker": "Guide",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "What about the Children's Adventure Trail? Going north from the entrance, ignore the first path to your right next to the Bamboo Grove, and instead take the second turning on the right. Follow it to the far north-east corner where the trail begins.",
                        "vi": "Còn Đường Khám Phá cho Trẻ Em thì sao? Đi lên phía Bắc từ cổng, hãy bỏ qua lối rẽ đầu tiên bên phải cạnh Rừng Tre, mà hãy rẽ phải ở ngã rẽ thứ hai. Đi theo tới góc Đông Bắc xa nhất là nơi con đường bắt đầu.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [4]
                    },
                    {
                        "id": "lp2-d1-s6",
                        "speaker": "Guide",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Finally, before you leave, do visit our Seed and Plant Shop. It sits midway up the eastern side of the gardens, right beside the Bamboo Grove and overlooking the Central Pond.",
                        "vi": "Cuối cùng, trước khi ra về, nhớ ghé Cửa hàng Hạt giống & Cây cảnh. Nó nằm giữa rìa phía Đông của khu vườn, ngay cạnh Rừng Tre và nhìn ra Hồ Trung Tâm.",
                        "isAnswerCue": True,
                        "questionNumbers": [5]
                    }
                ],
                "questions": [
                    {
                        "id": "lp2-q1",
                        "number": 1,
                        "type": "matching-info",
                        "prompt": "Visitor Information Desk (Quầy Thông Tin mới)",
                        "answer": "F",
                        "evidenceQuote": "look immediately to your right as you enter; the new Visitor Information Desk is right there in the south-east corner.",
                        "evidenceSentenceId": "lp2-d1-s2",
                        "paraphraseMap": [
                            {"inQuestion": "Vị trí F (Góc Đông Nam)", "inPassage": "immediately to your right... south-east corner", "meaningVi": "Ngay bên phải cổng = góc Đông Nam (F)"}
                        ],
                        "explanation": "Vị trí A (ngay trái cổng) là bẫy quá khứ (`used to be information, now a cloakroom`). Quầy mới nằm ngay bên phải cổng ở góc Đông Nam → **F**.",
                        "trapNoteVi": "Bẫy 'used to be': Đừng vội chọn A khi nghe từ 'information' xuất hiện lần đầu!"
                    },
                    {
                        "id": "lp2-q2",
                        "number": 2,
                        "type": "matching-info",
                        "prompt": "Rose Conservatory (Nhà Hoa Hồng mới)",
                        "answer": "B",
                        "evidenceQuote": "On the western side, directly adjacent to the Glasshouse and opposite the pond, you'll find our new Rose Conservatory.",
                        "evidenceSentenceId": "lp2-d1-s3",
                        "paraphraseMap": [
                            {"inQuestion": "adjacent to the Glasshouse & opposite the pond", "inPassage": "western side, directly adjacent to the Glasshouse", "meaningVi": "Phía Tây, sát Nhà Kính và đối diện Hồ = vị trí B"}
                        ],
                        "explanation": "Hướng dẫn viên chỉ rõ 3 mốc định vị: `western side` (phía Tây), `adjacent to the Glasshouse` (sát Nhà Kính) và `opposite the pond` (đối diện hồ) → **B**.",
                        "trapNoteVi": "Ghi nhớ cụm 'adjacent to' = sát cạnh / ngay bên cạnh."
                    },
                    {
                        "id": "lp2-q3",
                        "number": 3,
                        "type": "matching-info",
                        "prompt": "Organic Café (Quán Cà phê Hữu cơ)",
                        "answer": "C",
                        "evidenceQuote": "cross the Wooden Footbridge. Just beyond the bridge, tucked into the north-west corner, is the Organic Café",
                        "evidenceSentenceId": "lp2-d1-s4",
                        "paraphraseMap": [
                            {"inQuestion": "just beyond the bridge, north-west corner", "inPassage": "Just beyond the bridge, tucked into the north-west corner", "meaningVi": "Ngay qua khỏi cầu gỗ, góc Tây Bắc = vị trí C"}
                        ],
                        "explanation": "Đi qua `Wooden Footbridge` và rẽ vào `north-west corner` (góc Tây Bắc) chính là vị trí **C**.",
                        "trapNoteVi": "Cụm 'just beyond X' nghĩa là đi qua khỏi X một chút."
                    },
                    {
                        "id": "lp2-q4",
                        "number": 4,
                        "type": "matching-info",
                        "prompt": "Children's Adventure Trail (Đường Khám Phá Trẻ Em)",
                        "answer": "D",
                        "evidenceQuote": "ignore the first path to your right... take the second turning on the right. Follow it to the far north-east corner",
                        "evidenceSentenceId": "lp2-d1-s5",
                        "paraphraseMap": [
                            {"inQuestion": "second turning on the right, north-east corner", "inPassage": "take the second turning on the right... far north-east corner", "meaningVi": "Nhánh rẽ phải thứ hai tới góc Đông Bắc = vị trí D"}
                        ],
                        "explanation": "Bỏ qua lối rẽ phải đầu tiên cạnh Rừng Tre (bẫy E), rẽ phải ở ngã rẽ thứ hai (`second turning on the right`) đến góc Đông Bắc → **D**.",
                        "trapNoteVi": "Bẫy số thứ tự ngã rẽ: Nghe kỹ 'ignore the first... take the second turning'."
                    },
                    {
                        "id": "lp2-q5",
                        "number": 5,
                        "type": "matching-info",
                        "prompt": "Seed and Plant Shop (Cửa hàng Hạt giống & Cây cảnh)",
                        "answer": "E",
                        "evidenceQuote": "midway up the eastern side of the gardens, right beside the Bamboo Grove and overlooking the Central Pond.",
                        "evidenceSentenceId": "lp2-d1-s6",
                        "paraphraseMap": [
                            {"inQuestion": "midway up the eastern side, beside Bamboo Grove", "inPassage": "eastern side... right beside the Bamboo Grove", "meaningVi": "Giữa rìa phía Đông, cạnh Rừng Tre = vị trí E"}
                        ],
                        "explanation": "Nằm giữa phía Đông (`midway up the eastern side`), ngay cạnh Rừng Tre và nhìn ra Hồ Trung Tâm → **E**.",
                        "trapNoteVi": "'Overlooking X' nghĩa là nhìn thẳng ra phía X."
                    }
                ]
            },
            {
                "id": "lp2-d2",
                "title": "Bài nghe 2: Thông báo tham quan Harbourfront Heritage Museum (MCQ)",
                "context": "Quản lý bảo tàng phổ biến thông tin mới nhất cho đoàn khách tham quan về triển lãm, vé và quy định chụp ảnh.",
                "accentLabel": "UK Voice (Museum Manager)",
                "instruction": "Choose the correct letter, A, B or C.",
                "script": [
                    {
                        "id": "lp2-d2-s1",
                        "speaker": "Manager",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Good afternoon and welcome to the Harbourfront Heritage Museum. Before you explore, I have a few important updates about today's visit.",
                        "vi": "Chào buổi chiều và chào mừng tới Bảo tàng Di sản Harbourfront. Trước khi tham quan, tôi có vài cập nhật quan trọng về chuyến đi hôm nay.",
                        "isSignpost": True
                    },
                    {
                        "id": "lp2-d2-s2",
                        "speaker": "Manager",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Many brochures still say the Maritime Gallery is our main attraction, and we had hoped to open the new Polar Wing this week, though construction delays pushed that back to next spring. Today, our highlight is the newly restored Steamship Hall.",
                        "vi": "Nhiều tờ rơi vẫn ghi Phòng Hàng hải là điểm nhấn chính, và chúng tôi từng hy vọng mở Khu Cực Mới tuần này, nhưng chậm tiến độ thi công đã lùi sang mùa xuân tới. Hôm nay, điểm nhấn của chúng tôi là Sảnh Tàu Hơi Nước mới được phục chế.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [6]
                    },
                    {
                        "id": "lp2-d2-s3",
                        "speaker": "Manager",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Regarding audio guides, we no longer charge five pounds for headsets. Instead, every visitor can borrow a handheld device completely free of charge from the desk, though a smartphone app won't launch until next year.",
                        "vi": "Về máy thuyết minh tự động, chúng tôi không còn thu 5 bảng thuê tai nghe nữa. Thay vào đó, mọi khách đều có thể mượn thiết bị cầm tay hoàn toàn miễn phí tại quầy, dù ứng dụng điện thoại phải sang năm mới ra mắt.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [7]
                    },
                    {
                        "id": "lp2-d2-s4",
                        "speaker": "Manager",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "On photography: unlike some museums, we do permit photos throughout the permanent rooms, provided you switch off your flash. However, filming videos inside the Rare Maps room is strictly prohibited.",
                        "vi": "Về chụp ảnh: khác với vài bảo tàng, chúng tôi cho phép chụp ảnh khắp các phòng trưng bày cố định miễn là bạn tắt đèn flash. Tuy nhiên, quay video trong phòng Bản đồ Quý bị nghiêm cấm.",
                        "isAnswerCue": True,
                        "questionNumbers": [8]
                    },
                    {
                        "id": "lp2-d2-s5",
                        "speaker": "Manager",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "For afternoon workshops, the model-boat building class is fully subscribed, and the painting workshop was cancelled due to tutor illness. Fortunately, there are still plenty of seats left for the knot-tying demonstration at three o'clock.",
                        "vi": "Về các lớp buổi chiều, lớp đóng mô hình thuyền đã kín chỗ, còn lớp vẽ bị hủy do giảng viên ốm. May mắn là vẫn còn rất nhiều chỗ cho buổi hướng dẫn thắt nút dây thủy thủ lúc 3 giờ.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [9]
                    },
                    {
                        "id": "lp2-d2-s6",
                        "speaker": "Manager",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Lastly, our rooftop restaurant is undergoing roof repairs, so hot meals aren't served upstairs today. You're welcome to eat packed lunches in the courtyard, or grab hot soup and sandwiches from the ground-floor kiosk.",
                        "vi": "Cuối cùng, nhà hàng sân thượng đang sửa mái nên hôm nay tầng trên không phục vụ món nóng. Bạn có thể ăn cơm hộp mang theo ở sân trong, hoặc mua súp nóng và bánh mì kẹp tại quầy tầng trệt.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [10]
                    }
                ],
                "questions": [
                    {
                        "id": "lp2-q6",
                        "number": 6,
                        "type": "mcq-single",
                        "prompt": "Which exhibition is the museum's main highlight TODAY?",
                        "options": [
                            {"key": "A", "label": "The Maritime Gallery"},
                            {"key": "B", "label": "The new Polar Wing"},
                            {"key": "C", "label": "The restored Steamship Hall"}
                        ],
                        "answer": "C",
                        "evidenceQuote": "Today, our highlight is the newly restored Steamship Hall.",
                        "evidenceSentenceId": "lp2-d2-s2",
                        "paraphraseMap": [
                            {"inQuestion": "main highlight today", "inPassage": "Today, our highlight is the newly restored Steamship Hall", "meaningVi": "Điểm nhấn chính hôm nay"}
                        ],
                        "explanation": "A chỉ là thông tin cũ trên tờ rơi; B bị lùi sang mùa xuân tới do chậm thi công (`pushed that back to next spring`). Điểm nhấn hôm nay là **C**.",
                        "trapNoteVi": "Cả 3 đáp án đều được đọc lên — phải bắt mốc thời gian 'Today' để loại quá khứ (A) và tương lai (B)."
                    },
                    {
                        "id": "lp2-q7",
                        "number": 7,
                        "type": "mcq-single",
                        "prompt": "What is currently true about the museum's audio guides?",
                        "options": [
                            {"key": "A", "label": "Visitors must pay £5 to rent a headset."},
                            {"key": "B", "label": "Handheld devices can be borrowed at no cost."},
                            {"key": "C", "label": "Visitors can download a free smartphone app."}
                        ],
                        "answer": "B",
                        "evidenceQuote": "every visitor can borrow a handheld device completely free of charge from the desk",
                        "evidenceSentenceId": "lp2-d2-s3",
                        "paraphraseMap": [
                            {"inQuestion": "at no cost", "inPassage": "completely free of charge", "meaningVi": "Hoàn toàn miễn phí"}
                        ],
                        "explanation": "A sai vì `no longer charge £5` (không còn thu phí). C sai vì app điện thoại sang năm mới ra mắt (`won't launch until next year`). Đáp án đúng là **B**.",
                        "trapNoteVi": "Chú ý cụm phủ định 'no longer' và 'won't launch until next year'."
                    },
                    {
                        "id": "lp2-q8",
                        "number": 8,
                        "type": "mcq-single",
                        "prompt": "What is the rule regarding cameras in the permanent rooms?",
                        "options": [
                            {"key": "A", "label": "Photography is allowed as long as flash is turned off."},
                            {"key": "B", "label": "Taking photographs is completely banned."},
                            {"key": "C", "label": "Video filming is allowed in the Rare Maps room."}
                        ],
                        "answer": "A",
                        "evidenceQuote": "we do permit photos throughout the permanent rooms, provided you switch off your flash.",
                        "evidenceSentenceId": "lp2-d2-s4",
                        "paraphraseMap": [
                            {"inQuestion": "as long as flash is turned off", "inPassage": "provided you switch off your flash", "meaningVi": "Miễn là tắt đèn flash"}
                        ],
                        "explanation": "Bảo tàng cho phép chụp ảnh ở các phòng cố định với điều kiện tắt flash (`provided you switch off your flash`) → **A**. C ngược hoàn toàn (`strictly prohibited`).",
                        "trapNoteVi": "'Provided (that)' = 'as long as' (với điều kiện là)."
                    },
                    {
                        "id": "lp2-q9",
                        "number": 9,
                        "type": "mcq-single",
                        "prompt": "Which afternoon workshop still has places available?",
                        "options": [
                            {"key": "A", "label": "Model-boat building"},
                            {"key": "B", "label": "Maritime painting"},
                            {"key": "C", "label": "Knot-tying demonstration"}
                        ],
                        "answer": "C",
                        "evidenceQuote": "there are still plenty of seats left for the knot-tying demonstration at three o'clock.",
                        "evidenceSentenceId": "lp2-d2-s5",
                        "paraphraseMap": [
                            {"inQuestion": "places available", "inPassage": "plenty of seats left", "meaningVi": "Vẫn còn nhiều chỗ trống"}
                        ],
                        "explanation": "A đã kín chỗ (`fully subscribed`), B bị hủy (`cancelled due to tutor illness`). Chỉ còn **C** trống chỗ.",
                        "trapNoteVi": "'Fully subscribed' = hết chỗ/đã kín danh sách đăng ký."
                    },
                    {
                        "id": "lp2-q10",
                        "number": 10,
                        "type": "mcq-single",
                        "prompt": "Where can visitors buy hot food today?",
                        "options": [
                            {"key": "A", "label": "At the rooftop restaurant"},
                            {"key": "B", "label": "At the ground-floor kiosk"},
                            {"key": "C", "label": "In the central courtyard"}
                        ],
                        "answer": "B",
                        "evidenceQuote": "grab hot soup and sandwiches from the ground-floor kiosk.",
                        "evidenceSentenceId": "lp2-d2-s6",
                        "paraphraseMap": [
                            {"inQuestion": "buy hot food", "inPassage": "grab hot soup and sandwiches", "meaningVi": "Mua đồ ăn nóng (súp nóng & sandwich)"}
                        ],
                        "explanation": "A đang sửa mái nên không phục vụ món nóng; C chỉ để ăn cơm hộp tự mang theo (`packed lunches`). Nơi bán đồ nóng là **B** (`ground-floor kiosk`).",
                        "trapNoteVi": "Phân biệt 'eat packed lunches' (ăn đồ mang theo) vs 'buy hot food' (mua đồ ăn nóng)."
                    }
                ]
            }
        ]
    }

    # =========================================================================
    # LISTENING PART 3: ACADEMIC DISCUSSION & MATCHING (2 drills, 10 questions)
    # =========================================================================
    part3 = {
        "id": "listening-part3",
        "skill": "listening",
        "order": 3,
        "title": "Part 3: Academic Discussion & Matching (Đồng thuận & Phản biện)",
        "shortTitle": "Part 3: Thảo luận học thuật",
        "badge": "PART 3 • BẪY Ý KIẾN 2-3 NGƯỜI",
        "subtitle": "Thảo luận giữa 2 sinh viên & giảng viên: nhận diện ai thực sự đồng ý, ai phản đối, và quyết định cuối cùng sau khi đổi ý.",
        "file": "listening-part3.json",
        "drillCount": 2,
        "questionCount": 10,
        "strategy": {
            "summary5s": "Khi đề hỏi 'What do BOTH students agree on?', một đề xuất chỉ đúng nếu người còn lại xác nhận đồng tình ('Fair point', 'I suppose you're right') — không chọn ý bị bác bỏ!",
            "inOrder": True,
            "orderNoteVi": "Câu hỏi MCQ và danh sách mục cần nối (Matching) luôn đi đúng thứ tự cuộc thảo luận.",
            "steps": [
                {
                    "title": "Bước 1: Đọc kỹ chủ thể câu hỏi (Both / Maya / Liam / Tutor)",
                    "detailVi": "Khoanh tròn xem đề hỏi ý kiến của riêng một người, lời khuyên của giảng viên, hay điểm đồng thuận của cả hai."
                },
                {
                    "title": "Bước 2: Bắt tín hiệu Đồng ý vs Phản đối lịch sự",
                    "detailVi": "Trong IELTS Part 3, sinh viên hiếm khi nói 'No!' mà hay phản đối lịch sự: 'I see what you mean, BUT...', 'That sounds great in theory, though...', 'Wouldn't that take too long?'."
                },
                {
                    "title": "Bước 3: Theo dõi cú quay xe ở cuối lượt thoại",
                    "detailVi": "Người A có thể khăng khăng chọn X, nhưng sau khi người B phân tích, người A nói 'Actually, you've convinced me' → đáp án là Y!"
                }
            ],
            "classicTraps": [
                {
                    "title": "Bẫy đồng ý giả ('Yes, but...')",
                    "detailVi": "Bắt đầu bằng 'True, ...' hoặc 'That's a fair point, however...' thực chất là đang bác bỏ phương án đó."
                },
                {
                    "title": "Bẫy đổi vai trò trong câu hỏi Matching",
                    "detailVi": "Một lựa chọn (A/B/C/D) có thể dùng nhiều lần hoặc không dùng lần nào — đừng tự suy luận theo kiểu loại trừ 1-1."
                },
                {
                    "title": "Bẫy đồng nghĩa thái độ (Attitude Paraphrasing)",
                    "detailVi": "Trong băng nói 'I'm worried we won't have enough time' → đáp án ghi 'concerned about the tight schedule'."
                }
            ],
            "keySignals": [
                "I see what you mean, but...",
                "Fair enough, let's do that",
                "You've got a point there",
                "In theory yes, though...",
                "Actually, you've convinced me"
            ]
        },
        "drills": [
            {
                "id": "lp3-d1",
                "title": "Bài nghe 1: Thảo luận đồ án Vi khí hậu Đô thị (MCQ — Đồng thuận)",
                "context": "Hai sinh viên Maya và Liam trao đổi với giảng viên Dr. Evans về dự án đo nhiệt độ đảo nhiệt đô thị.",
                "accentLabel": "UK & US Academic Voices",
                "instruction": "Choose the correct letter, A, B or C.",
                "script": [
                    {
                        "id": "lp3-d1-s1",
                        "speaker": "Dr. Evans",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "So Maya and Liam, let's review your urban heat-island fieldwork plan. First, how did you choose your sample sites across the city?",
                        "vi": "Nào Maya và Liam, hãy rà soát kế hoạch khảo sát thực địa đảo nhiệt đô thị của hai bạn. Trước tiên, các bạn chọn các điểm đo khắp thành phố thế nào?",
                        "isSignpost": True
                    },
                    {
                        "id": "lp3-d1-s2",
                        "speaker": "Maya",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Originally we thought about copying last year's student sites, or focusing only on residential suburbs. But Liam pointed out that comparing parks with dense shopping streets would give much clearer contrasts, and I completely agree.",
                        "vi": "Ban đầu chúng em định dùng lại điểm đo của sinh viên năm ngoái, hoặc chỉ tập trung vào khu dân cư ngoại ô. Nhưng Liam chỉ ra rằng so sánh công viên với các tuyến phố mua sắm đông đúc sẽ tạo tương phản rõ hơn nhiều, và em hoàn toàn đồng ý.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [1]
                    },
                    {
                        "id": "lp3-d1-s3",
                        "speaker": "Liam",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Right. What's worrying me now is the weather sensors. I was afraid they'd be too expensive, though the lab lent them to us for free. My real concern is that passers-by might tamper with or steal them overnight.",
                        "vi": "Đúng ạ. Điều làm em lo nhất bây giờ là các cảm biến thời tiết. Em từng sợ chúng quá đắt, nhưng phòng lab đã cho mượn miễn phí. Nỗi lo thật sự của em là người qua đường có thể nghịch phá hoặc lấy trộm chúng qua đêm.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [2]
                    },
                    {
                        "id": "lp3-d1-s4",
                        "speaker": "Maya",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Yes, that's a serious risk! Maybe we should mount them higher up on lamp posts with the council's permission.",
                        "vi": "Đúng đấy, rủi ro lớn lắm! Có lẽ ta nên gắn chúng cao hơn trên cột đèn với sự cho phép của hội đồng thành phố."
                    },
                    {
                        "id": "lp3-d1-s5",
                        "speaker": "Dr. Evans",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Smart thinking. Now, what about your resident questionnaire? Have you finalised the number of questions?",
                        "vi": "Suy nghĩ thông minh đấy. Còn bảng khảo sát cư dân thì sao? Hai bạn đã chốt số lượng câu hỏi chưa?"
                    },
                    {
                        "id": "lp3-d1-s6",
                        "speaker": "Maya",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "I drafted twenty-five questions to capture every detail, though Liam thinks people will walk away halfway through.",
                        "vi": "Em soạn 25 câu để thu đủ mọi chi tiết, dù Liam nghĩ người ta sẽ bỏ đi giữa chừng.",
                        "isDistractor": True,
                        "questionNumbers": [3]
                    },
                    {
                        "id": "lp3-d1-s7",
                        "speaker": "Dr. Evans",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "I'm afraid Liam is right here. For street interviews, anything over ten questions causes a sharp drop in completion rates. Keep it short and focused.",
                        "vi": "Thầy e là Liam đúng ở điểm này. Với phỏng vấn ngoài đường, bất cứ bảng nào quá 10 câu đều khiến tỷ lệ hoàn thành tụt mạnh. Hãy giữ nó ngắn gọn và tập trung.",
                        "isAnswerCue": True,
                        "questionNumbers": [3]
                    },
                    {
                        "id": "lp3-d1-s8",
                        "speaker": "Liam",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Got it, we'll trim it down. For the literature review, Maya, did you find Dr. Kapoor's 2021 paper useful? I found her statistical models pretty dense.",
                        "vi": "Rõ ạ, chúng em sẽ rút gọn lại. Về tổng quan tài liệu, Maya thấy bài báo năm 2021 của TS. Kapoor có hữu ích không? Mình thấy mô hình thống kê của bà ấy khá nặng.",
                        "isDistractor": True,
                        "questionNumbers": [4]
                    },
                    {
                        "id": "lp3-d1-s9",
                        "speaker": "Maya",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Her maths is intense, sure, but her historical climate graphs were crystal clear — actually, we both agreed her background timeline is the strongest part we can cite.",
                        "vi": "Phần toán của bà ấy nặng thật, nhưng các biểu đồ khí hậu lịch sử lại cực kỳ rõ ràng — thực ra cả hai chúng ta đều nhất trí rằng dòng thời gian bối cảnh của bà ấy là phần mạnh nhất có thể trích dẫn.",
                        "isAnswerCue": True,
                        "questionNumbers": [4]
                    },
                    {
                        "id": "lp3-d1-s10",
                        "speaker": "Dr. Evans",
                        "voiceGender": "male",
                        "accent": "en-GB",
                        "text": "Excellent. Before our next tutorial on Friday, don't worry about writing the full introduction yet — your immediate priority should be testing two sensors in the campus courtyard to verify their calibration.",
                        "vi": "Xuất sắc. Trước buổi hướng dẫn tiếp theo vào thứ Sáu, khoan lo viết trọn phần mở đầu — ưu tiên trước mắt của hai bạn nên là chạy thử hai cảm biến ở sân trường để kiểm tra độ hiệu chuẩn của chúng.",
                        "isDistractor": True,
                        "isAnswerCue": True,
                        "questionNumbers": [5]
                    }
                ],
                "questions": [
                    {
                        "id": "lp3-q1",
                        "number": 1,
                        "type": "mcq-single",
                        "prompt": "Why did Maya and Liam choose their current fieldwork locations?",
                        "options": [
                            {"key": "A", "label": "They wanted to replicate last year's student study."},
                            {"key": "B", "label": "They wanted clear temperature contrasts between contrasting areas."},
                            {"key": "C", "label": "They wanted to focus exclusively on suburban housing."}
                        ],
                        "answer": "B",
                        "evidenceQuote": "comparing parks with dense shopping streets would give much clearer contrasts, and I completely agree.",
                        "evidenceSentenceId": "lp3-d1-s2",
                        "paraphraseMap": [
                            {"inQuestion": "clear temperature contrasts between contrasting areas", "inPassage": "comparing parks with dense shopping streets would give much clearer contrasts", "meaningVi": "So sánh công viên và phố mua sắm đông đúc để thấy tương phản rõ"}
                        ],
                        "explanation": "A và C chỉ là ý định ban đầu bị loại (`Originally we thought about... But...`). Hai bạn đồng thuận chọn **B**.",
                        "trapNoteVi": "Cẩn thận từ báo hiệu ý định cũ bị loại: 'Originally we thought about...'."
                    },
                    {
                        "id": "lp3-q2",
                        "number": 2,
                        "type": "mcq-single",
                        "prompt": "What is Liam's MAIN concern about the weather sensors?",
                        "options": [
                            {"key": "A", "label": "The cost of hiring them from the department"},
                            {"key": "B", "label": "The risk of damage or theft in public spaces"},
                            {"key": "C", "label": "The difficulty of obtaining council approval"}
                        ],
                        "answer": "B",
                        "evidenceQuote": "My real concern is that passers-by might tamper with or steal them overnight.",
                        "evidenceSentenceId": "lp3-d1-s3",
                        "paraphraseMap": [
                            {"inQuestion": "damage or theft in public spaces", "inPassage": "passers-by might tamper with or steal them overnight", "meaningVi": "Người qua đường phá hỏng hoặc lấy trộm qua đêm"}
                        ],
                        "explanation": "A đã được giải quyết (`lab lent them to us for free`). Nỗi lo thật sự (`real concern`) của Liam là **B**.",
                        "trapNoteVi": "'Tamper with' = can thiệp trái phép / nghịch phá làm hỏng."
                    },
                    {
                        "id": "lp3-q3",
                        "number": 3,
                        "type": "mcq-single",
                        "prompt": "What does Dr. Evans advise regarding the resident questionnaire?",
                        "options": [
                            {"key": "A", "label": "Keep all 25 questions so no detail is missed."},
                            {"key": "B", "label": "Replace street interviews with online surveys."},
                            {"key": "C", "label": "Reduce the number of questions to improve completion."}
                        ],
                        "answer": "C",
                        "evidenceQuote": "anything over ten questions causes a sharp drop in completion rates. Keep it short and focused.",
                        "evidenceSentenceId": "lp3-d1-s7",
                        "paraphraseMap": [
                            {"inQuestion": "Reduce the number of questions", "inPassage": "anything over ten questions causes a sharp drop... Keep it short", "meaningVi": "Rút ngắn số câu hỏi để tăng tỷ lệ hoàn thành"}
                        ],
                        "explanation": "Dr. Evans ủng hộ quan điểm của Liam (`I'm afraid Liam is right`) và khuyên rút ngắn bảng hỏi xuống dưới 10 câu → **C**.",
                        "trapNoteVi": "Câu hỏi hỏi lời khuyên của giảng viên (Dr. Evans), không phải ý định ban đầu của Maya (A)."
                    },
                    {
                        "id": "lp3-q4",
                        "number": 4,
                        "type": "mcq-single",
                        "prompt": "What do BOTH students value most in Dr. Kapoor's 2021 paper?",
                        "options": [
                            {"key": "A", "label": "Her complex statistical models"},
                            {"key": "B", "label": "Her historical climate background timeline"},
                            {"key": "C", "label": "Her recommendations for urban architects"}
                        ],
                        "answer": "B",
                        "evidenceQuote": "we both agreed her background timeline is the strongest part we can cite.",
                        "evidenceSentenceId": "lp3-d1-s9",
                        "paraphraseMap": [
                            {"inQuestion": "value most", "inPassage": "strongest part we can cite", "meaningVi": "Phần giá trị/mạnh nhất để trích dẫn"}
                        ],
                        "explanation": "Cả hai đều thấy phần thống kê hơi nặng (`dense / intense`), nhưng cùng nhất trí rằng phần dòng thời gian lịch sử khí hậu là mạnh nhất → **B**.",
                        "trapNoteVi": "Bắt cụm 'we both agreed' để chốt đúng điểm đồng thuận."
                    },
                    {
                        "id": "lp3-q5",
                        "number": 5,
                        "type": "mcq-single",
                        "prompt": "What should the students do FIRST before Friday's tutorial?",
                        "options": [
                            {"key": "A", "label": "Finish drafting the full introduction chapter"},
                            {"key": "B", "label": "Run a trial test of two sensors on campus"},
                            {"key": "C", "label": "Submit the final questionnaire to the council"}
                        ],
                        "answer": "B",
                        "evidenceQuote": "your immediate priority should be testing two sensors in the campus courtyard to verify their calibration.",
                        "evidenceSentenceId": "lp3-d1-s10",
                        "paraphraseMap": [
                            {"inQuestion": "do FIRST", "inPassage": "immediate priority", "meaningVi": "Ưu tiên làm trước mắt"},
                            {"inQuestion": "Run a trial test", "inPassage": "testing two sensors... to verify their calibration", "meaningVi": "Chạy thử 2 cảm biến kiểm tra độ hiệu chuẩn"}
                        ],
                        "explanation": "Thầy bảo khoan viết phần mở đầu (`don't worry about writing the full introduction yet`) mà ưu tiên chạy thử 2 cảm biến trong sân trường → **B**.",
                        "trapNoteVi": "Phân biệt việc được hoãn lại ('don't worry about... yet') vs ưu tiên ngay lập tức ('immediate priority')."
                    }
                ]
            },
            {
                "id": "lp3-d2",
                "title": "Bài nghe 2: Chia việc & Chỉnh sửa Báo cáo Năng lượng Tái tạo (Matching)",
                "context": "Hai sinh viên Chloe và Ben rà soát 5 phần trong bản thảo bài thuyết trình và quyết định xử lý từng phần ra sao.",
                "accentLabel": "UK & US Student Voices",
                "instruction": "What decision do Chloe and Ben reach about each section of their presentation? Choose the correct letter, A–D.",
                "sharedOptions": [
                    {"key": "A", "label": "Expand it with more recent data (Mở rộng thêm số liệu mới)"},
                    {"key": "B", "label": "Shorten / cut some material (Rút ngắn / cắt bớt nội dung)"},
                    {"key": "C", "label": "Keep it unchanged (Giữ nguyên như bản nháp)"},
                    {"key": "D", "label": "Replace it with a better example (Thay bằng ví dụ khác tốt hơn)"}
                ],
                "script": [
                    {
                        "id": "lp3-d2-s1",
                        "speaker": "Chloe",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Ben, we only have twelve minutes for Friday's renewable energy presentation, so let's decide what to do with each section. Starting with the Offshore Wind section — I thought it was already fine.",
                        "vi": "Ben này, thứ Sáu chúng ta chỉ có 12 phút thuyết trình về năng lượng tái tạo, nên hãy chốt xem làm gì với từng phần. Bắt đầu từ phần Điện Gió Ngoài Khơi — mình nghĩ nó ổn sẵn rồi.",
                        "isDistractor": True,
                        "questionNumbers": [6]
                    },
                    {
                        "id": "lp3-d2-s2",
                        "speaker": "Ben",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Well, the problem is we timed it yesterday and it took four full minutes just by itself! We really need to trim half the turbine specs.",
                        "vi": "Ừ nhưng vấn đề là hôm qua mình bấm giờ thì riêng phần đó đã tốn trọn 4 phút rồi! Chúng ta thực sự cần cắt bớt nửa thông số tua-bin.",
                        "isAnswerCue": True,
                        "questionNumbers": [6]
                    },
                    {
                        "id": "lp3-d2-s3",
                        "speaker": "Chloe",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Fair point — let's cut it down then. Next is Solar Rooftops. Our statistics are from 2018, which feels outdated now that installation costs have plunged.",
                        "vi": "Có lý đấy — vậy rút ngắn nó xuống. Tiếp theo là Điện Mặt Trời Áp Mái. Số liệu của mình từ năm 2018, cảm giác lỗi thời rồi vì giờ chi phí lắp đặt đã giảm mạnh.",
                        "isAnswerCue": True,
                        "questionNumbers": [7]
                    },
                    {
                        "id": "lp3-d2-s4",
                        "speaker": "Ben",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Totally agree. I'll pull this year's national grid figures and build out that slide with fresh numbers. Now, what about the Geothermal case study from Iceland?",
                        "vi": "Hoàn toàn đồng ý. Mình sẽ lấy số liệu lưới điện quốc gia năm nay và mở rộng slide đó với con số mới. Giờ còn nghiên cứu tình huống Địa nhiệt ở Iceland thì sao?",
                        "isAnswerCue": True,
                        "questionNumbers": [7]
                    },
                    {
                        "id": "lp3-d2-s5",
                        "speaker": "Chloe",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Honestly, Iceland is in every single textbook. Dr. Lin likes fresh case studies, so why don't we swap it out for Kenya's Olkaria geothermal plant instead?",
                        "vi": "Thật lòng thì Iceland có trong mọi sách giáo khoa rồi. TS. Lin thích các ví dụ mới mẻ, hay mình đổi sang nhà máy địa nhiệt Olkaria ở Kenya đi?",
                        "isAnswerCue": True,
                        "questionNumbers": [8]
                    },
                    {
                        "id": "lp3-d2-s6",
                        "speaker": "Ben",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Ooh, brilliant idea! That'll stand out immediately. Moving on to Battery Storage — should we add more chemistry diagrams?",
                        "vi": "Ồ, ý tưởng tuyệt vời! Nó sẽ nổi bật ngay lập tức. Chuyển sang phần Lưu trữ Pin — mình có nên thêm sơ đồ hóa học không?",
                        "isDistractor": True,
                        "questionNumbers": [9]
                    },
                    {
                        "id": "lp3-d2-s7",
                        "speaker": "Chloe",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "No, leave Battery Storage exactly as it is — the balance between visuals and text on those two slides is spot on.",
                        "vi": "Không, cứ để nguyên phần Lưu trữ Pin đúng như vậy — tỷ lệ giữa hình ảnh và chữ trên hai slide đó quá chuẩn rồi.",
                        "isAnswerCue": True,
                        "questionNumbers": [9]
                    },
                    {
                        "id": "lp3-d2-s8",
                        "speaker": "Ben",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Okay, deal. Lastly, the Policy & Subsidies conclusion — right now it's just two tiny bullet points. Doesn't it look a bit thin?",
                        "vi": "Được, chốt nhé. Cuối cùng là phần kết Chính sách & Trợ giá — hiện tại mới chỉ có 2 gạch đầu dòng nhỏ xíu. Trông hơi mỏng phải không?",
                        "isAnswerCue": True,
                        "questionNumbers": [10]
                    },
                    {
                        "id": "lp3-d2-s9",
                        "speaker": "Chloe",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "You're right. Let's expand it by adding the latest European tax-credit data so our ending packs a punch.",
                        "vi": "Cậu nói đúng. Hãy mở rộng nó bằng cách thêm dữ liệu ưu đãi thuế mới nhất của châu Âu để đoạn kết thật ấn tượng.",
                        "isAnswerCue": True,
                        "questionNumbers": [10]
                    }
                ],
                "questions": [
                    {
                        "id": "lp3-q6",
                        "number": 6,
                        "type": "matching-features",
                        "prompt": "Section 1: Offshore Wind (Điện Gió Ngoài Khơi)",
                        "answer": "B",
                        "evidenceQuote": "We really need to trim half the turbine specs. — Fair point — let's cut it down then.",
                        "evidenceSentenceId": "lp3-d2-s2",
                        "paraphraseMap": [
                            {"inQuestion": "Shorten / cut some material", "inPassage": "trim half the turbine specs / cut it down", "meaningVi": "Cắt bớt thông số / rút ngắn"}
                        ],
                        "explanation": "Ban đầu Chloe tưởng đã ổn (bẫy C), nhưng Ben chỉ ra tốn tận 4 phút và cần cắt bớt (`trim / cut it down`), Chloe đồng ý (`Fair point`) → **B**.",
                        "trapNoteVi": "Bẫy ý kiến ban đầu bị thuyết phục ngược lại: Không chọn C theo câu đầu của Chloe."
                    },
                    {
                        "id": "lp3-q7",
                        "number": 7,
                        "type": "matching-features",
                        "prompt": "Section 2: Solar Rooftops (Điện Mặt Trời Áp Mái)",
                        "answer": "A",
                        "evidenceQuote": "I'll pull this year's national grid figures and build out that slide with fresh numbers.",
                        "evidenceSentenceId": "lp3-d2-s4",
                        "paraphraseMap": [
                            {"inQuestion": "Expand it with more recent data", "inPassage": "build out that slide with fresh numbers (this year's figures)", "meaningVi": "Mở rộng slide với số liệu mới năm nay"}
                        ],
                        "explanation": "Số liệu 2018 bị cũ, Ben đề xuất lấy số liệu năm nay và mở rộng slide (`build out with fresh numbers`) → **A**.",
                        "trapNoteVi": "'Build out' = mở rộng, phát triển thêm chi tiết."
                    },
                    {
                        "id": "lp3-q8",
                        "number": 8,
                        "type": "matching-features",
                        "prompt": "Section 3: Geothermal Case Study (Địa nhiệt)",
                        "answer": "D",
                        "evidenceQuote": "why don't we swap it out for Kenya's Olkaria geothermal plant instead?",
                        "evidenceSentenceId": "lp3-d2-s5",
                        "paraphraseMap": [
                            {"inQuestion": "Replace it with a better example", "inPassage": "swap it out for Kenya's Olkaria geothermal plant", "meaningVi": "Đổi sang ví dụ nhà máy Olkaria ở Kenya"}
                        ],
                        "explanation": "Ví dụ Iceland quá quen thuộc trong sách giáo khoa nên hai bạn đồng ý đổi sang ví dụ mới ở Kenya (`swap it out for...`) → **D**.",
                        "trapNoteVi": "'Swap X out for Y' = thay thế X bằng Y."
                    },
                    {
                        "id": "lp3-q9",
                        "number": 9,
                        "type": "matching-features",
                        "prompt": "Section 4: Battery Storage (Lưu trữ Pin)",
                        "answer": "C",
                        "evidenceQuote": "No, leave Battery Storage exactly as it is — the balance... is spot on.",
                        "evidenceSentenceId": "lp3-d2-s7",
                        "paraphraseMap": [
                            {"inQuestion": "Keep it unchanged", "inPassage": "leave Battery Storage exactly as it is", "meaningVi": "Giữ nguyên đúng như hiện tại"}
                        ],
                        "explanation": "Ben hỏi có nên thêm sơ đồ không (bẫy A), nhưng Chloe gạt đi và bảo giữ nguyên (`leave... exactly as it is`), Ben chốt `'Okay, deal'` → **C**.",
                        "trapNoteVi": "'Spot on' = hoàn toàn chính xác, chuẩn không cần chỉnh."
                    },
                    {
                        "id": "lp3-q10",
                        "number": 10,
                        "type": "matching-features",
                        "prompt": "Section 5: Policy & Subsidies (Chính sách & Trợ giá)",
                        "answer": "A",
                        "evidenceQuote": "Let's expand it by adding the latest European tax-credit data",
                        "evidenceSentenceId": "lp3-d2-s9",
                        "paraphraseMap": [
                            {"inQuestion": "Expand it with more recent data", "inPassage": "expand it by adding the latest European tax-credit data", "meaningVi": "Mở rộng bằng dữ liệu ưu đãi thuế mới nhất"}
                        ],
                        "explanation": "Phần kết hiện quá mỏng (`a bit thin`), hai bạn quyết định mở rộng bằng dữ liệu ưu đãi thuế mới nhất → **A** (lưu ý: trong Matching, một chữ cái như A có thể xuất hiện 2 lần!).",
                        "trapNoteVi": "Đừng loại A chỉ vì đã dùng ở câu 7 — Part 3 Matching thường lặp lại 1–2 lựa chọn."
                    }
                ]
            }
        ]
    }

    # =========================================================================
    # LISTENING PART 4: ACADEMIC LECTURE NOTE COMPLETION (2 drills, 12 questions)
    # =========================================================================
    part4 = {
        "id": "listening-part4",
        "skill": "listening",
        "order": 4,
        "title": "Part 4: Academic Lecture Note Completion (Signposting & Điền từ)",
        "shortTitle": "Part 4: Bài giảng học thuật",
        "badge": "PART 4 • KHÔNG NGẮT QUÃNG",
        "subtitle": "Bài giảng đại học 1 giảng viên nói liền mạch: bám từ nối chuyển ý (Signposting) để không lạc mạch và điền đúng 1 từ học thuật.",
        "file": "listening-part4.json",
        "drillCount": 2,
        "questionCount": 12,
        "strategy": {
            "summary5s": "Part 4 chạy một mạch không nghỉ giữa chừng — hãy dùng đề mục in đậm + từ chuyển ý ('Turning now to...', 'Another factor is...') làm mốc neo để luôn biết giảng viên đang nói đến câu nào.",
            "inOrder": True,
            "orderNoteVi": "Các gạch đầu dòng trong Note Completion luôn đi theo đúng tiến trình bài giảng.",
            "steps": [
                {
                    "title": "Bước 1: Đọc tiêu đề phụ & đoán từ loại trước khi nghe",
                    "detailVi": "Nhìn cấu trúc ngữ pháp quanh chỗ trống để biết chắc cần danh từ số ít/nhiều, tính từ hay động từ (ví dụ: sau 'a' là danh từ đếm được số ít)."
                },
                {
                    "title": "Bước 2: Bắt từ chỉ dẫn chuyển đoạn (Signposting Words)",
                    "detailVi": "Khi nghe 'Turning now to...', 'Moving on to...', 'However, one drawback is...', lập tức dời mắt xuống mục tiếp theo dù lỡ câu trước."
                },
                {
                    "title": "Bước 3: Chú ý đuôi số nhiều (-s) & chính tả từ học thuật",
                    "detailVi": "Trong Part 4, đáp án hầu như luôn là từ xuất hiện NGUYÊN BẢN trong băng (không phải tự chế), chỉ cần nghe kỹ âm cuối '-s/-ed' để đúng ngữ pháp câu ghi chú."
                }
            ],
            "classicTraps": [
                {
                    "title": "Bẫy Paraphrase từ đứng cạnh chỗ trống",
                    "detailVi": "Trong giấy ghi 'reduces the need for ______', nhưng băng đọc 'cuts down on artificial ______' — đừng chờ nghe đúng từ 'reduces'!"
                },
                {
                    "title": "Bẫy mất dấu (Getting Lost)",
                    "detailVi": "Nếu lỡ mất 1 câu, hãy bỏ qua ngay và nhìn tiêu đề mục kế tiếp — dừng lại tiếc 1 câu sẽ mất dây chuyền 3–4 câu sau."
                },
                {
                    "title": "Bẫy số ít / số nhiều",
                    "detailVi": "Ghi thiếu chữ 's' ở danh từ số nhiều (hoặc ghi thừa 's' khi trước chỗ trống có 'a/an') đều bị tính sai 0 điểm."
                }
            ],
            "keySignals": [
                "First of all, let's look at...",
                "Turning now to...",
                "What is particularly remarkable...",
                "Moving on to modern applications...",
                "However, one major challenge is..."
            ]
        },
        "drills": [
            {
                "id": "lp4-d1",
                "title": "Bài giảng 1: Kiến trúc Tổ Mối & Thiết kế Mô phỏng Sinh học (Biomimicry)",
                "context": "Giảng viên Kiến trúc thuyết trình về cách tổ mối châu Phi điều hòa nhiệt độ tự nhiên và ứng dụng vào tòa nhà hiện đại.",
                "accentLabel": "UK Academic Lecturer",
                "instruction": "Complete the lecture notes below. Write ONE WORD ONLY for each answer.",
                "wordLimit": "ONE WORD ONLY",
                "script": [
                    {
                        "id": "lp4-d1-s1",
                        "speaker": "Lecturer",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Good morning, everyone. Today's architecture lecture examines biomimicry — specifically, how African termite mounds have inspired low-energy building design.",
                        "vi": "Chào buổi sáng mọi người. Bài giảng kiến trúc hôm nay khảo sát thiết kế mô phỏng sinh học — cụ thể là cách các gò mối châu Phi truyền cảm hứng cho thiết kế tòa nhà tiết kiệm năng lượng.",
                        "isSignpost": True
                    },
                    {
                        "id": "lp4-d1-s2",
                        "speaker": "Lecturer",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "First of all, why do termites build towering mounds that can reach five metres high? Contrary to popular belief, termites do not actually eat wood directly; instead, they cultivate a special fungus inside the mound, which requires a remarkably stable temperature.",
                        "vi": "Trước hết, tại sao mối xây những gò cao tới 5 mét? Trái với lầm tưởng phổ biến, mối không trực tiếp ăn gỗ; thay vào đó, chúng nuôi cấy một loại nấm đặc biệt bên trong tổ, đòi hỏi nhiệt độ ổn định đáng kinh ngạc.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [1]
                    },
                    {
                        "id": "lp4-d1-s3",
                        "speaker": "Lecturer",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Even when desert temperatures swing from forty degrees during the day to near freezing at night, the interior stays close to thirty degrees. They achieve this through a vast network of narrow tunnels that allow fresh air to circulate continuously.",
                        "vi": "Ngay cả khi nhiệt độ sa mạc dao động từ 40 độ ban ngày xuống gần 0 độ ban đêm, bên trong vẫn giữ sát 30 độ. Chúng đạt được điều này nhờ mạng lưới rộng lớn các đường hầm hẹp giúp không khí trong lành lưu thông liên tục.",
                        "isAnswerCue": True,
                        "questionNumbers": [2]
                    },
                    {
                        "id": "lp4-d1-s4",
                        "speaker": "Lecturer",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Turning now to construction materials, the outer walls are composed of soil particles bound together with termite saliva. Once dry, this mixture becomes surprisingly porous, enabling stale carbon dioxide to escape smoothly.",
                        "vi": "Chuyển sang vật liệu xây dựng, các bức tường ngoài cấu tạo từ các hạt đất kết dính với nước bọt mối. Khi khô, hỗn hợp này trở nên xốp một cách đáng ngạc nhiên, cho phép khí CO2 cũ thoát ra êm ái.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [3]
                    },
                    {
                        "id": "lp4-d1-s5",
                        "speaker": "Lecturer",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "Moving on to modern architecture, the most famous application is the Eastgate Centre in Harare, Zimbabwe. Rather than relying on conventional air conditioning, architect Mick Pearce incorporated thick concrete floors that absorb daytime heat.",
                        "vi": "Chuyển sang kiến trúc hiện đại, ứng dụng nổi tiếng nhất là Trung tâm Eastgate ở Harare, Zimbabwe. Thay vì phụ thuộc vào điều hòa thông thường, kiến trúc sư Mick Pearce đã tích hợp các sàn bê tông dày hấp thụ nhiệt ban ngày.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [4]
                    },
                    {
                        "id": "lp4-d1-s6",
                        "speaker": "Lecturer",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "At night, cool outside air is drawn in through lower vents, flushing stored warmth up and out through rooftop chimneys. As a result, the complex consumes roughly thirty-five percent less energy than comparable office blocks, slashing annual operating costs for its tenants.",
                        "vi": "Ban đêm, không khí mát bên ngoài được hút vào qua các cửa thông gió thấp, đẩy hơi ấm tích tụ lên trên và thoát ra qua các ống khói trên mái. Kết quả là tổ hợp này tiêu thụ ít hơn khoảng 35% năng lượng so với các tòa văn phòng tương đương, cắt giảm mạnh chi phí vận hành hàng năm cho khách thuê.",
                        "isAnswerCue": True,
                        "questionNumbers": [5]
                    },
                    {
                        "id": "lp4-d1-s7",
                        "speaker": "Lecturer",
                        "voiceGender": "female",
                        "accent": "en-GB",
                        "text": "However, one major limitation of passive biomimetic buildings is climate dependency: in regions with extreme humidity rather than dry nights, natural cooling alone proves insufficient, so hybrid systems are still required.",
                        "vi": "Tuy nhiên, một hạn chế lớn của các tòa nhà mô phỏng sinh học thụ động là sự phụ thuộc khí hậu: ở những vùng có độ ẩm cực cao thay vì đêm khô ráo, làm mát tự nhiên đơn thuần không đủ, nên vẫn cần các hệ thống lai.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [6]
                    }
                ],
                "questions": [
                    {
                        "id": "lp4-q1",
                        "number": 1,
                        "type": "fill-blank",
                        "prompt": "[Biology] Mounds keep a steady temperature to grow a special type of ______ inside.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "fungus",
                        "acceptedAnswers": ["fungus", "Fungus"],
                        "evidenceQuote": "they cultivate a special fungus inside the mound, which requires a remarkably stable temperature.",
                        "evidenceSentenceId": "lp4-d1-s2",
                        "paraphraseMap": [
                            {"inQuestion": "grow a special type of", "inPassage": "cultivate a special fungus", "meaningVi": "Nuôi cấy / trồng một loại nấm đặc biệt"},
                            {"inQuestion": "steady temperature", "inPassage": "remarkably stable temperature", "meaningVi": "Nhiệt độ ổn định"}
                        ],
                        "explanation": "Giảng viên paraphrase `grow` thành `cultivate` và bác bỏ bẫy `eat wood directly`. Thứ mối nuôi bên trong là **fungus**.",
                        "trapNoteVi": "Bẫy 'wood': Mối không ăn trực tiếp gỗ mà nuôi nấm (fungus)."
                    },
                    {
                        "id": "lp4-q2",
                        "number": 2,
                        "type": "fill-blank",
                        "prompt": "[Ventilation] Fresh air circulates continuously via a network of narrow ______.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "tunnels",
                        "acceptedAnswers": ["tunnels", "Tunnels"],
                        "evidenceQuote": "a vast network of narrow tunnels that allow fresh air to circulate continuously.",
                        "evidenceSentenceId": "lp4-d1-s3",
                        "paraphraseMap": [
                            {"inQuestion": "network of narrow ______", "inPassage": "vast network of narrow tunnels", "meaningVi": "Mạng lưới các đường hầm hẹp"}
                        ],
                        "explanation": "Trước chỗ trống là `of narrow` (không có mạo từ `a`), nên cần danh từ số nhiều → **tunnels**.",
                        "trapNoteVi": "Nhớ viết số nhiều 'tunnels' có chữ -s."
                    },
                    {
                        "id": "lp4-q3",
                        "number": 3,
                        "type": "fill-blank",
                        "prompt": "[Materials] Outer walls mix soil with termite ______ to form a porous surface.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "saliva",
                        "acceptedAnswers": ["saliva", "Saliva"],
                        "evidenceQuote": "the outer walls are composed of soil particles bound together with termite saliva.",
                        "evidenceSentenceId": "lp4-d1-s4",
                        "paraphraseMap": [
                            {"inQuestion": "mix soil with", "inPassage": "soil particles bound together with", "meaningVi": "Hạt đất kết dính với nước bọt mối"}
                        ],
                        "explanation": "Tín hiệu chuyển ý `'Turning now to construction materials'` dẫn thẳng đến đáp án **saliva**.",
                        "trapNoteVi": "Cẩn thận chính tả từ học thuật 'saliva' (nước bọt)."
                    },
                    {
                        "id": "lp4-q4",
                        "number": 4,
                        "type": "fill-blank",
                        "prompt": "[Eastgate Centre] Thick ______ floors absorb excess heat during the day.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "concrete",
                        "acceptedAnswers": ["concrete", "Concrete"],
                        "evidenceQuote": "incorporated thick concrete floors that absorb daytime heat.",
                        "evidenceSentenceId": "lp4-d1-s5",
                        "paraphraseMap": [
                            {"inQuestion": "absorb excess heat during the day", "inPassage": "absorb daytime heat", "meaningVi": "Hấp thụ nhiệt ban ngày"}
                        ],
                        "explanation": "Tín hiệu `'Moving on to modern architecture'` đưa ta tới Eastgate Centre với sàn bằng **concrete** (bê tông).",
                        "trapNoteVi": "Đoán trước từ loại: giữa 'Thick' và 'floors' cần vật liệu làm tính từ bổ nghĩa."
                    },
                    {
                        "id": "lp4-q5",
                        "number": 5,
                        "type": "fill-blank",
                        "prompt": "[Cooling & Benefits] Stored warmth escapes at night through rooftop ______.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "chimneys",
                        "acceptedAnswers": ["chimneys", "Chimneys"],
                        "evidenceQuote": "flushing stored warmth up and out through rooftop chimneys.",
                        "evidenceSentenceId": "lp4-d1-s6",
                        "paraphraseMap": [
                            {"inQuestion": "escapes at night through", "inPassage": "flushing... up and out through", "meaningVi": "Thoát lên và ra ngoài qua ống khói mái"}
                        ],
                        "explanation": "Hơi ấm được đẩy thoát ra qua `rooftop chimneys` → **chimneys** (số nhiều).",
                        "trapNoteVi": "Chú ý chính tả số nhiều của 'chimney' là 'chimneys' (KHÔNG đổi y thành ies vì trước y là nguyên âm e)."
                    },
                    {
                        "id": "lp4-q6",
                        "number": 6,
                        "type": "fill-blank",
                        "prompt": "[Limitation] Passive cooling is less effective in areas with very high ______.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "humidity",
                        "acceptedAnswers": ["humidity", "Humidity"],
                        "evidenceQuote": "in regions with extreme humidity rather than dry nights, natural cooling alone proves insufficient",
                        "evidenceSentenceId": "lp4-d1-s7",
                        "paraphraseMap": [
                            {"inQuestion": "very high ______", "inPassage": "extreme humidity", "meaningVi": "Độ ẩm cực cao"},
                            {"inQuestion": "less effective", "inPassage": "proves insufficient", "meaningVi": "Không đủ hiệu quả"}
                        ],
                        "explanation": "Tín hiệu `'However, one major limitation...'` chốt phần cuối bài giảng: ở nơi có `extreme humidity` → **humidity**.",
                        "trapNoteVi": "'Extreme' được paraphrase thành 'very high' trong câu hỏi."
                    }
                ]
            },
            {
                "id": "lp4-d2",
                "title": "Bài giảng 2: Nông nghiệp Thẳng đứng Đô thị (Urban Vertical Farming)",
                "context": "Giảng viên Khoa học Môi trường phân tích công nghệ, lợi ích sinh thái và thách thức kinh tế của nông trại thẳng đứng trong thành phố.",
                "accentLabel": "US Academic Lecturer",
                "instruction": "Complete the lecture notes below. Write ONE WORD ONLY for each answer.",
                "wordLimit": "ONE WORD ONLY",
                "script": [
                    {
                        "id": "lp4-d2-s1",
                        "speaker": "Lecturer",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Welcome back to Environmental Systems. Today we'll evaluate urban vertical farming — growing crops in stacked indoor layers inside warehouses or disused factories.",
                        "vi": "Chào mừng quay lại môn Hệ thống Môi trường. Hôm nay chúng ta đánh giá nông nghiệp thẳng đứng đô thị — trồng cây theo nhiều tầng trong nhà bên trong kho hàng hoặc nhà máy bỏ hoang.",
                        "isSignpost": True
                    },
                    {
                        "id": "lp4-d2-s2",
                        "speaker": "Lecturer",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Let's begin with how plants are nourished. Most vertical farms abandon traditional soil completely; instead, roots are suspended in mineral-rich water, a technique known as hydroponics, or misted with fine droplets.",
                        "vi": "Hãy bắt đầu với cách cây được nuôi dưỡng. Hầu hết nông trại thẳng đứng bỏ hoàn toàn đất truyền thống; thay vào đó, rễ cây được treo trong nước giàu khoáng chất, một kỹ thuật gọi là thủy canh, hoặc phun sương hạt mịn.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [7]
                    },
                    {
                        "id": "lp4-d2-s3",
                        "speaker": "Lecturer",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Because moisture is captured and recycled in a closed loop, these facilities use up to ninety percent less water than open-field agriculture. Furthermore, because the environment is completely sealed, growers have virtually no need for chemical pesticides.",
                        "vi": "Vì hơi ẩm được thu hồi và tái tuần hoàn trong chu trình kín, các cơ sở này dùng ít hơn tới 90% nước so với nông nghiệp ngoài trời. Hơn nữa, vì môi trường hoàn toàn khép kín, người trồng hầu như không cần thuốc trừ sâu hóa học.",
                        "isAnswerCue": True,
                        "questionNumbers": [8]
                    },
                    {
                        "id": "lp4-d2-s4",
                        "speaker": "Lecturer",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Turning now to supply chains, locating farms directly inside metropolitan areas drastically cuts down food miles. Produce reaches local supermarkets within hours of harvest, meaning far less spoilage occurs during transport.",
                        "vi": "Chuyển sang chuỗi cung ứng, đặt nông trại ngay trong khu đô thị giúp giảm mạnh quãng đường vận chuyển thực phẩm. Nông sản tới siêu thị địa phương chỉ vài giờ sau thu hoạch, nghĩa là hư hỏng trong lúc vận chuyển giảm đi nhiều.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [9]
                    },
                    {
                        "id": "lp4-d2-s5",
                        "speaker": "Lecturer",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "However, critics highlight substantial economic hurdles. Unlike sunlit greenhouses, indoor towers rely heavily on specialised LED lamps, making electricity the single largest operational expense.",
                        "vi": "Tuy nhiên, các nhà phê bình chỉ ra những rào cản kinh tế đáng kể. Khác với nhà kính đón nắng, các tháp trồng trong nhà phụ thuộc nặng vào đèn LED chuyên dụng, biến điện năng thành khoản chi phí vận hành lớn nhất.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [10]
                    },
                    {
                        "id": "lp4-d2-s6",
                        "speaker": "Lecturer",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "Another practical constraint is crop variety. Fast-growing leafy greens and culinary herbs thrive indoors, whereas staple crops such as wheat or rice remain commercially unviable because they demand far too much space and light.",
                        "vi": "Một hạn chế thực tế khác là sự đa dạng cây trồng. Các loại rau ăn lá lớn nhanh và rau thơm phát triển mạnh trong nhà, trong khi các cây lương thực chủ lực như lúa mì hay lúa gạo vẫn chưa khả thi về thương mại vì đòi hỏi quá nhiều diện tích và ánh sáng.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [11]
                    },
                    {
                        "id": "lp4-d2-s7",
                        "speaker": "Lecturer",
                        "voiceGender": "male",
                        "accent": "en-US",
                        "text": "To conclude, vertical farming will not replace conventional farms overnight, yet when powered by renewable grids, it offers cities a resilient safeguard against sudden weather disruption.",
                        "vi": "Kết luận lại, nông nghiệp thẳng đứng sẽ không thay thế trang trại truyền thống chỉ sau một đêm, nhưng khi chạy bằng lưới điện tái tạo, nó mang đến cho các thành phố tấm lá chắn bền vững trước biến động thời tiết đột ngột.",
                        "isSignpost": True,
                        "isAnswerCue": True,
                        "questionNumbers": [12]
                    }
                ],
                "questions": [
                    {
                        "id": "lp4-q7",
                        "number": 7,
                        "type": "fill-blank",
                        "prompt": "[Growing Method] Most vertical farms replace traditional ______ with nutrient-rich water.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "soil",
                        "acceptedAnswers": ["soil", "Soil"],
                        "evidenceQuote": "Most vertical farms abandon traditional soil completely; instead, roots are suspended in mineral-rich water",
                        "evidenceSentenceId": "lp4-d2-s2",
                        "paraphraseMap": [
                            {"inQuestion": "replace traditional ______", "inPassage": "abandon traditional soil completely", "meaningVi": "Từ bỏ/thay thế đất truyền thống"}
                        ],
                        "explanation": "`Replace` được paraphrase bằng `abandon... completely; instead...` → đáp án là **soil**.",
                        "trapNoteVi": "Cẩn thận đừng điền 'hydroponics' vì câu hỏi đang hỏi thứ bị thay thế ('replace traditional ___')."
                    },
                    {
                        "id": "lp4-q8",
                        "number": 8,
                        "type": "fill-blank",
                        "prompt": "[Environmental Benefits] Sealed rooms eliminate the need for chemical ______.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "pesticides",
                        "acceptedAnswers": ["pesticides", "Pesticides"],
                        "evidenceQuote": "growers have virtually no need for chemical pesticides.",
                        "evidenceSentenceId": "lp4-d2-s3",
                        "paraphraseMap": [
                            {"inQuestion": "eliminate the need for", "inPassage": "have virtually no need for", "meaningVi": "Hầu như không cần tới"}
                        ],
                        "explanation": "Môi trường khép kín giúp loại bỏ nhu cầu dùng thuốc trừ sâu hóa học → **pesticides** (số nhiều).",
                        "trapNoteVi": "Ghi nhớ đuôi '-s' ở 'pesticides'."
                    },
                    {
                        "id": "lp4-q9",
                        "number": 9,
                        "type": "fill-blank",
                        "prompt": "[Supply Chain] Shorter delivery distances lead to much less ______ in transit.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "spoilage",
                        "acceptedAnswers": ["spoilage", "Spoilage"],
                        "evidenceQuote": "meaning far less spoilage occurs during transport.",
                        "evidenceSentenceId": "lp4-d2-s4",
                        "paraphraseMap": [
                            {"inQuestion": "much less ______ in transit", "inPassage": "far less spoilage occurs during transport", "meaningVi": "Giảm mạnh hư hỏng trong vận chuyển"}
                        ],
                        "explanation": "Tín hiệu `'Turning now to supply chains'` dẫn tới cụm `far less spoilage occurs during transport` → **spoilage**.",
                        "trapNoteVi": "'In transit' = 'during transport' (trong quá trình vận chuyển)."
                    },
                    {
                        "id": "lp4-q10",
                        "number": 10,
                        "type": "fill-blank",
                        "prompt": "[Economic Hurdles] High reliance on LED lighting makes ______ the biggest running cost.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "electricity",
                        "acceptedAnswers": ["electricity", "Electricity"],
                        "evidenceQuote": "making electricity the single largest operational expense.",
                        "evidenceSentenceId": "lp4-d2-s5",
                        "paraphraseMap": [
                            {"inQuestion": "biggest running cost", "inPassage": "single largest operational expense", "meaningVi": "Chi phí vận hành lớn nhất"}
                        ],
                        "explanation": "Tín hiệu `'However, critics highlight substantial economic hurdles'` dẫn tới `electricity` là khoản chi phí vận hành lớn nhất → **electricity**.",
                        "trapNoteVi": "'Running cost' = 'operational expense' (chi phí vận hành)."
                    },
                    {
                        "id": "lp4-q11",
                        "number": 11,
                        "type": "fill-blank",
                        "prompt": "[Crop Limits] Leafy greens and ______ grow well, unlike staple grains such as wheat.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "herbs",
                        "acceptedAnswers": ["herbs", "Herbs"],
                        "evidenceQuote": "Fast-growing leafy greens and culinary herbs thrive indoors",
                        "evidenceSentenceId": "lp4-d2-s6",
                        "paraphraseMap": [
                            {"inQuestion": "grow well", "inPassage": "thrive indoors", "meaningVi": "Phát triển mạnh trong nhà"}
                        ],
                        "explanation": "Cụm song song `leafy greens and culinary herbs` khớp trực tiếp với vị trí sau `and` → **herbs**.",
                        "trapNoteVi": "Giới hạn ONE WORD ONLY nên bỏ tính từ 'culinary', chỉ điền danh từ chính 'herbs'."
                    },
                    {
                        "id": "lp4-q12",
                        "number": 12,
                        "type": "fill-blank",
                        "prompt": "[Future Role] Provides urban food security against unexpected ______ disruption.",
                        "wordLimit": "ONE WORD ONLY",
                        "answer": "weather",
                        "acceptedAnswers": ["weather", "Weather"],
                        "evidenceQuote": "it offers cities a resilient safeguard against sudden weather disruption.",
                        "evidenceSentenceId": "lp4-d2-s7",
                        "paraphraseMap": [
                            {"inQuestion": "unexpected ______ disruption", "inPassage": "sudden weather disruption", "meaningVi": "Biến động thời tiết đột ngột"}
                        ],
                        "explanation": "Tín hiệu kết bài `'To conclude'` dẫn tới cụm `sudden weather disruption` → **weather**.",
                        "trapNoteVi": "'Sudden' được paraphrase thành 'unexpected'."
                    }
                ]
            }
        ]
    }

    return [part1, part2, part3, part4]


def main():
    listening_topics = build_listening_topics()
    for topic in listening_topics:
        out_path = OUT_DIR / topic["file"]
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(topic, f, ensure_ascii=False, indent=2)
        drills = topic.get("drills", [])
        q_count = sum(len(d.get("questions", [])) for d in drills)
        print(f"Wrote {topic['file']}: {len(drills)} drills, {q_count} questions")

    # Now dynamically aggregate ALL 11 topic JSON files into practice-meta.json
    reading_files = [
        "reading-tfng.json",
        "reading-ynng.json",
        "reading-matching-headings.json",
        "reading-matching-info.json",
        "reading-matching-features.json",
        "reading-completion.json",
        "reading-mcq-endings.json",
    ]
    listening_files = [
        "listening-part1.json",
        "listening-part2.json",
        "listening-part3.json",
        "listening-part4.json",
    ]

    meta_list = []
    for fname in reading_files + listening_files:
        fpath = OUT_DIR / fname
        if not fpath.exists():
            raise FileNotFoundError(f"Missing topic file: {fpath}")
        with open(fpath, "r", encoding="utf-8") as f:
            data = json.load(f)

        if data["skill"] == "reading":
            drills = data.get("passages", [])
        else:
            drills = data.get("drills", [])

        q_count = sum(len(d.get("questions", [])) for d in drills)
        meta_list.append({
            "id": data["id"],
            "skill": data["skill"],
            "order": data["order"],
            "title": data["title"],
            "shortTitle": data["shortTitle"],
            "badge": data["badge"],
            "subtitle": data["subtitle"],
            "file": data["file"],
            "drillCount": len(drills),
            "questionCount": q_count,
        })

    meta_path = OUT_DIR / "practice-meta.json"
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta_list, f, ensure_ascii=False, indent=2)

    r_total = sum(m["questionCount"] for m in meta_list if m["skill"] == "reading")
    l_total = sum(m["questionCount"] for m in meta_list if m["skill"] == "listening")
    print(f"Wrote practice-meta.json: {len(meta_list)} topics (Reading: {r_total} Qs, Listening: {l_total} Qs, Total: {r_total + l_total} Qs)")


if __name__ == "__main__":
    main()
