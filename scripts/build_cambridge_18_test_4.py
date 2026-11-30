#!/usr/bin/env python3
"""Build public/data/ielts/tests/cambridge-18-test-4.json from Cambridge IELTS 18 Academic Test 4."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "public" / "data" / "ielts" / "tests" / "cambridge-18-test-4.json"


def split_sentences(text: str) -> list[str]:
    text = re.sub(r"\s+", " ", text).strip()
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z‘'\"“])", text)
    merged: list[str] = []
    for p in parts:
        p = p.strip()
        if not p:
            continue
        if merged and re.search(r"\b(?:Mr|Mrs|Ms|Dr|Prof|St|p|pp|No|Vol|vs|etc)\.$", merged[-1]):
            merged[-1] = merged[-1] + " " + p
        else:
            merged.append(p)
    return merged


def build_paragraphs(passage_prefix: str, raw_paragraphs: list[tuple[str, str]]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for label, body in raw_paragraphs:
        sents = split_sentences(body)
        slug = re.sub(r"[^a-z0-9]+", "", label.lower()) or "p"
        sent_objs = [
            {
                "id": f"{passage_prefix}-{slug}-s{idx}",
                "text": s,
                "vi": "",
            }
            for idx, s in enumerate(sents, start=1)
        ]
        result.append({"label": label, "sentences": sent_objs})
    return result


def find_sentence_id(paragraphs: list[dict[str, Any]], needle: str) -> tuple[str, str]:
    nl = needle.lower()
    for para in paragraphs:
        for s in para["sentences"]:
            if nl in s["text"].lower():
                return s["id"], s["text"]
    raise ValueError(f"Needle not found in passage: {needle!r}")


def find_transcript_id(lines: list[dict[str, Any]], needle: str) -> tuple[str, str]:
    nl = needle.lower()
    for line in lines:
        if nl in line["text"].lower():
            return line["id"], line["text"]
    raise ValueError(f"Needle not found in transcript: {needle!r}")


def make_explanation(
    strategy_tag: str,
    answer_reason_vi: str,
    evidence_id: str,
    evidence_quote: str,
    passage_or_part_index: int,
    paraphrases: list[tuple[str, str, str]] | None = None,
) -> dict[str, Any]:
    return {
        "strategyTag": strategy_tag,
        "answerReasonVi": answer_reason_vi,
        "evidenceId": evidence_id,
        "evidenceQuote": evidence_quote,
        "passageOrPartIndex": passage_or_part_index,
        "paraphraseTable": [
            {"questionPhrase": q, "passagePhrase": p, "meaningVi": m}
            for (q, p, m) in (paraphrases or [])
        ],
    }


def build_reading() -> dict[str, Any]:
    # ------------------------------------------------------------------
    # PASSAGE 1: Green roofs
    # ------------------------------------------------------------------
    p1_raw = [
        (
            "A",
            "Rooftops covered with grass, vegetable gardens and lush foliage are now a common sight in many cities around the world. "
            "More and more private companies and city authorities are investing in green roofs, drawn to their wide-ranging benefits. "
            "Among the benefits are saving on energy costs, mitigating the risk of floods, making habitats for urban wildlife, tackling air pollution and even growing food. "
            "These increasingly radical urban designs can help cities adapt to the monumental problems they face, such as access to resources and a lack of green space due to development. "
            "But the involvement of city authorities, businesses and other institutions is crucial to ensuring their success – as is research investigating different options to suit the variety of rooftop spaces found in cities. "
            "The UK is relatively new to developing green roofs, and local governments and institutions are playing a major role in spreading the practice. "
            "London is home to much of the UK’s green roof market, mainly due to forward-thinking policies such as the London Plan, which has paved the way to more than doubling the area of green roofs in the capital.",
        ),
        (
            "B",
            "Ongoing research is showcasing how green roofs in cities can integrate with ‘living walls’: environmentally friendly walls which are partially or completely covered with greenery, including a growing medium, such as soil or water. "
            "Research also indicates that green roofs can be integrated with drainage systems on the ground, such as street trees, so that the water is managed better and the built environment is made more sustainable. "
            "There is also evidence to demonstrate the social value of green roofs. "
            "Doctors are increasingly prescribing time spent gardening outdoors for patients dealing with anxiety and depression. "
            "And research has found that access to even the most basic green spaces can provide a better quality of life for dementia sufferers and help people avoid obesity.",
        ),
        (
            "C",
            "In North America, green roofs have become mainstream, with a wide array of expansive, accessible and food-producing roofs installed in buildings. "
            "Again, city leaders and authorities have helped push the movement forward – only recently, San Francisco, USA, created a policy requiring new buildings to have green roofs. "
            "Toronto, Canada, has policies dating from the 1990s, encouraging the development of urban farms on rooftops. "
            "These countries also benefit from having newer buildings than in many parts of the world, which makes it easier to install green roofs. "
            "Being able to keep enough water at roof height and distribute it right across the rooftop is crucial to maintaining the plants on any green roof – especially on ‘edible roofs’ where fruit and vegetables are farmed. "
            "And it’s much easier to do this in newer buildings, which can typically hold greater weight, than to retro-fit old ones. "
            "Having a stronger roof also makes it easier to grow a greater variety of plants, since the soil can be deeper.",
        ),
        (
            "D",
            "For green roofs to become the norm for new developments, there needs to be support from public authorities and private investors. "
            "Those responsible for maintaining buildings may have to acquire new skills, such as landscaping, and in some cases, volunteers may be needed to help out. "
            "Other considerations include installing drainage paths, meeting health and safety requirements and perhaps allowing access for the public, as well as planning restrictions and disruption from regular activities in and around the buildings during installation. "
            "To convince investors and developers that installing green roofs is worthwhile, economic arguments are still the most important. "
            "The term ‘natural capital’ has been developed to explain the economic value of nature; for example, measuring the money saved by installing natural solutions to protect against flood damage, adapt to climate change or help people lead healthier and happier lives.",
        ),
        (
            "E",
            "As the expertise about green roofs grows, official standards have been developed to ensure that they are designed, constructed and maintained properly, and function well. "
            "Improvements in the science and technology underpinning green roof development have also led to new variations in the concept. "
            "For example, ‘blue roofs’ enable buildings to hold water over longer periods of time, rather than draining it away quickly – crucial in times of heavier rainfall. "
            "There are also combinations of green roofs with solar panels, and ‘brown roofs’ which are wilder in nature and maximise biodiversity. "
            "If the trend continues, it could create new jobs and a more vibrant and sustainable local food economy – alongside many other benefits. "
            "There are still barriers to overcome, but the evidence so far indicates that green roofs have the potential to transform cities and help them function sustainably long into the future. "
            "The success stories need to be studied and replicated elsewhere, to make green, blue, brown and food-producing roofs the norm in cities around the world.",
        ),
    ]
    p1_paras = build_paragraphs("c18t4-p1", p1_raw)

    # ------------------------------------------------------------------
    # PASSAGE 2: The growth mindset
    # ------------------------------------------------------------------
    p2_raw = [
        (
            "A",
            "Over the past century, a powerful idea has taken root in the educational landscape. "
            "The concept of intelligence as something innate has been supplanted by the idea that intelligence is not fixed, and that, with the right training, we can be the authors of our own cognitive capabilities. "
            "Psychologist Alfred Binet, the developer of the first intelligence tests, was one of many 19th-century scientists who held that earlier view and sought to quantify cognitive ability. "
            "Then, in the early 20th century, progressive thinkers revolted against the notion that inherent ability is destiny. "
            "Instead, educators such as John Dewey argued that every child’s intelligence could be developed, given the right environment.",
        ),
        (
            "B",
            "‘Growth mindset theory’ is a relatively new – and extremely popular – version of this idea. "
            "In many schools today you will see hallways covered in motivational posters and hear speeches on the mindset of great sporting heroes who simply believed their way to the top. "
            "A major focus of the growth mindset in schools is coaxing students away from seeing failure as an indication of their ability, and towards seeing it as a chance to improve that ability. "
            "As educationalist Jeff Howard noted several decades ago: ‘Smart is not something that you just are, smart is something that you can get.’",
        ),
        (
            "C",
            "The idea of the growth mindset is based on the work of psychologist Carol Dweck in California in the 1990s. "
            "In one key experiment, Dweck divided a group of 10- to 12-year-olds into two groups. "
            "All were told that they had achieved a high score on a test but the first group were praised for their intelligence in achieving this, while the others were praised for their effort. "
            "The second group – those who had been instilled with a ‘growth mindset’ – were subsequently far more likely to put effort into future tasks. "
            "Meanwhile, the former took on only those tasks that would not risk their sense of worth. "
            "This group had inferred that success or failure is due to innate ability, and this ‘fixed mindset’ had led them to fear of failure and lack of effort. "
            "Praising ability actually made the students perform worse, while praising effort emphasised that change was possible.",
        ),
        (
            "D",
            "One of the greatest impediments to successfully implementing a growth mindset, however, is the education system itself: in many parts of the world, the school climate is obsessed with performance in the form of constant testing, analysing and ranking of students – a key characteristic of the fixed mindset. "
            "Nor is it unusual for schools to create a certain cognitive dissonance, when they applaud the benefits of a growth mindset but then hand out fixed target grades in lessons based on performance.",
        ),
        (
            "E",
            "Aside from the implementation problem, the original growth mindset research has also received harsh criticism. "
            "The statistician Andrew Gelman claims that ‘their research designs have enough degrees of freedom that they could take their data to support just about any theory at all’. "
            "Professor of Psychology Timothy Bates, who has been trying to replicate Dweck’s work, is finding that the results are repeatedly null. "
            "He notes that: ‘People with a growth mindset don’t cope any better with failure … Kids with the growth mindset aren’t getting better grades, either before or after our intervention study.’",
        ),
        (
            "F",
            "Much of this criticism is not lost on Dweck, and she deserves great credit for responding to it and adapting her work accordingly. "
            "In fact, she argues that her work has been misunderstood and misapplied in a range of ways. "
            "She has also expressed concerns that her theories are being misappropriated in schools by being conflated with the self-esteem movement: ‘For me the growth mindset is a tool for learning and improvement. It’s not just a vehicle for making children feel good.’",
        ),
        (
            "G",
            "But there is another factor at work here. "
            "The failure to translate the growth mindset into the classroom might reflect a misunderstanding of the nature of teaching and learning itself. "
            "Growth mindset supporters David Yeager and Gregory Walton claim that interventions should be delivered in a subtle way to maximise their effectiveness. "
            "They say that if adolescents perceive a teacher’s intervention as conveying that they are in need of help, this could undo its intended effects.",
        ),
        (
            "H",
            "A lot of what drives students is their innate beliefs and how they perceive themselves. "
            "There is a strong correlation between self-perception and achievement, but there is evidence to suggest that the actual effect of achievement on self-perception is stronger than the other way round. "
            "To stand up in a classroom and successfully deliver a good speech is a genuine achievement, and that is likely to be more powerfully motivating than vague notions of ‘motivation’ itself.",
        ),
        (
            "I",
            "Recent evidence would suggest that growth mindset interventions are not the elixir of student learning that its proponents claim it to be. "
            "The growth mindset appears to be a viable construct in the lab, which, when administered in the classroom via targeted interventions, doesn’t seem to work. "
            "It is hard to dispute that having faith in the capacity to change is a good attribute for students. "
            "Paradoxically, however, that aspiration is not well served by direct interventions that try to instil it.",
        ),
        (
            "J",
            "Motivational posters and talks are often a waste of time, and might well give students a deluded notion of what success actually means. "
            "Teaching concrete skills such as how to write an effective introduction to an essay then praising students’ effort in getting there is probably a far better way of improving confidence than telling them how unique they are, or indeed how capable they are of changing their own brains. "
            "Perhaps growth mindset works best as a philosophy and not an intervention.",
        ),
    ]
    p2_paras = build_paragraphs("c18t4-p2", p2_raw)

    # ------------------------------------------------------------------
    # PASSAGE 3: Alfred Wegener: science, exploration and the theory of continental drift
    # ------------------------------------------------------------------
    p3_raw = [
        (
            "A",
            "This is a book about the life and scientific work of Alfred Wegener, whose reputation today rests with his theory of continental displacements, better known as ‘continental drift’. "
            "Wegener proposed this theory in 1912 and developed it extensively for nearly 20 years. "
            "His book on the subject, The Origin of Continents and Oceans, went through four editions and was the focus of an international controversy in his lifetime and for some years after his death.",
        ),
        (
            "B",
            "Wegener’s basic idea was that many mysteries about the Earth’s history could be solved if one supposed that the continents moved laterally, rather than supposing that they remained fixed in place. "
            "Wegener showed in great detail how such continental movements were plausible and how they worked, using evidence from a large number of sciences including geology, geophysics, paleontology, and climatology. "
            "Wegener’s idea – that the continents move – is at the heart of the theory that guides Earth sciences today: namely plate tectonics. "
            "Plate tectonics is in many respects quite different from Wegener’s proposal, in the same way that modern evolutionary theory is very different from the ideas Charles Darwin proposed in the 1850s about biological evolution. "
            "Yet plate tectonics is a descendant of Alfred Wegener’s theory of continental drift, in quite the same way that modern evolutionary theory is a descendant of Darwin’s theory of natural selection.",
        ),
        (
            "C",
            "When I started writing about Wegener’s life and work, one of the most intriguing things about him for me was that, although he came up with a theory on continental drift, he was not a geologist. "
            "He trained as an astronomer and pursued a career in atmospheric physics. "
            "When he proposed the theory of continental displacements in 1912, he was a lecturer in physics and astronomy at the University of Marburg, in southern Germany. "
            "However, he was not an ‘unknown’. "
            "In 1906 he had set a world record (with his brother Kurt) for time aloft in a hot-air balloon: 52 hours. "
            "Between 1906 and 1908 he had taken part in a highly publicized and extremely dangerous expedition to the coast of northeast Greenland. "
            "He had also made a name for himself amongst a small circle of meteorologists and atmospheric physicists in Germany as the author of a textbook, Thermodynamics of the Atmosphere (1911), and of a number of interesting scientific papers.",
        ),
        (
            "D",
            "As important as Wegener’s work on continental drift has turned out to be, it was largely a sideline to his interest in atmospheric physics, geophysics, and paleoclimatology (the study of past climates), and thus I have been at great pains to put Wegener’s work on continental drift in the larger context of his other scientific work, and in the even larger context of atmospheric sciences in his lifetime. "
            "This is a ‘continental drift book’ only to the extent that Wegener was interested in that topic and later became famous for it. "
            "My treatment of his other scientific work is no less detailed, though I certainly have devoted more attention to the reception of his ideas on continental displacement, as they were much more controversial than his other work.",
        ),
        (
            "E",
            "Readers interested in the specific detail of Wegener’s career will see that he often stopped pursuing a given line of investigation (sometimes for years on end), only to pick it up later. "
            "I have tried to provide guideposts to his rapidly shifting interests by characterizing different phases of his life as careers in different sciences, which is reflected in the titles of the chapters. "
            "Thus, the index should be a sufficient guide for those interested in a particular aspect of Wegener’s life but perhaps not all of it. "
            "My own feeling, however, is that the parts do not make as much sense on their own as do all of his activities taken together. "
            "In this respect I urge readers to try to experience Wegener’s life as he lived it, with all the interruptions, changes of mind, and renewed efforts this entailed.",
        ),
        (
            "F",
            "Wegener left behind a few published works but, as was standard practice, these reported the results of his work – not the journey he took to reach that point. "
            "Only a few hundred of the many thousands of letters he wrote and received in his lifetime have survived and he didn’t keep notebooks or diaries that recorded his life and activities. "
            "He was not active (with a few exceptions) in scientific societies, and did not seek to find influence or advance his ideas through professional contacts and politics, spending most of his time at home in his study reading and writing, or in the field collecting observations.",
        ),
        (
            "G",
            "Some famous scientists, such as Newton, Darwin, and Einstein, left mountains of written material behind, hundreds of notebooks and letters numbering in the tens of thousands. "
            "Others, like Michael Faraday, left extensive journals of their thoughts and speculations, parallel to their scientific notebooks. "
            "The more such material a scientist leaves behind, the better chance a biographer has of forming an accurate picture of how a scientist’s ideas took shape and evolved.",
        ),
        (
            "H",
            "I am firmly of the opinion that most of us, Wegener included, are not in any real sense the authors of our own lives. "
            "We plan, think, and act, often with apparent freedom, but most of the time our lives ‘happen to us’, and we only retrospectively turn this happenstance into a coherent narrative of fulfilled intentions. "
            "This book, therefore, is a story both of the life and scientific work that Alfred Wegener planned and intended and of the life and scientific work that actually ‘happened to him’. "
            "These are, as I think you will soon see, not always the same thing.",
        ),
    ]
    p3_paras = build_paragraphs("c18t4-p3", p3_raw)

    def rq(
        paras: list[dict[str, Any]],
        qid: str,
        num: int,
        prompt: str,
        correct: Any,
        strategy: str,
        reason_vi: str,
        needle: str,
        p_idx: int,
        paraphrases: list[tuple[str, str, str]] | None = None,
        options: list[dict[str, str]] | None = None,
        accepted: list[str] | None = None,
        max_select: int | None = None,
    ) -> dict[str, Any]:
        sid, quote = find_sentence_id(paras, needle)
        q: dict[str, Any] = {
            "id": qid,
            "number": num,
            "prompt": prompt,
            "correctAnswer": correct,
            "explanation": make_explanation(strategy, reason_vi, sid, quote, p_idx, paraphrases),
        }
        if options is not None:
            q["options"] = options
        if accepted is not None:
            q["acceptedAnswers"] = accepted
        if max_select is not None:
            q["maxSelect"] = max_select
        return q

    question_groups = [
        # ---- Passage 1: Q1-Q5 Matching Paragraph Information ----
        {
            "id": "c18t4-rg1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–5: Matching Paragraph Information",
            "questionRange": "1–5",
            "type": "matching-info",
            "instruction": "Reading Passage 1 has five paragraphs, A–E. Which paragraph contains the following information? Write the correct letter, A–E. NB You may use any letter more than once.",
            "sharedOptions": [
                {"key": "A", "label": "Paragraph A"},
                {"key": "B", "label": "Paragraph B"},
                {"key": "C", "label": "Paragraph C"},
                {"key": "D", "label": "Paragraph D"},
                {"key": "E", "label": "Paragraph E"},
            ],
            "questions": [
                rq(
                    p1_paras,
                    "c18t4-rq1",
                    1,
                    "mention of several challenges to be overcome before a green roof can be installed",
                    "D",
                    "Matching Information — Scan obstacles/considerations",
                    "Đoạn D liệt kê hàng loạt cân nhắc và thách thức cần vượt qua trước và trong khi lắp đặt mái xanh (đường thoát nước, an toàn sức khỏe, hạn chế quy hoạch, gián đoạn hoạt động) → **D**.",
                    "Other considerations include installing drainage paths",
                    0,
                    [("several challenges to be overcome", "Other considerations include... planning restrictions and disruption", "Nhiều thách thức cần vượt qua")],
                ),
                rq(
                    p1_paras,
                    "c18t4-rq2",
                    2,
                    "reference to a city where green roofs have been promoted for many years",
                    "C",
                    "Matching Information — Scan city names & dates",
                    "Đoạn C nêu Toronto (Canada) có các chính sách khuyến khích nông trại đô thị trên mái nhà từ những năm 1990 → **C**.",
                    "Toronto, Canada, has policies dating from the 1990s",
                    0,
                    [("promoted for many years", "policies dating from the 1990s, encouraging", "Được thúc đẩy qua nhiều năm")],
                ),
                rq(
                    p1_paras,
                    "c18t4-rq3",
                    3,
                    "a belief that existing green roofs should be used as a model for new ones",
                    "E",
                    "Matching Information — Scan replicate/model",
                    "Cuối đoạn E nhấn mạnh các câu chuyện thành công cần được nghiên cứu và nhân rộng (replicated) ở nơi khác làm hình mẫu → **E**.",
                    "The success stories need to be studied and replicated elsewhere",
                    0,
                    [("used as a model for new ones", "studied and replicated elsewhere", "Dùng làm hình mẫu để nhân rộng")],
                ),
                rq(
                    p1_paras,
                    "c18t4-rq4",
                    4,
                    "examples of how green roofs can work in combination with other green urban initiatives",
                    "B",
                    "Matching Information — Scan integrate/combine",
                    "Đoạn B lấy ví dụ cách mái xanh kết hợp (integrate) với 'living walls' (tường cây sống) và hệ thống thoát nước mặt đất như cây xanh đường phố → **B**.",
                    "integrate with ‘living walls’",
                    0,
                    [("work in combination with", "integrate with", "Kết hợp với các sáng kiến xanh khác")],
                ),
                rq(
                    p1_paras,
                    "c18t4-rq5",
                    5,
                    "the need to make a persuasive argument for the financial benefits of green roofs",
                    "D",
                    "Matching Information — Scan economic/financial",
                    "Đoạn D khẳng định để thuyết phục nhà đầu tư và nhà phát triển rằng mái xanh đáng giá, lập luận kinh tế vẫn quan trọng nhất → **D**.",
                    "To convince investors and developers that installing green roofs is worthwhile",
                    0,
                    [("persuasive argument for the financial benefits", "To convince investors... economic arguments are still the most important", "Lập luận thuyết phục về lợi ích tài chính")],
                ),
            ],
        },
        # ---- Passage 1: Q6-Q9 Summary Completion ----
        {
            "id": "c18t4-rg2",
            "passageOrPartIndex": 0,
            "title": "Questions 6–9: Advantages of green roofs (Summary Completion)",
            "questionRange": "6–9",
            "type": "fill-blank",
            "instruction": "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.",
            "questions": [
                rq(
                    p1_paras,
                    "c18t4-rq6",
                    6,
                    "City rooftops covered with greenery have many advantages. These include lessening the likelihood that floods will occur, reducing how much money is spent on ________ and creating environments that are suitable for wildlife.",
                    "energy",
                    "Summary Completion — ONE WORD ONLY",
                    "Đoạn A ghi: 'saving on energy costs, mitigating the risk of floods, making habitats for urban wildlife' → **energy**.",
                    "saving on energy costs",
                    0,
                    [("reducing how much money is spent on", "saving on ... costs", "Tiết kiệm chi phí năng lượng")],
                    accepted=["energy"],
                ),
                rq(
                    p1_paras,
                    "c18t4-rq7",
                    7,
                    "In many cases, they can also be used for producing ________.",
                    "food",
                    "Summary Completion — ONE WORD ONLY",
                    "Cùng câu ở đoạn A: 'and even growing food' → **food**.",
                    "even growing food",
                    0,
                    [("producing", "growing", "Trồng/sản xuất thực phẩm")],
                    accepted=["food"],
                ),
                rq(
                    p1_paras,
                    "c18t4-rq8",
                    8,
                    "There are also social benefits of green roofs. For example, the medical profession recommends ________ as an activity to help people cope with mental health issues.",
                    "gardening",
                    "Summary Completion — ONE WORD ONLY",
                    "Đoạn B: các bác sĩ ngày càng kê đơn hoạt động làm vườn ngoài trời (gardening) cho bệnh nhân lo âu và trầm cảm → **gardening**.",
                    "Doctors are increasingly prescribing time spent gardening outdoors",
                    0,
                    [("medical profession recommends", "Doctors are increasingly prescribing", "Giới y khoa khuyến nghị"), ("mental health issues", "anxiety and depression", "Vấn đề sức khỏe tâm thần")],
                    accepted=["gardening"],
                ),
                rq(
                    p1_paras,
                    "c18t4-rq9",
                    9,
                    "Studies have also shown that the availability of green spaces can prevent physical problems such as ________.",
                    "obesity",
                    "Summary Completion — ONE WORD ONLY",
                    "Cuối đoạn B: tiếp cận không gian xanh giúp mọi người tránh béo phì (avoid obesity) → **obesity**.",
                    "help people avoid obesity",
                    0,
                    [("prevent", "help people avoid", "Ngăn ngừa béo phì")],
                    accepted=["obesity"],
                ),
            ],
        },
        # ---- Passage 1: Q10-Q11 Choose TWO (C, D) ----
        {
            "id": "c18t4-rg3",
            "passageOrPartIndex": 0,
            "title": "Questions 10 and 11: Choose TWO letters (Paragraph C)",
            "questionRange": "10–11",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO advantages of using newer buildings for green roofs are mentioned in Paragraph C of the passage?",
            "questions": [
                rq(
                    p1_paras,
                    "c18t4-rq10",
                    10,
                    "Which TWO advantages of using newer buildings for green roofs are mentioned in Paragraph C? (Choose TWO: Q10 & Q11)",
                    ["C", "D"],
                    "Multiple Choice (Choose TWO)",
                    "Đoạn C nêu tòa nhà mới chịu tải trọng tốt hơn để giữ đủ nước trên mái (**C**: greater water-storage capacity) và mái khỏe hơn cho phép đất sâu hơn để trồng đa dạng cây hơn (**D**: ability to cultivate more plant types) → **C & D**.",
                    "Having a stronger roof also makes it easier to grow a greater variety of plants",
                    0,
                    [("greater water-storage capacity", "keep enough water at roof height... hold greater weight", "Khả năng trữ nước lớn hơn"), ("cultivate more plant types", "grow a greater variety of plants", "Trồng được nhiều loại cây hơn")],
                    options=[
                        {"key": "A", "label": "a longer growing season for edible produce"},
                        {"key": "B", "label": "more economical use of water"},
                        {"key": "C", "label": "greater water-storage capacity"},
                        {"key": "D", "label": "ability to cultivate more plant types"},
                        {"key": "E", "label": "a large surface area for growing plants"},
                    ],
                    max_select=2,
                ),
            ],
        },
        {
            "id": "c18t4-rg3b",
            "passageOrPartIndex": 0,
            "title": "Question 11: Second Advantage in Paragraph C (Pair Confirmation)",
            "questionRange": "11",
            "type": "mcq-single",
            "instruction": "Confirm the second correct letter for Questions 10–11 (in either order: C and D; select D here if you matched C first).",
            "questions": [
                rq(
                    p1_paras,
                    "c18t4-rq11",
                    11,
                    "Second advantage of newer buildings mentioned in Paragraph C (pair with Q10: C & D):",
                    "D",
                    "Multiple Choice (Choose TWO — Q11)",
                    "Đáp án cặp Q10–11 là **C** (trữ lượng nước lớn hơn trên mái nhờ chịu tải tốt) và **D** (đất sâu hơn nên trồng được đa dạng loài cây hơn).",
                    "Having a stronger roof also makes it easier to grow a greater variety of plants",
                    0,
                    [("cultivate more plant types", "grow a greater variety of plants", "Trồng được đa dạng loại cây hơn")],
                    options=[
                        {"key": "A", "label": "a longer growing season for edible produce"},
                        {"key": "B", "label": "more economical use of water"},
                        {"key": "C", "label": "greater water-storage capacity"},
                        {"key": "D", "label": "ability to cultivate more plant types"},
                        {"key": "E", "label": "a large surface area for growing plants"},
                    ],
                ),
            ],
        },
        # ---- Passage 1: Q12-Q13 Choose TWO (A, D) ----
        {
            "id": "c18t4-rg4",
            "passageOrPartIndex": 0,
            "title": "Questions 12 and 13: Choose TWO letters (Paragraph E)",
            "questionRange": "12–13",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO aims of new variations on the concept of green roofs are mentioned in Paragraph E of the passage?",
            "questions": [
                rq(
                    p1_paras,
                    "c18t4-rq12",
                    12,
                    "Which TWO aims of new variations on the concept of green roofs are mentioned in Paragraph E? (Choose TWO: Q12 & Q13)",
                    ["A", "D"],
                    "Multiple Choice (Choose TWO)",
                    "Đoạn E đề cập kết hợp mái xanh với pin mặt trời (**D**: tạo năng lượng bền vững) và 'brown roofs' hoang dã hơn để tối đa hóa đa dạng sinh học (**A**: môi trường sống cho nhiều loài) → **A & D**.",
                    "combinations of green roofs with solar panels, and ‘brown roofs’ which are wilder in nature and maximise biodiversity",
                    0,
                    [("habitats for a wide range of species", "maximise biodiversity", "Tối đa hóa đa dạng sinh học"), ("generate power from a sustainable source", "solar panels", "Pin mặt trời tạo năng lượng bền vững")],
                    options=[
                        {"key": "A", "label": "to provide habitats for a wide range of species"},
                        {"key": "B", "label": "to grow plants successfully even in the wettest climates"},
                        {"key": "C", "label": "to regulate the temperature of the immediate environment"},
                        {"key": "D", "label": "to generate power from a sustainable source"},
                        {"key": "E", "label": "to collect water to supply other buildings"},
                    ],
                    max_select=2,
                ),
            ],
        },
        {
            "id": "c18t4-rg4b",
            "passageOrPartIndex": 0,
            "title": "Question 13: Second Aim in Paragraph E (Pair Confirmation)",
            "questionRange": "13",
            "type": "mcq-single",
            "instruction": "Confirm the second correct letter for Questions 12–13 (in either order: A and D; select D here).",
            "questions": [
                rq(
                    p1_paras,
                    "c18t4-rq13",
                    13,
                    "Second aim of new variations on green roofs in Paragraph E (pair with Q12: A & D):",
                    "D",
                    "Multiple Choice (Choose TWO — Q13)",
                    "Đáp án cặp Q12–13 là **A** (tối đa hóa đa dạng sinh học với 'brown roofs') và **D** (tạo điện từ nguồn bền vững bằng pin mặt trời).",
                    "combinations of green roofs with solar panels",
                    0,
                    [("generate power from a sustainable source", "solar panels", "Tạo điện từ pin mặt trời")],
                    options=[
                        {"key": "A", "label": "to provide habitats for a wide range of species"},
                        {"key": "B", "label": "to grow plants successfully even in the wettest climates"},
                        {"key": "C", "label": "to regulate the temperature of the immediate environment"},
                        {"key": "D", "label": "to generate power from a sustainable source"},
                        {"key": "E", "label": "to collect water to supply other buildings"},
                    ],
                ),
            ],
        },
        # ---- Passage 2: Q14-Q16 MCQ ----
        {
            "id": "c18t4-rg5",
            "passageOrPartIndex": 1,
            "title": "Questions 14–16: Multiple Choice",
            "questionRange": "14–16",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, C or D.",
            "questions": [
                rq(
                    p2_paras,
                    "c18t4-rq14",
                    14,
                    "What can we learn from the first paragraph?",
                    "B",
                    "MCQ — Paragraph main point",
                    "Đoạn 1 cho thấy thế kỷ 19 các nhà khoa học như Binet tin trí thông minh cố định, rồi đến đầu thế kỷ 20 các nhà tư tưởng tiến bộ phản kháng lại quan niệm này — tức thời điểm quan điểm bắt đầu thay đổi → **B**.",
                    "Then, in the early 20th century, progressive thinkers revolted against the notion",
                    1,
                    [("when ideas about the nature of intelligence began to shift", "in the early 20th century, progressive thinkers revolted", "Thời điểm quan niệm về bản chất trí thông minh bắt đầu thay đổi")],
                    options=[
                        {"key": "A", "label": "where the notion of innate intelligence first began"},
                        {"key": "B", "label": "when ideas about the nature of intelligence began to shift"},
                        {"key": "C", "label": "how scientists have responded to changing views of intelligence"},
                        {"key": "D", "label": "why thinkers turned away from the idea of intelligence being fixed"},
                    ],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq15",
                    15,
                    "The second paragraph describes how schools encourage students to",
                    "C",
                    "MCQ — Paraphrase comprehension",
                    "Đoạn 2 mô tả trường học treo áp phích động lực, kể chuyện người tin vào khả năng vươn tới đỉnh cao và khuyến khích coi thất bại là cơ hội cải thiện → tin vào tiềm năng thành công của bản thân → **C**.",
                    "coaxing students away from seeing failure as an indication of their ability, and towards seeing it as a chance to improve that ability",
                    1,
                    [("have confidence in their potential to succeed", "believed their way to the top... chance to improve that ability", "Tin vào tiềm năng thành công của bản thân")],
                    options=[
                        {"key": "A", "label": "identify their personal ambitions."},
                        {"key": "B", "label": "help each other to realise their goals."},
                        {"key": "C", "label": "have confidence in their potential to succeed."},
                        {"key": "D", "label": "concentrate on where their particular strengths lie."},
                    ],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq16",
                    16,
                    "In the third paragraph, the writer suggests that students with a fixed mindset",
                    "D",
                    "MCQ — Inference from experiment",
                    "Đoạn 3 nêu nhóm 'fixed mindset' chỉ nhận những nhiệm vụ không đe dọa giá trị bản thân và sợ thất bại → e ngại thử thách vượt qua giới hạn tự đặt ra → **D**.",
                    "Meanwhile, the former took on only those tasks that would not risk their sense of worth.",
                    1,
                    [("afraid to push themselves beyond what they see as their limitations", "took on only those tasks that would not risk their sense of worth... fear of failure", "Ngại bước ra khỏi vùng giới hạn vì sợ thất bại")],
                    options=[
                        {"key": "A", "label": "tend to be less competitive."},
                        {"key": "B", "label": "generally have a low sense of self-esteem."},
                        {"key": "C", "label": "will only work hard if they are given constant encouragement."},
                        {"key": "D", "label": "are afraid to push themselves beyond what they see as their limitations."},
                    ],
                ),
            ],
        },
        # ---- Passage 2: Q17-Q22 Matching People ----
        {
            "id": "c18t4-rg6",
            "passageOrPartIndex": 1,
            "title": "Questions 17–22: Matching Researchers / People",
            "questionRange": "17–22",
            "type": "matching-info",
            "instruction": "Match each statement with the correct person or people, A–E. NB You may use any letter more than once.",
            "sharedOptions": [
                {"key": "A", "label": "Alfred Binet"},
                {"key": "B", "label": "Carol Dweck"},
                {"key": "C", "label": "Andrew Gelman"},
                {"key": "D", "label": "Timothy Bates"},
                {"key": "E", "label": "David Yeager and Gregory Walton"},
            ],
            "questions": [
                rq(
                    p2_paras,
                    "c18t4-rq17",
                    17,
                    "The methodology behind the growth mindset studies was not strict enough.",
                    "C",
                    "Matching Features — Scan names",
                    "Nhà thống kê Andrew Gelman chỉ trích thiết kế nghiên cứu có quá nhiều 'bậc tự do' đến mức dữ liệu có thể dùng để ủng hộ bất cứ giả thuyết nào → **C**.",
                    "Andrew Gelman claims that ‘their research designs have enough degrees of freedom",
                    1,
                    [("methodology... was not strict enough", "research designs have enough degrees of freedom... support just about any theory", "Thiết kế nghiên cứu lỏng lẻo")],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq18",
                    18,
                    "The idea of the growth mindset has been incorrectly interpreted.",
                    "B",
                    "Matching Features — Scan names",
                    "Carol Dweck lập luận rằng công trình của bà đã bị hiểu sai (misunderstood) và áp dụng sai theo nhiều cách → **B**.",
                    "she argues that her work has been misunderstood and misapplied",
                    1,
                    [("incorrectly interpreted", "misunderstood and misapplied", "Bị diễn giải sai lệch")],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq19",
                    19,
                    "Intellectual ability is an unchangeable feature of each individual.",
                    "A",
                    "Matching Features — Scan names",
                    "Đoạn 1 ghi Alfred Binet là một trong những nhà khoa học thế kỷ 19 giữ quan điểm cũ coi trí thông minh là bẩm sinh, bất biến → **A**.",
                    "Alfred Binet, the developer of the first intelligence tests",
                    1,
                    [("unchangeable feature", "intelligence as something innate... held that earlier view", "Khả năng trí tuệ bẩm sinh bất biến")],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq20",
                    20,
                    "The growth mindset should be promoted without students being aware of it.",
                    "E",
                    "Matching Features — Scan names",
                    "David Yeager và Gregory Walton cho rằng các can thiệp nên được thực hiện một cách tinh tế (subtle) để học sinh không nhận ra giáo viên đang cố giúp đỡ → **E**.",
                    "David Yeager and Gregory Walton claim that interventions should be delivered in a subtle way",
                    1,
                    [("without students being aware of it", "delivered in a subtle way", "Thực hiện tinh tế để học sinh không để ý")],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq21",
                    21,
                    "The growth mindset is not simply about boosting students’ morale.",
                    "B",
                    "Matching Features — Scan names",
                    "Dweck nói: 'Với tôi, tư duy phát triển là công cụ học tập và tiến bộ. Nó không chỉ là phương tiện khiến trẻ cảm thấy dễ chịu' → **B**.",
                    "It’s not just a vehicle for making children feel good.",
                    1,
                    [("not simply about boosting students’ morale", "not just a vehicle for making children feel good", "Không chỉ để làm học sinh vui/tự tin nhất thời")],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq22",
                    22,
                    "Research shows that the growth mindset has no effect on academic achievement.",
                    "D",
                    "Matching Features — Scan names",
                    "Timothy Bates phát hiện kết quả lặp lại là vô hiệu (null): trẻ có tư duy phát triển không đạt điểm cao hơn → **D**.",
                    "Kids with the growth mindset aren’t getting better grades",
                    1,
                    [("no effect on academic achievement", "results are repeatedly null... aren’t getting better grades", "Không cải thiện thành tích học tập")],
                ),
            ],
        },
        # ---- Passage 2: Q23-Q26 Y/N/NG ----
        {
            "id": "c18t4-rg7",
            "passageOrPartIndex": 1,
            "title": "Questions 23–26: YES / NO / NOT GIVEN",
            "questionRange": "23–26",
            "type": "ynng",
            "instruction": "Do the following statements agree with the views of the writer in Reading Passage 2? Write YES, NO or NOT GIVEN.",
            "questions": [
                rq(
                    p2_paras,
                    "c18t4-rq23",
                    23,
                    "Dweck has handled criticisms of her work in an admirable way.",
                    "YES",
                    "Y/N/NG — Writer's positive attitude",
                    "Đoạn F: tác giả viết Dweck 'xứng đáng được khen ngợi lớn' (deserves great credit) vì đã phản hồi và điều chỉnh công trình theo lời phê bình → **YES**.",
                    "she deserves great credit for responding to it and adapting her work accordingly",
                    1,
                    [("in an admirable way", "deserves great credit", "Đáng ngưỡng mộ / xứng đáng được khen ngợi")],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq24",
                    24,
                    "Students’ self-perception is a more effective driver of self-confidence than actual achievement is.",
                    "NO",
                    "Y/N/NG — Reversed comparison",
                    "Đoạn H nói ngược lại: tác động của thành tích thực tế lên sự tự nhận thức MẠNH HƠN chiều ngược lại → trái với câu hỏi → **NO**.",
                    "the actual effect of achievement on self-perception is stronger than the other way round",
                    1,
                    [("self-perception is a more effective driver... than actual achievement", "effect of achievement on self-perception is stronger than the other way round", "Đảo ngược chiều quan hệ so với bài")],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq25",
                    25,
                    "Recent evidence about growth mindset interventions has attracted unfair coverage in the media.",
                    "NOT GIVEN",
                    "Y/N/NG — Absent information",
                    "Đoạn I nhắc đến 'recent evidence' về hiệu quả can thiệp tư duy phát triển nhưng hoàn toàn không đề cập gì đến truyền thông (media coverage) → **NOT GIVEN**.",
                    "Recent evidence would suggest that growth mindset interventions are not the elixir",
                    1,
                    [],
                ),
                rq(
                    p2_paras,
                    "c18t4-rq26",
                    26,
                    "Deliberate attempts to encourage students to strive for high achievement may have a negative effect.",
                    "YES",
                    "Y/N/NG — Writer's warning",
                    "Đoạn J: các tấm áp phích và bài nói chuyện truyền động lực thường lãng phí thời gian và có thể mang lại cho học sinh nhận thức ảo tưởng (deluded notion) về thành công → **YES**.",
                    "might well give students a deluded notion of what success actually means",
                    1,
                    [("may have a negative effect", "might well give students a deluded notion", "Có thể gây tác động tiêu cực/ảo tưởng")],
                ),
            ],
        },
        # ---- Passage 3: Q27-Q30 Y/N/NG ----
        {
            "id": "c18t4-rg8",
            "passageOrPartIndex": 2,
            "title": "Questions 27–30: YES / NO / NOT GIVEN",
            "questionRange": "27–30",
            "type": "ynng",
            "instruction": "Do the following statements agree with the claims of the writer in Reading Passage 3? Write YES, NO or NOT GIVEN.",
            "questions": [
                rq(
                    p3_paras,
                    "c18t4-rq27",
                    27,
                    "Wegener’s ideas about continental drift were widely disputed while he was alive.",
                    "YES",
                    "Y/N/NG — Direct paraphrase",
                    "Đoạn A: cuốn sách của ông là tâm điểm của một cuộc tranh cãi quốc tế ngay trong suốt cuộc đời ông và vài năm sau khi ông mất → **YES**.",
                    "focus of an international controversy in his lifetime",
                    2,
                    [("widely disputed while he was alive", "international controversy in his lifetime", "Gây tranh cãi rộng rãi khi ông còn sống")],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq28",
                    28,
                    "The idea that the continents remained fixed in place was defended in a number of respected scientific publications.",
                    "NOT GIVEN",
                    "Y/N/NG — Unmentioned detail",
                    "Đoạn B chỉ nhắc giả thuyết các lục địa cố định tại chỗ mà không hề đề cập nó được bảo vệ trong các ấn phẩm khoa học uy tín nào → **NOT GIVEN**.",
                    "rather than supposing that they remained fixed in place",
                    2,
                    [],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq29",
                    29,
                    "Wegener relied on a limited range of scientific fields to support his theory of continental drift.",
                    "NO",
                    "Y/N/NG — Direct contradiction",
                    "Đoạn B khẳng định ông sử dụng bằng chứng từ một SỐ LƯỢNG LỚN (a large number of) ngành khoa học gồm địa chất, địa vật lý, cổ sinh vật học, khí hậu học — trái ngược với 'limited range' → **NO**.",
                    "using evidence from a large number of sciences including geology",
                    2,
                    [("limited range", "a large number of sciences", "Trái ngược: nhiều ngành khoa học chứ không hạn hẹp")],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq30",
                    30,
                    "The similarities between Wegener’s theory of continental drift and modern-day plate tectonics are enormous.",
                    "NO",
                    "Y/N/NG — Direct contradiction",
                    "Đoạn B nêu rõ thuyết kiến tạo mảng hiện đại 'khác biệt khá nhiều ở nhiều khía cạnh' (in many respects quite different) so với đề xuất của Wegener → **NO**.",
                    "Plate tectonics is in many respects quite different from Wegener’s proposal",
                    2,
                    [("similarities... are enormous", "in many respects quite different", "Trái ngược: khác biệt ở nhiều khía cạnh")],
                ),
            ],
        },
        # ---- Passage 3: Q31-Q36 Summary Completion with Word List A-J ----
        {
            "id": "c18t4-rg9",
            "passageOrPartIndex": 2,
            "title": "Questions 31–36: Wegener’s life and work (Summary with Word List)",
            "questionRange": "31–36",
            "type": "matching-info",
            "instruction": "Complete the summary using the list of phrases, A–J, below.",
            "sharedOptions": [
                {"key": "A", "label": "modest fame"},
                {"key": "B", "label": "vast range"},
                {"key": "C", "label": "record-breaking achievement"},
                {"key": "D", "label": "research methods"},
                {"key": "E", "label": "select group"},
                {"key": "F", "label": "professional interests"},
                {"key": "G", "label": "scientific debate"},
                {"key": "H", "label": "hazardous exploration"},
                {"key": "I", "label": "biographer’s perspective"},
                {"key": "J", "label": "narrow investigation"},
            ],
            "questions": [
                rq(
                    p3_paras,
                    "c18t4-rq31",
                    31,
                    "One of the remarkable things about Wegener from a [31] ________ is that although he proposed a theory of continental drift, he was not a geologist.",
                    "I",
                    "Summary Completion (Box) — Paraphrase",
                    "Tác giả tiểu sử viết 'When I started writing about Wegener’s life and work, one of the most intriguing things about him for me...' → góc nhìn của người viết tiểu sử (**I: biographer’s perspective**).",
                    "When I started writing about Wegener’s life and work, one of the most intriguing things",
                    2,
                    [("biographer’s perspective", "When I started writing about Wegener’s life and work... for me", "Góc nhìn của tác giả tiểu sử")],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq32",
                    32,
                    "His [32] ________ were limited to atmospheric physics.",
                    "F",
                    "Summary Completion (Box) — Paraphrase",
                    "Đoạn C: ông theo đuổi sự nghiệp trong vật lý khí quyển → mối quan tâm nghề nghiệp (**F: professional interests**).",
                    "He trained as an astronomer and pursued a career in atmospheric physics.",
                    2,
                    [("professional interests", "pursued a career in atmospheric physics", "Mối quan tâm/sự nghiệp chuyên môn")],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq33",
                    33,
                    "However, at the time he proposed his theory of continental drift in 1912, he was already a person of [33] ________.",
                    "A",
                    "Summary Completion (Box) — Paraphrase",
                    "Đoạn C: 'However, he was not an unknown' và đã gây dựng tên tuổi trong một nhóm nhỏ → danh tiếng khiêm tốn (**A: modest fame**).",
                    "However, he was not an ‘unknown’.",
                    2,
                    [("modest fame", "not an ‘unknown’... made a name for himself amongst a small circle", "Danh tiếng ở mức khiêm tốn")],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq34",
                    34,
                    "Six years previously, there had been his [34] ________ of 52 hours in a hot-air balloon,",
                    "C",
                    "Summary Completion (Box) — Paraphrase",
                    "Năm 1906 (6 năm trước 1912), ông lập kỷ lục thế giới 52 giờ bay trên khinh khí cầu → thành tích phá kỷ lục (**C: record-breaking achievement**).",
                    "In 1906 he had set a world record (with his brother Kurt) for time aloft in a hot-air balloon: 52 hours.",
                    2,
                    [("record-breaking achievement", "set a world record", "Thành tích phá kỷ lục")],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq35",
                    35,
                    "followed by his well-publicised but [35] ________ of Greenland’s coast.",
                    "H",
                    "Summary Completion (Box) — Paraphrase",
                    "Đoạn C: 'a highly publicized and extremely dangerous expedition to the coast of northeast Greenland' → chuyến thám hiểm nguy hiểm (**H: hazardous exploration**).",
                    "highly publicized and extremely dangerous expedition to the coast of northeast Greenland",
                    2,
                    [("hazardous exploration", "extremely dangerous expedition", "Chuyến thám hiểm đầy hiểm nguy")],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq36",
                    36,
                    "With the publication of his textbook on thermodynamics, he had also come to the attention of a [36] ________ of German scientists.",
                    "E",
                    "Summary Completion (Box) — Paraphrase",
                    "Đoạn C: 'made a name for himself amongst a small circle of meteorologists and atmospheric physicists in Germany' → một nhóm nhỏ chọn lọc (**E: select group**).",
                    "made a name for himself amongst a small circle of meteorologists",
                    2,
                    [("select group", "a small circle", "Một nhóm nhỏ chuyên gia")],
                ),
            ],
        },
        # ---- Passage 3: Q37-Q40 MCQ ----
        {
            "id": "c18t4-rg10",
            "passageOrPartIndex": 2,
            "title": "Questions 37–40: Multiple Choice",
            "questionRange": "37–40",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, C or D.",
            "questions": [
                rq(
                    p3_paras,
                    "c18t4-rq37",
                    37,
                    "What is Mott T Greene doing in the fifth paragraph?",
                    "B",
                    "MCQ — Author's purpose in paragraph",
                    "Đoạn 5 (E): tác giả chia sẻ cảm nhận rằng từng phần riêng lẻ không có nhiều ý nghĩa bằng việc xem xét toàn bộ các hoạt động của ông cộng lại và khuyên độc giả trải nghiệm trọn vẹn cuộc đời Wegener → **B**.",
                    "the parts do not make as much sense on their own as do all of his activities taken together",
                    2,
                    [("desirable to read the whole book", "parts do not make as much sense on their own... urge readers to try to experience Wegener’s life", "Nên đọc toàn bộ cuốn sách để hiểu trọn vẹn")],
                    options=[
                        {"key": "A", "label": "describing what motivated him to write the book"},
                        {"key": "B", "label": "explaining why it is desirable to read the whole book"},
                        {"key": "C", "label": "suggesting why Wegener pursued so many different careers"},
                        {"key": "D", "label": "indicating what aspects of Wegener’s life interested him most"},
                    ],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq38",
                    38,
                    "What is said about Wegener in the sixth paragraph?",
                    "A",
                    "MCQ — Inference on personality",
                    "Đoạn 6 (F): Wegener không tích cực tham gia các hội khoa học và không tìm cách tạo ảnh hưởng hay thúc đẩy ý tưởng qua quan hệ chuyên môn và chính trị → ông không phải người quá tham vọng quyền lực/ảnh hưởng → **A**.",
                    "did not seek to find influence or advance his ideas through professional contacts and politics",
                    2,
                    [("not a particularly ambitious person", "did not seek to find influence or advance his ideas through professional contacts and politics", "Không phải người giàu tham vọng quyền lực")],
                    options=[
                        {"key": "A", "label": "He was not a particularly ambitious person."},
                        {"key": "B", "label": "He kept a record of all his scientific observations."},
                        {"key": "C", "label": "He did not adopt many of the scientific practices of the time."},
                        {"key": "D", "label": "He enjoyed discussing new discoveries with other scientists."},
                    ],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq39",
                    39,
                    "What does Greene say about some other famous scientists?",
                    "D",
                    "MCQ — Comparison inference",
                    "Đoạn 7 (G): Newton, Darwin, Einstein, Faraday để lại núi tài liệu và nhật ký tư duy — nhà khoa học để lại càng nhiều tư liệu thì người viết tiểu sử càng dễ dựng lại bức tranh chính xác → họ dễ viết tiểu sử hơn Wegener → **D**.",
                    "The more such material a scientist leaves behind, the better chance a biographer has",
                    2,
                    [("easier subjects to write about", "better chance a biographer has of forming an accurate picture", "Đối tượng dễ viết tiểu sử hơn")],
                    options=[
                        {"key": "A", "label": "Their published works had a greater impact than Wegener’s did."},
                        {"key": "B", "label": "They had fewer doubts about their scientific ideas than Wegener did."},
                        {"key": "C", "label": "Their scientific ideas were more controversial than Wegener’s."},
                        {"key": "D", "label": "They are easier subjects to write about than Wegener."},
                    ],
                ),
                rq(
                    p3_paras,
                    "c18t4-rq40",
                    40,
                    "What is Greene’s main point in the final paragraph?",
                    "C",
                    "MCQ — Final paragraph main point",
                    "Đoạn cuối (H): tác giả khẳng định hầu hết chúng ta không thực sự là tác giả cuộc đời mình; phần lớn thời gian cuộc sống cứ 'xảy đến với ta' → con người ít kiểm soát nhiều khía cạnh đời mình → **C**.",
                    "most of the time our lives ‘happen to us’",
                    2,
                    [("have little control over many aspects of their lives", "not in any real sense the authors of our own lives... our lives ‘happen to us’", "Ít kiểm soát được nhiều khía cạnh cuộc đời")],
                    options=[
                        {"key": "A", "label": "It is not enough in life to have good intentions."},
                        {"key": "B", "label": "People need to plan carefully if they want to succeed."},
                        {"key": "C", "label": "People have little control over many aspects of their lives."},
                        {"key": "D", "label": "It is important that people ensure they have the freedom to act."},
                    ],
                ),
            ],
        },
    ]

    return {
        "timeMinutes": 60,
        "passages": [
            {
                "id": "c18t4-rp1",
                "title": "Reading Passage 1: Green roofs",
                "subtitle": "Urban ecology, rooftop architecture and natural capital",
                "paragraphs": p1_paras,
            },
            {
                "id": "c18t4-rp2",
                "title": "Reading Passage 2: The growth mindset",
                "subtitle": "Educational psychology, Carol Dweck's research and classroom critiques",
                "paragraphs": p2_paras,
            },
            {
                "id": "c18t4-rp3",
                "title": "Reading Passage 3: Alfred Wegener: science, exploration and the theory of continental drift",
                "subtitle": "Introduction by Mott T Greene",
                "paragraphs": p3_paras,
            },
        ],
        "questionGroups": question_groups,
    }


def build_listening() -> dict[str, Any]:
    # ------------------------------------------------------------------
    # PART 1: Job details from employment agency (Julie & Greg)
    # ------------------------------------------------------------------
    p1_lines = [
        {"id": "c18t4-l1-s1", "speaker": "JULIE & GREG", "text": "JULIE: Hello? GREG: Oh, hello. Is that Julie Davison? JULIE: Yes. GREG: This is Greg Preston from the Employment Agency. We met last week when you came in to enquire about office work. JULIE: Oh, that’s right. GREG: Now we’ve just had some details come in of a job which might interest you. JULIE: OK."},
        {"id": "c18t4-l1-s2", "speaker": "GREG", "text": "So this is a position for a receptionist – I believe you’ve done that sort of work before?"},
        {"id": "c18t4-l1-s3", "speaker": "JULIE", "text": "Yes, I have, I worked in a sports centre for a couple of years before I got married and had the children."},
        {"id": "c18t4-l1-s4", "speaker": "GREG", "text": "Right. Well, this job’s in Fordham, so not too far away for you, and it’s at the medical centre there."},
        {"id": "c18t4-l1-s5", "speaker": "JULIE & GREG", "text": "JULIE: OK. So where exactly is that? GREG: It’s quite near the station, on Chastons Road. JULIE: Sorry? GREG: Chastons Road – that’s C-H-A-S-T-O-N-S."},
        {"id": "c18t4-l1-s6", "speaker": "JULIE & GREG", "text": "JULIE: OK, thanks. So what would the work involve? Dealing with enquiries from patients? GREG: Yes, and you’d also be involved in making appointments, whether face to face or on the phone. And rescheduling them if necessary. JULIE: Fine, that shouldn’t be a problem."},
        {"id": "c18t4-l1-s7", "speaker": "GREG", "text": "And another of your duties would be keeping the centre’s database up-to-date. Then you might have other general administrative duties as well, but those would be the main ones."},
        {"id": "c18t4-l1-s8", "speaker": "GREG", "text": "Now when the details came in, I immediately thought of you because one thing they do require is someone with experience, and you did mention your work at the sports centre when you came in to see us."},
        {"id": "c18t4-l1-s9", "speaker": "JULIE & GREG", "text": "JULIE: Yes, in fact I enjoyed that job. Is there anything else they’re looking for? GREG: Well, they say it’s quite a high-pressure environment, they’re always very busy, and patients are often under stress, so they want someone who can cope with that and stay calm, and at the same time be confident when interacting with the public."},
        {"id": "c18t4-l1-s10", "speaker": "JULIE & GREG", "text": "JULIE: Well, after dealing with three children all under five, I reckon I can cope with that. GREG: I’m sure you can. And then another thing they mention is that they’re looking for someone with good IT skills … JULIE: Not a problem."},
        {"id": "c18t4-l1-s11", "speaker": "JULIE & GREG", "text": "GREG: So you’d be interested in following this up? JULIE: Sure. When would it start? GREG: Well, they’re looking for someone from the beginning of next month, but I should tell you that this isn’t a permanent job, it’s temporary, so the contract would be just to the end of September. But they do say that there could be further opportunities after that."},
        {"id": "c18t4-l1-s12", "speaker": "JULIE & GREG", "text": "JULIE: OK. And what would the hours be? GREG: Well, they want someone who can start at a quarter to eight in the morning – could you manage that? JULIE: Yes, my husband would have to get the kids up and off to my mother’s – she’s going to be looking after them while I’m at work. What time would I finish? GREG: One fifteen."},
        {"id": "c18t4-l1-s13", "speaker": "JULIE & GREG", "text": "JULIE: That should work out all right. I can pick the kids up on my way home, and then I’ll have the afternoon with them. Oh, one thing … is there parking available for staff at the centre? GREG: Yes, there is, and it’s also on a bus route."},
        {"id": "c18t4-l1-s14", "speaker": "JULIE & GREG", "text": "JULIE: Right. Well, I expect I’ll have the car but it’s good to know that. OK, so where do I go from here? GREG: Well, if you’re happy for me to do so, I’ll forward your CV and references, and then the best thing would probably be for you to phone them so they can arrange for an interview. JULIE: Great. Well thank you very much. GREG: You’re welcome. Bye now. JULIE: Bye."},
    ]

    # ------------------------------------------------------------------
    # PART 2: Museum of Farming Life (Guide)
    # ------------------------------------------------------------------
    p2_lines = [
        {"id": "c18t4-l2-s1", "speaker": "GUIDE", "text": "Good morning everyone, and welcome to the Museum of Farming Life. I understand it’s your first visit here, so I’d like to give you some background information about the museum and then explain a little about what you can see during your visit."},
        {"id": "c18t4-l2-s2", "speaker": "GUIDE", "text": "So, where we’re standing at the moment is the entrance to a large building that was constructed in 1880 as the home of a local businessman, Alfred Palmer, of the Palmer biscuit factory. It was later sold and became a hall of residence for students in 1911, and a museum in 1951. In 2005, a modern extension was built to accommodate the museum’s collections."},
        {"id": "c18t4-l2-s3", "speaker": "GUIDE", "text": "The museum’s owned by the university, and apart from two rooms that are our offices, the university uses the main part of the building. You may see students going into the building for lessons, but it’s not open to museum visitors, I’m afraid. It’s a shame because the interior architectural features are outstanding, especially the room that used to be the library."},
        {"id": "c18t4-l2-s4", "speaker": "GUIDE", "text": "Luckily, we’ve managed to keep entry to the museum free. This includes access to all the galleries, outdoor areas and the rooms for special exhibitions. We run activities for children and students, such as the museum club, for which there’s no charge. We do have a donation box just over there so feel free to give whatever amount you consider appropriate."},
        {"id": "c18t4-l2-s5", "speaker": "GUIDE", "text": "We do have a cloakroom, if you’d like to leave your coats and bags somewhere. Unlike other museums, photography is allowed here, so you might like to keep your cameras with you. You might be more comfortable not carrying around heavy rucksacks, though keep your coats and jackets on as it’s quite cold in the museum garden today."},
        {"id": "c18t4-l2-s6", "speaker": "GUIDE", "text": "I’d like to tell you about the different areas of the museum. Just inside, and outside the main gallery, we have an area called Four Seasons. Here you can watch a four-minute animation of a woodland scene. It was designed especially for the museum by a group of young people on a film studies course, and it’s beautiful. Children absolutely love it, but then, so do adults."},
        {"id": "c18t4-l2-s7", "speaker": "GUIDE", "text": "The main gallery’s called Town and Country. It includes a photographic collection of prize-winning sheep and shepherds. Leaving Town and Country, you enter Farmhouse Kitchen, which is … well, self-explanatory. Here we have the oldest collection of equipment for making butter and cheese in the country. And this morning, a specialist cheesemaker will be giving demonstrations of how it’s produced. You may even get to try some."},
        {"id": "c18t4-l2-s8", "speaker": "GUIDE", "text": "After that, you can go in two directions. To the right is a staircase that takes you up to a landing from where you can look down on the galleries. To the left is a room called A Year on the Farm. There’s lots of seating here as sometimes we use the room for school visits, so it’s a good place to stop for a rest. If you’re feeling competitive, you can take our memory test in which you answer questions about things you’ve seen in the museum."},
        {"id": "c18t4-l2-s9", "speaker": "GUIDE", "text": "The next area’s called Wagon Walk. This contains farm carts from nearly every part of the country. It’s surprising how much regional variation there was. Beside the carts are display boards with information about each one. The carts are old and fragile, so we ask you to keep your children close to you and ensure they don’t climb on the carts."},
        {"id": "c18t4-l2-s10", "speaker": "GUIDE", "text": "From Wagon Walk, you can either make your way back to reception or go out into the garden – or even go back to take another look in the galleries. In the far corner of the garden is Bees are Magic, but we’re redeveloping this area so you can’t visit that at the moment. You can still buy our honey in the shop, though."},
        {"id": "c18t4-l2-s11", "speaker": "GUIDE", "text": "Finally, there’s The Pond, which contains all kinds of interesting wildlife. There are baby ducks that are only a few days old, as well as tiny frogs. The Pond isn’t deep and there’s a fence around it, so it’s perfectly safe for children."},
    ]

    # ------------------------------------------------------------------
    # PART 3: Origami in class (Tutor, Seb, Lia)
    # ------------------------------------------------------------------
    p3_lines = [
        {"id": "c18t4-l3-s1", "speaker": "TUTOR & SEB", "text": "TUTOR: So now I want you to discuss the lesson we’ve just been watching on the video and think about the ways in which origami can be a useful educational tool. Can you all work with the person sitting next to you … SEB: I had no idea that such a simple thing like folding squares of paper to make the shape of something like a bird could be such an amazing tool. It’s made me see origami in a whole new light."},
        {"id": "c18t4-l3-s2", "speaker": "LIA", "text": "I know. It was interesting to see the educational skills the children were developing by doing origami. On the video you could see them really listening hard to make sure they did all the steps in the right order to make the bird."},
        {"id": "c18t4-l3-s3", "speaker": "SEB", "text": "That’s right. In this lesson they were working individually but it would also be interesting to see if the children could work out how to make something simple without being given any direction. That would help with building teamwork as well."},
        {"id": "c18t4-l3-s4", "speaker": "LIA & SEB", "text": "LIA: Yes, but much more of a challenge. One thing that really stood out for me was that the children were all having fun while being taught something new. SEB: Which is a key aim of any lesson with this age group. And although these kids had no problems with folding the paper, with younger children you could do origami to help practise fine motor skills."},
        {"id": "c18t4-l3-s5", "speaker": "LIA & SEB", "text": "LIA: Absolutely. Shall we talk about the individual children we saw on the video? I wrote all their names down and took some notes. SEB: Yes, I did too. LIA: OK, good. Let’s start with Sid. SEB: He was interesting because before they started doing the origami, he was being quite disruptive. LIA: Yes. He really benefited from having to use his hands – it helped him to settle down and start concentrating."},
        {"id": "c18t4-l3-s6", "speaker": "SEB & LIA", "text": "SEB: Yes, I noticed that too. What about Jack? I noticed he seemed to want to work things out for himself. LIA: Mmm. You could see him trying out different things rather than asking the teacher for help. What did you make of Naomi?"},
        {"id": "c18t4-l3-s7", "speaker": "SEB & LIA", "text": "SEB: She seemed to be losing interest at one point but then she decided she wanted her mouse to be the best and that motivated her to try harder. LIA: She didn’t seem satisfied with hers in the end, though. SEB: No."},
        {"id": "c18t4-l3-s8", "speaker": "LIA & SEB", "text": "LIA: Anya was such a star. She listened so carefully and then produced the perfect bird with very little effort. SEB: Mmm – I think the teacher could have increased the level of difficulty for her."},
        {"id": "c18t4-l3-s9", "speaker": "LIA & SEB", "text": "LIA: Maybe. I think it was the first time Zara had come across origami. SEB: She looked as if she didn’t really get what was going on. LIA: She seemed unsure about what she was supposed to do, but in the end hers didn’t turn out too badly. SEB: Yeah. I’m sure it was a positive learning experience for her. LIA: Mmm."},
        {"id": "c18t4-l3-s10", "speaker": "LIA & SEB", "text": "LIA: I think one reason why the origami activity worked so well in this class was that the teacher was well prepared. SEB: Right. I think it would have taken me ages to prepare examples, showing each of the steps involved in making the bird. But that was a really good idea. The children could see what they were aiming for – and much better for them to be able to hold something, rather than just looking at pictures. LIA: Mmm – those physical examples supported her verbal explanations really well."},
        {"id": "c18t4-l3-s11", "speaker": "SEB & LIA", "text": "SEB: It’s strange that origami isn’t used more widely. Why do you think that is? LIA: Well, teachers may just feel it’s not that appealing to children who are used to doing everything on computers, especially boys. Even if they’re aware of the benefits. SEB: Oh, I don’t know. It’s no different to any other craft activity. I bet it’s because so many teachers are clumsy like me. LIA: That’s true – too much effort required if you’re not good with your hands."},
        {"id": "c18t4-l3-s12", "speaker": "SEB & LIA", "text": "SEB: Well, anyway, I think we should try it out in our maths teaching practice with Year 3. I can see using origami is a really engaging way of reinforcing children’s knowledge of geometric shapes, like they were doing in the video, but I think it would also work really well for presenting fractions, which is coming up soon. LIA: Good idea – that’s something most of the kids in that class might struggle with. Origami would also be good practice for using symmetry – but I think they did that last term. SEB: OK – well let’s try and get some ideas together and plan the lesson next week. TUTOR: OK, if you could all stop …"},
    ]

    # ------------------------------------------------------------------
    # PART 4: Victor Hugo (Lecture)
    # ------------------------------------------------------------------
    p4_lines = [
        {"id": "c18t4-l4-s1", "speaker": "LECTURER", "text": "The person I’ve chosen to talk about is the French writer Victor Hugo – many people have heard of him because his novel, Les Misérables, which he wrote in 1862, is famous around the world. It became a stage musical in the 1980s, and a film version was also released in 2012. So, some of us, I’m sure, have a pretty general idea of the plot, but we know much less about the author. Today, I’m going to provide a little more insight into this talented man and I’m going to talk particularly about the home he had on the island of Guernsey in the British Channel Islands."},
        {"id": "c18t4-l4-s2", "speaker": "LECTURER", "text": "But first, his early career … as I’ve said, he was a writer, he was at the height of his career in Paris and he was very highly regarded by his colleagues. As far as literature was concerned, he was the leading figure of the Romantic movement. However, as well as being a literary genius, he also gave many speeches about issues like the level of poverty in his society. He felt very strongly about this and about other areas where change was needed, like education. This kind of outspoken criticism was not well liked by the rulers of France and, eventually, the emperor – Napoleon III – told Victor Hugo to leave Paris and not return; in other words, he sent him into exile."},
        {"id": "c18t4-l4-s3", "speaker": "LECTURER", "text": "So Victor Hugo was forced to reside in other parts of Europe. Guernsey was actually his third place of exile and he landed there in 1855. He produced a lot while on Guernsey – including Les Misérables – and to do this, he had to spend a great deal of time in the home that he had there. This was a property that he bought using the money he’d made in France from the publication of a collection of his poetry. It was the only property he ever owned, and he was very proud of it."},
        {"id": "c18t4-l4-s4", "speaker": "LECTURER", "text": "The property Victor Hugo bought on Guernsey was a large, five-storey house in the capital town of St Peter Port and he lived there for 15 years, returning to France in 1870 when Napoleon’s Empire collapsed. He decorated and furnished each level, or floor, of the house in unique and wonderful ways, and many people consider the inside of the house to be a ‘work of art’. Today it’s a museum that attracts 200,000 visitors a year."},
        {"id": "c18t4-l4-s5", "speaker": "LECTURER", "text": "He lived in the house with his family … and portraits of its members still hang in rooms on the ground floor, along with drawings that he did during his travels that he felt were important to him. In other ground-floor rooms, there are huge tapestries that he would have designed and loved. The walls are covered in dark wood panelling that Victor Hugo created himself using wooden furniture that he bought in the market. The items were relatively inexpensive, and he used them to create intricate carvings. They gave an atmosphere on the lower level that was shadowy and rather solemn."},
        {"id": "c18t4-l4-s6", "speaker": "LECTURER", "text": "On the next level of the house there are two impressive lounges, where he entertained his guests. One lounge has entirely red furnishings, such as sofas and wall coverings, and the other blue. There’s a strong Chinese influence in these areas in things like the wallpaper pattern and the lamps – which he would have made himself by copying original versions."},
        {"id": "c18t4-l4-s7", "speaker": "LECTURER", "text": "His library, where he left many of his favourite books, forms the hallway to the third floor and was a comfortable area where he could relax and enjoy his afternoons. And then, at the very top of the house, there’s a room called the Lookout – called that because it looks out over the harbour. In contrast to the rather dark lower levels, it’s full of light and was like a glass office where he would write until lunchtime – often at his desk."},
        {"id": "c18t4-l4-s8", "speaker": "LECTURER", "text": "So, Victor Hugo was a man of many talents, but he was also true to his values. While living in his house on Guernsey, he entertained many other famous writers, but he also invited a large group of local children from the deprived areas of the island to dinner once a week. What’s more, he served them their food, which was an extraordinary gesture for the time period."},
        {"id": "c18t4-l4-s9", "speaker": "LECTURER", "text": "In 1927, the house was owned by his relatives, and they decided to donate it to the city of Paris. It has since been restored using photographs from the period and, as I mentioned earlier, is now a museum that is open to the public."},
    ]

    def lq(
        lines: list[dict[str, Any]],
        qid: str,
        num: int,
        prompt: str,
        correct: Any,
        strategy: str,
        reason_vi: str,
        needle: str,
        p_idx: int,
        paraphrases: list[tuple[str, str, str]] | None = None,
        options: list[dict[str, str]] | None = None,
        accepted: list[str] | None = None,
        max_select: int | None = None,
    ) -> dict[str, Any]:
        sid, quote = find_transcript_id(lines, needle)
        q: dict[str, Any] = {
            "id": qid,
            "number": num,
            "prompt": prompt,
            "correctAnswer": correct,
            "explanation": make_explanation(strategy, reason_vi, sid, quote, p_idx, paraphrases),
        }
        if options is not None:
            q["options"] = options
        if accepted is not None:
            q["acceptedAnswers"] = accepted
        if max_select is not None:
            q["maxSelect"] = max_select
        return q

    question_groups = [
        # ---- Part 1 Q1-Q10 ----
        {
            "id": "c18t4-lg1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–10: Job details from employment agency",
            "questionRange": "1–10",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
            "questions": [
                lq(p1_lines, "c18t4-lq1", 1, "Role: ________", "receptionist", "Part 1 — Form Completion", "Greg nói đây là vị trí lễ tân (a position for a receptionist) → **receptionist**.", "position for a receptionist", 0, [("Role", "position for a receptionist", "Vị trí lễ tân")], accepted=["receptionist"]),
                lq(p1_lines, "c18t4-lq2", 2, "Location: Fordham ________ Centre", "Medical", "Part 1 — Place Name", "Greg cho biết công việc ở trung tâm y tế Fordham (medical centre) → **Medical**.", "medical centre there", 0, [], accepted=["Medical", "medical"]),
                lq(p1_lines, "c18t4-lq3", 3, "________ Road, Fordham", "Chastons", "Part 1 — Spelling", "Greg đánh vần tên đường: C-H-A-S-T-O-N-S → **Chastons**.", "C-H-A-S-T-O-N-S", 0, [], accepted=["Chastons", "chastons"]),
                lq(p1_lines, "c18t4-lq4", 4, "Work involves: making ________ and reorganising them", "appointments", "Part 1 — Note Completion", "Greg nói công việc gồm đặt lịch hẹn (making appointments) và sắp xếp lại khi cần → **appointments**.", "making appointments", 0, [("reorganising them", "rescheduling them", "Sắp xếp lại lịch hẹn")], accepted=["appointments"]),
                lq(p1_lines, "c18t4-lq5", 5, "Work involves: maintaining the internal ________", "database", "Part 1 — Note Completion", "Greg nêu nhiệm vụ cập nhật cơ sở dữ liệu của trung tâm (keeping the centre’s database up-to-date) → **database**.", "keeping the centre’s database up-to-date", 0, [("maintaining", "keeping ... up-to-date", "Duy trì/cập nhật cơ sở dữ liệu")], accepted=["database"]),
                lq(p1_lines, "c18t4-lq6", 6, "Requirements: ________ (essential)", "experience", "Part 1 — Note Completion", "Greg nói một điều họ bắt buộc yêu cầu là người có kinh nghiệm (someone with experience) → **experience**.", "someone with experience", 0, [("essential", "one thing they do require", "Yêu cầu bắt buộc: kinh nghiệm")], accepted=["experience"]),
                lq(p1_lines, "c18t4-lq7", 7, "Requirements: a calm and ________ manner", "confident", "Part 1 — Note Completion", "Greg bảo họ cần người giữ bình tĩnh và đồng thời tự tin (stay calm, and at the same time be confident) → **confident**.", "stay calm, and at the same time be confident", 0, [], accepted=["confident"]),
                lq(p1_lines, "c18t4-lq8", 8, "Other information: a ________ job – further opportunities may be available", "temporary", "Part 1 — Distractor Check", "Greg lưu ý đây không phải việc cố định mà là tạm thời (isn’t a permanent job, it’s temporary) → **temporary**.", "it’s temporary", 0, [], accepted=["temporary"]),
                lq(p1_lines, "c18t4-lq9", 9, "Other information: hours: 7.45 a.m. to ________ p.m. Monday to Friday", "1.15", "Part 1 — Time", "Julie hỏi giờ tan ca và Greg đáp: 'One fifteen' → **1.15**.", "One fifteen.", 0, [], accepted=["1.15", "1:15", "one fifteen"]),
                lq(p1_lines, "c18t4-lq10", 10, "Other information: ________ is available onsite", "parking", "Part 1 — Note Completion", "Julie hỏi có chỗ đỗ xe cho nhân viên tại trung tâm không và Greg xác nhận có → **parking**.", "is there parking available for staff", 0, [("onsite", "at the centre", "Có bãi đỗ xe tại chỗ")], accepted=["parking"]),
            ],
        },
        # ---- Part 2 Q11-Q14 MCQ ----
        {
            "id": "c18t4-lg2",
            "passageOrPartIndex": 1,
            "title": "Questions 11–14: Museum of Farming Life (MCQ)",
            "questionRange": "11–14",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B or C.",
            "questions": [
                lq(
                    p2_lines,
                    "c18t4-lq11",
                    11,
                    "The museum building was originally",
                    "B",
                    "Part 2 — Chronology & Distractors",
                    "Tòa nhà ban đầu xây năm 1880 làm nhà riêng của thương nhân địa phương Alfred Palmer (chủ xưởng bánh quy — bẫy A; năm 1911 mới thành ký túc xá — bẫy C) → **B**.",
                    "constructed in 1880 as the home of a local businessman",
                    1,
                    [("a private home", "the home of a local businessman", "Nhà riêng")],
                    options=[
                        {"key": "A", "label": "a factory."},
                        {"key": "B", "label": "a private home."},
                        {"key": "C", "label": "a hall of residence."},
                    ],
                ),
                lq(
                    p2_lines,
                    "c18t4-lq12",
                    12,
                    "The university uses part of the museum building as",
                    "A",
                    "Part 2 — Listening for Detail",
                    "Hướng dẫn viên nói sinh viên đi vào tòa nhà để học các tiết học (going into the building for lessons) → phòng giảng dạy (**A**).",
                    "going into the building for lessons",
                    1,
                    [("teaching rooms", "going into the building for lessons", "Phòng học/giảng dạy")],
                    options=[
                        {"key": "A", "label": "teaching rooms."},
                        {"key": "B", "label": "a research library."},
                        {"key": "C", "label": "administration offices."},
                    ],
                ),
                lq(
                    p2_lines,
                    "c18t4-lq13",
                    13,
                    "What does the guide say about the entrance fee?",
                    "A",
                    "Part 2 — Paraphrase",
                    "Vé vào cửa miễn phí hoàn toàn, nhưng có thùng quyên góp để khách tự chọn đóng góp bao nhiêu tùy ý → **A**.",
                    "donation box just over there so feel free to give whatever amount",
                    1,
                    [("Visitors decide whether or not they wish to pay", "entry... free... feel free to give whatever amount", "Khách tự quyết định có quyên góp hay không")],
                    options=[
                        {"key": "A", "label": "Visitors decide whether or not they wish to pay."},
                        {"key": "B", "label": "Only children and students receive a discount."},
                        {"key": "C", "label": "The museum charges extra for special exhibitions."},
                    ],
                ),
                lq(
                    p2_lines,
                    "c18t4-lq14",
                    14,
                    "What are visitors advised to leave in the cloakroom?",
                    "C",
                    "Part 2 — Distractor Filtering",
                    "Khách nên giữ máy ảnh (bẫy A) và mặc áo khoác vì ngoài vườn lạnh (bẫy B), chỉ nên gửi ba lô nặng (heavy rucksacks = bags) → **C**.",
                    "not carrying around heavy rucksacks",
                    1,
                    [("bags", "heavy rucksacks", "Túi xách / ba lô nặng")],
                    options=[
                        {"key": "A", "label": "cameras"},
                        {"key": "B", "label": "coats"},
                        {"key": "C", "label": "bags"},
                    ],
                ),
            ],
        },
        # ---- Part 2 Q15-Q20 Matching Areas ----
        {
            "id": "c18t4-lg3",
            "passageOrPartIndex": 1,
            "title": "Questions 15–20: Areas of the Museum (Matching)",
            "questionRange": "15–20",
            "type": "matching-info",
            "instruction": "What information does the speaker give about each of the following areas of the museum? Choose SIX answers from the box and write the correct letter, A–H.",
            "sharedOptions": [
                {"key": "A", "label": "Parents must supervise their children."},
                {"key": "B", "label": "There are new things to see."},
                {"key": "C", "label": "It is closed today."},
                {"key": "D", "label": "This is only for school groups."},
                {"key": "E", "label": "There is a quiz for visitors."},
                {"key": "F", "label": "It features something created by students."},
                {"key": "G", "label": "An expert is here today."},
                {"key": "H", "label": "There is a one-way system."},
            ],
            "questions": [
                lq(p2_lines, "c18t4-lq15", 15, "Four Seasons", "F", "Part 2 — Matching", "Phim hoạt hình 4 phút ở Four Seasons được thiết kế bởi nhóm sinh viên khóa học làm phim → **F**.", "by a group of young people on a film studies course", 1, [("created by students", "designed... by a group of young people on a film studies course", "Do sinh viên thực hiện")]),
                lq(p2_lines, "c18t4-lq16", 16, "Farmhouse Kitchen", "G", "Part 2 — Matching", "Sáng nay có chuyên gia làm phô mai (specialist cheesemaker) trình diễn quy trình sản xuất → **G**.", "specialist cheesemaker will be giving demonstrations", 1, [("An expert is here today", "this morning, a specialist cheesemaker", "Hôm nay có chuyên gia trình diễn")]),
                lq(p2_lines, "c18t4-lq17", 17, "A Year on the Farm", "E", "Part 2 — Matching", "Tại đây khách có thể tham gia bài kiểm tra trí nhớ trả lời câu hỏi về những gì đã thấy → **E**.", "take our memory test in which you answer questions", 1, [("quiz for visitors", "memory test in which you answer questions", "Trò đố vui kiểm tra trí nhớ")]),
                lq(p2_lines, "c18t4-lq18", 18, "Wagon Walk", "A", "Part 2 — Matching", "Xe ngựa cũ và dễ hỏng nên phụ huynh cần giữ trẻ gần bên và không cho trèo lên → **A**.", "keep your children close to you and ensure they don’t climb", 1, [("Parents must supervise their children", "keep your children close to you", "Phụ huynh phải trông chừng trẻ")]),
                lq(p2_lines, "c18t4-lq19", 19, "Bees are Magic", "C", "Part 2 — Matching", "Khu vực này đang được cải tạo nên hiện tại không thể tham quan (can’t visit that at the moment) → **C**.", "we’re redeveloping this area so you can’t visit", 1, [("closed today", "can’t visit that at the moment", "Hiện đang đóng cửa")]),
                lq(p2_lines, "c18t4-lq20", 20, "The Pond", "B", "Part 2 — Matching", "Có vịt con mới nở vài ngày tuổi và ếch nhỏ — những điều mới mẻ để xem → **B**.", "baby ducks that are only a few days old", 1, [("new things to see", "baby ducks that are only a few days old", "Những con vật mới nở để xem")]),
            ],
        },
        # ---- Part 3 Q21-Q22 Choose TWO (B, D) ----
        {
            "id": "c18t4-lg4",
            "passageOrPartIndex": 2,
            "title": "Questions 21 and 22: Choose TWO letters (Educational Skills)",
            "questionRange": "21–22",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO educational skills were shown in the video of children doing origami?",
            "questions": [
                lq(
                    p3_lines,
                    "c18t4-lq21",
                    21,
                    "Which TWO educational skills were shown in the video of children doing origami? (Choose TWO: Q21 & Q22)",
                    ["B", "D"],
                    "Part 3 — Choose TWO",
                    "Lia nêu hai điều thấy rõ trong video: trẻ lắng nghe chăm chú để làm đúng thứ tự các bước (**B**: following instructions) và tất cả đều vui chơi trong khi học điều mới (**D**: learning through play) → **B & D**.",
                    "listening hard to make sure they did all the steps in the right order",
                    2,
                    [("following instructions", "listening hard to make sure they did all the steps in the right order", "Làm theo hướng dẫn"), ("learning through play", "having fun while being taught something new", "Học qua vui chơi")],
                    options=[
                        {"key": "A", "label": "solving problems"},
                        {"key": "B", "label": "following instructions"},
                        {"key": "C", "label": "working cooperatively"},
                        {"key": "D", "label": "learning through play"},
                        {"key": "E", "label": "developing hand-eye coordination"},
                    ],
                    max_select=2,
                ),
            ],
        },
        {
            "id": "c18t4-lg4b",
            "passageOrPartIndex": 2,
            "title": "Question 22: Second Educational Skill (Pair Confirmation)",
            "questionRange": "22",
            "type": "mcq-single",
            "instruction": "Confirm the second correct letter for Questions 21–22 (in either order: B and D; select D here).",
            "questions": [
                lq(
                    p3_lines,
                    "c18t4-lq22",
                    22,
                    "Second educational skill shown in the origami video (pair with Q21: B & D):",
                    "D",
                    "Part 3 — Choose TWO (Q22)",
                    "Đáp án cặp Q21–22 là **B** (làm theo từng bước hướng dẫn) và **D** (học thông qua vui chơi: 'having fun while being taught something new').",
                    "having fun while being taught something new",
                    2,
                    [("learning through play", "having fun while being taught something new", "Học qua chơi")],
                    options=[
                        {"key": "A", "label": "solving problems"},
                        {"key": "B", "label": "following instructions"},
                        {"key": "C", "label": "working cooperatively"},
                        {"key": "D", "label": "learning through play"},
                        {"key": "E", "label": "developing hand-eye coordination"},
                    ],
                ),
            ],
        },
        # ---- Part 3 Q23-Q27 Matching Children ----
        {
            "id": "c18t4-lg5",
            "passageOrPartIndex": 2,
            "title": "Questions 23–27: Comments on Individual Children (Matching)",
            "questionRange": "23–27",
            "type": "matching-info",
            "instruction": "Which comment do the students make about each of the following children in the video? Choose FIVE answers from the box and write the correct letter, A–G.",
            "sharedOptions": [
                {"key": "A", "label": "demonstrated independence"},
                {"key": "B", "label": "asked for teacher support"},
                {"key": "C", "label": "developed a competitive attitude"},
                {"key": "D", "label": "seemed to find the activity calming"},
                {"key": "E", "label": "seemed pleased with the results"},
                {"key": "F", "label": "seemed confused"},
                {"key": "G", "label": "seemed to find the activity easy"},
            ],
            "questions": [
                lq(p3_lines, "c18t4-lq23", 23, "Sid", "D", "Part 3 — Matching", "Trước đó Sid khá nghịch nhưng gấp giấy giúp cậu bé bình tĩnh lại và tập trung (settle down) → **D**.", "it helped him to settle down and start concentrating", 2, [("find the activity calming", "helped him to settle down", "Giúp bé bình tĩnh/tập trung")]),
                lq(p3_lines, "c18t4-lq24", 24, "Jack", "A", "Part 3 — Matching", "Jack tự thử nhiều cách khác nhau thay vì nhờ cô giáo giúp → thể hiện tính tự lập → **A**.", "trying out different things rather than asking the teacher for help", 2, [("demonstrated independence", "want to work things out for himself", "Thể hiện sự tự lập")]),
                lq(p3_lines, "c18t4-lq25", 25, "Naomi", "C", "Part 3 — Matching", "Naomi quyết định muốn con chuột của mình là đẹp nhất và điều đó thúc đẩy bé cố gắng hơn → thái độ cạnh tranh → **C**.", "she decided she wanted her mouse to be the best", 2, [("competitive attitude", "wanted her mouse to be the best", "Tinh thần muốn làm tốt nhất / cạnh tranh")]),
                lq(p3_lines, "c18t4-lq26", 26, "Anya", "G", "Part 3 — Matching", "Anya tạo ra con chim hoàn hảo mà gần như không tốn chút công sức nào (with very little effort) → thấy rất dễ → **G**.", "produced the perfect bird with very little effort", 2, [("find the activity easy", "with very little effort", "Làm rất dễ dàng")]),
                lq(p3_lines, "c18t4-lq27", 27, "Zara", "F", "Part 3 — Matching", "Zara có vẻ không hiểu chuyện gì đang diễn ra và không chắc mình phải làm gì → bối rối → **F**.", "She seemed unsure about what she was supposed to do", 2, [("seemed confused", "didn’t really get what was going on... unsure", "Có vẻ bối rối")]),
            ],
        },
        # ---- Part 3 Q28-Q30 MCQ ----
        {
            "id": "c18t4-lg6",
            "passageOrPartIndex": 2,
            "title": "Questions 28–30: Teaching with Origami (MCQ)",
            "questionRange": "28–30",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B or C.",
            "questions": [
                lq(
                    p3_lines,
                    "c18t4-lq28",
                    28,
                    "Before starting an origami activity in class, the students think it is important for the teacher to",
                    "A",
                    "Part 3 — Agreement",
                    "Seb khen ý tưởng chuẩn bị sẵn các mẫu vật thể hiện từng bước gấp chim để trẻ cầm xem, và Lia đồng tình → **A**.",
                    "prepare examples, showing each of the steps involved",
                    2,
                    [("make models that demonstrate the different stages", "prepare examples, showing each of the steps", "Làm sẵn mô hình mẫu từng bước")],
                    options=[
                        {"key": "A", "label": "make models that demonstrate the different stages."},
                        {"key": "B", "label": "check children understand the terminology involved."},
                        {"key": "C", "label": "tell children not to worry if they find the activity difficult."},
                    ],
                ),
                lq(
                    p3_lines,
                    "c18t4-lq29",
                    29,
                    "The students agree that some teachers might be unwilling to use origami in class because",
                    "B",
                    "Part 3 — Consensus",
                    "Seb đoán vì nhiều giáo viên vụng về như mình (clumsy), Lia tán thành: đòi hỏi quá nhiều công sức nếu bạn không khéo tay → thiếu kỹ năng cần thiết → **B**.",
                    "so many teachers are clumsy like me",
                    2,
                    [("may not have the necessary skills", "clumsy... not good with your hands", "Không khéo tay / thiếu kỹ năng")],
                    options=[
                        {"key": "A", "label": "they may not think that crafts are important."},
                        {"key": "B", "label": "they may not have the necessary skills."},
                        {"key": "C", "label": "they may worry that it will take up too much time."},
                    ],
                ),
                lq(
                    p3_lines,
                    "c18t4-lq30",
                    30,
                    "Why do the students decide to use origami in their maths teaching practice?",
                    "C",
                    "Part 3 — Decision",
                    "Seb đề xuất dùng origami để giới thiệu bài phân số sắp học ('presenting fractions, which is coming up soon'), và Lia khen là ý hay → giới thiệu khái niệm mới → **C**.",
                    "work really well for presenting fractions, which is coming up soon",
                    2,
                    [("introduce a new concept", "presenting fractions, which is coming up soon", "Giới thiệu khái niệm mới (phân số)")],
                    options=[
                        {"key": "A", "label": "to correct a particular misunderstanding"},
                        {"key": "B", "label": "to set a challenge"},
                        {"key": "C", "label": "to introduce a new concept"},
                    ],
                ),
            ],
        },
        # ---- Part 4 Q31-Q40 Victor Hugo Lecture Notes ----
        {
            "id": "c18t4-lg7",
            "passageOrPartIndex": 3,
            "title": "Questions 31–40: Victor Hugo (Lecture Notes)",
            "questionRange": "31–40",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Write ONE WORD ONLY for each answer.",
            "questions": [
                lq(p4_lines, "c18t4-lq31", 31, "His novel, Les Misérables: We know more about its overall ________ than about its author.", "plot", "Part 4 — Lecture Notes", "Diễn giả nói chúng ta nắm khá rõ cốt truyện chung (general idea of the plot), nhưng biết ít hơn nhiều về tác giả → **plot**.", "general idea of the plot", 3, [("overall", "pretty general idea", "Cốt truyện tổng thể")], accepted=["plot"]),
                lq(p4_lines, "c18t4-lq32", 32, "His early career: He spoke publicly about social issues, such as ________ and education.", "poverty", "Part 4 — Lecture Notes", "Ông có nhiều bài diễn thuyết về các vấn đề như mức độ nghèo đói (level of poverty) và giáo dục → **poverty**.", "issues like the level of poverty", 3, [("spoke publicly", "gave many speeches", "Phát biểu công khai")], accepted=["poverty"]),
                lq(p4_lines, "c18t4-lq33", 33, "His exile from France: Victor Hugo had to live elsewhere in ________.", "Europe", "Part 4 — Lecture Notes", "Victor Hugo buộc phải sống ở các nơi khác thuộc châu Âu (other parts of Europe) → **Europe**.", "reside in other parts of Europe", 3, [("live elsewhere", "reside in other parts", "Sống ở nơi khác tại châu Âu")], accepted=["Europe", "europe"]),
                lq(p4_lines, "c18t4-lq34", 34, "He used his income from the sale of some ________ he had written to buy a house on Guernsey.", "poetry", "Part 4 — Lecture Notes", "Ông mua căn nhà bằng tiền kiếm được từ việc xuất bản một tập thơ (collection of his poetry) → **poetry**.", "publication of a collection of his poetry", 3, [("income from the sale", "money he’d made... from the publication", "Thu nhập từ xuất bản thơ")], accepted=["poetry"]),
                lq(p4_lines, "c18t4-lq35", 35, "His house on Guernsey: The ground floor contains portraits, ________ and tapestries that he valued.", "drawings", "Part 4 — Lecture Notes", "Tầng trệt treo chân dung gia đình cùng những bức vẽ (drawings) ông thực hiện trong các chuyến đi và thảm thêu → **drawings**.", "along with drawings that he did", 3, [], accepted=["drawings"]),
                lq(p4_lines, "c18t4-lq36", 36, "He bought cheap ________ made of wood and turned this into beautiful wall carvings.", "furniture", "Part 4 — Lecture Notes", "Ông tự tạo vách gỗ chạm khắc bằng đồ nội thất bằng gỗ (wooden furniture) giá rẻ mua ở chợ → **furniture**.", "wooden furniture that he bought in the market", 3, [("cheap", "relatively inexpensive", "Đồ nội thất gỗ rẻ tiền")], accepted=["furniture"]),
                lq(p4_lines, "c18t4-lq37", 37, "The first floor consists of furnished areas with wallpaper and ________ that have a Chinese design.", "lamps", "Part 4 — Lecture Notes", "Ảnh hưởng phong cách Trung Hoa thể hiện rõ ở hoa văn giấy dán tường và đèn (lamps) → **lamps**.", "wallpaper pattern and the lamps", 3, [("Chinese design", "strong Chinese influence", "Thiết kế phong cách Trung Hoa")], accepted=["lamps"]),
                lq(p4_lines, "c18t4-lq38", 38, "He wrote in a room at the top of the house that had a view of the ________.", "harbour", "Part 4 — Lecture Notes", "Trên cùng có căn phòng tên Lookout nhìn ra bến cảng (looks out over the harbour) → **harbour** (hoặc **harbor**).", "looks out over the harbour", 3, [("had a view of", "looks out over", "Có tầm nhìn ra bến cảng")], accepted=["harbour", "harbor"]),
                lq(p4_lines, "c18t4-lq39", 39, "He entertained other writers as well as poor ________ in his house.", "children", "Part 4 — Lecture Notes", "Ngoài các nhà văn nổi tiếng, mỗi tuần ông còn mời một nhóm đông trẻ em nghèo địa phương (local children from the deprived areas) ăn tối → **children**.", "local children from the deprived areas", 3, [("poor", "from the deprived areas", "Trẻ em nghèo")], accepted=["children"]),
                lq(p4_lines, "c18t4-lq40", 40, "Victor Hugo’s ________ gave ownership of the house to the city of Paris in 1927.", "relatives", "Part 4 — Lecture Notes", "Năm 1927, họ hàng của ông (his relatives) sở hữu ngôi nhà và quyết định hiến tặng cho thành phố Paris → **relatives**.", "owned by his relatives, and they decided to donate it", 3, [("gave ownership", "decided to donate it", "Hiến tặng quyền sở hữu")], accepted=["relatives"]),
            ],
        },
    ]

    return {
        "timeMinutes": 30,
        "parts": [
            {
                "id": "c18t4-lp1",
                "partNumber": 1,
                "title": "Part 1: Job details from employment agency",
                "context": "A telephone conversation between an employment agency consultant (Greg) and a job seeker (Julie) about a receptionist role.",
                "transcript": p1_lines,
            },
            {
                "id": "c18t4-lp2",
                "partNumber": 2,
                "title": "Part 2: Museum of Farming Life",
                "context": "A museum guide giving background information and describing the different areas of the Museum of Farming Life.",
                "transcript": p2_lines,
            },
            {
                "id": "c18t4-lp3",
                "partNumber": 3,
                "title": "Part 3: Origami as an educational tool",
                "context": "Two education students (Seb and Lia) discussing a video of children doing origami in class.",
                "transcript": p3_lines,
            },
            {
                "id": "c18t4-lp4",
                "partNumber": 4,
                "title": "Part 4: Victor Hugo",
                "context": "A lecture on the life, exile and Guernsey home of French author Victor Hugo.",
                "transcript": p4_lines,
            },
        ],
        "questionGroups": question_groups,
    }


def main() -> None:
    reading = build_reading()
    listening = build_listening()

    r_count = sum(len(g["questions"]) for g in reading["questionGroups"])
    l_count = sum(len(g["questions"]) for g in listening["questionGroups"])
    assert r_count == 40, f"Expected 40 Reading Qs, got {r_count}"
    assert l_count == 40, f"Expected 40 Listening Qs, got {l_count}"

    payload = {
        "id": "cambridge-18-test-4",
        "title": "Cambridge IELTS 18 — Test 4",
        "source": "Cambridge 18",
        "year": 2023,
        "testNumber": 4,
        "module": "Academic",
        "difficulty": "Standard (Band 6.5–8.0)",
        "reading": reading,
        "listening": listening,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH.relative_to(ROOT)}: Reading={r_count} Qs, Listening={l_count} Qs")


if __name__ == "__main__":
    main()
