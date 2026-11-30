#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/build_cambridge_18_test_2.py
====================================
Generates public/data/ielts/tests/cambridge-18-test-2.json from the verbatim
Vision-extracted pages of Cambridge IELTS 18 Academic (2023) — Test 2:
  - Reading: 3 Passages (Stonehenge, Living with artificial intelligence,
    An ideal city) = 40 Questions (Q1–Q40)
  - Listening: 4 Parts (Working at Milo's Restaurants, Nunston Housing
    Development & Map, Laki Eruption of 1783, History of Pockets) = 40 Questions
    (Q1–Q40) with verbatim Audioscripts (pp. 104–108) and official Answer Keys (pp. 121–122).
"""

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

OUT_PATH = Path("public/data/ielts/tests/cambridge-18-test-2.json")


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
    # ---------------- PASSAGE 1: Stonehenge (pp. 39–42) ----------------
    p1_paras = _make_paragraphs("c18t2-r-p1", [
        ("A",
         "For centuries, historians and archaeologists have puzzled over the many mysteries of Stonehenge, a prehistoric monument that took an estimated 1,500 years to erect. "
         "Located on Salisbury Plain in southern England, it is comprised of roughly 100 massive upright stones placed in a circular layout."),
        ("B",
         "Archaeologists believe England's most iconic prehistoric ruin was built in several stages, with the earliest constructed 5,000 or more years ago. "
         "First, Neolithic Britons used primitive tools, which may have been fashioned out of deer antlers, to dig a massive circular ditch and bank, or henge. "
         "Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."),
        ("C",
         "Several hundred years later, it is thought, Stonehenge's builders hoisted an estimated 80 bluestones, 43 of which remain today, into standing positions and placed them in either a horseshoe or circular formation. "
         "These stones have been traced all the way to the Preseli Hills in Wales, some 300 kilometres from Stonehenge. "
         "How, then, did prehistoric builders without sophisticated tools or engineering haul these boulders, which weigh up to four tons, over such a great distance?"),
        ("D",
         "According to one long-standing theory among archaeologists, Stonehenge's builders fashioned sledges and rollers out of tree trunks to lug the bluestones from the Preseli Hills. "
         "They then transferred the boulders onto rafts and floated them first along the Welsh coast and then up the River Avon toward Salisbury Plain; alternatively, they may have towed each stone with a fleet of vessels. "
         "More recent archaeological hypotheses have them transporting the bluestones with supersized wicker baskets on a combination of ball bearings and long grooved planks, hauled by oxen."),
        ("E",
         "As early as the 1970s, geologists have been adding their voices to the debate over how Stonehenge came into being. "
         "Challenging the classic image of industrious builders pushing, carting, rolling or hauling giant stones from faraway Wales, some scientists have suggested that it was glaciers, not humans, that carried the bluestones to Salisbury Plain. "
         "Most archaeologists have remained sceptical about this theory, however, wondering how the forces of nature could possibly have delivered the exact number of stones needed to complete the circle."),
        ("F",
         "The third phase of construction took place around 2000 BCE. "
         "At this point, sandstone slabs – known as 'sarsens' – were arranged into an outer crescent or ring; some were assembled into the iconic three-pieced structures called trilithons that stand tall in the centre of Stonehenge. "
         "Some 50 of these stones are now visible on the site, which may once have contained many more. "
         "Radiocarbon dating has revealed that work continued at Stonehenge until roughly 1600 BCE, with the bluestones in particular being repositioned multiple times."),
        ("G",
         "But who were the builders of Stonehenge? In the 17th century, archaeologist John Aubrey made the claim that Stonehenge was the work of druids, who had important religious, judicial and political roles in Celtic society. "
         "This theory was widely popularized by the antiquarian William Stukeley, who had unearthed primitive graves at the site. "
         "Even today, people who identify as modern druids continue to gather at Stonehenge for the summer solstice. "
         "However, in the mid-20th century, radiocarbon dating demonstrated that Stonehenge stood more than 1,000 years before the Celts inhabited the region."),
        ("H",
         "Many modern historians and archaeologists now agree that several distinct tribes of people contributed to Stonehenge, each undertaking a different phase of its construction. "
         "Bones, tools and other artefacts found on the site seem to support this hypothesis. "
         "The first stage was achieved by Neolithic agrarians who were likely to have been indigenous to the British Isles. "
         "Later, it is believed, groups with advanced tools and a more communal way of life left their mark on the site. "
         "Some believe that they were immigrants from the European continent, while others maintain that they were probably native Britons, descended from the original builders."),
        ("I",
         "If the facts surrounding the architects and construction of Stonehenge remain shadowy at best, the purpose of the striking monument is even more of a mystery. "
         "While there is consensus among the majority of modern scholars that Stonehenge once served the function of burial ground, they have yet to determine what other purposes it had."),
        ("J",
         "In the 1960s, the astronomer Gerald Hawkins suggested that the cluster of megalithic stones operated as a form of calendar, with different points corresponding to astrological phenomena such as solstices, equinoxes and eclipses occurring at different times of the year. "
         "While his theory has received a considerable amount of attention over the decades, critics maintain that Stonehenge's builders probably lacked the knowledge necessary to predict such events or that England's dense cloud cover would have obscured their view of the skies."),
        ("K",
         "More recently, signs of illness and injury in the human remains unearthed at Stonehenge led a group of British archaeologists to speculate that it was considered a place of healing, perhaps because bluestones were thought to have curative powers."),
    ])

    # ---------------- PASSAGE 2: Living with artificial intelligence (pp. 43–47) ----------------
    p2_paras = _make_paragraphs("c18t2-r-p2", [
        ("A",
         "This has been the decade of AI, with one astonishing feat after another. "
         "A chess-playing AI that can defeat not only all human chess players, but also all previous human-programmed chess machines, after learning the game in just four hours? That's yesterday's news, what's next? "
         "True, these prodigious accomplishments are all in so-called narrow AI, where machines perform highly specialised tasks. "
         "But many experts believe this restriction is very temporary. "
         "By mid-century, we may have artificial general intelligence (AGI) – machines that can achieve human-level performance on the full range of tasks that we ourselves can tackle."),
        ("B",
         "If so, there's little reason to think it will stop there. "
         "Machines will be free of many of the physical constraints on human intelligence. "
         "Our brains run at slow biochemical processing speeds on the power of a light bulb, and their size is restricted by the dimensions of the human birth canal. "
         "It is remarkable what they accomplish, given these handicaps. "
         "But they may be as far from the physical limits of thought as our eyes are from the incredibly powerful Webb Space Telescope."),
        ("C",
         "Once machines are better than us at designing even smarter machines, progress towards these limits could accelerate. "
         "What would this mean for us? Could we ensure a safe and worthwhile coexistence with such machines? "
         "On the plus side, AI is already useful and profitable for many things, and super AI might be expected to be super useful, and super profitable. "
         "But the more powerful AI becomes, the more important it will be to specify its goals with great care. "
         "Folklore is full of tales of people who ask for the wrong thing, with disastrous consequences – King Midas, for example, might have wished that everything he touched turned to gold, but didn't really intend this to apply to his breakfast."),
        ("D",
         "So we need to create powerful AI machines that are 'human-friendly' – that have goals reliably aligned with our own values. "
         "One thing that makes this task difficult is that we are far from reliably human-friendly ourselves. "
         "We do many terrible things to each other and to many other creatures with whom we share the planet. "
         "If superintelligent machines don't do a lot better than us, we'll be in deep trouble. "
         "We'll have powerful new intelligence amplifying the dark sides of our own fallible natures."),
        ("E",
         "For safety's sake, then, we want the machines to be ethically as well as cognitively superhuman. "
         "We want them to aim for the moral high ground, not for the troughs in which many of us spend some of our time. "
         "Luckily they'll be smart enough for the job. "
         "If there are routes to the moral high ground, they'll be better than us at finding them, and steering us in the right direction."),
        ("F",
         "However, there are two big problems with this utopian vision. "
         "One is how we get the machines started on the journey, the other is what it would mean to reach this destination. "
         "The 'getting started' problem is that we need to tell the machines what they're looking for with sufficient clarity that we can be confident they will find it – whatever 'it' actually turns out to be. "
         "This won't be easy, given that we are tribal creatures and conflicted about the ideals ourselves. "
         "We often ignore the suffering of strangers, and even contribute to it, at least indirectly. "
         "How then, do we point machines in the direction of something better?"),
        ("G",
         "As for the 'destination' problem, we might, by putting ourselves in the hands of these moral guides and gatekeepers, be sacrificing our own autonomy – an important part of what makes us human. "
         "Machines who are better than us at sticking to the moral high ground may be expected to discourage some of the lapses we presently take for granted. "
         "We might lose our freedom to discriminate in favour of our own communities, for example."),
        ("H",
         "Loss of freedom to behave badly isn't always a bad thing, of course: denying ourselves the freedom to put children to work in factories, or to smoke in restaurants are signs of progress. "
         "But are we ready for ethical silicon police limiting our options? "
         "They might be so good at doing it that we won't notice them; but few of us are likely to welcome such a future."),
        ("I",
         "These issues might seem far-fetched, but they are to some extent already here. "
         "AI already has some input into how resources are used in our National Health Service (NHS) here in the UK, for example. "
         "If it was given a greater role, it might do so much more efficiently than humans can manage, and act in the interests of taxpayers and those who use the health system. "
         "However, we'd be depriving some humans (e.g. senior doctors) of the control they presently enjoy. "
         "Since we'd want to ensure that people are treated equally and that policies are fair, the goals of AI would need to be specified correctly."),
        ("J",
         "We have a new powerful technology to deal with – itself, literally, a new way of thinking. "
         "For our own safety, we need to point these new thinkers in the right direction, and get them to act well for us. "
         "It is not yet clear whether this is possible, but if it is, it will require a cooperative spirit, and a willingness to set aside self-interest."),
        ("K",
         "Both general intelligence and moral reasoning are often thought to be uniquely human capacities. "
         "But safety seems to require that we think of them as a package: if we are to give general intelligence to machines, we'll need to give them moral authority, too. "
         "And where exactly would that leave human beings? All the more reason to think about the destination now, and to be careful about what we wish for."),
    ])

    # ---------------- PASSAGE 3: An ideal city (pp. 48–51) ----------------
    p3_paras = _make_paragraphs("c18t2-r-p3", [
        ("A",
         "The word 'genius' is universally associated with the name of Leonardo da Vinci. "
         "A true Renaissance man, he embodied scientific spirit, artistic talent and humanist sensibilities. "
         "Five hundred years have passed since Leonardo died in his home at Château du Clos Lucé, outside Tours, France. "
         "Yet far from fading into insignificance, his thinking has carried down the centuries and still surprises today."),
        ("B",
         "The Renaissance marked the transition from the 15th century to modernity and took place after the spread of the plague in the 14th century, which caused a global crisis resulting in some 200 million deaths across Europe and Asia. "
         "Today, the world is on the cusp of a climate crisis, which is predicted to cause widespread displacement, extinctions and death, if left unaddressed. "
         "Then, as now, radical solutions were called for to revolutionise the way people lived and safeguard humanity against catastrophe."),
        ("C",
         "Around 1486 – after a pestilence that killed half the population in Milan, Italy – Leonardo turned his thoughts to urban planning problems. "
         "Following a typical Renaissance trend, he began to work on an 'ideal city' project, which – due to its excessive costs – would remain unfulfilled. "
         "Yet given that unsustainable urban models are a key cause of global climate change today, it's only natural to wonder how Leonardo might have changed the shape of modern cities."),
        ("D",
         "Although the Renaissance is renowned as an era of incredible progress in art and architecture, it is rarely noted that the 15th century also marked the birth of urbanism as a true academic discipline. "
         "The rigour and method behind the conscious conception of a city had been largely missing in Western thought until the moment when prominent Renaissance men pushed forward large-scale urban projects in Italy, such as the reconfiguration of the town of Pienza and the expansion of the city of Ferrara. "
         "These works surely inspired Leonardo's decision to rethink the design of medieval cities; with their winding and overcrowded streets and with houses piled against one another."),
        ("E",
         "It is not easy to identify a coordinated vision of Leonardo's ideal city because of his disordered way of working with notes and sketches. "
         "But from the largest collection of Leonardo's papers ever assembled, a series of innovative thoughts can be reconstructed regarding the foundation of a new city along the Ticino River, which runs from Switzerland into Italy and is 248 kilometres long. "
         "He designed the city for the easy transport of goods and clean urban spaces, and he wanted a comfortable and spacious city, with well-ordered streets and architecture. "
         "He recommended 'high, strong walls', with 'towers and battlements of all necessary and pleasant beauty'."),
        ("F",
         "His plans for a modern and 'rational' city were consistent with Renaissance ideals. "
         "But, in keeping with his personality, Leonardo included several innovations in his urban design. "
         "Leonardo wanted the city to be built on several levels, linked with vertical outdoor staircases. "
         "This design can be seen in some of today's high-rise buildings but was unconventional at the time. "
         "Indeed, this idea of taking full advantage of the interior spaces wasn't implemented until the 1920s and 1930s, with the birth of the Modernist movement."),
        ("G",
         "While in the upper layers of the city, people could walk undisturbed between elegant palaces and streets, the lower layer was the place for services, trade, transport and industry. "
         "But the true originality of Leonardo's vision was its fusion of architecture and engineering. "
         "Leonardo designed extensive hydraulic plants to create artificial canals throughout the city. "
         "The canals, regulated by clocks and basins, were supposed to make it easier for boats to navigate inland. "
         "Leonardo also thought that the width of the streets ought to match the average height of the adjacent houses: a rule still followed in many contemporary cities across Italy, to allow access to sun and reduce the risk of damage from earthquakes."),
        ("H",
         "Although some of these features existed in Roman cities, before Leonardo's drawings there had never been a multi-level, compact modern city which was thoroughly technically conceived. "
         "Indeed, it wasn't until the 19th century that some of his ideas were applied. "
         "For example, the subdivision of the city by function – with services and infrastructures located in the lower levels and wide and well-ventilated boulevards and walkways above for residents – is an idea that can be found in Georges-Eugène Haussmann's renovation of Paris under Emperor Napoleon III between 1853 and 1870."),
        ("I",
         "Today, Leonardo's ideas are not simply valid, they actually suggest a way forward for urban planning. "
         "Many scholars think that the compact city, built upwards instead of outwards, integrated with nature (especially water systems), with efficient transport infrastructure, could help modern cities become more efficient and sustainable. "
         "This is yet another reason why Leonardo was aligned so closely with modern urban planning and centuries ahead of his time."),
    ])

    def rq(p_paras, qid, num, prompt, ans, rule, reason_vi, needle, idx, paraphrases, distractor="", opts=None, acc=None):
        ev_id, ev_q = _find_sent_id(p_paras, needle)
        return _q(qid, num, prompt, ans, rule, reason_vi, ev_id, ev_q, idx, paraphrases, distractor, opts, acc)

    groups = [
        # P1 Q1-Q8 Note Completion
        {
            "id": "c18t2-rg1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–8: Note Completion (Stonehenge)",
            "questionRange": "1–8",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Choose NO MORE THAN TWO WORDS from the passage for each answer.",
            "wordLimit": "NO MORE THAN TWO WORDS",
            "questions": [
                rq(p1_paras, "c18t2-rq1", 1, "[Stage 1] the ditch and henge were dug, possibly using tools made from ______", "deer antlers",
                   "Note Completion", "Đoạn B nêu người Anh thời Đồ đá mới dùng công cụ thô sơ có thể chế từ gạc hươu (`deer antlers`).",
                   "fashioned out of deer antlers", 0, [("made from ______", "fashioned out of deer antlers", "Chế từ gạc hươu")], acc=["deer antlers", "antlers"]),
                rq(p1_paras, "c18t2-rq2", 2, "[Stage 1] ______ may have been arranged in deep pits inside the circle", "timber posts",
                   "Note Completion", "Đoạn B ghi các hố sâu bên trong vòng tròn có thể từng chứa một vòng cột gỗ (`timber posts`).",
                   "ring of timber posts", 0, [("in deep pits inside the circle", "Deep pits... located within the circle... timber posts", "Cột gỗ đặt trong hố sâu")], acc=["timber posts", "posts"]),
                rq(p1_paras, "c18t2-rq3", 3, "[Stage 2 — archaeological] builders used ______ to make sledges and rollers", "tree trunks",
                   "Note Completion", "Đoạn D ghi thợ xây chế xe trượt và con lăn từ thân cây (`tree trunks`).",
                   "sledges and rollers out of tree trunks", 0, [("used ______ to make sledges", "fashioned sledges and rollers out of tree trunks", "Làm từ thân cây")], acc=["tree trunks"]),
                rq(p1_paras, "c18t2-rq4", 4, "[Stage 2 — archaeological] ______ pulled them on giant baskets", "oxen",
                   "Note Completion", "Đoạn D nêu giả thuyết dùng giỏ đan cỡ lớn do bò đực (`oxen`) kéo.",
                   "hauled by oxen", 0, [("pulled them", "hauled by oxen", "Do bò kéo")], acc=["oxen"]),
                rq(p1_paras, "c18t2-rq5", 5, "[Stage 2 — geological] they were brought from Wales by ______", "glaciers",
                   "Note Completion", "Đoạn E nêu một số nhà địa chất cho rằng chính sông băng (`glaciers`), không phải con người, đã mang đá xanh tới đồng bằng Salisbury.",
                   "it was glaciers, not humans, that carried", 0, [("brought from Wales by ______", "glaciers... carried the bluestones", "Do sông băng mang tới")], acc=["glaciers"]),
                rq(p1_paras, "c18t2-rq6", 6, "[Builders] a theory arose in the 17th century that its builders were Celtic ______", "druids",
                   "Note Completion", "Đoạn G ghi thế kỷ 17 John Aubrey tuyên bố Stonehenge là công trình của các tu sĩ Celtic (`druids`).",
                   "work of druids", 0, [("Celtic ______", "work of druids... in Celtic society", "Tu sĩ druids")], acc=["druids"]),
                rq(p1_paras, "c18t2-rq7", 7, "[Purpose] many experts agree it has been used as a ______ site", "burial",
                   "Note Completion", "Đoạn I ghi đa số học giả hiện đại đồng thuận Stonehenge từng là khu chôn cất (`burial ground`).",
                   "function of burial ground", 0, [("______ site", "burial ground", "Khu chôn cất")], acc=["burial"]),
                rq(p1_paras, "c18t2-rq8", 8, "[Purpose] in the 1960s, it was suggested that it worked as a kind of ______", "calendar",
                   "Note Completion", "Đoạn J nêu thập niên 1960 nhà thiên văn Gerald Hawkins đề xuất Stonehenge hoạt động như một dạng lịch (`calendar`).",
                   "operated as a form of calendar", 0, [("worked as a kind of ______", "operated as a form of calendar", "Hoạt động như một loại lịch")], acc=["calendar"]),
            ],
        },
        # P1 Q9-Q13 TFNG
        {
            "id": "c18t2-rg2",
            "passageOrPartIndex": 0,
            "title": "Questions 9–13: True / False / Not Given",
            "questionRange": "9–13",
            "type": "tfng",
            "instruction": "Do the following statements agree with the information given in Reading Passage 1? Choose TRUE, FALSE or NOT GIVEN.",
            "questions": [
                rq(p1_paras, "c18t2-rq9", 9, "During the third phase of construction, sandstone slabs were placed in both the outer areas and the middle of the Stonehenge site.", "TRUE",
                   "TFNG (True)", "Đoạn F nêu phiến đá sa thạch xếp thành vòng ngoài (`outer crescent or ring`) và một số ghép thành cổng đá đứng giữa trung tâm (`centre of Stonehenge`).",
                   "arranged into an outer crescent or ring; some were assembled", 0, [("outer areas and the middle", "outer crescent or ring... centre of Stonehenge", "Cả vòng ngoài lẫn trung tâm")]),
                rq(p1_paras, "c18t2-rq10", 10, "There is scientific proof that the bluestones stood in the same spot until approximately 1600 BCE.", "FALSE",
                   "TFNG (False)", "Đoạn F nói ngược lại: định tuổi carbon phóng xạ cho thấy đá xanh đặc biệt đã bị di dời vị trí nhiều lần (`being repositioned multiple times`), không đứng yên một chỗ.",
                   "bluestones in particular being repositioned multiple times", 0, [("stood in the same spot", "being repositioned multiple times", "Bị thay đổi vị trí nhiều lần, trái với đứng nguyên một chỗ")]),
                rq(p1_paras, "c18t2-rq11", 11, "John Aubrey's claim about Stonehenge was supported by 20th-century findings.", "FALSE",
                   "TFNG (False)", "Đoạn G nói giữa thế kỷ 20, định tuổi carbon chứng minh Stonehenge tồn tại hơn 1.000 năm TRƯỚC khi người Celt sống ở vùng này — bác bỏ hoàn toàn tuyên bố của Aubrey.",
                   "stood more than 1,000 years before the Celts inhabited", 0, [("supported by 20th-century findings", "However, in the mid-20th century... more than 1,000 years before", "Bác bỏ chứ không ủng hộ")]),
                rq(p1_paras, "c18t2-rq12", 12, "Objects discovered at Stonehenge seem to indicate that it was constructed by a number of different groups of people.", "TRUE",
                   "TFNG (True)", "Đoạn H nêu xương, công cụ và hiện vật tìm thấy tại đây ủng hộ giả thuyết nhiều bộ tộc khác nhau cùng đóng góp vào các giai đoạn xây dựng.",
                   "Bones, tools and other artefacts found on the site seem to support this hypothesis", 0, [("Objects discovered", "Bones, tools and other artefacts found on the site", "Hiện vật khai quật được")]),
                rq(p1_paras, "c18t2-rq13", 13, "Criticism of Gerald Hawkins' theory about Stonehenge has come mainly from other astronomers.", "NOT GIVEN",
                   "TFNG (Not Given)", "Đoạn J chỉ nói chung là `'critics maintain...'` (những người chỉ trích), hoàn toàn không cho biết họ có chủ yếu là các nhà thiên văn học khác hay không.",
                   "critics maintain that Stonehenge's builders probably lacked", 0, [("mainly from other astronomers", "critics maintain", "Không rõ nghề nghiệp của những người chỉ trích")]),
            ],
        },
        # P2 Q14-Q19 MCQ Single
        {
            "id": "c18t2-rg3",
            "passageOrPartIndex": 1,
            "title": "Questions 14–19: Multiple Choice (Living with AI)",
            "questionRange": "14–19",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B, C or D.",
            "questions": [
                rq(p2_paras, "c18t2-rq14", 14, "What point does the writer make about AI in the first paragraph?", "C", "MCQ Single",
                   "Đoạn A nói giới hạn ở AI hẹp (`narrow AI`) chỉ là tạm thời (`very temporary`) và giữa thế kỷ ta sẽ có AGI làm được toàn bộ tác vụ như người → **C**.",
                   "this restriction is very temporary", 1, [("unlikely to see limitations", "restriction is very temporary... full range of tasks", "Giới hạn chỉ tạm thời")],
                   opts=[("A", "It is difficult to predict how quickly AI will progress."), ("B", "Much can be learned about the use of AI in chess machines."), ("C", "The future is unlikely to see limitations on the capabilities of AI."), ("D", "Experts disagree on which specialised tasks AI will be able to perform.")]),
                rq(p2_paras, "c18t2-rq15", 15, "What is the writer doing in the second paragraph?", "A", "MCQ Single",
                   "Đoạn B giải thích vì sao máy móc sẽ vượt xa con người: không bị giới hạn sinh học (tốc độ sinh hóa chậm, kích thước hộp sọ bị giới hạn bởi đường sinh) → **A**.",
                   "free of many of the physical constraints on human intelligence", 1, [("why machines will outperform humans", "free of physical constraints... handicaps", "Không chịu giới hạn vật lý như não người")],
                   opts=[("A", "explaining why machines will be able to outperform humans"), ("B", "describing the characteristics that humans and machines share"), ("C", "giving information about the development of machine intelligence"), ("D", "indicating which aspects of humans are the most advanced")]),
                rq(p2_paras, "c18t2-rq16", 16, "Why does the writer mention the story of King Midas?", "B", "MCQ Single",
                   "Đoạn C dùng truyện Vua Midas để minh họa rằng nếu không xác định mục tiêu cẩn thận (`specify its goals with great care`), ước muốn sai sẽ gây hậu quả thảm khốc → **B**.",
                   "ask for the wrong thing, with disastrous consequences – King Midas", 1, [("poorly defined objectives can go wrong", "specify its goals with great care... disastrous consequences", "Mục tiêu định nghĩa kém gây hậu quả xấu")],
                   opts=[("A", "to compare different visions of progress"), ("B", "to illustrate that poorly defined objectives can go wrong"), ("C", "to emphasise the need for cooperation"), ("D", "to point out the financial advantages of a course of action")]),
                rq(p2_paras, "c18t2-rq17", 17, "What challenge does the writer refer to in the fourth paragraph?", "D", "MCQ Single",
                   "Đoạn D nêu thách thức lớn: chính con người còn chẳng thân thiện đáng tin với nhau, nên siêu AI phải làm tốt hơn hẳn con người (`don't do a lot better than us`) → **D**.",
                   "far from reliably human-friendly ourselves", 1, [("more human-friendly than we are ourselves", "human-friendly... far from reliably human-friendly ourselves", "Thân thiện hơn chính bản thân con người")],
                   opts=[("A", "encouraging humans to behave in a more principled way"), ("B", "deciding which values we want AI to share with us"), ("C", "creating a better world for all creatures on the planet"), ("D", "ensuring AI is more human-friendly than we are ourselves")]),
                rq(p2_paras, "c18t2-rq18", 18, "What does the writer suggest about the future of AI in the fifth paragraph?", "C", "MCQ Single",
                   "Đoạn E viết máy móc sẽ siêu việt hơn người cả về đạo đức lẫn nhận thức (`ethically as well as cognitively superhuman`) và giỏi hơn ta trong việc tìm hướng đúng → **C**.",
                   "ethically as well as cognitively superhuman", 1, [("superior to humans in certain respects", "ethically as well as cognitively superhuman... better than us", "Vượt trội con người ở cả đạo đức & nhận thức")],
                   opts=[("A", "The safety of machines will become a key issue."), ("B", "It is hard to know what impact machines will have on the world."), ("C", "Machines will be superior to humans in certain respects."), ("D", "Many humans will oppose machines having a wider role.")]),
                rq(p2_paras, "c18t2-rq19", 19, "Which of the following best summarises the writer's argument in the sixth paragraph?", "D", "MCQ Single",
                   "Đoạn F lập luận việc định hướng AI khó khăn chính vì bản chất con người đầy khuyết điểm (`tribal creatures and conflicted about the ideals ourselves`) → **D**.",
                   "tribal creatures and conflicted about the ideals ourselves", 1, [("Human shortcomings", "tribal creatures... ignore the suffering of strangers", "Khiếm khuyết bản chất con người")],
                   opts=[("A", "More intelligent machines will result in greater abuses of power."), ("B", "Machine learning will share very few features with human learning."), ("C", "There are a limited number of people with the knowledge to program machines."), ("D", "Human shortcomings will make creating the machines we need more difficult.")]),
            ],
        },
        # P2 Q20-Q23 YNNG
        {
            "id": "c18t2-rg4",
            "passageOrPartIndex": 1,
            "title": "Questions 20–23: Yes / No / Not Given",
            "questionRange": "20–23",
            "type": "ynng",
            "instruction": "Do the following statements agree with the claims of the writer in Reading Passage 2? Choose YES, NO or NOT GIVEN.",
            "questions": [
                rq(p2_paras, "c18t2-rq20", 20, "Machines with the ability to make moral decisions may prevent us from promoting the interests of our communities.", "YES",
                   "YNNG (Yes)", "Đoạn G viết máy móc có đạo đức cao hơn có thể khiến ta mất tự do thiên vị cho cộng đồng của chính mình (`lose our freedom to discriminate in favour of our own communities`).",
                   "lose our freedom to discriminate in favour of our own communities", 1, [("prevent us from promoting interests of our communities", "lose our freedom to discriminate in favour of our own communities", "Không còn được thiên vị lợi ích cộng đồng mình")]),
                rq(p2_paras, "c18t2-rq21", 21, "Silicon police would need to exist in large numbers in order to be effective.", "NOT GIVEN",
                   "YNNG (Not Given)", "Đoạn H có nhắc `'ethical silicon police'` nhưng không hề đề cập cần số lượng lớn hay nhỏ để hiệu quả.",
                   "ethical silicon police limiting our options", 1, [("exist in large numbers", "ethical silicon police", "Không nhắc tới số lượng")]),
                rq(p2_paras, "c18t2-rq22", 22, "Many people are comfortable with the prospect of their independence being restricted by machines.", "NO",
                   "YNNG (No)", "Đoạn H nói ngược lại: rất ít người trong chúng ta sẵn lòng đón nhận một tương lai như vậy (`few of us are likely to welcome such a future`).",
                   "few of us are likely to welcome such a future", 1, [("Many people are comfortable", "few of us are likely to welcome", "Rất ít người chào đón, trái với 'nhiều người thoải mái'")]),
                rq(p2_paras, "c18t2-rq23", 23, "If we want to ensure that machines act in our best interests, we all need to work together.", "YES",
                   "YNNG (Yes)", "Đoạn J nêu rõ điều này đòi hỏi tinh thần hợp tác và sẵn lòng gạt lợi ích cá nhân (`require a cooperative spirit, and a willingness to set aside self-interest`).",
                   "require a cooperative spirit, and a willingness to set aside self-interest", 1, [("all need to work together", "require a cooperative spirit", "Đòi hỏi tinh thần hợp tác chung")]),
            ],
        },
        # P2 Q24-Q26 Summary with Phrase List A-F
        {
            "id": "c18t2-rg5",
            "passageOrPartIndex": 1,
            "title": "Questions 24–26: Summary Completion (Using AI in the UK health system)",
            "questionRange": "24–26",
            "type": "matching-info",
            "instruction": "Complete the summary using the list of phrases, A–F, below.",
            "sharedOptions": [
                {"key": "A", "label": "medical practitioners"},
                {"key": "B", "label": "specialised tasks"},
                {"key": "C", "label": "available resources"},
                {"key": "D", "label": "reduced illness"},
                {"key": "E", "label": "professional authority"},
                {"key": "F", "label": "technology experts"},
            ],
            "questions": [
                rq(p2_paras, "c18t2-rq24", 24, "AI currently has a limited role in the way ______ are allocated in the health service.", "C",
                   "Summary with Word Box", "Đoạn I viết AI đã tham gia vào cách phân bổ nguồn lực (`how resources are used`) trong hệ thống y tế NHS → **C** (`available resources`).",
                   "how resources are used in our National Health Service", 1, [("allocated", "how resources are used", "Phân bổ nguồn lực hiện có")]),
                rq(p2_paras, "c18t2-rq25", 25, "However, such a change would result, for example, in certain ______...", "A",
                   "Summary with Word Box", "Đoạn I nêu ví dụ các bác sĩ cấp cao (`senior doctors`) → **A** (`medical practitioners`).",
                   "depriving some humans (e.g. senior doctors)", 1, [("medical practitioners", "senior doctors", "Bác sĩ / người hành nghề y")]),
                rq(p2_paras, "c18t2-rq26", 26, "...not having their current level of ______.", "E",
                   "Summary with Word Box", "Đoạn I nêu bị tước mất quyền kiểm soát hiện tại (`the control they presently enjoy`) → **E** (`professional authority`).",
                   "the control they presently enjoy", 1, [("current level of professional authority", "the control they presently enjoy", "Quyền kiểm soát / thẩm quyền nghề nghiệp")]),
            ],
        },
        # P3 Q27-Q33 TFNG
        {
            "id": "c18t2-rg6",
            "passageOrPartIndex": 2,
            "title": "Questions 27–33: True / False / Not Given (An ideal city)",
            "questionRange": "27–33",
            "type": "tfng",
            "instruction": "Do the following statements agree with the information given in Reading Passage 3? Choose TRUE, FALSE or NOT GIVEN.",
            "questions": [
                rq(p3_paras, "c18t2-rq27", 27, "People first referred to Leonardo da Vinci as a genius 500 years ago.", "NOT GIVEN",
                   "TFNG (Not Given)", "Đoạn A nói từ 'thiên tài' luôn gắn với tên ông và 500 năm đã trôi qua kể từ khi ông mất, KHÔNG hề nói lần đầu tiên người ta gọi ông là thiên tài là 500 năm trước.",
                   "Five hundred years have passed since Leonardo died", 2, [("first referred... 500 years ago", "500 years since Leonardo died", "Không nhắc thời điểm đầu tiên gọi ông là thiên tài")]),
                rq(p3_paras, "c18t2-rq28", 28, "The current climate crisis is predicted to cause more deaths than the plague.", "NOT GIVEN",
                   "TFNG (Not Given)", "Đoạn B nêu dịch hạch làm chết khoảng 200 triệu người và khủng hoảng khí hậu được dự đoán gây di dời, tuyệt chủng và tử vong — không hề so sánh số người chết bên nào nhiều hơn.",
                   "predicted to cause widespread displacement, extinctions and death", 2, [("more deaths than the plague", "200 million deaths... predicted to cause death", "Không có so sánh số lượng tử vong")]),
                rq(p3_paras, "c18t2-rq29", 29, "Some of the challenges we face today can be compared to those of earlier times.", "TRUE",
                   "TFNG (True)", "Đoạn B kết luận `'Then, as now, radical solutions were called for...'` — so sánh trực tiếp thách thức thời Phục Hưng với khủng hoảng khí hậu hôm nay.",
                   "Then, as now, radical solutions were called for", 2, [("compared to those of earlier times", "Then, as now", "Xưa cũng như nay")]),
                rq(p3_paras, "c18t2-rq30", 30, "Leonardo da Vinci's 'ideal city' was constructed in the 15th century.", "FALSE",
                   "TFNG (False)", "Đoạn C nói rõ dự án 'thành phố lý tưởng' do chi phí quá đắt đỏ nên đã KHÔNG BAO GIỜ được thực hiện (`would remain unfulfilled`).",
                   "due to its excessive costs – would remain unfulfilled", 2, [("was constructed", "would remain unfulfilled", "Chưa bao giờ được xây dựng")]),
                rq(p3_paras, "c18t2-rq31", 31, "Poor town planning is a major contributor to climate change.", "TRUE",
                   "TFNG (True)", "Đoạn C viết các mô hình đô thị thiếu bền vững là nguyên nhân then chốt gây biến đổi khí hậu toàn cầu hiện nay (`a key cause of global climate change today`).",
                   "unsustainable urban models are a key cause of global climate change", 2, [("Poor town planning is a major contributor", "unsustainable urban models are a key cause", "Mô hình đô thị kém bền vững là nguyên nhân chính")]),
                rq(p3_paras, "c18t2-rq32", 32, "In Renaissance times, local people fought against the changes to Pienza and Ferrara.", "NOT GIVEN",
                   "TFNG (Not Given)", "Đoạn D chỉ nêu ví dụ quy hoạch lại Pienza và mở rộng Ferrara, không nhắc gì về phản ứng hay sự phản đối của cư dân địa phương.",
                   "reconfiguration of the town of Pienza and the expansion of the city of Ferrara", 2, [("local people fought against", "Pienza and Ferrara", "Không đề cập thái độ cư dân địa phương")]),
                rq(p3_paras, "c18t2-rq33", 33, "Leonardo da Vinci kept a neat, organised record of his designs.", "FALSE",
                   "TFNG (False)", "Đoạn E nói ngược lại: rất khó xác định tầm nhìn thống nhất vì cách làm việc lộn xộn với ghi chú và bản phác thảo của ông (`his disordered way of working`).",
                   "because of his disordered way of working with notes and sketches", 2, [("neat, organised record", "disordered way of working", "Lộn xộn, trái ngược với gọn gàng có tổ chức")]),
            ],
        },
        # P3 Q34-Q40 Summary Completion
        {
            "id": "c18t2-rg7",
            "passageOrPartIndex": 2,
            "title": "Questions 34–40: Summary Completion (Leonardo da Vinci's ideal city)",
            "questionRange": "34–40",
            "type": "fill-blank",
            "instruction": "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                rq(p3_paras, "c18t2-rq34", 34, "This was to provide better ______ for trade and a less polluted environment.", "transport",
                   "Summary Completion", "Đoạn E viết ông thiết kế thành phố nhằm vận chuyển hàng hóa dễ dàng (`easy transport of goods`).",
                   "easy transport of goods and clean urban spaces", 2, [("better ______ for trade", "easy transport of goods", "Vận chuyển hàng hóa thuận tiện")], acc=["transport"]),
                rq(p3_paras, "c18t2-rq35", 35, "Features seen in some tower blocks today, such as ______ on the exterior of a building.", "staircases",
                   "Summary Completion", "Đoạn F ghi thành phố xây nhiều tầng kết nối bằng cầu thang ngoài trời thẳng đứng (`vertical outdoor staircases`).",
                   "linked with vertical outdoor staircases", 2, [("on the exterior of a building", "vertical outdoor staircases", "Cầu thang ngoài trời")], acc=["staircases"]),
                rq(p3_paras, "c18t2-rq36", 36, "His expertise in ______ was evident in his plans for artificial canals.", "engineering",
                   "Summary Completion", "Đoạn G nêu sự độc đáo nằm ở sự kết hợp kiến trúc và kỹ thuật (`fusion of architecture and engineering`).",
                   "fusion of architecture and engineering", 2, [("not only an architect... expertise in ______", "fusion of architecture and engineering", "Chuyên môn kỹ thuật")], acc=["engineering"]),
                rq(p3_paras, "c18t2-rq37", 37, "The design of many cities in Italy today follows this ______.", "rule",
                   "Summary Completion", "Đoạn G viết quy tắc chiều rộng đường bằng chiều cao trung bình nhà kế bên vẫn được tuân theo (`a rule still followed in many contemporary cities across Italy`).",
                   "a rule still followed in many contemporary cities across Italy", 2, [("follows this ______", "a rule still followed", "Tuân theo quy tắc này")], acc=["rule"]),
                rq(p3_paras, "c18t2-rq38", 38, "While some cities from ______ times have aspects that can also be found in Leonardo's designs...", "Roman",
                   "Summary Completion", "Đoạn H câu 1 viết một số đặc điểm này từng tồn tại trong các thành phố La Mã (`Roman cities`).",
                   "existed in Roman cities", 2, [("cities from ______ times", "Roman cities", "Thành phố thời La Mã")], acc=["Roman", "roman"]),
                rq(p3_paras, "c18t2-rq39", 39, "______ is one example of a city that was redesigned in the 19th century in the way Leonardo had envisaged.", "Paris",
                   "Summary Completion", "Đoạn H nêu ví dụ cuộc cải tạo thủ đô `Paris` của Haussmann giai đoạn 1853–1870.",
                   "Haussmann's renovation of Paris", 2, [("redesigned in the 19th century", "renovation of Paris... 1853 and 1870", "Cải tạo Paris thế kỷ 19")], acc=["Paris", "paris"]),
                rq(p3_paras, "c18t2-rq40", 40, "His ideas are also relevant to today's world, where building ______ no longer seems to be the best approach.", "outwards",
                   "Summary Completion", "Đoạn I viết các học giả ủng hộ thành phố nén xây theo chiều cao thay vì dàn trải ra ngoài (`built upwards instead of outwards`).",
                   "built upwards instead of outwards", 2, [("building ______ no longer seems best", "built upwards instead of outwards", "Xây lan rộng ra ngoài")], acc=["outwards"]),
            ],
        },
    ]

    return {
        "totalQuestions": 40,
        "durationMinutes": 60,
        "description": "Cambridge IELTS 18 Academic — Test 2 Reading (3 Passages, 40 Questions: Stonehenge, Living with artificial intelligence, An ideal city).",
        "passages": [
            {"id": "c18t2-r-p1", "passageNumber": 1, "title": "Stonehenge", "subtitle": "The construction phases, builders, and mysterious purposes of England's most iconic prehistoric monument", "topic": "Archaeology & History", "paragraphs": p1_paras},
            {"id": "c18t2-r-p2", "passageNumber": 2, "title": "Living with artificial intelligence", "subtitle": "Powerful AI needs to be reliably aligned with human values, but does this mean AI will eventually have to police those values?", "topic": "AI Ethics & Philosophy", "paragraphs": p2_paras},
            {"id": "c18t2-r-p3", "passageNumber": 3, "title": "An ideal city", "subtitle": "Leonardo da Vinci's ideal city was centuries ahead of its time", "topic": "Architecture & Urban Planning", "paragraphs": p3_paras},
        ],
        "questionGroups": groups,
    }


def build_listening() -> Dict[str, Any]:
    # ---------------- PART 1: Working at Milo's Restaurants (pp. 32–33, 104–105) ----------------
    p1_lines = [
        _line("c18t2-l1-s1", "Woman", "female", "So, I understand you're interested in restaurant work? Now, Milo's Restaurants have some vacancies at the moment. They're a really good company to work for. Lots of benefits.", "Vậy anh đang quan tâm công việc nhà hàng đúng không? Chuỗi Milo's Restaurants hiện có vài vị trí với rất nhiều phúc lợi."),
        _line("c18t2-l1-s2", "Woman", "female", "They've got a very good reputation for looking after staff. For example, all employees get training – even temporary staff.", "Họ rất nổi tiếng về chăm lo nhân viên. Ví dụ mọi nhân viên đều được đào tạo – kể cả nhân viên thời vụ.", cue=True, qnums=[1]),
        _line("c18t2-l1-s3", "Man", "male", "And do staff get free uniforms too?", "Nhân viên có được đồng phục miễn phí không?"),
        _line("c18t2-l1-s4", "Woman", "female", "Um ... you just need to wear a white T-shirt and black trousers, it says here. So I guess not ... But another benefit of working for a big company like this is that you can get a discount at any of their restaurants. Not at weekends, though.", "Không, bạn chỉ cần mặc áo phông trắng quần đen. Nhưng một phúc lợi khác là bạn được giảm giá tại mọi nhà hàng của chuỗi vào ngày thường (không áp dụng cuối tuần).", cue=True, distractor=True, qnums=[2]),
        _line("c18t2-l1-s5", "Man", "male", "Most of their restaurants are in the city centre, aren't they? So, easy to get to by bus?", "Hầu hết nhà hàng nằm ở trung tâm nên dễ đi xe buýt phải không?"),
        _line("c18t2-l1-s6", "Woman", "female", "Yes. That's right. But if you have to do a late shift and finish work after midnight, the company will pay for you to get a taxi home.", "Đúng rồi. Nếu anh làm ca khuya tan làm sau nửa đêm, công ty sẽ trả tiền taxi về nhà cho anh.", cue=True, qnums=[3]),
        _line("c18t2-l1-s7", "Woman", "female", "Now, they do have some quite specific requirements for the kind of person they're looking for. It's really important that you can fit in and get on well with everyone.", "Họ cũng có yêu cầu khá cụ thể: quan trọng là bạn hòa nhập tốt với tập thể."),
        _line("c18t2-l1-s8", "Man", "male", "The last place I worked for was quite demanding too. We had to make sure we gave a really high level of service.", "Chỗ cũ tôi làm cũng khá khắt khe, phải đảm bảo tiêu chuẩn phục vụ rất cao."),
        _line("c18t2-l1-s9", "Woman", "female", "That's good to hear because that will be equally important at Milo's. Perfect. So the only other thing that's required is good communication skills, so you'll need to have a certificate in English.", "Điều đó cũng quan trọng tương đương tại Milo's. Yêu cầu còn lại là kỹ năng giao tiếp tốt, nên bạn cần có chứng chỉ tiếng Anh.", cue=True, qnums=[4, 5]),
        _line("c18t2-l1-s10", "Woman", "female", "OK. Let's have a look at the current job vacancies at Milo's. The first one is in Wivenhoe Street. W-I-V-E-N-H-O-E. It's for a breakfast supervisor.", "Hãy xem các vị trí đang tuyển. Vị trí đầu tiên ở đường Wivenhoe (W-I-V-E-N-H-O-E), chức danh giám sát bữa sáng.", cue=True, qnums=[6]),
        _line("c18t2-l1-s11", "Woman", "female", "Obviously checking that all the portions are correct, etc., and then things like checking all the procedures for cleaning the equipment are being followed.", "Kiểm tra khẩu phần ăn chuẩn xác và đảm bảo mọi quy trình vệ sinh thiết bị được tuân thủ.", cue=True, qnums=[7]),
        _line("c18t2-l1-s12", "Man", "male", "OK. And what about the salary? In my last job I was getting £9.50 per hour.", "Còn lương thì sao? Việc cũ tôi nhận 9,50 bảng/giờ.", distractor=True, qnums=[8]),
        _line("c18t2-l1-s13", "Woman", "female", "Well, to begin with, you'd be getting £9.75 but that goes up to £11.25 after three months. You'd have to be there at 5.30 to set everything up.", "Ban đầu bạn nhận 9,75 bảng/giờ, sau 3 tháng tăng lên 11,25 bảng. Bạn phải có mặt lúc 5:30 sáng.", cue=True, distractor=True, qnums=[8]),
        _line("c18t2-l1-s14", "Woman", "female", "Now, you might also be interested in the job at the City Road branch. That's for a junior chef. This role would involve supporting the sous chef and other senior staff. And you'd be responsible for making sure there's enough stock each week – and sorting out all the deliveries.", "Ngoài ra có vị trí phụ bếp tại chi nhánh City Road, hỗ trợ bếp phó/bếp trưởng, đảm bảo đủ tồn kho mỗi tuần và sắp xếp toàn bộ các chuyến giao hàng.", cue=True, qnums=[9]),
        _line("c18t2-l1-s15", "Woman", "female", "The salary's slightly higher here, £23,000 a year. There's a lot of evening and weekend work, but they're closed on Mondays. But you do get one Sunday off every four weeks.", "Lương năm 23.000 bảng. Làm nhiều tối và cuối tuần, nghỉ thứ Hai, và mỗi 4 tuần bạn được nghỉ một ngày Chủ nhật.", cue=True, distractor=True, qnums=[10]),
    ]

    # ---------------- PART 2: New Housing Development at Nunston (pp. 34–35, 105–106) ----------------
    p2_lines = [
        _line("c18t2-l2-s1", "Mark Reynolds", "male", "Hello everyone. It's good to see that so many members of the public have shown up for our presentation on the new housing development planned on the outskirts of Nunston. I'm Mark Reynolds, Communications Manager.", "Xin chào mọi người, tôi là Mark Reynolds, trình bày về khu đô thị nhà ở mới dự kiến xây ở ngoại ô Nunston."),
        _line("c18t2-l2-s2", "Mark Reynolds", "male", "At present it's being used for farming. But because of the new industrial centre in Nunston, there's a lot of demand for housing for employees in the region, as many employees are having to commute long distances at present.", "Do khu công nghiệp mới tại Nunston, nhu cầu nhà ở cho người lao động rất lớn vì hiện nhiều nhân viên phải đi làm quá xa.", cue=True, qnums=[11, 12]),
        _line("c18t2-l2-s3", "Mark Reynolds", "male", "Of course, there's an international airport just 20 minutes' drive away, but although that's convenient, it wasn't one of our major criteria. We were more interested in the fact that there's an excellent hospital just 15 kilometres away, and a large secondary school even closer than that. One drawback is it's on a steep slope.", "Sân bay cách 20 phút không phải tiêu chí chính. Chúng tôi quan tâm hơn tới việc có bệnh viện xuất sắc cách 15 km và trường trung học lớn còn gần hơn (tiện ích địa phương dễ tiếp cận).", cue=True, distractor=True, qnums=[11, 12]),
        _line("c18t2-l2-s4", "Mark Reynolds", "male", "We were particularly pleased that so many people liked the designs, saying it blended in well with the natural features of the landscape, with provision made for protecting trees and wildlife on the site.", "Nhiều người khen thiết kế hòa hợp cảnh quan tự nhiên, có biện pháp bảo vệ cây xanh và động vật hoang dã.", cue=True, qnums=[13, 14]),
        _line("c18t2-l2-s5", "Mark Reynolds", "male", "Some people have mentioned that they'd like to see more facilities for cyclists, and we'll look at that, but the overall feedback has been that the design and facilities of the development make it seem a place where people of all ages can live together happily.", "Một số người muốn thêm tiện ích cho người đi xe đạp (chưa hài lòng), nhưng nhìn chung mọi người đánh giá cao thiết kế giúp người mọi lứa tuổi chung sống vui vẻ.", cue=True, distractor=True, qnums=[13, 14]),
        _line("c18t2-l2-s6", "Mark Reynolds", "male", "OK. So I'll put a map of the proposed development up on the screen. It's bounded on the south by the Main Road, and London Road on the western side. There'll be a school for children up to 11 years old. If you look at the South Entrance at the bottom of the map, there's a road from there that goes right up through the development. The school will be on that road, at the corner of the second turning to the left.", "Nhìn từ Cổng Nam phía dưới bản đồ đi thẳng lên trục đường xuyên khu đô thị, Trường học nằm ngay góc ngã rẽ thứ hai bên trái (vị trí G).", cue=True, qnums=[15]),
        _line("c18t2-l2-s7", "Mark Reynolds", "male", "A large sports centre is planned with facilities for indoor and outdoor activities. This will be on the western side of the development, just below the road that branches off from London Road.", "Trung tâm thể thao lớn nằm ở rìa phía Tây, ngay bên dưới con đường rẽ vào từ London Road (vị trí C).", cue=True, qnums=[16]),
        _line("c18t2-l2-s8", "Mark Reynolds", "male", "There'll be a clinic where residents can go if they have any health problems. Can you see the lake towards the top of the map? The clinic will be just below this, to the right of a street of houses.", "Phòng khám nằm ngay phía dưới Hồ (Lake) ở phần trên bản đồ, bên phải một dãy nhà (vị trí D).", cue=True, qnums=[17]),
        _line("c18t2-l2-s9", "Mark Reynolds", "male", "There'll also be a community centre for people of all ages. On the northeast side of the development, there'll be a row of specially designed houses specifically for residents over 65, and the community centre will be adjoining this.", "Ở phía Đông Bắc có dãy nhà cho người cao tuổi (Housing for the elderly), Trung tâm cộng đồng nằm liền kề ngay đó (vị trí B).", cue=True, qnums=[18]),
        _line("c18t2-l2-s10", "Mark Reynolds", "male", "We haven't forgotten about shopping. There'll be a supermarket between the two entrances to the development. We're planning to leave the three large trees near London Road, and it'll be just to the south of these.", "Siêu thị nằm giữa hai cổng (West & South Entrance), ngay phía Nam ba cái cây lớn gần đường London Road (vị trí H).", cue=True, qnums=[19]),
        _line("c18t2-l2-s11", "Mark Reynolds", "male", "It's planned to have a playground for younger children. If you look at the road that goes up from the South Entrance, you'll see it curves round to the left at the top, and the playground will be in that curve, with nice views of the lake.", "Sân chơi trẻ em nằm ngay khúc uốn cong sang trái ở đỉnh trục đường từ Cổng Nam, nhìn ra hồ (vị trí A).", cue=True, qnums=[20]),
    ]

    # ---------------- PART 3: Laki Eruption of 1783 (pp. 36–37, 106–107) ----------------
    p3_lines = [
        _line("c18t2-l3-s1", "Michelle", "female", "What I found more significant about the Laki eruption of 1783 was how it impacted directly and indirectly on political events, as well as having massive social and economic consequences.", "Điều mình thấy quan trọng hơn về vụ phun trào Laki năm 1783 là tác động trực tiếp và gián tiếp lên chính trị cùng hệ quả xã hội và kinh tế khổng lồ.", cue=True, qnums=[21]),
        _line("c18t2-l3-s2", "Adam", "male", "I know. That should be the main focus of our presentation. Yeah, I was surprised there were so many weather stations established by that time – so you can see how the weather changed, often by the hour.", "Chuẩn rồi. Mình bất ngờ vì thời đó đã có rất nhiều trạm khí tượng được lập, giúp thấy thời tiết biến đổi từng giờ.", cue=True, qnums=[22]),
        _line("c18t2-l3-s3", "Michelle", "female", "Writers at the time talked about the Laki haze to describe the volcanic fog – they all realised this wasn't the sort of fog they were used to. Reports from the period blamed the haze for an increase in headaches, respiratory issues and asthma attacks. And they all describe how it covered the sun and made it look a strange red colour.", "Các báo cáo thời đó đổ lỗi cho sương mù Laki làm tăng đau đầu, bệnh hô hấp và cơn hen suyễn, đồng thời phủ mặt trời thành màu đỏ lạ.", cue=True, distractor=True, qnums=[23]),
        _line("c18t2-l3-s4", "Michelle", "female", "It was Benjamin Franklin who realised that the haze was caused by the volcanic eruption in Iceland before anyone else.", "Chính Benjamin Franklin là người đầu tiên nhận ra nguyên nhân trước bất kỳ ai khác.", distractor=True, qnums=[24]),
        _line("c18t2-l3-s5", "Adam", "male", "He's often credited with that, apparently. But a French naturalist beat him to it – I can't remember his name. Then other naturalists had the same idea independently.", "Ông ấy hay được ghi công thế, nhưng một nhà tự nhiên học người Pháp đã phát hiện trước ông ấy.", cue=True, qnums=[24]),
        _line("c18t2-l3-s6", "Adam", "male", "You'd expect the huge death toll in Iceland and the fact that the volcanic ash drifted so swiftly – but not that the effects would go on for so long. Or that two years after the eruption, strange weather events were being reported as far away as North America and North Africa.", "Chuyện thương vong và tro bay nhanh thì dễ đoán, nhưng mình bất ngờ là tác động kéo dài quá lâu và lan rộng tận Bắc Mỹ lẫn Bắc Phi.", cue=True, distractor=True, qnums=[25, 26]),
        _line("c18t2-l3-s7", "Michelle", "female", "Starting with Iceland, one of the most dramatic things there was the effect on livestock as they grazed in the fields. They were poisoned because they ate vegetation contaminated with fluorine from the volcanic fallout.", "Tại Iceland, gia súc ăn cỏ nhiễm flo từ tro núi lửa bị ngộ độc nặng.", cue=True, qnums=[27]),
        _line("c18t2-l3-s8", "Michelle", "female", "In Egypt, the bizarre weather led to a severe drought so the Nile didn't flood and crops failed. The famine there led to more people dying than any other country. It was worse than the plague.", "Ở Ai Cập, nạn đói do hạn hán khiến số người chết nhiều hơn bất kỳ quốc gia nào khác.", cue=True, qnums=[28]),
        _line("c18t2-l3-s9", "Adam", "male", "Then in the UK the mortality rate went up a lot – according to one report it was about double the usual number and included an unusually high percentage of people under the age of 25.", "Ở Anh, tỷ lệ tử vong tăng gấp đôi bình thường và có tỷ lệ cao bất thường người dưới 25 tuổi.", cue=True, qnums=[29]),
        _line("c18t2-l3-s10", "Adam", "male", "The weather in the USA was badly affected too. George Washington noted they were snowbound until March in Virginia, and there was ice floating down the Mississippi, which was unprecedented.", "Ở Mỹ, mùa đông khắc nghiệt chưa từng thấy: tuyết phủ tới tháng 3 ở Virginia và băng trôi trên sông Mississippi.", cue=True, qnums=[30]),
    ]

    # ---------------- PART 4: Pockets (pp. 38, 108) ----------------
    p4_lines = [
        _line("c18t2-l4-s1", "Lecturer", "female", "Good morning. I chose to talk about pockets for two reasons: nothing is quite as convenient as being able to pop your phone or credit card into your pocket. Yet people don't really think about pockets too much and they're rather overlooked as a fashion item.", "Chào buổi sáng. Tôi chọn chủ đề túi áo quần vì chẳng gì tiện lợi bằng việc bỏ điện thoại hay thẻ vào túi, nhưng chúng hay bị người tiêu dùng và nhà thiết kế bỏ qua.", cue=True, qnums=[31]),
        _line("c18t2-l4-s2", "Lecturer", "female", "In the 18th century, if we think about male fashion first, that was the time when suits became popular. Trousers were knee-length breeches, waistcoats short and jackets long, and all three garments were lined with material and pockets were sewn into this cloth by whichever tailor the customer used.", "Thế kỷ 18, đồ vest nam (suits) trở nên phổ biến và thợ may (tailor) may túi trực tiếp vào lớp lót bên trong trang phục.", cue=True, qnums=[32, 33]),
        _line("c18t2-l4-s3", "Lecturer", "female", "The wearer could then carry small objects such as pencils or coins. Coat pockets were often larger but plainer if the wearer was someone with a profession who needed to carry medical instruments – a doctor or physician, for example.", "Túi áo khoác thường lớn và đơn giản hơn nếu người mặc thuộc nghề nghiệp (profession) cần mang dụng cụ y tế như bác sĩ.", cue=True, qnums=[34]),
        _line("c18t2-l4-s4", "Lecturer", "female", "The development of women's pockets was a little different. For one thing, they weren't nearly as visible or as easy to reach as men's. Wealthy women worried constantly about pickpockets.", "Túi của phụ nữ khác biệt: chúng không dễ thấy (visible) hay dễ với tới như túi nam giới vì họ lo ngại kẻ móc túi.", cue=True, qnums=[35]),
        _line("c18t2-l4-s5", "Lecturer", "female", "So what they did was to have a pair of pockets made that were tied together with string. Women tied the pockets around their waist so that they hung beneath their clothes under skirts and petticoats.", "Họ dùng một cặp túi nối với nhau bằng dây (string) và buộc quanh eo (waist) treo dưới lớp váy và váy lót.", cue=True, qnums=[36, 37]),
        _line("c18t2-l4-s6", "Lecturer", "female", "They would have an opening in the folds of their skirts through which they could reach whatever they needed, like their perfume. Pairs of pockets remained on the inside of clothing for decades.", "Họ thò tay qua khe mở trên nếp váy để lấy đồ cần thiết như nước hoa (perfume).", cue=True, qnums=[38]),
        _line("c18t2-l4-s7", "Lecturer", "female", "That changed towards the end of the 19th century when dresses became tighter and less bulky, and the pairs of pockets became very noticeable – they stood out too much and detracted from the woman's image.", "Cuối thế kỷ 19 khi váy bó sát hơn, túi ẩn lộ cộm và làm ảnh hưởng xấu tới hình ảnh/dáng vẻ (image) của phụ nữ.", cue=True, qnums=[39]),
        _line("c18t2-l4-s8", "Lecturer", "female", "That was when small bags, or pouches, came into fashion and, of course, they inevitably led on to the handbag of more modern times, particularly when fashion removed pockets altogether.", "Khi đó túi rút 'pouches' phổ biến, rồi tất yếu dẫn tới sự ra đời của túi xách tay (handbag) hiện đại.", cue=True, qnums=[40]),
    ]

    def lq(lines, qid, num, prompt, ans, rule, reason_vi, needle, idx, paraphrases, distractor="", opts=None, acc=None, max_sel=None):
        ev_id, ev_q = _find_line_id(lines, needle)
        return _q(qid, num, prompt, ans, rule, reason_vi, ev_id, ev_q, idx, paraphrases, distractor, opts, acc, max_sel)

    groups = [
        # Part 1 Q1-Q5 Note Completion + Q6-Q10 Table Completion
        {
            "id": "c18t2-lg1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–5: Working at Milo's Restaurants (Notes)",
            "questionRange": "1–5",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Write ONE WORD ONLY for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                lq(p1_lines, "c18t2-lq1", 1, "[Benefits] ______ provided for all staff", "training", "Part 1 — Note", "Mọi nhân viên kể cả thời vụ đều được đào tạo (`all employees get training`).", "all employees get training", 0, [("provided for all staff", "all employees get training", "Đào tạo cho mọi nhân viên")], acc=["training"]),
                lq(p1_lines, "c18t2-lq2", 2, "[Benefits] ______ during weekdays at all Milo's Restaurants", "discount", "Part 1 — Note", "Nhân viên được giảm giá (`get a discount`) tại mọi nhà hàng trong chuỗi ngày thường.", "get a discount at any of their restaurants", 0, [("during weekdays", "get a discount... Not at weekends", "Giảm giá ngày thường")], acc=["discount"]),
                lq(p1_lines, "c18t2-lq3", 3, "[Benefits] ______ provided after midnight", "taxi", "Part 1 — Note", "Tan ca sau nửa đêm công ty trả tiền taxi về nhà.", "pay for you to get a taxi home", 0, [("provided after midnight", "finish work after midnight... taxi home", "Trả tiền taxi")], acc=["taxi"]),
                lq(p1_lines, "c18t2-lq4", 4, "[Person specification] must care about maintaining a high standard of ______", "service", "Part 1 — Note", "Đảm bảo chất lượng phục vụ cao (`high level of service`).", "high level of service", 0, [("high standard of ______", "high level of service", "Tiêu chuẩn phục vụ cao")], acc=["service"]),
                lq(p1_lines, "c18t2-lq5", 5, "[Person specification] must have a qualification in ______", "English", "Part 1 — Note", "Cần có chứng chỉ tiếng Anh (`certificate in English`).", "certificate in English", 0, [("qualification in ______", "certificate in English", "Chứng chỉ tiếng Anh")], acc=["English", "english"]),
            ],
        },
        {
            "id": "c18t2-lg2",
            "passageOrPartIndex": 0,
            "title": "Questions 6–10: Current Job Vacancies (Table)",
            "questionRange": "6–10",
            "type": "fill-blank",
            "instruction": "Complete the table below. Write ONE WORD AND/OR A NUMBER for each answer.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                lq(p1_lines, "c18t2-lq6", 6, "[Breakfast supervisor — Location] ______ Street", "Wivenhoe", "Part 1 — Spelling", "Đánh vần rõ `W-I-V-E-N-H-O-E` Street.", "Wivenhoe Street", 0, [("Location", "Wivenhoe Street", "Đường Wivenhoe")], acc=["Wivenhoe", "wivenhoe"]),
                lq(p1_lines, "c18t2-lq7", 7, "[Breakfast supervisor — Responsibilities] Making sure ______ is clean", "equipment", "Part 1 — Detail", "Đảm bảo tuân thủ quy trình vệ sinh thiết bị (`cleaning the equipment`).", "cleaning the equipment", 0, [("Making sure ______ is clean", "procedures for cleaning the equipment", "Vệ sinh thiết bị")], acc=["equipment"]),
                lq(p1_lines, "c18t2-lq8", 8, "[Breakfast supervisor — Pay] Starting salary £______ per hour", "9.75", "Part 1 — Price Trap", "£9.50 là lương cũ, £11.25 là sau 3 tháng; lương khởi điểm (`to begin with`) là **9.75**.", "to begin with, you'd be getting £9.75", 0, [("Starting salary", "to begin with, you'd be getting £9.75", "Lương khởi điểm £9.75/giờ")], "Loại bẫy £9.50 (việc cũ) và £11.25 (sau 3 tháng).", acc=["9.75", "£9.75"]),
                lq(p1_lines, "c18t2-lq9", 9, "[Junior chef — Responsibilities] Maintaining stock and organising ______", "deliveries", "Part 1 — Detail", "Chịu trách nhiệm sắp xếp tất cả các đợt giao hàng (`sorting out all the deliveries`).", "sorting out all the deliveries", 0, [("organising ______", "sorting out all the deliveries", "Sắp xếp giao hàng")], acc=["deliveries"]),
                lq(p1_lines, "c18t2-lq10", 10, "[Junior chef — Conditions] No work on a ______ once a month", "Sunday", "Part 1 — Schedule Trap", "Đóng cửa mọi thứ Hai (bẫy), còn được nghỉ một ngày Chủ nhật mỗi 4 tuần (`one Sunday off every four weeks`).", "one Sunday off every four weeks", 0, [("once a month", "every four weeks", "Mỗi tháng một lần")], acc=["Sunday", "sunday"]),
            ],
        },
        # Part 2 Q11-Q12 & Q13-Q14 Choose TWO + Q15-Q20 Map Labelling
        {
            "id": "c18t2-lg3",
            "passageOrPartIndex": 1,
            "title": "Questions 11–12: Choose TWO letters, A–E",
            "questionRange": "11–12",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. What are the TWO main reasons why this site has been chosen for the housing development?",
            "questions": [
                lq(p2_lines, "c18t2-lq11", 11, "Select BOTH main reasons for choosing this site (Q11 — Choose TWO):", ["B", "E"], "Part 2 — Choose TWO",
                   "Hai lý do chính: tiện cho người lao động khu công nghiệp (`demand for housing for employees` = **E**) và dễ tiếp cận bệnh viện + trường học (`hospital... secondary school` = **B**). Loại C (sân bay không phải tiêu chí chính) và A (dốc đứng là nhược điểm).",
                   "demand for housing for employees", 1, [("convenient for workers", "employees having to commute long distances", "Tiện cho người lao động"), ("easy access to local facilities", "excellent hospital... large secondary school", "Gần bệnh viện & trường học")],
                   opts=[("A", "It has suitable geographical features."), ("B", "There is easy access to local facilities."), ("C", "It has good connections with the airport."), ("D", "The land is of little agricultural value."), ("E", "It will be convenient for workers.")], max_sel=2),
            ],
        },
        {
            "id": "c18t2-lg3b",
            "passageOrPartIndex": 1,
            "title": "Question 12: Confirm the Second Reason (paired with Q11)",
            "questionRange": "12",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND main reason for choosing the site (Q11&12: B and E in either order).",
            "questions": [
                lq(p2_lines, "c18t2-lq12", 12, "Besides being convenient for workers (E), what is the second main reason?", "B", "Part 2 — Paired Choice",
                   "Lý do thứ hai là dễ tiếp cận tiện ích địa phương (bệnh viện xuất sắc cách 15 km và trường trung học gần hơn) → **B**.",
                   "excellent hospital just 15 kilometres away", 1, [("easy access to local facilities", "excellent hospital... large secondary school", "Tiện ích địa phương")],
                   opts=[("A", "It has suitable geographical features."), ("B", "There is easy access to local facilities."), ("C", "It has good connections with the airport."), ("D", "The land is of little agricultural value."), ("E", "It will be convenient for workers.")]),
            ],
        },
        {
            "id": "c18t2-lg4",
            "passageOrPartIndex": 1,
            "title": "Questions 13–14: Choose TWO letters, A–E",
            "questionRange": "13–14",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO aspects of the planned housing development have people given positive feedback about?",
            "questions": [
                lq(p2_lines, "c18t2-lq13", 13, "Select BOTH aspects receiving positive feedback (Q13 — Choose TWO):", ["B", "C"], "Part 2 — Choose TWO",
                   "Hai điểm được khen: hòa hợp cảnh quan & bảo vệ cây/động vật hoang dã (**B**) và thiết kế khuyến khích người mọi lứa tuổi sống hòa thuận (**C**). Loại A (người dân còn muốn thêm đường xe đạp).",
                   "protecting trees and wildlife on the site", 1, [("impact on the environment", "blended in well with natural features... protecting trees and wildlife", "Tác động tích cực tới môi trường"), ("good relations between residents", "people of all ages can live together happily", "Cư dân mọi lứa tuổi sống hòa thuận")],
                   opts=[("A", "the facilities for cyclists"), ("B", "the impact on the environment"), ("C", "the encouragement of good relations between residents"), ("D", "the low cost of all the accommodation"), ("E", "the rural location")], max_sel=2),
            ],
        },
        {
            "id": "c18t2-lg4b",
            "passageOrPartIndex": 1,
            "title": "Question 14: Confirm the Second Positive Aspect (paired with Q13)",
            "questionRange": "14",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND positive aspect mentioned (Q13&14: B and C in either order).",
            "questions": [
                lq(p2_lines, "c18t2-lq14", 14, "Besides environmental impact (B), which second aspect received positive feedback?", "C", "Part 2 — Paired Choice",
                   "Điểm thứ hai là tạo môi trường để cư dân mọi lứa tuổi chung sống vui vẻ cùng nhau → **C**.",
                   "people of all ages can live together happily", 1, [("encouragement of good relations between residents", "people of all ages can live together happily", "Gắn kết cộng đồng cư dân")],
                   opts=[("A", "the facilities for cyclists"), ("B", "the impact on the environment"), ("C", "the encouragement of good relations between residents"), ("D", "the low cost of all the accommodation"), ("E", "the rural location")]),
            ],
        },
        {
            "id": "c18t2-lg5",
            "passageOrPartIndex": 1,
            "title": "Questions 15–20: Map Labelling (Nunston Housing Development)",
            "questionRange": "15–20",
            "type": "matching-info",
            "instruction": "Label the map (Main Road & South Entrance at South; London Road & West Entrance at West; Lake at North; Housing for the elderly at North-East). Choose A–I for Questions 15–20.",
            "sharedOptions": [
                {"key": "A", "label": "Zone A — Inside the top curve of the main north-south road, overlooking the Lake"},
                {"key": "B", "label": "Zone B — North-East, directly adjoining Housing for the elderly"},
                {"key": "C", "label": "Zone C — Western side, just below the road branching off from London Road (West Entrance)"},
                {"key": "D", "label": "Zone D — Just below the Lake, to the right of a row of houses"},
                {"key": "E", "label": "Zone E — Far East, south of the trees near the elderly housing"},
                {"key": "F", "label": "Zone F — Mid-West, inside the curved residential loop"},
                {"key": "G", "label": "Zone G — Along the main road from South Entrance, at the corner of the 2nd turning left"},
                {"key": "H", "label": "Zone H — South-West, between West & South Entrances, just south of the three trees"},
                {"key": "I", "label": "Zone I — Far South-East corner near Main Road"},
            ],
            "questions": [
                lq(p2_lines, "c18t2-lq15", 15, "School", "G", "Part 2 — Map Labelling", "Đi từ Cổng Nam lên trục chính, góc ngã rẽ thứ 2 bên trái → **G**.", "corner of the second turning to the left", 1, [("School", "road from South Entrance... corner of the second turning to the left", "Vị trí G")]),
                lq(p2_lines, "c18t2-lq16", 16, "Sports centre", "C", "Part 2 — Map Labelling", "Phía Tây khu đô thị, ngay dưới đường nhánh rẽ từ London Road → **C**.", "just below the road that branches off from London Road", 1, [("Sports centre", "western side... just below the road from London Road", "Vị trí C")]),
                lq(p2_lines, "c18t2-lq17", 17, "Clinic", "D", "Part 2 — Map Labelling", "Ngay dưới Hồ (`Lake`), bên phải dãy nhà → **D**.", "just below this, to the right of a street of houses", 1, [("Clinic", "below the lake, right of a street of houses", "Vị trí D")]),
                lq(p2_lines, "c18t2-lq18", 18, "Community centre", "B", "Part 2 — Map Labelling", "Phía Đông Bắc, liền kề dãy nhà cho người trên 65 tuổi (`Housing for the elderly`) → **B**.", "community centre will be adjoining this", 1, [("Community centre", "northeast... adjoining houses for over 65", "Vị trí B")]),
                lq(p2_lines, "c18t2-lq19", 19, "Supermarket", "H", "Part 2 — Map Labelling", "Giữa hai cổng vào, ngay phía Nam 3 cái cây lớn gần London Road → **H**.", "three large trees near London Road, and it'll be just to the south", 1, [("Supermarket", "between the two entrances, south of the three trees", "Vị trí H")]),
                lq(p2_lines, "c18t2-lq20", 20, "Playground", "A", "Part 2 — Map Labelling", "Trong khúc cua rẽ trái trên đỉnh đường từ Cổng Nam, nhìn ra hồ → **A**.", "playground will be in that curve, with nice views of the lake", 1, [("Playground", "in that curve, views of the lake", "Vị trí A")]),
            ],
        },
        # Part 3 Q21-Q24 MCQ + Q25-Q26 Choose TWO + Q27-Q30 Matching Countries
        {
            "id": "c18t2-lg6",
            "passageOrPartIndex": 2,
            "title": "Questions 21–24: Laki Eruption Discussion (MCQ)",
            "questionRange": "21–24",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B or C.",
            "questions": [
                lq(p3_lines, "c18t2-lq21", 21, "Why do the students think the Laki eruption of 1783 is so important?", "C", "Part 3 — MCQ",
                   "Michelle nhấn mạnh tác động lớn lên chính trị, xã hội và kinh tế (`massive social and economic consequences`), Adam đồng tình chọn làm trọng tâm → **C**.",
                   "massive social and economic consequences", 2, [("profound effect on society", "political events... massive social and economic consequences", "Tác động sâu rộng lên xã hội")],
                   opts=[("A", "It was the most severe eruption in modern times."), ("B", "It led to the formal study of volcanoes."), ("C", "It had a profound effect on society.")]),
                lq(p3_lines, "c18t2-lq22", 22, "What surprised Adam about observations made at the time?", "A", "Part 3 — MCQ",
                   "Adam bất ngờ vì thời đó đã có rất nhiều trạm khí tượng (`so many weather stations established by that time`) → **A**.",
                   "so many weather stations established by that time", 2, [("number of places producing them", "so many weather stations", "Rất nhiều trạm quan sát")],
                   opts=[("A", "the number of places producing them"), ("B", "the contradictions in them"), ("C", "the lack of scientific data to support them")]),
                lq(p3_lines, "c18t2-lq23", 23, "According to Michelle, what did the contemporary sources say about the Laki haze?", "B", "Part 3 — MCQ",
                   "Các báo cáo thời đó gắn làn sương mù với gia tăng đau đầu, bệnh hô hấp và hen suyễn (`headaches, respiratory issues and asthma attacks`) → **B**.",
                   "headaches, respiratory issues and asthma attacks", 2, [("associated with health issues", "headaches, respiratory issues and asthma attacks", "Liên quan các vấn đề sức khỏe")],
                   opts=[("A", "People thought it was similar to ordinary fog."), ("B", "It was associated with health issues."), ("C", "It completely blocked out the sun for weeks.")]),
                lq(p3_lines, "c18t2-lq24", 24, "Adam corrects Michelle when she claims that Benjamin Franklin", "B", "Part 3 — Correction",
                   "Michelle tưởng Franklin là người đầu tiên phát hiện nguyên nhân, Adam sửa lại rằng một nhà tự nhiên học Pháp đã tìm ra trước (`French naturalist beat him to it`) → **B**.",
                   "French naturalist beat him to it", 2, [("first to identify the reason", "realised... before anyone else -> French naturalist beat him to it", "Người đầu tiên tìm ra nguyên nhân")],
                   opts=[("A", "came to the wrong conclusion about the cause of the haze."), ("B", "was the first to identify the reason for the haze."), ("C", "supported the opinions of other observers about the haze.")]),
            ],
        },
        {
            "id": "c18t2-lg7",
            "passageOrPartIndex": 2,
            "title": "Questions 25–26: Choose TWO letters, A–E",
            "questionRange": "25–26",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO issues following the Laki eruption surprised the students?",
            "questions": [
                lq(p3_lines, "c18t2-lq25", 25, "Select BOTH surprising issues following the Laki eruption (Q25 — Choose TWO):", ["A", "B"], "Part 3 — Choose TWO",
                   "Số người chết (C) và tốc độ tro bay (D) không gây bất ngờ (`You'd expect that`). Hai điều bất ngờ là tác động kéo dài quá lâu (**B**) và lan rộng tới tận Bắc Mỹ và Bắc Phi (**A**).",
                   "not that the effects would go on for so long", 2, [("how long-lasting", "go on for so long", "Kéo dài rất lâu"), ("how widespread", "as far away as North America and North Africa", "Lan rộng khắp nơi")],
                   opts=[("A", "how widespread the effects were"), ("B", "how long-lasting the effects were"), ("C", "the number of deaths it caused"), ("D", "the speed at which the volcanic ash cloud spread"), ("E", "how people ignored the warning signs")], max_sel=2),
            ],
        },
        {
            "id": "c18t2-lg7b",
            "passageOrPartIndex": 2,
            "title": "Question 26: Confirm the Second Surprising Issue (paired with Q25)",
            "questionRange": "26",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND surprising issue (Q25&26: A and B in either order).",
            "questions": [
                lq(p3_lines, "c18t2-lq26", 26, "Besides how long-lasting the effects were (B), what second issue surprised them?", "A", "Part 3 — Paired Choice",
                   "Vấn đề thứ hai gây bất ngờ là phạm vi lan rộng tới tận Bắc Mỹ và Bắc Phi → **A** (`how widespread the effects were`).",
                   "as far away as North America and North Africa", 2, [("how widespread", "North America and North Africa", "Mức độ lan rộng")],
                   opts=[("A", "how widespread the effects were"), ("B", "how long-lasting the effects were"), ("C", "the number of deaths it caused"), ("D", "the speed at which the volcanic ash cloud spread"), ("E", "how people ignored the warning signs")]),
            ],
        },
        {
            "id": "c18t2-lg8",
            "passageOrPartIndex": 2,
            "title": "Questions 27–30: Impact on Countries (Matching)",
            "questionRange": "27–30",
            "type": "matching-info",
            "instruction": "What comment do the students make about the impact of the Laki eruption on each country (27–30)? Choose A–F.",
            "sharedOptions": [
                {"key": "A", "label": "This country suffered the most severe loss of life."},
                {"key": "B", "label": "The impact on agriculture was predictable."},
                {"key": "C", "label": "There was a significant increase in deaths of young people."},
                {"key": "D", "label": "Animals suffered from a sickness."},
                {"key": "E", "label": "This country saw the highest rise in food prices in the world."},
                {"key": "F", "label": "It caused a particularly harsh winter."},
            ],
            "questions": [
                lq(p3_lines, "c18t2-lq27", 27, "Iceland", "D", "Part 3 — Matching", "Gia súc ăn cỏ nhiễm flo bị ngộ độc → **D** (`Animals suffered from a sickness`).", "livestock as they grazed in the fields. They were poisoned", 2, [("Animals suffered from a sickness", "livestock... were poisoned", "Gia súc bị nhiễm độc")]),
                lq(p3_lines, "c18t2-lq28", 28, "Egypt", "A", "Part 3 — Matching", "Nạn đói tại Ai Cập khiến số người tử vong nhiều hơn bất kỳ nước nào khác → **A**.", "more people dying than any other country", 2, [("most severe loss of life", "more people dying than any other country", "Thương vong nặng nề nhất")]),
                lq(p3_lines, "c18t2-lq29", 29, "UK", "C", "Part 3 — Matching", "Tỷ lệ tử vong tăng gấp đôi, đặc biệt tỷ lệ cao người dưới 25 tuổi → **C**.", "unusually high percentage of people under the age of 25", 2, [("deaths of young people", "mortality rate... people under the age of 25", "Tăng tử vong ở người trẻ")]),
                lq(p3_lines, "c18t2-lq30", 30, "USA", "F", "Part 3 — Matching", "Tuyết phủ tới tháng 3 ở Virginia và băng trôi trên sông Mississippi chưa từng có → **F** (`harsh winter`).", "ice floating down the Mississippi, which was unprecedented", 2, [("particularly harsh winter", "snowbound until March... ice floating down the Mississippi", "Mùa đông đặc biệt khắc nghiệt")]),
            ],
        },
        # Part 4 Q31-Q40 Pockets Lecture Notes
        {
            "id": "c18t2-lg9",
            "passageOrPartIndex": 3,
            "title": "Questions 31–40: Pockets (Lecture Notes)",
            "questionRange": "31–40",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Write ONE WORD ONLY for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                lq(p4_lines, "c18t2-lq31", 31, "[Reason] They are ______ but can be overlooked by consumers and designers.", "convenient", "Part 4 — Lecture Note", "Chẳng gì tiện lợi (`convenient`) bằng việc bỏ điện thoại/thẻ vào túi.", "nothing is quite as convenient", 3, [("They are ______", "nothing is quite as convenient", "Rất tiện lợi")], acc=["convenient"]),
                lq(p4_lines, "c18t2-lq32", 32, "[Men's clothes] Men started to wear ______ in the 18th century.", "suits", "Part 4 — Lecture Note", "Thế kỷ 18 là thời điểm đồ vest (`suits`) trở nên phổ biến ở nam giới.", "time when suits became popular", 3, [("started to wear ______", "suits became popular", "Đồ vest trở nên phổ biến")], acc=["suits"]),
                lq(p4_lines, "c18t2-lq33", 33, "A ______ sewed pockets into the lining of the garments.", "tailor", "Part 4 — Lecture Note", "Túi được thợ may (`tailor`) may vào lớp lót vải.", "by whichever tailor the customer used", 3, [("A ______ sewed pockets", "sewn... by whichever tailor", "Thợ may")], acc=["tailor"]),
                lq(p4_lines, "c18t2-lq34", 34, "Bigger pockets might be made for men who belonged to a certain type of ______.", "profession", "Part 4 — Lecture Note", "Túi lớn hơn dành cho người thuộc nghề nghiệp (`profession`) như bác sĩ mang dụng cụ y tế.", "someone with a profession who needed to carry", 3, [("type of ______", "someone with a profession", "Nghề nghiệp")], acc=["profession"]),
                lq(p4_lines, "c18t2-lq35", 35, "[Women's clothes] Women's pockets were less ______ than men's.", "visible", "Part 4 — Lecture Note", "Túi phụ nữ ít lộ rõ (`weren't nearly as visible`) hơn túi nam giới.", "weren't nearly as visible", 3, [("less ______", "weren't nearly as visible", "Ít lộ rõ hơn")], acc=["visible"]),
                lq(p4_lines, "c18t2-lq36", 36, "Pockets were produced in pairs using ______ to link them together.", "string", "Part 4 — Lecture Note", "Cặp túi được buộc nối với nhau bằng dây (`tied together with string`).", "tied together with string", 3, [("link them together", "tied together with string", "Nối bằng dây")], acc=["string", "strings"]),
                lq(p4_lines, "c18t2-lq37", 37, "Pockets hung from the women's ______ under skirts and petticoats.", "waist", "Part 4 — Lecture Note", "Phụ nữ buộc túi quanh eo (`around their waist`) treo dưới váy.", "tied the pockets around their waist", 3, [("hung from... ______", "tied... around their waist", "Buộc quanh eo")], acc=["waist", "waists"]),
                lq(p4_lines, "c18t2-lq38", 38, "Items such as ______ could be reached through a gap in the material.", "perfume", "Part 4 — Lecture Note", "Có thể thò tay qua khe váy lấy đồ như nước hoa (`perfume`).", "like their perfume", 3, [("Items such as ______", "whatever they needed, like their perfume", "Ví dụ nước hoa")], acc=["perfume"]),
                lq(p4_lines, "c18t2-lq39", 39, "When dresses changed shape, hidden pockets had a negative effect on the ______ of women.", "image", "Part 4 — Lecture Note", "Váy bó hơn làm túi cộm lên, ảnh hưởng xấu tới hình ảnh/dáng vẻ (`detracted from the woman's image`).", "detracted from the woman's image", 3, [("negative effect on the ______", "detracted from the woman's image", "Ảnh hưởng xấu tới hình ảnh")], acc=["image"]),
                lq(p4_lines, "c18t2-lq40", 40, "Bags called 'pouches' became popular, before women carried a ______.", "handbag", "Part 4 — Lecture Note", "Sau 'pouches' tất yếu dẫn tới túi xách tay (`handbag`) thời hiện đại.", "led on to the handbag of more modern times", 3, [("carried a ______", "led on to the handbag", "Túi xách tay")], acc=["handbag"]),
            ],
        },
    ]

    return {
        "totalQuestions": 40,
        "durationMinutes": 30,
        "description": "Cambridge IELTS 18 Academic — Test 2 Listening (4 Parts, 40 Questions) with verbatim Audioscripts (pp. 104–108) and official Answer Keys (p. 121).",
        "parts": [
            {"id": "c18t2-l-p1", "partNumber": 1, "title": "Part 1: Working at Milo's Restaurants", "context": "A job seeker discusses restaurant benefits, requirements, and two current vacancies at Milo's Restaurants.", "audioUrl": "", "durationSec": 225, "transcript": p1_lines},
            {"id": "c18t2-l-p2", "partNumber": 2, "title": "Part 2: New Housing Development at Nunston (Map)", "context": "Communications Manager Mark Reynolds presents site reasons, public feedback, and the facility map.", "audioUrl": "", "durationSec": 245, "transcript": p2_lines},
            {"id": "c18t2-l-p3", "partNumber": 3, "title": "Part 3: The Laki Eruption of 1783", "context": "Two students, Adam and Michelle, prepare a presentation on the global impacts of the 1783 Icelandic eruption.", "audioUrl": "", "durationSec": 260, "transcript": p3_lines},
            {"id": "c18t2-l-p4", "partNumber": 4, "title": "Part 4: History of Pockets in European Fashion", "context": "An academic presentation tracing how men's and women's pockets evolved from the 18th century to modern handbags.", "audioUrl": "", "durationSec": 270, "transcript": p4_lines},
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
        "id": "cambridge-18-test-2",
        "title": "Cambridge IELTS 18 — Test 2",
        "source": "Cambridge 18",
        "series": "Cambridge",
        "year": 2023,
        "testNumber": 2,
        "module": "Academic",
        "difficulty": "Band 6.5–7.5",
        "description": "Đề thi thật nguyên bản trích xuất trực tiếp từ sách Cambridge IELTS 18 Academic (2023) — Test 2: đủ 3 Reading Passages (40 câu) & 4 Listening Parts kèm Audioscripts nguyên văn (40 câu) và giải thích tiếng Việt chi tiết.",
        "topics": [
            "Stonehenge",
            "Living with AI",
            "Leonardo da Vinci's Ideal City",
            "The Laki Eruption & Pockets",
        ],
        "reading": reading,
        "listening": listening,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(full_test, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH}: Reading={r_cnt} Qs, Listening={l_cnt} Qs")


if __name__ == "__main__":
    main()
