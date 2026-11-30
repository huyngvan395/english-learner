#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/build_cambridge_18_test_3.py
====================================
Generates public/data/ielts/tests/cambridge-18-test-3.json from the verbatim
Vision-extracted pages of Cambridge IELTS 18 Academic (2023) — Test 3:
  - Reading: 3 Passages (Materials to take us beyond concrete, The steam car,
    The case for mixed-ability classes) = 40 Questions (Q1–Q40)
  - Listening: 4 Parts (Wayside Camera Club, Picking wild mushrooms,
    Automation and the future of work, Space Traffic Management) = 40 Questions
    with verbatim Audioscripts (pp. 109–113) and official Answer Keys (pp. 123–124).
"""

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

OUT_PATH = Path("public/data/ielts/tests/cambridge-18-test-3.json")


def _split_sents(text: str) -> List[str]:
    clean = re.sub(r"\s+", " ", text).strip()
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z'\"‘“])", clean)
    return [p.strip() for p in parts if p.strip()]


def _make_paragraphs(prefix: str, labeled_texts: List[Tuple[str, str]]) -> List[Dict[str, Any]]:
    paras: List[Dict[str, Any]] = []
    s_idx = 1
    for i, (label, body) in enumerate(labeled_texts, start=1):
        sents = []
        for s in _split_sents(body):
            sents.append({"id": f"{prefix}-s{s_idx}", "text": s, "vi": ""})
            s_idx += 1
        paras.append({"id": f"{prefix}-p{i}", "label": label, "sentences": sents})
    return paras


def _find_sent_id(paragraphs: List[Dict[str, Any]], needle: str) -> Tuple[str, str]:
    low = needle.lower()
    for para in paragraphs:
        for s in para["sentences"]:
            if low in s["text"].lower():
                return s["id"], s["text"]
    raise ValueError(f"Needle not found in passage: {needle!r}")


def _find_line_id(lines: List[Dict[str, Any]], needle: str) -> Tuple[str, str]:
    low = needle.lower()
    for ln in lines:
        if low in ln["text"].lower():
            return ln["id"], ln["text"]
    raise ValueError(f"Needle not found in transcript: {needle!r}")


def _line(
    lid: str,
    speaker: str,
    gender: str,
    text: str,
    vi: str,
    cue: bool = False,
    distractor: bool = False,
    qnums: Optional[List[int]] = None,
    accent: str = "en-GB",
) -> Dict[str, Any]:
    obj: Dict[str, Any] = {
        "id": lid,
        "speaker": speaker,
        "voiceGender": gender,
        "accent": accent,
        "text": text,
        "vi": vi,
    }
    if cue:
        obj["isAnswerCue"] = True
    if distractor:
        obj["isDistractor"] = True
    if qnums:
        obj["questionNumbers"] = qnums
    return obj


def _q(
    qid: str,
    number: int,
    prompt: str,
    correct: Any,
    rule: str,
    reason_vi: str,
    ev_id: str,
    ev_quote: str,
    idx: int,
    paraphrases: List[Tuple[str, str, str]],
    distractor_vi: str = "",
    options: Optional[List[Tuple[str, str]]] = None,
    accepted: Optional[List[str]] = None,
    max_select: Optional[int] = None,
) -> Dict[str, Any]:
    item: Dict[str, Any] = {
        "id": qid,
        "number": number,
        "prompt": prompt,
        "correctAnswer": correct,
        "explanation": {
            "ruleOrType": rule,
            "answerReasonVi": reason_vi,
            "evidenceQuote": ev_quote,
            "evidenceId": ev_id,
            "passageOrPartIndex": idx,
            "paraphraseTable": [
                {"inQuestion": iq, "inPassage": ip, "meaningVi": mv}
                for iq, ip, mv in paraphrases
            ],
        },
    }
    if distractor_vi:
        item["explanation"]["distractorNoteVi"] = distractor_vi
    if options:
        item["options"] = [{"key": k, "label": lbl} for k, lbl in options]
    if accepted:
        item["acceptedAnswers"] = accepted
    if max_select is not None:
        item["maxSelect"] = max_select
    return item


def build_reading() -> Dict[str, Any]:
    # ---------------- PASSAGE 1: Materials to take us beyond concrete (pp. 61–64) ----------------
    p1_paras = _make_paragraphs("c18t3-r-p1", [
        ("A",
         "Concrete is the second most used substance in the global economy, after water – and one of the world's biggest single sources of greenhouse gas emissions. "
         "The chemical process by which cement, the key ingredient of concrete, is created results in large quantities of carbon dioxide. "
         "The UN estimates that there will be 9.8 billion people living on the planet by mid-century. "
         "They will need somewhere to live. "
         "If concrete is the only answer to the construction of new cities, then carbon emissions will soar, aggravating global warming. "
         "And so scientists have started innovating with other materials, in a scramble for alternatives to a universal commodity that has underpinned our modern life for many years."),
        ("B",
         "The problem with replacing concrete is that it is so very good at what it does. "
         "Chris Cheeseman, an engineering professor at Imperial College London, says the key thing to consider is the extent to which concrete is used around the world, and is likely to continue to be used. "
         "'Concrete is not a high-carbon product. Cement is high carbon, but concrete is not. But it is the scale on which it is used that makes it high carbon. The sheer scale of manufacture is so huge, that is the issue.'"),
        ("C",
         "Not only are the ingredients of concrete relatively cheap and found in abundance in most places around the globe, the stuff itself has marvellous properties: Portland cement, the vital component of concrete, is mouldable and pourable, but quickly sets hard. "
         "Cheeseman also notes another advantage: concrete and steel have similar thermal expansion properties, so steel can be used to reinforce concrete, making it far stronger and more flexible as a building material than it could be on its own. "
         "According to Cheeseman, all these factors together make concrete hard to beat. "
         "'Concrete is amazing stuff. Making anything with similar properties is going to be very difficult.'"),
        ("D",
         "A possible alternative to concrete is wood. "
         "Making buildings from wood may seem like a rather medieval idea, but climate change is driving architects to turn to treated timber as a possible resource. "
         "Recent years have seen the emergence of tall buildings constructed almost entirely from timber. "
         "Vancouver, Vienna and Brumunddal in Norway are all home to constructed tall, wooden buildings."),
        ("E",
         "Using wood to construct buildings, however, is not straightforward. "
         "Wood expands as it absorbs moisture from the air and is susceptible to pests, not to mention fire. "
         "But treating wood and combining it with other materials can improve its properties. "
         "Cross-laminated timber is engineered wood. "
         "An adhesive is used to stick layers of solid-sawn timber together, crosswise, to form building blocks. "
         "This material is light but has the strength of concrete and steel. "
         "Construction experts say that wooden buildings can be constructed at a greater speed than ones of concrete and steel and the process, it seems, is quieter."),
        ("F",
         "Stora Enso is Europe's biggest supplier of cross-laminated timber, and its vice-president Markus Mannström reports that the company is seeing increasing demand globally for building in wood, with climate change concerns the key driver. "
         "Finland, with its large forests, where Stora Enso is based, has been leading the way, but the company is seeing a rise in demand for its timber products across the world, including in Asia. "
         "Of course, using timber in a building also locks away the carbon that it absorbed as it grew. "
         "But even treated wood has its limitations and only when a wider range of construction projects has been proven in practice will it be possible to see wood as a real alternative to concrete in constructing tall buildings."),
        ("G",
         "Fly ash and slag from iron ore are possible alternatives to cement in a concrete mix. "
         "Fly ash, a byproduct of coal-burning power plants, can be incorporated into concrete mixes to make up as much as 15 to 30% of the cement, without harming the strength or durability of the resulting mix. "
         "Iron-ore slag, a byproduct of the iron-ore smelting process, can be used in a similar way. "
         "Their incorporation into concrete mixes has the potential to reduce greenhouse gas emissions. "
         "But Anna Surgenor, of the UK's Green Building Council, notes that although these waste products can save carbon in the concrete mix, their use is not always straightforward. "
         "'It's possible to replace the cement content in concrete with waste products to lower the overall carbon impact. But there are several calculations that need to be considered across the entire life cycle of the building – these include factoring in where these materials are being shipped from. If they are transported over long distances, using fossil fuels, the use of alternative materials might not make sense from an overall carbon reduction perspective.'"),
        ("H",
         "While these technologies are all promising ideas, they are either unproven or based on materials that are not abundant. "
         "In their overview of innovation in the concrete industry, Felix Preston and Johanna Lehne of the UK's Royal Institute of International Affairs reached the conclusion that, 'Some novel cements have been discussed for more than a decade within the research community, without breaking through. At present, these alternatives are rarely as cost-effective as conventional cement, and they face raw-material shortages and resistance from customers.'"),
    ])

    # ---------------- PASSAGE 2: The steam car (pp. 65–69) ----------------
    p2_paras = _make_paragraphs("c18t3-r-p2", [
        ("A",
         "When primitive automobiles first began to appear in the 1800s, their engines were based on steam power. "
         "Steam had already enjoyed a long and successful career in the railways, so it was only natural that the technology evolved into a miniaturized version which was separate from the trains. "
         "But these early cars inherited steam's weaknesses along with its strengths. "
         "The boilers had to be lit by hand, and they required about twenty minutes to build up pressure before they could be driven. "
         "Furthermore, their water reservoirs only lasted for about thirty miles before needing replenishment. "
         "Despite such shortcomings, these newly designed self-propelled carriages offered quick transportation, and by the early 1900s it was not uncommon to see such machines shuttling wealthy citizens around town."),
        ("B",
         "But the glory days of steam cars were few. "
         "A new technology called the Internal Combustion Engine soon appeared, which offered the ability to drive down the road just moments after starting up. "
         "At first, these noisy gasoline cars were unpopular because they were more complicated to operate and they had difficult hand-crank starters, which were known to break arms when the engines backfired. "
         "But in 1912 General Motors introduced the electric starter, and over the following few years steam power was gradually phased out."),
        ("C",
         "Even as the market was declining, four brothers made one last effort to rekindle the technology. "
         "Between 1906 and 1909, while still attending high school, Abner Doble and his three brothers built their first steam car in their parents' basement. "
         "It comprised parts taken from a wrecked early steam car but reconfigured to drive an engine of their own design. "
         "Though it did not run well, the Doble brothers went on to build a second and third prototype in the following years. "
         "Though the Doble boys' third prototype, nicknamed the Model B, still lacked the convenience of an internal combustion engine, it drew the attention of automobile trade magazines due to its numerous improvements over previous steam cars. "
         "The Model B proved to be superior to gasoline automobiles in many ways. "
         "Its high-pressure steam drove the engine pistons in virtual silence, in contrast to clattering gas engines which emitted the aroma of burned hydrocarbons. "
         "Perhaps most impressively, the Model B was amazingly swift. "
         "It could accelerate from zero to sixty miles per hour in just fifteen seconds, a feat described as 'remarkable acceleration' by Automobile magazine in 1914."),
        ("D",
         "The following year Abner Doble drove the Model B from Massachusetts to Detroit in order to seek investment in his automobile design, which he used to open the General Engineering Company. "
         "He and his brothers immediately began working on the Model C, which was intended to expand upon the innovations of the Model B. "
         "The brothers added features such as a key-based ignition in the cabin, eliminating the need for the operator to manually ignite the boiler. "
         "With these enhancements, the Dobles' new car company promised a steam vehicle which would provide all of the convenience of a gasoline car, but with much greater speed, much simpler driving controls, and a virtually silent powerplant. "
         "By the following April, the General Engineering Company had received 5,390 deposits for Doble Detroits, which were scheduled for delivery in early 1918."),
        ("E",
         "Later that year Abner Doble delivered unhappy news to those eagerly awaiting the delivery of their modern new cars. "
         "Those buyers who received the handful of completed cars complained that the vehicles were sluggish and erratic, sometimes going in reverse when they should go forward. "
         "The new engine design, though innovative, was still plagued with serious glitches."),
        ("F",
         "The brothers made one final attempt to produce a viable steam automobile. "
         "In early 1924, the Doble brothers shipped a Model E to New York City to be road-tested by the Automobile Club of America. "
         "After sitting overnight in freezing temperatures, the car was pushed out into the road and left to sit for over an hour in the frosty morning air. "
         "At the turn of the key, the boiler lit and reached its operating pressure inside of forty seconds. "
         "As they drove the test vehicle further, they found that its evenly distributed weight lent it surprisingly good handling, even though it was so heavy. "
         "As the new Doble steamer was further developed and tested, its maximum speed was pushed to over a hundred miles per hour, and it achieved about fifteen miles per gallon of kerosene with negligible emissions."),
        ("G",
         "Sadly, the Dobles' brilliant steam car never was a financial success. "
         "Priced at around $18,000 in 1924, it was popular only among the very wealthy. "
         "Plus, it is said that no two Model Es were quite the same, because Abner Doble tinkered endlessly with the design. "
         "By the time the company folded in 1931, fewer than fifty of the amazing Model E steam cars had been produced. "
         "For his whole career, until his death in 1961, Abner Doble remained adamant that steam-powered automobiles were at least equal to gasoline cars, if not superior. "
         "Given the evidence, he may have been right. "
         "Many of the Model E Dobles which have survived are still in good working condition, some having been driven over half a million miles with only normal maintenance. "
         "Astonishingly, an unmodified Doble Model E runs clean enough to pass the emissions laws in California today, and they are pretty strict. "
         "It is true that the technology poses some difficult problems, but you cannot help but wonder how efficient a steam car might be with the benefit of modern materials and computers. "
         "Under the current pressure to improve automotive performance and reduce emissions, it is not unthinkable that the steam car may rise again."),
    ])

    # ---------------- PASSAGE 3: The case for mixed-ability classes (pp. 70–74) ----------------
    p3_paras = _make_paragraphs("c18t3-r-p3", [
        ("A",
         "Picture this scene. It's an English literature lesson in a UK school, and the teacher has just read an extract from Shakespeare's Romeo and Juliet with a class of 15-year-olds. "
         "He's given some of the students copies of No Fear Shakespeare, a kid-friendly translation of the original. "
         "For three students, even these literacy demands are beyond them. "
         "Another girl simply can't focus and he gives her pens and paper to draw with. "
         "The teacher can ask the No Fear group to identify the key characters and maybe provide a tentative plot summary. "
         "He can ask most of the class about character development, and five of them might be able to support their statements with textual evidence. "
         "Now two curious students are wondering whether Shakespeare advocates living a life of moderation or one of passionate engagement."),
        ("B",
         "As a teacher myself, I'd think my lesson would be going rather well if the discussion went as described above. "
         "But wouldn't this kind of class work better if there weren't such a huge gap between the top and the bottom? "
         "If we put all the kids who needed literacy support into one class, and all the students who want to discuss the virtue of moderation into another?"),
        ("C",
         "The practice of 'streaming', or 'tracking', involves separating students into classes depending on their diagnosed levels of attainment. "
         "At a macro level, it requires the establishment of academically selective schools for the brightest students, and comprehensive schools for the rest. "
         "Within schools, it means selecting students into a 'stream' of general ability, or 'sets' of subject-specific ability. "
         "The practice is intuitively appealing to almost every stakeholder."),
        ("D",
         "I have heard the mixed-ability model attacked by way of analogy: a group hike. "
         "The fittest in the group take the lead and set a brisk pace, only to have to stop and wait every 20 minutes. "
         "This is frustrating, and their enthusiasm wanes. "
         "Meanwhile, the slowest ones are not only embarrassed but physically struggling to keep up. "
         "What's worse, they never get a long enough break. "
         "They honestly just want to quit. Hiking, they feel, is not for them."),
        ("E",
         "Mixed-ability classes bore students, frustrate parents and burn out teachers. "
         "The brightest ones will never summit Mount Qomolangma, and the stragglers won't enjoy the lovely stroll in the park they are perhaps more suited to. "
         "Individuals suffer at the demands of the collective, mediocrity prevails. So: is learning like hiking?"),
        ("F",
         "The current pedagogical paradigm is arguably that of constructivism, which emerged out of the work of psychologist Lev Vygotsky. "
         "In the 1930s, Vygotsky emphasised the importance of targeting a student's specific 'zone of proximal development' (ZPD). "
         "This is the gap between what they can achieve only with support – teachers, textbooks, worked examples, parents and so on – and what they can achieve independently. "
         "The purpose of teaching is to provide and then gradually remove this 'scaffolding' until they are autonomous. "
         "If we accept this model, it follows that streaming students with similar ZPDs would be an efficient and effective solution. "
         "And that forcing everyone on the same hike – regardless of aptitude – would be madness."),
        ("G",
         "Despite all this, there is limited empirical evidence to suggest that streaming results in better outcomes for students. "
         "Professor John Hattie, director of the Melbourne Education Research Institute, notes that 'tracking has minimal effects on learning outcomes'. "
         "What is more, streaming appears to significantly – and negatively – affect those students assigned to the lowest sets. "
         "These students tend to have much higher representation of low socioeconomic class. "
         "Less significant is the small benefit for those lucky clever students in the higher sets. "
         "The overall result is that the smart stay smart and the dumb get dumber, further entrenching the social divide."),
        ("H",
         "In the latest update of Hattie's influential meta-analysis of factors influencing student achievement, one of the most significant factors is the teachers' estimate of achievement. "
         "Streaming students by diagnosed achievement automatically limits what the teacher feels the student is capable of. "
         "Meanwhile, in a mixed environment, teachers' estimates need to be more diverse and flexible."),
        ("I",
         "While streaming might seem to help teachers effectively target a student's ZPD, it can underestimate the importance of peer-to-peer learning. "
         "A crucial aspect of constructivist theory is the role of the MKO – 'more-knowledgeable other' – in knowledge construction. "
         "While teachers are traditionally the MKOs in classrooms, the value of knowledgeable student peers must not go unrecognised either."),
        ("J",
         "I find it amazing to watch students get over an idea to their peers in ways that I would never think of. "
         "They operate with different language tools and different social tools from teachers and, having just learnt it themselves, they possess similar cognitive structures to their struggling classmates. "
         "There is also something exciting about passing on skills and knowledge that you yourself have just mastered – a certain pride and zeal, a certain freshness to the interaction between 'teacher' and 'learner' that is often lost by the expert for whom the steps are obvious and the joy of discovery forgotten."),
        ("K",
         "Having a variety of different abilities in a collaborative learning environment provides valuable resources for helping students meet their learning needs, not to mention improving their communication and social skills. "
         "And today, more than ever, we need the many to flourish – not suffer at the expense of a few bright stars. "
         "Once a year, I go on a hike with my class, a mixed bunch of students. It is challenging. "
         "The fittest students realise they need to encourage the reluctant. "
         "There are lookouts who report back, and extra items to carry for others. We make it – together."),
    ])

    def rq(p_paras, qid, num, prompt, ans, rule, reason_vi, needle, idx, paraphrases, distractor="", opts=None, acc=None):
        ev_id, ev_q = _find_sent_id(p_paras, needle)
        return _q(qid, num, prompt, ans, rule, reason_vi, ev_id, ev_q, idx, paraphrases, distractor, opts, acc)

    groups = [
        # P1 Q1-Q4 Matching Section Info
        {
            "id": "c18t3-rg1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–4: Matching Section Information",
            "questionRange": "1–4",
            "type": "matching-info",
            "instruction": "Reading Passage 1 has eight sections, A–H. Which section contains the following information?",
            "sharedOptions": [{"key": k, "label": f"Section {k}"} for k in ("A", "B", "C", "D", "E", "F", "G", "H")],
            "questions": [
                rq(p1_paras, "c18t3-rq1", 1, "an explanation of the industrial processes that create potential raw materials for concrete", "G",
                   "Matching Info", "Đoạn G giải thích tro bay (phụ phẩm nhà máy nhiệt điện than) và xỉ quặng sắt (phụ phẩm luyện quặng sắt) làm nguyên liệu thay thế xi măng → **G**.",
                   "byproduct of coal-burning power plants", 0, [("industrial processes... raw materials", "coal-burning power plants... iron-ore smelting process", "Phụ phẩm từ quy trình công nghiệp")]),
                rq(p1_paras, "c18t3-rq2", 2, "a reference to the various locations where high-rise wooden buildings can be found", "D",
                   "Matching Info", "Đoạn D nêu tên 3 địa điểm có nhà gỗ cao tầng: Vancouver, Vienna và Brumunddal ở Na Uy → **D**.",
                   "Vancouver, Vienna and Brumunddal in Norway", 0, [("various locations... high-rise wooden buildings", "Vancouver, Vienna and Brumunddal... tall, wooden buildings", "Các địa điểm có tòa nhà gỗ cao tầng")]),
                rq(p1_paras, "c18t3-rq3", 3, "an indication of how widely available the raw materials of concrete are", "C",
                   "Matching Info", "Đoạn C mở đầu bằng việc nguyên liệu làm bê tông tương đối rẻ và dồi dào ở hầu hết mọi nơi trên thế giới (`found in abundance in most places around the globe`) → **C**.",
                   "found in abundance in most places around the globe", 0, [("widely available", "found in abundance in most places around the globe", "Phổ biến dồi dào khắp toàn cầu")]),
                rq(p1_paras, "c18t3-rq4", 4, "the belief that more high-rise wooden buildings are needed before wood can be regarded as a viable construction material", "F",
                   "Matching Info", "Đoạn F câu cuối nêu chỉ khi nhiều dự án xây dựng hơn được chứng minh trên thực tế mới có thể xem gỗ là giải pháp thay thế thực sự cho bê tông ở nhà cao tầng → **F**.",
                   "only when a wider range of construction projects has been proven in practice", 0, [("more high-rise wooden buildings are needed", "wider range of construction projects has been proven in practice", "Cần nhiều công trình thực tế chứng minh hơn")]),
            ],
        },
        # P1 Q5-Q8 Summary Completion
        {
            "id": "c18t3-rg2",
            "passageOrPartIndex": 0,
            "title": "Questions 5–8: Summary Completion (Making buildings with wood)",
            "questionRange": "5–8",
            "type": "fill-blank",
            "instruction": "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                rq(p1_paras, "c18t3-rq5", 5, "Current environmental concerns are encouraging ______ to use wood in modern construction projects.", "architects",
                   "Summary Completion", "Đoạn D viết biến đổi khí hậu đang thúc đẩy các kiến trúc sư (`architects`) chuyển sang gỗ đã xử lý.",
                   "driving architects to turn to treated timber", 0, [("encouraging ______", "driving architects", "Thúc đẩy kiến trúc sư")], acc=["architects"]),
                rq(p1_paras, "c18t3-rq6", 6, "For example, as ______ in the atmosphere enters wood, it increases in size.", "moisture",
                   "Summary Completion", "Đoạn E viết gỗ nở ra khi hấp thụ độ ẩm (`moisture`) từ không khí.",
                   "absorbs moisture from the air", 0, [("______ in the atmosphere enters wood", "absorbs moisture from the air", "Hấp thụ hơi ẩm từ không khí")], acc=["moisture"]),
                rq(p1_paras, "c18t3-rq7", 7, "In one process, ______ of solid wood are glued together to create building blocks.", "layers",
                   "Summary Completion", "Đoạn E ghi keo dán các lớp (`layers`) gỗ xẻ đặc xếp chéo vào nhau thành khối xây dựng.",
                   "stick layers of solid-sawn timber together", 0, [("glued together", "adhesive is used to stick layers... together", "Dán các lớp gỗ vào nhau")], acc=["layers"]),
                rq(p1_paras, "c18t3-rq8", 8, "Wooden buildings are an improvement in terms of the ______ with which they can be constructed and how much noise is generated.", "speed",
                   "Summary Completion", "Đoạn E câu cuối nêu nhà gỗ xây với tốc độ cao hơn (`greater speed`) và ít ồn hơn.",
                   "constructed at a greater speed", 0, [("the ______ with which they can be constructed", "constructed at a greater speed", "Tốc độ thi công")], acc=["speed"]),
            ],
        },
        # P1 Q9-Q13 Matching People
        {
            "id": "c18t3-rg3",
            "passageOrPartIndex": 0,
            "title": "Questions 9–13: Matching People",
            "questionRange": "9–13",
            "type": "matching-info",
            "instruction": "Match each statement (Questions 9–13) with the correct person, A, B, C or D. NB You may use any letter more than once.",
            "sharedOptions": [
                {"key": "A", "label": "Chris Cheeseman"},
                {"key": "B", "label": "Markus Mannström"},
                {"key": "C", "label": "Anna Surgenor"},
                {"key": "D", "label": "Felix Preston and Johanna Lehne"},
            ],
            "questions": [
                rq(p1_paras, "c18t3-rq9", 9, "The environmental advantage of cement alternatives may not be as great as initially assumed.", "C",
                   "Matching People", "Đoạn G trích Anna Surgenor: nếu phải vận chuyển vật liệu thay thế đường dài bằng nhiên liệu hóa thạch thì chưa chắc giảm được tổng phát thải carbon → **C**.",
                   "might not make sense from an overall carbon reduction perspective", 0, [("not as great as initially assumed", "use is not always straightforward... might not make sense", "Chưa chắc có lợi về tổng carbon")]),
                rq(p1_paras, "c18t3-rq10", 10, "It would be hard to create a construction alternative to concrete that offers so many comparable benefits.", "A",
                   "Matching People", "Đoạn C trích Chris Cheeseman: `'Making anything with similar properties is going to be very difficult'` → **A**.",
                   "Making anything with similar properties is going to be very difficult", 0, [("hard to create... comparable benefits", "Making anything with similar properties is going to be very difficult", "Rất khó tạo vật liệu có đặc tính tương đương")]),
                rq(p1_paras, "c18t3-rq11", 11, "Worries about the environment have led to increased interest in wood as a construction material.", "B",
                   "Matching People", "Đoạn F trích Markus Mannström: nhu cầu xây bằng gỗ tăng trên toàn cầu với lo ngại biến đổi khí hậu là động lực chính (`climate change concerns the key driver`) → **B**.",
                   "increasing demand globally for building in wood, with climate change concerns the key driver", 0, [("Worries about the environment", "climate change concerns the key driver", "Lo ngại biến đổi khí hậu")]),
                rq(p1_paras, "c18t3-rq12", 12, "Expense has been a factor in the negative response to the development of new cements.", "D",
                   "Matching People", "Đoạn H trích Felix Preston & Johanna Lehne: các giải pháp xi măng mới hiếm khi hiệu quả chi phí bằng xi măng thường (`rarely as cost-effective`) và gặp sự kháng cự từ khách hàng → **D**.",
                   "rarely as cost-effective as conventional cement", 0, [("Expense... negative response", "rarely as cost-effective... resistance from customers", "Chi phí cao & khách hàng e ngại")]),
                rq(p1_paras, "c18t3-rq13", 13, "The environmental damage caused by concrete is due to it being produced in large quantities.", "A",
                   "Matching People", "Đoạn B trích Chris Cheeseman: chính quy mô sản xuất khổng lồ (`sheer scale of manufacture is so huge`) mới làm bê tông phát thải carbon cao → **A**.",
                   "sheer scale of manufacture is so huge, that is the issue", 0, [("produced in large quantities", "scale on which it is used... sheer scale of manufacture", "Quy mô sản xuất khổng lồ")]),
            ],
        },
        # P2 Q14-Q20 Matching Headings
        {
            "id": "c18t3-rg4",
            "passageOrPartIndex": 1,
            "title": "Questions 14–20: Matching Headings (The steam car)",
            "questionRange": "14–20",
            "type": "matching-headings",
            "instruction": "Reading Passage 2 has seven paragraphs, A–G. Choose the correct heading for each paragraph from the list (i–viii).",
            "sharedOptions": [
                {"key": "i", "label": "i. A period in cold conditions before the technology is assessed"},
                {"key": "ii", "label": "ii. Marketing issues lead to failure"},
                {"key": "iii", "label": "iii. Good and bad aspects of steam technology are passed on"},
                {"key": "iv", "label": "iv. A possible solution to the issues of today"},
                {"key": "v", "label": "v. Further improvements lead to commercial orders"},
                {"key": "vi", "label": "vi. Positive publicity at last for this quiet, clean, fast vehicle"},
                {"key": "vii", "label": "vii. A disappointing outcome for customers"},
                {"key": "viii", "label": "viii. A better option than the steam car arises"},
            ],
            "questions": [
                rq(p2_paras, "c18t3-rq14", 14, "Paragraph A", "iii", "Matching Headings", "Đoạn A nói xe hơi nước đầu tiên kế thừa cả điểm yếu lẫn điểm mạnh của công nghệ hơi nước (`inherited steam's weaknesses along with its strengths`) → **iii**.", "inherited steam's weaknesses along with its strengths", 1, [("Good and bad aspects... passed on", "inherited steam's weaknesses along with its strengths", "Kế thừa cả ưu và nhược điểm")]),
                rq(p2_paras, "c18t3-rq15", 15, "Paragraph B", "viii", "Matching Headings", "Đoạn B mô tả sự xuất hiện của động cơ đốt trong (và đề điện năm 1912) khiến xe hơi nước dần bị loại bỏ → **viii**.", "Internal Combustion Engine soon appeared", 1, [("A better option... arises", "new technology called the Internal Combustion Engine soon appeared", "Công nghệ tốt hơn xuất hiện")]),
                rq(p2_paras, "c18t3-rq16", 16, "Paragraph C", "vi", "Matching Headings", "Đoạn C nói Model B thu hút báo chí ô tô (`Automobile magazine`), chạy êm (`virtual silence`), sạch và tăng tốc 0–60 mph trong 15 giây → **vi**.", "drew the attention of automobile trade magazines", 1, [("Positive publicity... quiet, clean, fast", "trade magazines... virtual silence... amazingly swift", "Báo chí khen ngợi xe êm, sạch, nhanh")]),
                rq(p2_paras, "c18t3-rq17", 17, "Paragraph D", "v", "Matching Headings", "Đoạn D mô tả cải tiến thêm trên Model C (khởi động bằng chìa khóa trong cabin) giúp nhận 5.390 đơn đặt cọc thương mại → **v**.", "received 5,390 deposits for Doble Detroits", 1, [("commercial orders", "received 5,390 deposits", "Nhận 5.390 đơn đặt cọc")]),
                rq(p2_paras, "c18t3-rq18", 18, "Paragraph E", "vii", "Matching Headings", "Đoạn E kể tin buồn cho khách chờ xe: những chiếc giao tới chạy ì ạch, trục trặc nghiêm trọng, thậm chí chạy lùi khi lẽ ra tiến → **vii**.", "complained that the vehicles were sluggish and erratic", 1, [("disappointing outcome for customers", "unhappy news... buyers complained... serious glitches", "Kết quả gây thất vọng cho khách mua")]),
                rq(p2_paras, "c18t3-rq19", 19, "Paragraph F", "i", "Matching Headings", "Đoạn F kể Model E để qua đêm trong trời băng giá rồi để ngoài không khí sương giá hơn 1 giờ trước khi kiểm thử chạy thử → **i**.", "sitting overnight in freezing temperatures", 1, [("period in cold conditions before... assessed", "overnight in freezing temperatures... road-tested", "Trải qua điều kiện lạnh giá trước khi thử nghiệm")]),
                rq(p2_paras, "c18t3-rq20", 20, "Paragraph G", "iv", "Matching Headings", "Đoạn G kết luận Model E chạy cực sạch đạt chuẩn khí thải California ngày nay và trước áp lực giảm phát thải hiện đại, xe hơi nước hoàn toàn có thể hồi sinh → **iv**.", "Under the current pressure to improve automotive performance and reduce emissions", 1, [("solution to the issues of today", "current pressure to... reduce emissions... steam car may rise again", "Giải pháp tiềm năng cho vấn đề khí thải ngày nay")]),
            ],
        },
        # P2 Q21-Q23 MCQ Single
        {
            "id": "c18t3-rg5",
            "passageOrPartIndex": 1,
            "title": "Questions 21–23: Multiple Choice",
            "questionRange": "21–23",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, C or D.",
            "questions": [
                rq(p2_paras, "c18t3-rq21", 21, "What point does the writer make about the steam car in Paragraph B?", "A", "MCQ Single",
                   "Câu đầu đoạn B khẳng định thời hoàng kim của xe hơi nước rất ngắn ngủi (`the glory days of steam cars were few`) → **A**.",
                   "the glory days of steam cars were few", 1, [("success was short-lived", "glory days of steam cars were few", "Thời hoàng kim ngắn ngủi")],
                   opts=[("A", "Its success was short-lived."), ("B", "Not enough cars were made."), ("C", "Car companies found them hard to sell."), ("D", "People found them hard to drive.")]),
                rq(p2_paras, "c18t3-rq22", 22, "When building their first steam car, the Doble brothers", "C", "MCQ Single",
                   "Đoạn C nói chiếc đầu chạy không tốt (`did not run well`), họ phải làm tiếp nguyên mẫu thứ hai và thứ ba (Model B) mới cạnh tranh nổi → **C**.",
                   "went on to build a second and third prototype", 1, [("needed several attempts", "did not run well... second and third prototype", "Cần nhiều lần thử nghiệm nguyên mẫu")],
                   opts=[("A", "constructed all the parts themselves."), ("B", "made written notes at each stage of the construction."), ("C", "needed several attempts to achieve a competitive model."), ("D", "sought the advice of experienced people in the car industry.")]),
                rq(p2_paras, "c18t3-rq23", 23, "In order to produce the Model C, the Doble brothers", "B", "MCQ Single",
                   "Đoạn D viết Abner Doble lái Model B tới Detroit để gọi vốn đầu tư (`seek investment`), dùng vốn đó mở công ty sản xuất Model C → **B** (`raised financial capital`).",
                   "seek investment in his automobile design", 1, [("raised financial capital", "seek investment", "Huy động vốn đầu tư")],
                   opts=[("A", "moved production to a different city."), ("B", "raised financial capital."), ("C", "employed an additional worker."), ("D", "abandoned their earlier designs.")]),
            ],
        },
        # P2 Q24-Q26 Summary Completion
        {
            "id": "c18t3-rg6",
            "passageOrPartIndex": 1,
            "title": "Questions 24–26: Summary Completion (The Model E)",
            "questionRange": "24–26",
            "type": "fill-blank",
            "instruction": "Complete the summary below. Choose ONE WORD AND/OR A NUMBER from the passage for each answer.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                rq(p2_paras, "c18t3-rq24", 24, "A later version of the Model E raised its ______, while keeping its emissions extremely low.", "speed",
                   "Summary Completion", "Đoạn F ghi tốc độ tối đa (`maximum speed`) được đẩy lên trên 100 dặm/giờ với khí thải không đáng kể.",
                   "its maximum speed was pushed to over a hundred miles per hour", 1, [("raised its ______", "maximum speed was pushed to", "Tăng tốc độ tối đa")], acc=["speed"]),
                rq(p2_paras, "c18t3-rq25", 25, "Under ______ cars were produced before the company went out of business.", "fifty",
                   "Summary Completion", "Đoạn G ghi trước khi công ty phá sản năm 1931, chưa tới 50 chiếc (`fewer than fifty`) Model E được sản xuất.",
                   "fewer than fifty of the amazing Model E steam cars had been produced", 1, [("Under ______ cars", "fewer than fifty", "Dưới 50 chiếc")], acc=["fifty", "50"]),
                rq(p2_paras, "c18t3-rq26", 26, "They are straightforward to maintain, and they satisfy California's ______ emissions laws.", "strict",
                   "Summary Completion", "Đoạn G ghi Model E đạt chuẩn luật khí thải ở California ngày nay vốn rất nghiêm ngặt (`pretty strict`).",
                   "pass the emissions laws in California today, and they are pretty strict", 1, [("California's ______ emissions laws", "emissions laws in California... pretty strict", "Luật khí thải nghiêm ngặt")], acc=["strict"]),
            ],
        },
        # P3 Q27-Q30 MCQ Single
        {
            "id": "c18t3-rg7",
            "passageOrPartIndex": 2,
            "title": "Questions 27–30: Multiple Choice (Mixed-ability classes)",
            "questionRange": "27–30",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, C or D.",
            "questions": [
                rq(p3_paras, "c18t3-rq27", 27, "The writer describes the Romeo and Juliet lesson in order to demonstrate", "B", "MCQ Single",
                   "Đoạn A mô tả cùng một lớp có học sinh dùng bản dịch dễ hiểu, học sinh vẽ giấy bút, nhóm phân tích nhân vật và nhóm tranh luận triết lý — cho thấy giáo viên phải xoay xở với nhiều trình độ/nhu cầu học tập khác nhau → **B**.",
                   "given some of the students copies of No Fear Shakespeare", 2, [("handles a range of learning needs", "No Fear group... most of the class... two curious students", "Xử lý nhiều mức nhu cầu học tập")],
                   opts=[("A", "how few students are interested in literature."), ("B", "how a teacher handles a range of learning needs."), ("C", "how unsuitable Shakespeare is for most teenagers."), ("D", "how weaker students can disrupt their classmates' learning.")]),
                rq(p3_paras, "c18t3-rq28", 28, "What does the writer say about streaming in the third paragraph?", "A", "MCQ Single",
                   "Câu cuối đoạn C viết việc phân lớp theo năng lực có sức hấp dẫn trực quan với hầu như mọi bên liên quan (`intuitively appealing to almost every stakeholder`) → **A**.",
                   "intuitively appealing to almost every stakeholder", 2, [("very broad appeal", "intuitively appealing to almost every stakeholder", "Hấp dẫn rộng rãi hầu hết các bên")],
                   opts=[("A", "It has a very broad appeal."), ("B", "It favours cleverer students."), ("C", "It is relatively simple to implement."), ("D", "It works better in some schools than others.")]),
                rq(p3_paras, "c18t3-rq29", 29, "What idea is suggested by the reference to Mount Qomolangma in the fifth paragraph?", "C", "MCQ Single",
                   "Đoạn E viết những học sinh giỏi nhất sẽ không bao giờ chinh phục được đỉnh Qomolangma (Everest) — hàm ý không đạt tới hết tiềm năng cao nhất của mình → **C**.",
                   "brightest ones will never summit Mount Qomolangma", 2, [("not achieving their full potential", "never summit Mount Qomolangma", "Không chạm đỉnh tiềm năng tối đa")],
                   opts=[("A", "students following unsuitable paths"), ("B", "students attempting interesting tasks"), ("C", "students not achieving their full potential"), ("D", "students not being aware of their limitations")]),
                rq(p3_paras, "c18t3-rq30", 30, "What does the word 'scaffolding' in the sixth paragraph refer to?", "C", "MCQ Single",
                   "Đoạn F nói giảng dạy là cung cấp rồi rút dần phần 'giàn giáo' hỗ trợ (giáo viên, sách giáo khoa, ví dụ mẫu...) cho đến khi học sinh tự lập → **C**.",
                   "provide and then gradually remove this 'scaffolding' until they are autonomous", 2, [("assistance in initial stages", "support – teachers, textbooks... gradually remove this scaffolding", "Sự hỗ trợ giai đoạn đầu")],
                   opts=[("A", "the factors which prevent a student from learning effectively"), ("B", "the environment where most of a student's learning takes place"), ("C", "the assistance given to a student in their initial stages of learning"), ("D", "the setting of appropriate learning targets for a student's aptitude")]),
            ],
        },
        # P3 Q31-Q35 Summary with Word Box A-I
        {
            "id": "c18t3-rg8",
            "passageOrPartIndex": 2,
            "title": "Questions 31–35: Summary Completion (Is streaming effective?)",
            "questionRange": "31–35",
            "type": "matching-info",
            "instruction": "Complete the summary using the list of phrases, A–I, below.",
            "sharedOptions": [
                {"key": "A", "label": "wrong classes"},
                {"key": "B", "label": "lower expectations"},
                {"key": "C", "label": "average learners"},
                {"key": "D", "label": "bottom sets"},
                {"key": "E", "label": "brightest pupils"},
                {"key": "F", "label": "disadvantaged backgrounds"},
                {"key": "G", "label": "weaker students"},
                {"key": "H", "label": "higher achievements"},
                {"key": "I", "label": "positive impressions"},
            ],
            "questions": [
                rq(p3_paras, "c18t3-rq31", 31, "According to Professor John Hattie, there is very little indication that streaming leads to ______.", "H", "Summary Box", "Đoạn G: `'limited empirical evidence to suggest that streaming results in better outcomes'` → **H** (`higher achievements`).", "limited empirical evidence to suggest that streaming results in better outcomes", 2, [("higher achievements", "better outcomes for students", "Thành tích cao hơn")]),
                rq(p3_paras, "c18t3-rq32", 32, "The most significant impact is on those students placed in the ______...", "D", "Summary Box", "Đoạn G: ảnh hưởng tiêu cực mạnh tới học sinh ở các nhóm thấp nhất (`lowest sets`) → **D** (`bottom sets`).", "students assigned to the lowest sets", 2, [("bottom sets", "lowest sets", "Các nhóm trình độ thấp nhất")]),
                rq(p3_paras, "c18t3-rq33", 33, "...especially where a large proportion of them have ______.", "F", "Summary Box", "Đoạn G: tỷ lệ lớn xuất thân từ tầng lớp kinh tế xã hội thấp (`low socioeconomic class`) → **F** (`disadvantaged backgrounds`).", "much higher representation of low socioeconomic class", 2, [("disadvantaged backgrounds", "low socioeconomic class", "Hoàn cảnh khó khăn")]),
                rq(p3_paras, "c18t3-rq34", 34, "Meanwhile, for the ______, there appears to be only minimal advantage.", "E", "Summary Box", "Đoạn G: lợi ích nhỏ cho học sinh thông minh ở nhóm cao (`clever students in the higher sets`) → **E** (`brightest pupils`).", "small benefit for those lucky clever students in the higher sets", 2, [("brightest pupils", "lucky clever students", "Học sinh xuất sắc nhất")]),
                rq(p3_paras, "c18t3-rq35", 35, "A further issue is that teachers tend to have ______ of students in streamed groups.", "B", "Summary Box", "Đoạn H: phân lớp tự động giới hạn kỳ vọng của giáo viên về khả năng học sinh (`limits what the teacher feels the student is capable of`) → **B** (`lower expectations`).", "automatically limits what the teacher feels the student is capable of", 2, [("lower expectations", "limits what the teacher feels the student is capable of", "Kỳ vọng thấp hơn")]),
            ],
        },
        # P3 Q36-Q40 YNNG
        {
            "id": "c18t3-rg9",
            "passageOrPartIndex": 2,
            "title": "Questions 36–40: Yes / No / Not Given",
            "questionRange": "36–40",
            "type": "ynng",
            "instruction": "Do the following statements agree with the views of the writer in Reading Passage 3? Choose YES, NO or NOT GIVEN.",
            "questions": [
                rq(p3_paras, "c18t3-rq36", 36, "The Vygotsky model of education supports the concept of a mixed-ability class.", "NO",
                   "YNNG (No)", "Đoạn F viết nếu chấp nhận mô hình ZPD của Vygotsky thì phân nhóm học sinh có cùng ZPD (streaming) mới hiệu quả, còn ghép chung sẽ là điên rồ — trái ngược với ủng hộ lớp hỗn hợp.",
                   "streaming students with similar ZPDs would be an efficient and effective solution", 2, [("supports... mixed-ability", "streaming students... would be an efficient solution", "Ủng hộ phân lớp (streaming), không phải hỗn hợp")]),
                rq(p3_paras, "c18t3-rq37", 37, "Some teachers are uncertain about allowing students to take on MKO roles in the classroom.", "NOT GIVEN",
                   "YNNG (Not Given)", "Đoạn I chỉ nói giá trị của bạn học giỏi (MKO) không nên bị bỏ qua, hoàn toàn không nhắc có giáo viên nào e ngại/do dự hay không.",
                   "value of knowledgeable student peers must not go unrecognised", 2, [("teachers are uncertain", "teachers are traditionally the MKOs", "Không nhắc sự do dự của giáo viên")]),
                rq(p3_paras, "c18t3-rq38", 38, "It can be rewarding to teach knowledge which you have only recently acquired.", "YES",
                   "YNNG (Yes)", "Đoạn J nói rõ có điều gì đó rất hào hứng, đầy tự hào và nhiệt huyết khi truyền đạt lại kiến thức bạn vừa mới nắm vững (`passing on skills and knowledge that you yourself have just mastered`).",
                   "something exciting about passing on skills and knowledge that you yourself have just mastered", 2, [("rewarding to teach... recently acquired", "exciting... pride and zeal... just mastered", "Đầy hứng thú và tự hào khi dạy lại điều vừa học")]),
                rq(p3_paras, "c18t3-rq39", 39, "The priority should be to ensure that the highest-achieving students attain their goals.", "NO",
                   "YNNG (No)", "Đoạn K khẳng định ngược lại: ngày nay hơn bao giờ hết, ta cần số đông cùng phát triển chứ không phải chịu thiệt vì vài ngôi sao sáng (`we need the many to flourish – not suffer at the expense of a few bright stars`).",
                   "we need the many to flourish – not suffer at the expense of a few bright stars", 2, [("priority... highest-achieving students", "need the many to flourish – not... a few bright stars", "Ưu tiên số đông cùng phát triển, không phải chỉ vài học sinh giỏi nhất")]),
                rq(p3_paras, "c18t3-rq40", 40, "Taking part in collaborative outdoor activities with teachers and classmates can improve student outcomes in the classroom.", "NOT GIVEN",
                   "YNNG (Not Given)", "Đoạn K tác giả kể hàng năm có đưa lớp hỗn hợp đi leo núi cùng nhau để minh họa tinh thần đồng đội, nhưng không hề tuyên bố hoạt động leo núi đó giúp tăng điểm số/kết quả trong lớp học.",
                   "Once a year, I go on a hike with my class, a mixed bunch of students", 2, [("improve student outcomes in the classroom", "go on a hike with my class... We make it – together", "Chỉ là phép ẩn dụ hợp tác, không nói cải thiện kết quả trong lớp")]),
            ],
        },
    ]

    return {
        "totalQuestions": 40,
        "durationMinutes": 60,
        "description": "Cambridge IELTS 18 Academic — Test 3 Reading (3 Passages, 40 Questions: Materials to take us beyond concrete, The steam car, The case for mixed-ability classes).",
        "passages": [
            {"id": "c18t3-r-p1", "passageNumber": 1, "title": "Materials to take us beyond concrete", "subtitle": "Concrete is everywhere, but it's bad for the planet, generating large amounts of carbon dioxide – alternatives are being developed", "topic": "Green Construction & Materials", "paragraphs": p1_paras},
            {"id": "c18t3-r-p2", "passageNumber": 2, "title": "The steam car", "subtitle": "The successes and failures of the Doble brothers and their steam cars", "topic": "Engineering History", "paragraphs": p2_paras},
            {"id": "c18t3-r-p3", "passageNumber": 3, "title": "The case for mixed-ability classes", "subtitle": "Evaluating streaming versus mixed-ability teaching through Vygotsky's ZPD and Hattie's research", "topic": "Education & Pedagogy", "paragraphs": p3_paras},
        ],
        "questionGroups": groups,
    }


def build_listening() -> Dict[str, Any]:
    # ---------------- PART 1: Wayside Camera Club (pp. 55, 109–110) ----------------
    p1_lines = [
        _line("c18t3-l1-s1", "Breda", "female", "Hello, Wayside Camera Club, Breda speaking. What's your family name, email and home address?", "Xin chào, Câu lạc bộ Nhiếp ảnh Wayside, Breda nghe máy. Cho tôi xin họ, email và địa chỉ nhà của anh nhé?"),
        _line("c18t3-l1-s2", "Dan", "male", "It's Dan Green, dan1068@market.com, and I live at 52 Marrowfield Street in Peacetown – M-A double R-O-W-F-I-E-L-D.", "Tôi là Dan Green, email dan1068@market.com, địa chỉ 52 đường Marrowfield ở Peacetown — đánh vần M-A-R-R-O-W-F-I-E-L-D.", cue=True, qnums=[1]),
        _line("c18t3-l1-s3", "Breda", "female", "So how did you hear about our club? Did you look on the internet?", "Anh biết câu lạc bộ qua đâu? Anh tìm trên mạng à?"),
        _line("c18t3-l1-s4", "Dan", "male", "I usually do that, but this time, well, I was talking to a relative the other day and he suggested it.", "Thường tôi tìm trên mạng, nhưng lần này tôi nói chuyện với một người họ hàng và anh ấy gợi ý.", cue=True, distractor=True, qnums=[2]),
        _line("c18t3-l1-s5", "Breda", "female", "So what do you hope to get from joining?", "Anh mong muốn nhận được gì khi tham gia?"),
        _line("c18t3-l1-s6", "Dan", "male", "Well, one thing that really interests me is the competitions that you have. Well, I also like to socialise with other photographers.", "Điều tôi thích là các cuộc thi ảnh. Ngoài ra tôi cũng thích giao lưu kết bạn với các nhiếp ảnh gia khác.", cue=True, qnums=[3]),
        _line("c18t3-l1-s7", "Breda", "female", "What type of membership would you like? It's £30 a year for full membership or £20 a year if you're an associate.", "Anh muốn loại hội viên nào? 30 bảng/năm cho hội viên chính thức (full) hoặc 20 bảng cho cộng tác viên.", cue=True, distractor=True, qnums=[4]),
        _line("c18t3-l1-s8", "Dan", "male", "I think I'll go for the full membership, then. I've entered three competitions in the past. The first theme was entitled 'Domestic Life' – a family sitting round the dinner table, and the judges said the composition was too busy.", "Tôi chọn gói full membership. Trước đây tôi thi 3 giải: giải đầu tiên tên 'Domestic Life' (đời sống gia đình), ban giám khảo chê bố cục hơi rối.", cue=True, qnums=[5]),
        _line("c18t3-l1-s9", "Breda", "female", "So what was the theme of the second competition?", "Chủ đề cuộc thi thứ hai là gì?"),
        _line("c18t3-l1-s10", "Dan", "male", "Beautiful Sunsets. The instructions were to capture the clouds as well – it couldn't just be blue sky and a setting sun. The feedback was that I should have waited a bit longer to get the shot – so the timing wasn't right.", "Hoàng hôn tuyệt đẹp. Yêu cầu là phải chụp được cả mây (clouds). Phản hồi bảo tôi chụp hơi sớm, căn thời điểm (timing) chưa chuẩn.", cue=True, qnums=[6, 7]),
        _line("c18t3-l1-s11", "Dan", "male", "And then the third competition I entered was called 'Animal Magic'. There had to be some movement in the scene. I got a great shot of a fox at night, and well, I suspected that it was a bit dark, which is what I was told.", "Cuộc thi thứ ba tên là 'Animal Magic'. Yêu cầu khung hình phải có chuyển động (movement). Tôi chụp con cáo ban đêm và ảnh bị hơi tối (dark).", cue=True, qnums=[8, 9, 10]),
    ]

    # ---------------- PART 2: Picking wild mushrooms (pp. 56–57, 110–111) ----------------
    p2_lines = [
        _line("c18t3-l2-s1", "Dan Beagle", "male", "Thank you very much. I need to start by talking about safety when picking wild mushrooms. I always say you should never consume mushrooms picked by friends or neighbours, as some poisonous mushrooms look very similar to edible ones. The other thing to avoid is mushrooms growing beside busy roads for obvious reasons.", "Trước tiên là an toàn: tuyệt đối đừng ăn nấm do bạn bè/hàng xóm hái tặng, và tránh hái nấm mọc sát đường xe cộ đông đúc.", cue=True, qnums=[11, 12]),
        _line("c18t3-l2-s2", "Dan Beagle", "male", "Don't listen to people who tell you that it's only OK to eat mushrooms that are pale or dull – this is completely untrue. Some edible mushrooms are bright red, for example. It's not necessary to peel them, and you can't tell by smell. Finally, just because deer or squirrels eat a particular mushroom doesn't mean that you can.", "Đừng tin quan niệm sai lầm về màu sắc — một số nấm màu sáng rực vẫn ăn được. Cũng không cần gọt vỏ hay dựa vào mùi. Cuối cùng, nấm động vật ăn được không đồng nghĩa người ăn được (vẫn có thể độc với người).", cue=True, distractor=True, qnums=[13, 14]),
        _line("c18t3-l2-s3", "Dan Beagle", "male", "Your local park can be a great place to start, with playing fields and wooded areas. But you need to be there first thing in the morning, as there's likely to be a lot of competition from both people and wildlife.", "Công viên địa phương là chỗ bắt đầu tốt, nhưng bạn cần đến thật sớm buổi sáng vì cạnh tranh nhiều từ cả người lẫn động vật.", cue=True, qnums=[15]),
        _line("c18t3-l2-s4", "Dan Beagle", "male", "If you're a complete beginner, I wouldn't recommend going alone or relying on photos in a book or phone apps in the middle of a wood. If possible, you should go with a group led by an expert – you'll stay safe and learn a lot.", "Người mới không nên dựa vào sách hay app điện thoại vì trong rừng mất sóng — tốt nhất hãy tham gia một nhóm có chuyên gia dẫn dắt.", cue=True, distractor=True, qnums=[16]),
        _line("c18t3-l2-s5", "Dan Beagle", "male", "Conservation is really important. You should never pick all the mushrooms in one area – collect only enough for your own needs.", "Về bảo tồn: không bao giờ hái sạch nấm ở một khu vực — chỉ hái một lượng giới hạn vừa đủ nhu cầu của bạn.", cue=True, qnums=[17]),
        _line("c18t3-l2-s6", "Dan Beagle", "male", "There's been a decline in some varieties of wild mushrooms here. Restaurants are interested, yes, but the biggest problem is that so many new houses have been built in this area in the last ten years, destroying mushroom habitats.", "Nguyên nhân lớn nhất khiến nấm dại suy giảm là quá nhiều khu nhà mới được xây dựng ở địa phương trong 10 năm qua làm mất sinh cảnh.", cue=True, distractor=True, qnums=[18]),
        _line("c18t3-l2-s7", "Dan Beagle", "male", "A word of advice on storing mushrooms: collect them in a brown paper bag and as soon as you get home, put them in the fridge. They'll be fine for a couple of days, but cook them as soon as possible after washing carefully.", "Về bảo quản: cho vào tủ lạnh ngay khi về nhà, chúng giữ được tối đa khoảng hai ngày (a couple of days).", cue=True, qnums=[19]),
        _line("c18t3-l2-s8", "Dan Beagle", "male", "Be adventurous with new varieties! They're great in so many dishes – stir fries, risottos, pasta. Just don't eat huge quantities to begin with.", "Hãy mạnh dạn thử nghiệm nhiều công thức nấu ăn khác nhau: xào, risotto, mì Ý.", cue=True, qnums=[20]),
    ]

    # ---------------- PART 3: Automation and the future of work (pp. 58–59, 111–112) ----------------
    p3_lines = [
        _line("c18t3-l3-s1", "Young Woman", "female", "That seminar on automation and the Luddites destroying knitting machines was interesting. Ultimately, they didn't achieve anything. Industrialisation created more jobs than it destroyed.", "Buổi hội thảo về tự động hóa và phong trào Luddites thật thú vị. Cuối cùng hành động đập phá máy của họ không đạt được gì cả.", cue=True, qnums=[21, 22]),
        _line("c18t3-l3-s2", "Young Man", "male", "Yes, that's true – but it probably didn't seem a positive thing at the time. I can see why the Luddites felt so threatened.", "Đúng thế – nhưng vào thời điểm đó mình hoàn toàn hiểu được vì sao họ thấy bị đe dọa.", cue=True, qnums=[21, 22]),
        _line("c18t3-l3-s3", "Young Man", "male", "The discussion about the future of work was a bit too optimistic, don't you think? For example, I can't see how people are about to have more leisure time, when all the evidence shows people are spending longer than ever at work.", "Thảo luận về tương lai việc làm hơi lạc quan quá: mình không tin giờ làm sẽ ngắn đi khi mọi bằng chứng cho thấy người ta làm việc lâu hơn bao giờ hết.", cue=True, qnums=[23, 24]),
        _line("c18t3-l3-s4", "Young Woman", "female", "No – that's true. And what about lower unemployment? I'm not so sure about that either.", "Đúng thế. Còn dự đoán tỷ lệ thất nghiệp sẽ giảm? Mình cũng không chắc chắn về điều đó.", cue=True, qnums=[23, 24]),
        _line("c18t3-l3-s5", "Young Man", "male", "Like accountants: you might think technology would put them out of a job, but in fact there are more of them than ever. They're still really in demand and have become far more efficient.", "Như kế toán: thực tế số lượng nhân sự nhiều hơn bao giờ hết và năng suất/hiệu quả tăng mạnh.", cue=True, qnums=[25]),
        _line("c18t3-l3-s6", "Young Woman", "female", "Demand for hairdressing has gone up enormously because people's earning power has gone up so they can afford to spend more on personal services like that.", "Nhu cầu làm tóc tăng mạnh vì thu nhập khả dụng của người dân cao hơn nên họ chi nhiều hơn cho dịch vụ cá nhân.", cue=True, qnums=[26]),
        _line("c18t3-l3-s7", "Young Man", "male", "Administrative staff used to do boring dictation and typing 20 years ago – really boring compared to these days, when they're given much more responsibility and higher status.", "Nhân viên hành chính trước kia gõ văn bản nhàm chán, còn ngày nay có trách nhiệm cao hơn và công việc thú vị hơn nhiều.", cue=True, qnums=[27]),
        _line("c18t3-l3-s8", "Young Man", "male", "For agricultural workers, in 1871 roughly 25% of the population worked on the land. Now it's less than 0.2%.", "Lao động nông nghiệp giảm mạnh từ 25% năm 1871 xuống dưới 0,2% ngày nay.", cue=True, qnums=[28]),
        _line("c18t3-l3-s9", "Young Man", "male", "Care workers barely existed in the 19th century as lifespan was shorter. But now of course this sector will see huge growth, and it's hard enough to meet current demand.", "Nhân viên chăm sóc sức khỏe/người già sẽ chứng kiến sự tăng trưởng nhu cầu khổng lồ.", cue=True, qnums=[29]),
        _line("c18t3-l3-s10", "Young Man", "male", "The future looks quite bleak for bank clerks since ATMs were introduced. And technology will certainly make most of the jobs they do now redundant, I think.", "Tương lai nhân viên giao dịch ngân hàng khá ảm đạm — công nghệ chắc chắn sẽ khiến hầu hết việc họ làm có nguy cơ biến mất.", cue=True, qnums=[30]),
    ]

    # ---------------- PART 4: Space Traffic Management (pp. 60, 113) ----------------
    p4_lines = [
        _line("c18t3-l4-s1", "Lecturer", "male", "In today's astronomy lecture, I'm going to talk about Space Traffic Management — similar to Air Traffic Control, but for satellites. To prevent collisions, we'd need to have a set of legal measures, and we'd also have to develop the technical systems to enable us to prevent such accidents.", "Hôm nay ta bàn về Quản lý Giao thông Vũ trụ — cần xây dựng các biện pháp pháp lý và hệ thống kỹ thuật (technical) để ngăn va chạm.", cue=True, qnums=[31]),
        _line("c18t3-l4-s2", "Lecturer", "male", "At present we don't have such a system. Well, for one thing, satellites are relatively cheap these days, so people aren't just launching single satellites but whole constellations, consisting of thousands of them designed to work together.", "Vệ tinh ngày nay khá rẻ (cheap), nên người ta phóng cả chùm vệ tinh gồm hàng nghìn (thousands) vệ tinh.", cue=True, qnums=[32, 33]),
        _line("c18t3-l4-s3", "Lecturer", "male", "Once a satellite is out there, it doesn't have to send back any information to Earth to allow its identification. And when it comes to the safety of satellites, at present we don't have anything like enough proper ways of tracking them.", "Vệ tinh hiện không bắt buộc gửi thông tin giúp nhận dạng (identification), và ta có rất ít hệ thống theo dõi (tracking) chúng.", cue=True, qnums=[34, 35]),
        _line("c18t3-l4-s4", "Lecturer", "male", "In addition, some operators may be unwilling to share information about the satellites they've launched. For example, a satellite may be designed for military purposes, or for commercial reasons.", "Một số đơn vị không muốn chia sẻ chi tiết vệ tinh dùng cho mục đích quân sự (military) hoặc thương mại.", cue=True, qnums=[36]),
        _line("c18t3-l4-s5", "Lecturer", "male", "Even if operators are willing, details are needed about the object itself, as well as about its location at a particular time. We don't have sensors that can constantly follow something moving so fast, so all the scientists can do is put forward a prediction concerning where the satellite is heading next.", "Rất khó thu thập chính xác vị trí (location) của vật thể tại một thời điểm, nên nhà khoa học chỉ có thể đưa ra dự đoán (prediction) về hướng đi tiếp theo.", cue=True, qnums=[37, 38]),
        _line("c18t3-l4-s6", "Lecturer", "male", "Turning to solutions: we need shared standards for how information is presented. Then, as all this information's collected, it needs to be put together, and that will involve creating a single database on which it can be entered.", "Về giải pháp: cần tiêu chuẩn chung và gộp toàn bộ thông tin vào một cơ sở dữ liệu (database) duy nhất.", cue=True, qnums=[39]),
        _line("c18t3-l4-s7", "Lecturer", "male", "We need a coordinated system for spacecraft operators, and it's also essential that this system is one that establishes trust in the people that use it, both nationally and at a global level.", "Điều thiết yếu là hệ thống phối hợp phải tạo dựng được lòng tin (trust) cho người dùng trên toàn cầu.", cue=True, qnums=[40]),
    ]

    def lq(lines, qid, num, prompt, ans, rule, reason_vi, needle, idx, paraphrases, distractor="", opts=None, acc=None, max_sel=None):
        ev_id, ev_q = _find_line_id(lines, needle)
        return _q(qid, num, prompt, ans, rule, reason_vi, ev_id, ev_q, idx, paraphrases, distractor, opts, acc, max_sel)

    groups = [
        # Part 1 Q1-Q4 Form + Q5-Q10 Table
        {
            "id": "c18t3-lg1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–4: Wayside Camera Club Membership Form",
            "questionRange": "1–4",
            "type": "fill-blank",
            "instruction": "Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                lq(p1_lines, "c18t3-lq1", 1, "Home address: 52 ______ Street, Peacetown", "Marrowfield", "Part 1 — Spelling", "Dan đánh vần M-A-R-R-O-W-F-I-E-L-D.", "Marrowfield Street", 0, [("Home address", "52 Marrowfield Street", "Đường Marrowfield")], acc=["Marrowfield", "marrowfield"]),
                lq(p1_lines, "c18t3-lq2", 2, "Heard about us: from a ______", "relative", "Part 1 — Distractor", "Không phải từ internet (bẫy), mà từ một người họ hàng (`relative`).", "talking to a relative", 0, [("from a ______", "talking to a relative", "Từ một người họ hàng")], acc=["relative"]),
                lq(p1_lines, "c18t3-lq3", 3, "Reasons for joining: to enter competitions / to ______", "socialise", "Part 1 — Detail", "Dan muốn giao lưu (`socialise`) với các nhiếp ảnh gia khác.", "like to socialise with other photographers", 0, [("to ______", "like to socialise", "Giao lưu")], acc=["socialise", "socialize"]),
                lq(p1_lines, "c18t3-lq4", 4, "Type of membership: ______ membership (£30)", "full", "Part 1 — Detail", "Gói £30/năm là `full` membership.", "go for the full membership", 0, [("£30 membership", "£30 a year for full membership", "Hội viên chính thức")], acc=["full"]),
            ],
        },
        {
            "id": "c18t3-lg2",
            "passageOrPartIndex": 0,
            "title": "Questions 5–10: Photography Competitions (Table)",
            "questionRange": "5–10",
            "type": "fill-blank",
            "instruction": "Complete the table below. Write NO MORE THAN TWO WORDS for each answer.",
            "wordLimit": "NO MORE THAN TWO WORDS",
            "questions": [
                lq(p1_lines, "c18t3-lq5", 5, "[Competition 1 — Title] '______' (A scene in the home)", "Domestic Life", "Part 1 — Title", "Chủ đề giải đầu tiên là `'Domestic Life'`.", "Domestic Life", 0, [("Title of competition", "entitled 'Domestic Life'", "Cuộc thi Domestic Life")], acc=["Domestic Life", "domestic life"]),
                lq(p1_lines, "c18t3-lq6", 6, "[Beautiful Sunsets — Instructions] Scene must show some ______", "clouds", "Part 1 — Detail", "Yêu cầu chụp được cả mây (`capture the clouds as well`).", "capture the clouds", 0, [("must show some ______", "capture the clouds", "Phải có mây")], acc=["clouds"]),
                lq(p1_lines, "c18t3-lq7", 7, "[Beautiful Sunsets — Feedback] The ______ was wrong.", "timing", "Part 1 — Feedback", "Ban giám khảo góp ý chụp hơi sớm, căn thời điểm (`timing`) chưa đúng.", "the timing wasn't right", 0, [("The ______ was wrong", "the timing wasn't right", "Thời điểm bấm máy chưa đúng")], acc=["timing"]),
                lq(p1_lines, "c18t3-lq8", 8, "[Competition 3 — Title] '______'", "Animal Magic", "Part 1 — Title", "Giải thứ ba tên là `'Animal Magic'`.", "Animal Magic", 0, [("Title", "called 'Animal Magic'", "Tên giải Animal Magic")], acc=["Animal Magic", "animal magic"]),
                lq(p1_lines, "c18t3-lq9", 9, "[Competition 3 — Instructions] Scene must show ______", "movement", "Part 1 — Detail", "Yêu cầu khung cảnh có chuyển động (`movement`).", "some movement in the scene", 0, [("must show ______", "some movement in the scene", "Có sự chuyển động")], acc=["movement", "animal movement"]),
                lq(p1_lines, "c18t3-lq10", 10, "[Competition 3 — Feedback] The photograph was too ______.", "dark", "Part 1 — Feedback", "Chụp ban đêm nên bức ảnh bị hơi tối (`a bit dark`).", "it was a bit dark", 0, [("too ______", "a bit dark", "Quá tối")], acc=["dark"]),
            ],
        },
        # Part 2 Q11-Q12 & Q13-Q14 Choose TWO + Q15-Q20 MCQ
        {
            "id": "c18t3-lg3",
            "passageOrPartIndex": 1,
            "title": "Questions 11–12: Choose TWO letters, A–E",
            "questionRange": "11–12",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO warnings does Dan give about picking mushrooms?",
            "questions": [
                lq(p2_lines, "c18t3-lq11", 11, "Select BOTH warnings Dan gives (Q11 — Choose TWO):", ["B", "C"], "Part 2 — Choose TWO",
                   "Hai cảnh báo rõ ràng: không ăn nấm bạn bè/hàng xóm hái tặng (`never consume mushrooms picked by friends or neighbours` = **C**) và tránh nấm mọc cạnh đường đông (`beside busy roads` = **B**).",
                   "never consume mushrooms picked by friends or neighbours", 1, [("eat mushrooms given to you", "picked by friends or neighbours", "Nấm người khác cho"), ("near busy roads", "growing beside busy roads", "Gần đường đông xe")],
                   opts=[("A", "Don't pick more than one variety of mushroom at a time."), ("B", "Don't pick mushrooms near busy roads."), ("C", "Don't eat mushrooms given to you."), ("D", "Don't eat mushrooms while picking them."), ("E", "Don't pick old mushrooms.")], max_sel=2),
            ],
        },
        {
            "id": "c18t3-lg3b",
            "passageOrPartIndex": 1,
            "title": "Question 12: Confirm the Second Warning (paired with Q11)",
            "questionRange": "12",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND warning (Q11&12: B and C in either order).",
            "questions": [
                lq(p2_lines, "c18t3-lq12", 12, "Besides not eating mushrooms given by others (C), what is the second warning?", "B", "Part 2 — Paired Choice",
                   "Cảnh báo thứ hai là tránh hái nấm mọc gần đường xe cộ đông đúc → **B**.",
                   "mushrooms growing beside busy roads", 1, [("near busy roads", "beside busy roads", "Gần đường đông đúc")],
                   opts=[("A", "Don't pick more than one variety of mushroom at a time."), ("B", "Don't pick mushrooms near busy roads."), ("C", "Don't eat mushrooms given to you."), ("D", "Don't eat mushrooms while picking them."), ("E", "Don't pick old mushrooms.")]),
            ],
        },
        {
            "id": "c18t3-lg4",
            "passageOrPartIndex": 1,
            "title": "Questions 13–14: Choose TWO letters, A–E",
            "questionRange": "13–14",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO ideas about wild mushrooms does Dan say are correct?",
            "questions": [
                lq(p2_lines, "c18t3-lq13", 13, "Select BOTH correct ideas about wild mushrooms (Q13 — Choose TWO):", ["B", "D"], "Part 2 — Choose TWO",
                   "Hai ý đúng: nấm màu sặc sỡ vẫn có thể ăn được (`Some edible mushrooms are bright red` = **D**) và nấm hươu/sóc ăn được chưa chắc an toàn cho người (**B**).",
                   "Some edible mushrooms are bright red", 1, [("Brightly coloured... edible", "edible mushrooms are bright red", "Nấm màu rực rỡ vẫn ăn được"), ("eaten by animals may be unsafe", "just because deer or squirrels eat... doesn't mean you can", "Động vật ăn được chưa chắc người ăn được")],
                   opts=[("A", "Mushrooms should always be peeled before eating."), ("B", "Mushrooms eaten by animals may be unsafe."), ("C", "Cooking destroys toxins in mushrooms."), ("D", "Brightly coloured mushrooms can be edible."), ("E", "All poisonous mushrooms have a bad smell.")], max_sel=2),
            ],
        },
        {
            "id": "c18t3-lg4b",
            "passageOrPartIndex": 1,
            "title": "Question 14: Confirm the Second Correct Idea (paired with Q13)",
            "questionRange": "14",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND correct idea (Q13&14: B and D in either order).",
            "questions": [
                lq(p2_lines, "c18t3-lq14", 14, "Besides brightly coloured mushrooms being edible (D), what second idea is correct?", "B", "Part 2 — Paired Choice",
                   "Nấm mà hươu hoặc sóc ăn vẫn có thể gây độc cho con người → **B**.",
                   "just because deer or squirrels eat a particular mushroom doesn't mean that you can", 1, [("eaten by animals may be unsafe", "deer or squirrels eat... doesn't mean you can", "Không an toàn cho người")],
                   opts=[("A", "Mushrooms should always be peeled before eating."), ("B", "Mushrooms eaten by animals may be unsafe."), ("C", "Cooking destroys toxins in mushrooms."), ("D", "Brightly coloured mushrooms can be edible."), ("E", "All poisonous mushrooms have a bad smell.")]),
            ],
        },
        {
            "id": "c18t3-lg5",
            "passageOrPartIndex": 1,
            "title": "Questions 15–20: Picking & Storing Mushrooms (MCQ)",
            "questionRange": "15–20",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B or C.",
            "questions": [
                lq(p2_lines, "c18t3-lq15", 15, "What advice does Dan give about picking mushrooms in parks?", "C", "Part 2 — MCQ",
                   "Bạn cần có mặt thật sớm buổi sáng (`first thing in the morning`) trước khi người khác và hươu lấy hết → **C**.",
                   "need to be there first thing in the morning", 1, [("Get there early", "first thing in the morning", "Đến thật sớm")],
                   opts=[("A", "Choose wooded areas."), ("B", "Don't disturb wildlife."), ("C", "Get there early.")]),
                lq(p2_lines, "c18t3-lq16", 16, "Dan says it is a good idea for beginners to", "B", "Part 2 — MCQ",
                   "Nên đi theo một nhóm có chuyên gia dẫn dắt (`go with a group led by an expert`) → **B**.",
                   "go with a group led by an expert", 1, [("join a group", "go with a group led by an expert", "Tham gia nhóm có chuyên gia")],
                   opts=[("A", "use a mushroom app."), ("B", "join a group."), ("C", "take a reference book.")]),
                lq(p2_lines, "c18t3-lq17", 17, "What does Dan say is important for conservation?", "B", "Part 2 — MCQ",
                   "Không hái sạch một vùng, chỉ lấy đủ dùng (`collect only enough for your own needs`) → **B**.",
                   "collect only enough for your own needs", 1, [("picking a limited amount", "never pick all... collect only enough", "Chỉ hái lượng vừa đủ")],
                   opts=[("A", "selecting only fully grown mushrooms"), ("B", "picking a limited amount of mushrooms"), ("C", "avoiding areas where rare mushroom species grow")]),
                lq(p2_lines, "c18t3-lq18", 18, "According to Dan, some varieties of wild mushrooms are in decline because there is", "C", "Part 2 — MCQ",
                   "Vấn đề lớn nhất là quá nhiều nhà mới được xây ở địa phương 10 năm qua (`so many new houses have been built in this area`) → **C**.",
                   "so many new houses have been built in this area", 1, [("rise in building developments locally", "so many new houses have been built in this area", "Xây dựng nhà ở gia tăng ở địa phương")],
                   opts=[("A", "a huge demand for them from restaurants."), ("B", "a lack of rain in this part of the country."), ("C", "a rise in building developments locally.")]),
                lq(p2_lines, "c18t3-lq19", 19, "Dan says that when storing mushrooms, people should", "A", "Part 2 — MCQ",
                   "Cho ngay vào tủ lạnh và dùng trong khoảng hai ngày (`put them in the fridge. They'll be fine for a couple of days`) → **A**.",
                   "put them in the fridge. They'll be fine for a couple of days", 1, [("no more than two days", "fine for a couple of days", "Không quá 2 ngày trong tủ lạnh")],
                   opts=[("A", "keep them in the fridge for no more than two days."), ("B", "keep them in a brown bag in a dark room."), ("C", "leave them for a period after washing them.")]),
                lq(p2_lines, "c18t3-lq20", 20, "What does Dan say about trying new varieties of mushrooms?", "A", "Part 2 — MCQ",
                   "Khuyên mạnh dạn thử nhiều món ăn khác nhau (`great in so many dishes – stir fries, risottos, pasta`) → **A**.",
                   "great in so many dishes – stir fries, risottos, pasta", 1, [("Experiment with different recipes", "Be adventurous... stir fries, risottos, pasta", "Thử nhiều công thức nấu ăn")],
                   opts=[("A", "Experiment with different recipes."), ("B", "Expect some to have a strong taste."), ("C", "Cook them for a long time.")]),
            ],
        },
        # Part 3 Q21-Q22 & Q23-Q24 Choose TWO + Q25-Q30 Matching Jobs
        {
            "id": "c18t3-lg6",
            "passageOrPartIndex": 2,
            "title": "Questions 21–22: Choose TWO letters, A–E",
            "questionRange": "21–22",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO opinions about the Luddites do the students express?",
            "questions": [
                lq(p3_lines, "c18t3-lq21", 21, "Select BOTH opinions expressed about the Luddites (Q21 — Choose TWO):", ["A", "E"], "Part 3 — Choose TWO",
                   "Hành động của họ không đạt được gì (`didn't achieve anything` = **A**) và hai bạn đều hiểu vì sao họ thấy bị đe dọa (`see why the Luddites felt so threatened` = **E**).",
                   "ultimately, they didn't achieve anything", 2, [("actions were ineffective", "didn't achieve anything", "Hành động không hiệu quả"), ("attitude is understandable", "see why the Luddites felt so threatened", "Thái độ có thể hiểu được")],
                   opts=[("A", "Their actions were ineffective."), ("B", "They are still influential today."), ("C", "They have received unfair criticism."), ("D", "They were proved right."), ("E", "Their attitude is understandable.")], max_sel=2),
            ],
        },
        {
            "id": "c18t3-lg6b",
            "passageOrPartIndex": 2,
            "title": "Question 22: Confirm the Second Opinion (paired with Q21)",
            "questionRange": "22",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND opinion about the Luddites (Q21&22: A and E in either order).",
            "questions": [
                lq(p3_lines, "c18t3-lq22", 22, "Besides their actions being ineffective (A), what second opinion do they express?", "E", "Part 3 — Paired Choice",
                   "Hai bạn hiểu được cảm giác bị đe dọa của công nhân Luddites thời bấy giờ → **E**.",
                   "see why the Luddites felt so threatened", 2, [("attitude is understandable", "see why... felt so threatened", "Dễ hiểu tâm lý họ")],
                   opts=[("A", "Their actions were ineffective."), ("B", "They are still influential today."), ("C", "They have received unfair criticism."), ("D", "They were proved right."), ("E", "Their attitude is understandable.")]),
            ],
        },
        {
            "id": "c18t3-lg7",
            "passageOrPartIndex": 2,
            "title": "Questions 23–24: Choose TWO letters, A–E",
            "questionRange": "23–24",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO predictions about the future of work are the students doubtful about?",
            "questions": [
                lq(p3_lines, "c18t3-lq23", 23, "Select BOTH predictions the students doubt (Q23 — Choose TWO):", ["B", "D"], "Part 3 — Choose TWO",
                   "Họ nghi ngờ việc giờ làm ngắn hơn (`spending longer than ever at work` = **D**) và nghi ngờ thất nghiệp giảm (`lower unemployment? I'm not so sure` = **B**).",
                   "all the evidence shows people are spending longer than ever at work", 2, [("Working hours will be shorter", "spending longer than ever at work", "Nghi ngờ việc giảm giờ làm"), ("Unemployment will fall", "lower unemployment? I'm not so sure", "Nghi ngờ việc giảm thất nghiệp")],
                   opts=[("A", "Work will be more rewarding."), ("B", "Unemployment will fall."), ("C", "People will want to delay retiring."), ("D", "Working hours will be shorter."), ("E", "People will change jobs more frequently.")], max_sel=2),
            ],
        },
        {
            "id": "c18t3-lg7b",
            "passageOrPartIndex": 2,
            "title": "Question 24: Confirm the Second Doubtful Prediction (paired with Q23)",
            "questionRange": "24",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND doubtful prediction (Q23&24: B and D in either order).",
            "questions": [
                lq(p3_lines, "c18t3-lq24", 24, "Besides shorter working hours (D), which second prediction do they doubt?", "B", "Part 3 — Paired Choice",
                   "Bạn nữ nói thẳng không chắc tỷ lệ thất nghiệp sẽ giảm (`lower unemployment? I'm not so sure`) → **B**.",
                   "lower unemployment? I'm not so sure", 2, [("Unemployment will fall", "lower unemployment", "Thất nghiệp giảm")],
                   opts=[("A", "Work will be more rewarding."), ("B", "Unemployment will fall."), ("C", "People will want to delay retiring."), ("D", "Working hours will be shorter."), ("E", "People will change jobs more frequently.")]),
            ],
        },
        {
            "id": "c18t3-lg8",
            "passageOrPartIndex": 2,
            "title": "Questions 25–30: Matching Jobs & Comments",
            "questionRange": "25–30",
            "type": "matching-info",
            "instruction": "What comment do the students make about each job (25–30)? Choose SIX answers from A–G.",
            "sharedOptions": [
                {"key": "A", "label": "These jobs are likely to be at risk."},
                {"key": "B", "label": "Their role has become more interesting in recent years."},
                {"key": "C", "label": "The number of people working in this sector has fallen dramatically."},
                {"key": "D", "label": "This job will require more qualifications."},
                {"key": "E", "label": "Higher disposable income has led to a huge increase in jobs."},
                {"key": "F", "label": "There is likely to be a significant rise in demand for this service."},
                {"key": "G", "label": "Both employment and productivity have risen."},
            ],
            "questions": [
                lq(p3_lines, "c18t3-lq25", 25, "Accountants", "G", "Part 3 — Matching", "Số lượng nhiều hơn bao giờ hết và hiệu quả/năng suất tăng cao → **G**.", "there are more of them than ever", 2, [("employment and productivity have risen", "more of them than ever... far more efficient", "Cả nhân sự lẫn năng suất đều tăng")]),
                lq(p3_lines, "c18t3-lq26", 26, "Hairdressers", "E", "Part 3 — Matching", "Sức chi tiêu/thu nhập tăng giúp mọi người chi nhiều hơn cho dịch vụ cá nhân → **E**.", "people's earning power has gone up", 2, [("Higher disposable income", "people's earning power has gone up", "Thu nhập khả dụng cao hơn")]),
                lq(p3_lines, "c18t3-lq27", 27, "Administrative staff", "B", "Part 3 — Matching", "Trước kia gõ máy chán ngắt, nay có trách nhiệm và vị thế cao hơn nhiều → **B**.", "much more responsibility and higher status", 2, [("more interesting in recent years", "Really boring compared to these days", "Thú vị hơn nhiều gần đây")]),
                lq(p3_lines, "c18t3-lq28", 28, "Agricultural workers", "C", "Part 3 — Matching", "Giảm mạnh từ 25% dân số xuống dưới 0,2% → **C**.", "Now it's less than 0.2%", 2, [("fallen dramatically", "25%... Now less than 0.2%", "Giảm mạnh")]),
                lq(p3_lines, "c18t3-lq29", 29, "Care workers", "F", "Part 3 — Matching", "Lĩnh vực này chắc chắn tăng trưởng mạnh mẽ và nhu cầu rất cao → **F**.", "this sector will see huge growth", 2, [("significant rise in demand", "huge growth... meet current demand", "Nhu cầu tăng vọt")]),
                lq(p3_lines, "c18t3-lq30", 30, "Bank clerks", "A", "Part 3 — Matching", "Công nghệ chắc chắn khiến hầu hết công việc của họ trở nên dư thừa/gặp rủi ro → **A**.", "make most of the jobs they do now redundant", 2, [("likely to be at risk", "make most of the jobs... redundant", "Có nguy cơ bị thay thế")]),
            ],
        },
        # Part 4 Q31-Q40 Space Traffic Management Lecture Notes
        {
            "id": "c18t3-lg9",
            "passageOrPartIndex": 3,
            "title": "Questions 31–40: Space Traffic Management (Lecture Notes)",
            "questionRange": "31–40",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Write ONE WORD ONLY for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                lq(p4_lines, "c18t3-lq31", 31, "[Concept] would aim to set up legal and ______ ways of improving safety.", "technical", "Part 4 — Lecture Note", "Cần các biện pháp pháp lý và hệ thống kỹ thuật (`technical systems`).", "develop the technical systems", 3, [("legal and ______ ways", "legal measures... technical systems", "Giải pháp pháp lý & kỹ thuật")], acc=["technical"]),
                lq(p4_lines, "c18t3-lq32", 32, "[Problems] Satellites are now quite ______ and therefore more widespread...", "cheap", "Part 4 — Lecture Note", "Vệ tinh hiện tương đối rẻ (`relatively cheap`).", "satellites are relatively cheap", 3, [("quite ______", "relatively cheap", "Khá rẻ")], acc=["cheap"]),
                lq(p4_lines, "c18t3-lq33", 33, "...(e.g. there are constellations made up of ______ of satellites).", "thousands", "Part 4 — Lecture Note", "Cả chùm gồm hàng nghìn (`thousands`) vệ tinh.", "consisting of thousands of them", 3, [("made up of ______", "consisting of thousands of them", "Gồm hàng nghìn vệ tinh")], acc=["thousands"]),
                lq(p4_lines, "c18t3-lq34", 34, "At present, satellites are not required to transmit information to help with their ______.", "identification", "Part 4 — Lecture Note", "Không phải gửi thông tin về Trái Đất để nhận dạng (`allow its identification`).", "allow its identification", 3, [("help with their ______", "allow its identification", "Giúp nhận dạng")], acc=["identification"]),
                lq(p4_lines, "c18t3-lq35", 35, "There are few systems for ______ satellites.", "tracking", "Part 4 — Lecture Note", "Chưa có đủ cách thức theo dõi (`tracking`) vệ tinh.", "proper ways of tracking them", 3, [("systems for ______ satellites", "ways of tracking them", "Theo dõi vệ tinh")], acc=["tracking"]),
                lq(p4_lines, "c18t3-lq36", 36, "Operators may be unwilling to share details of satellites used for ______ or commercial reasons.", "military", "Part 4 — Lecture Note", "Vệ tinh thiết kế cho mục đích quân sự (`military`) hoặc thương mại.", "designed for military purposes", 3, [("______ or commercial reasons", "military purposes, or for commercial reasons", "Quân sự hoặc thương mại")], acc=["military"]),
                lq(p4_lines, "c18t3-lq37", 37, "It may be hard to collect details of the object's ______ at a given time.", "location", "Part 4 — Lecture Note", "Cần chi tiết vật thể cũng như vị trí (`location`) ở thời điểm cụ thể.", "about its location at a particular time", 3, [("object's ______ at a given time", "its location at a particular time", "Vị trí tại thời điểm cụ thể")], acc=["location"]),
                lq(p4_lines, "c18t3-lq38", 38, "Scientists can only make a ______ about where the satellite will go.", "prediction", "Part 4 — Lecture Note", "Nhà khoa học chỉ có thể đưa ra dự đoán (`put forward a prediction`).", "put forward a prediction", 3, [("make a ______", "put forward a prediction", "Đưa ra dự đoán")], acc=["prediction"]),
                lq(p4_lines, "c18t3-lq39", 39, "[Solutions] The information should be combined in one ______.", "database", "Part 4 — Lecture Note", "Gộp toàn bộ thông tin vào một cơ sở dữ liệu (`single database`) duy nhất.", "creating a single database", 3, [("one ______", "a single database", "Một cơ sở dữ liệu duy nhất")], acc=["database"]),
                lq(p4_lines, "c18t3-lq40", 40, "A coordinated system must be designed to create ______ in its users.", "trust", "Part 4 — Lecture Note", "Hệ thống phải tạo dựng lòng tin (`establishes trust`) ở người sử dụng.", "establishes trust in the people that use it", 3, [("create ______ in its users", "establishes trust in the people that use it", "Tạo dựng niềm tin")], acc=["trust"]),
            ],
        },
    ]

    return {
        "totalQuestions": 40,
        "durationMinutes": 30,
        "description": "Cambridge IELTS 18 Academic — Test 3 Listening (4 Parts, 40 Questions) with verbatim Audioscripts (pp. 109–113) and official Answer Keys (p. 123).",
        "parts": [
            {"id": "c18t3-l-p1", "partNumber": 1, "title": "Part 1: Wayside Camera Club Membership", "context": "Dan Green phones Breda to join Wayside Camera Club and discusses three photography competitions.", "audioUrl": "", "durationSec": 225, "transcript": p1_lines},
            {"id": "c18t3-l-p2", "partNumber": 2, "title": "Part 2: Picking Wild Mushrooms", "context": "Author Dan Beagle gives safety warnings, tips, and conservation advice for foraging wild mushrooms.", "audioUrl": "", "durationSec": 245, "transcript": p2_lines},
            {"id": "c18t3-l-p3", "partNumber": 3, "title": "Part 3: Automation and the Future of Work", "context": "Two students reflect on a seminar about the Luddites, automation predictions, and six changing professions.", "audioUrl": "", "durationSec": 265, "transcript": p3_lines},
            {"id": "c18t3-l-p4", "partNumber": 4, "title": "Part 4: Space Traffic Management", "context": "An astronomy lecturer outlines the challenges and solutions for tracking satellites and space debris.", "audioUrl": "", "durationSec": 270, "transcript": p4_lines},
        ],
        "questionGroups": groups,
    }


def main() -> None:
    reading = build_reading()
    listening = build_listening()

    r_cnt = sum(len(g["questions"]) for g in reading["questionGroups"])
    l_cnt = sum(len(g["questions"]) for g in listening["questionGroups"])
    assert r_cnt == 40, f"Expected 40 Reading Qs, got {r_cnt}"
    assert l_cnt == 40, f"Expected 40 Listening Qs, got {l_cnt}"

    full_test = {
        "id": "cambridge-18-test-3",
        "title": "Cambridge IELTS 18 — Test 3",
        "source": "Cambridge 18",
        "series": "Cambridge",
        "year": 2023,
        "testNumber": 3,
        "module": "Academic",
        "difficulty": "Band 7.0–8.0",
        "description": "Đề thi thật nguyên bản trích xuất trực tiếp từ sách Cambridge IELTS 18 Academic (2023) — Test 3: đủ 3 Reading Passages (40 câu) & 4 Listening Parts kèm Audioscripts nguyên văn (40 câu) và giải thích tiếng Việt chi tiết.",
        "topics": [
            "Materials beyond concrete",
            "The steam car (Doble)",
            "Mixed-ability classes",
            "Space Traffic Management",
        ],
        "reading": reading,
        "listening": listening,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(full_test, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH}: Reading={r_cnt} Qs, Listening={l_cnt} Qs")


if __name__ == "__main__":
    main()
