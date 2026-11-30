#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/build_cambridge_18_test_1.py
====================================
Generates public/data/ielts/tests/cambridge-18-test-1.json from the verbatim
Vision-extracted pages of Cambridge IELTS 18 Academic (2023) — Test 1:
  - Reading: 3 Passages (Urban farming, Forest management in Pennsylvania USA,
    Conquering Earth's space junk problem) = 40 Questions (Q1–Q40)
  - Listening: 4 Parts (Transport survey, Becoming a volunteer for ACE,
    Talk on jobs in fashion design, Elephant translocation) = 40 Questions (Q1–Q40)
    with verbatim Audioscripts (pp. 99–103) and official Answer Keys (pp. 119–120).
"""

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

OUT_PATH = Path("public/data/ielts/tests/cambridge-18-test-1.json")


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
    # ---------------- PASSAGE 1: Urban farming (pp. 16–19) ----------------
    p1_paras = _make_paragraphs("c18t1-r-p1", [
        ("A",
         "On top of a striking new exhibition hall in southern Paris, the world's largest urban rooftop farm has started to bear fruit. "
         "Strawberries that are small, intensely flavoured and resplendently red sprout abundantly from large plastic tubes. "
         "Peer inside and you see the tubes are completely hollow, the roots of dozens of strawberry plants dangling down inside them. "
         "From identical vertical tubes nearby burst row upon row of lettuces; near those are aromatic herbs, such as basil, sage and peppermint. "
         "Opposite, in narrow, horizontal trays packed not with soil but with coconut fibre, grow cherry tomatoes, shiny aubergines and brightly coloured chards."),
        ("B",
         "Pascal Hardy, an engineer and sustainable development consultant, began experimenting with vertical farming and aeroponic growing towers – as the soil-free plastic tubes are known – on his Paris apartment block roof five years ago. "
         "The urban rooftop space above the exhibition hall is somewhat bigger: 14,000 square metres and almost exactly the size of a couple of football pitches. "
         "Already, the team of young urban farmers who tend it have picked, in one day, 3,000 lettuces and 150 punnets of strawberries. "
         "When the remaining two thirds of the vast open area are in production, 20 staff will harvest up to 1,000 kg of perhaps 35 different varieties of fruit and vegetables, every day. "
         "'We're not ever, obviously, going to feed the whole city this way,' cautions Hardy. "
         "'In the urban environment you're working with very significant practical constraints, clearly, on what you can do and where. "
         "But if enough unused space can be developed like this, there's no reason why you shouldn't eventually target maybe between 5% and 10% of consumption.'"),
        ("C",
         "Perhaps most significantly, however, this is a real-life showcase for the work of Hardy's flourishing urban agriculture consultancy, Agripolis, which is currently fielding enquiries from around the world to design, build and equip a new breed of soil-free inner-city farm. "
         "'The method's advantages are many,' he says. "
         "'First, I don't much like the fact that most of the fruit and vegetables we eat have been treated with something like 17 different pesticides, or that the intensive farming techniques that produced them are such huge generators of greenhouse gases. "
         "I don't much like the fact, either, that they've travelled an average of 2,000 refrigerated kilometres to my plate, that their quality is so poor, because the varieties are selected for their capacity to withstand such substantial journeys, or that 80% of the price I pay goes to wholesalers and transport companies, not the producers.'"),
        ("D",
         "Produce grown using this soil-free method, on the other hand – which relies solely on a small quantity of water, enriched with organic nutrients, pumped around a closed circuit of pipes, towers and trays – is 'produced up here, and sold locally, just down there. It barely travels at all,' Hardy says. "
         "'You can select crop varieties for their flavour, not their resistance to the transport and storage chain, and you can pick them when they're really at their best, and not before.' "
         "No soil is exhausted, and the water that gently showers the plants' roots every 12 minutes is recycled, so the method uses 90% less water than a classic intensive farm for the same yield."),
        ("E",
         "Urban farming is not, of course, a new phenomenon. "
         "Inner-city agriculture is booming from Shanghai to Detroit and Tokyo to Bangkok. "
         "Strawberries are being grown in disused shipping containers, mushrooms in underground carparks. "
         "Aeroponic farming, he says, is 'virtuous'. "
         "The equipment weighs little, can be installed on almost any flat surface and is cheap to buy: roughly €100 to €150 per square metre. "
         "It is cheap to run, too, consuming a tiny fraction of the electricity used by some techniques."),
        ("F",
         "Produce grown this way typically sells at prices that, while generally higher than those of classic intensive agriculture, are lower than soil-based organic growers. "
         "There are limits to what farmers can grow this way, of course, and much of the produce is suited to the summer months. "
         "'Root vegetables we cannot do, at least not yet,' he says. "
         "'Radishes are OK, but carrots, potatoes, that kind of thing – the roots are simply too long. Fruit trees are obviously not an option. And beans tend to take up a lot of space for not much return.' "
         "Nevertheless, urban farming of the kind being practised in Paris is one part of a bigger and fast-changing picture that is bringing food production closer to our lives."),
    ])

    # ---------------- PASSAGE 2: Forest management in Pennsylvania, USA (pp. 20–24) ----------------
    p2_paras = _make_paragraphs("c18t1-r-p2", [
        ("A",
         "A tree's 'value' depends on several factors including its species, size, form, condition, quality, function, and accessibility, and depends on the management goals for a given forest. "
         "The same tree can be valued very differently by each person who looks at it. "
         "A large, straight black cherry tree has high value as timber to be cut into logs or made into furniture, but for a landowner more interested in wildlife habitat, the real value of that stem (or trunk) may be the food it provides to animals. "
         "Likewise, if the tree suffers from black knot disease, its value for timber decreases, but to a woodworker interested in making bowls, it brings an opportunity for a unique and beautiful piece of art."),
        ("B",
         "In the past, Pennsylvania landowners were solely interested in the value of their trees as high-quality timber. "
         "The norm was to remove the stems of highest quality and leave behind poorly formed trees that were not as well suited to the site where they grew. "
         "This practice, called 'high-grading', has left a legacy of 'low-use wood' in the forests. "
         "Some people even call these 'junk trees', and they are abundant in Pennsylvania. "
         "These trees have lower economic value for traditional timber markets, compete for growth with higher-value trees, shade out desirable regeneration and decrease the health of a stand leaving it more vulnerable to poor weather and disease. "
         "Management that specifically targets low-use wood can help landowners manage these forest health issues, and wood energy markets help promote this."),
        ("C",
         "Wood energy markets can accept less expensive wood material of lower quality than would be suitable for traditional timber markets. "
         "Most wood used for energy in Pennsylvania is used to produce heat or electricity through combustion. "
         "Many schools and hospitals use wood boiler systems to heat and power their facilities, many homes are primarily heated with wood, and some coal plants incorporate wood into their coal streams to produce electricity. "
         "Wood can also be gasified for electrical generation and can even be made into liquid fuels like ethanol and gasoline for lorries and cars. "
         "All these products are made primarily from low-use wood. "
         "Several tree- and plant-cutting approaches, which could greatly improve the long-term quality of a forest, focus strongly or solely on the use of wood for those markets."),
        ("D",
         "One such approach is called a Timber Stand Improvement (TSI) Cut. "
         "In a TSI Cut, really poor-quality tree and plant material is cut down to allow more space, light, and other resources to the highest-valued stems that remain. "
         "Removing invasive plants might be another primary goal of a TSI Cut. "
         "The stems that are left behind might then grow in size and develop more foliage and larger crowns or tops that produce more coverage for wildlife; they have a better chance to regenerate in a less crowded environment. "
         "TSI Cuts can be tailored to one farmer's specific management goals for his or her land."),
        ("E",
         "Another approach that might yield a high amount of low-use wood is a Salvage Cut. "
         "With the many pests and pathogens visiting forests including hemlock wooly adelgid, Asian longhorned beetle, emerald ash borer, and gypsy moth, to name just a few, it is important to remember that those working in the forests can help ease these issues through cutting procedures. "
         "These types of cut reduce the number of sick trees and seek to manage the future spread of a pest problem. "
         "They leave vigorous trees that have stayed healthy enough to survive the outbreak."),
        ("F",
         "A Shelterwood Cut, which only takes place in a mature forest that has already been thinned several times, involves removing all the mature trees when other seedlings have become established. "
         "This then allows the forester to decide which tree species are regenerated. "
         "It leaves a young forest where all trees are at a similar point in their growth. "
         "It can also be used to develop a two-tier forest so that there are two harvests and the money that comes in is spread out over a decade or more."),
        ("G",
         "Thinnings and dense and dead wood removal for fire prevention also center on the production of low-use wood. "
         "However, it is important to remember that some retention of what many would classify as low-use wood is very important. "
         "The tops of trees that have been cut down should be left on the site so that their nutrients cycle back into the soil. "
         "In addition, trees with many cavities are extremely important habitats for insect predators like woodpeckers, bats and small mammals. "
         "They help control problem insects and increase the health and resilience of the forest. "
         "It is also important to remember that not all small trees are low-use. "
         "For example, many species like hawthorn provide food for wildlife. "
         "Finally, rare species of trees in a forest should also stay behind as they add to its structural diversity."),
    ])

    # ---------------- PASSAGE 3: Conquering Earth's space junk problem (pp. 25–28) ----------------
    p3_paras = _make_paragraphs("c18t1-r-p3", [
        ("A",
         "Last year, commercial companies, military and civil departments and amateurs sent more than 400 satellites into orbit, over four times the yearly average in the previous decade. "
         "Numbers could rise even more sharply if leading space companies follow through on plans to deploy hundreds to thousands of large constellations of satellites to space in the next few years. "
         "All that traffic can lead to disaster. "
         "Ten years ago, a US commercial Iridium satellite smashed into an inactive Russian communications satellite called Cosmos-2251, creating thousands of new pieces of space shrapnel that now threaten other satellites in low Earth orbit – the zone stretching up to 2,000 kilometres in altitude. "
         "Altogether, there are roughly 20,000 human-made objects in orbit, from working satellites to small rocket pieces. "
         "And satellite operators can't steer away from every potential crash, because each move consumes time and fuel that could otherwise be used for the spacecraft's main job."),
        ("B",
         "Concern about space junk goes back to the beginning of the satellite era, but the number of objects in orbit is rising so rapidly that researchers are investigating new ways of attacking the problem. "
         "Several teams are trying to improve methods for assessing what is in orbit, so that satellite operators can work more efficiently in ever-more-crowded space. "
         "Some researchers are now starting to compile a massive data set that includes the best possible information on where everything is in orbit. "
         "Others are developing taxonomies of space debris – working on measuring properties such as the shape and size of an object, so that satellite operators know how much to worry about what's coming their way. "
         "The alternative, many say, is unthinkable. "
         "Just a few uncontrolled space crashes could generate enough debris to set off a runaway cascade of fragments, rendering near-Earth space unusable. "
         "'If we go on like this, we will reach a point of no return,' says Carolin Frueh, an astrodynamical researcher at Purdue University in West Lafayette, Indiana."),
        ("C",
         "Even as our ability to monitor space objects increases, so too does the total number of items in orbit. "
         "That means companies, governments and other players in space are collaborating in new ways to avoid a shared threat. "
         "International groups such as the Inter-Agency Space Debris Coordination Committee have developed guidelines on space sustainability. "
         "Those include inactivating satellites at the end of their useful life by venting pressurised materials or leftover fuel that might lead to explosions. "
         "The intergovernmental groups also advise lowering satellites deep enough into the atmosphere that they will burn up or disintegrate within 25 years. "
         "But so far, only about half of all missions have abided by this 25-year goal, says Holger Krag, head of the European Space Agency's space-debris office in Darmstadt, Germany. "
         "Operators of the planned large constellations of satellites say they will be responsible stewards in their enterprises in space, but Krag worries that problems could increase, despite their best intentions. "
         "'What happens to those that fail or go bankrupt?' he asks. 'They are probably not going to spend money to remove their satellites from space.'"),
        ("D",
         "In theory, given the vastness of space, satellite operators should have plenty of room for all these missions to fly safely without ever nearing another object. "
         "So some scientists are tackling the problem of space junk by trying to find out where all the debris is to a high degree of precision. "
         "That would alleviate the need for many of the unnecessary manoeuvres that are carried out to avoid potential collisions. "
         "'If you knew precisely where everything was, you would almost never have a problem,' says Marlon Sorge, a space-debris specialist at the Aerospace Corporation in El Segundo, California."),
        ("E",
         "The field is called space traffic management, because it's similar to managing traffic on the roads or in the air. "
         "Think about a busy day at an airport, says Moriba Jah, an astrodynamicist at the University of Texas at Austin: planes line up in the sky, landing and taking off close to one another in a carefully choreographed routine. "
         "Air-traffic controllers know the location of the planes down to one metre in accuracy. "
         "The same can't be said for space debris. "
         "Not all objects in orbit are known, and even those included in databases are not tracked consistently."),
        ("F",
         "An additional problem is that there is no authoritative catalogue that accurately lists the orbits of all known space debris. "
         "Jah illustrates this with a web-based database that he has developed. "
         "It draws on several sources, such as catalogues maintained by the US and Russian governments, to visualise where objects are in space. "
         "When he types in an identifier for a particular space object, the database draws a purple line to designate its orbit. "
         "Only this doesn't quite work for a number of objects, such as a Russian rocket body designated in the database as object number 32280. "
         "When Jah enters that number, the database draws two purple lines: the US and Russian sources contain two completely different orbits for the same object. "
         "Jah says that it is almost impossible to tell which is correct, unless a third source of information made it possible to cross-correlate. "
         "Jah describes himself as a space environmentalist: 'I want to make space a place that is safe to operate, that is free and useful for generations to come.' "
         "Until that happens, he argues, the space community will continue devolving into a tragedy in which all spaceflight operators are polluting a common resource."),
    ])

    def rq(p_paras, qid, num, prompt, ans, rule, reason_vi, needle, idx, paraphrases, distractor="", opts=None, acc=None):
        ev_id, ev_q = _find_sent_id(p_paras, needle)
        return _q(qid, num, prompt, ans, rule, reason_vi, ev_id, ev_q, idx, paraphrases, distractor, opts, acc)

    groups = [
        # P1 Q1-Q3 Sentence Completion
        {
            "id": "c18t1-rg1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–3: Sentence Completion (Urban farming in Paris)",
            "questionRange": "1–3",
            "type": "fill-blank",
            "instruction": "Complete the sentences below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.",
            "wordLimit": "NO MORE THAN TWO WORDS AND/OR A NUMBER",
            "questions": [
                rq(p1_paras, "c18t1-rq1", 1, "Vertical tubes are used to grow strawberries, ______ and herbs.", "lettuces",
                   "Sentence Completion", "Đoạn A nói rõ từ các ống thẳng đứng mọc ra xà lách (`lettuces`), gần đó là các loại rau thơm (`herbs`).",
                   "burst row upon row of lettuces", 0, [("Vertical tubes are used to grow", "From identical vertical tubes nearby burst row upon row of lettuces", "Trồng xà lách trong ống thẳng đứng")], acc=["lettuces"]),
                rq(p1_paras, "c18t1-rq2", 2, "There will eventually be a daily harvest of as much as ______ in weight of fruit and vegetables.", "1,000 kg",
                   "Sentence Completion", "Đoạn B nêu khi 2/3 diện tích còn lại đi vào sản xuất, 20 nhân viên sẽ thu hoạch tới `1,000 kg` trái cây và rau quả mỗi ngày.",
                   "harvest up to 1,000 kg", 0, [("as much as ______ in weight", "up to 1,000 kg", "Khối lượng tối đa 1.000 kg/ngày")], acc=["1,000 kg", "1000 kg", "1,000kg", "1000kg"]),
                rq(p1_paras, "c18t1-rq3", 3, "It may be possible that the farm's produce will account for as much as 10% of the city's ______ overall.", "consumption",
                   "Sentence Completion", "Đoạn B trích lời Hardy: hoàn toàn có thể nhắm tới khoảng 5% đến 10% lượng tiêu thụ (`consumption`) của thành phố.",
                   "between 5% and 10% of consumption", 0, [("as much as 10%", "between 5% and 10% of consumption", "Tới 10% lượng tiêu thụ thực phẩm")], acc=["consumption", "food consumption"]),
            ],
        },
        # P1 Q4-Q7 Table Completion
        {
            "id": "c18t1-rg2",
            "passageOrPartIndex": 0,
            "title": "Questions 4–7: Table Completion (Intensive vs Aeroponic Urban Farming)",
            "questionRange": "4–7",
            "type": "fill-blank",
            "instruction": "Complete the table below. Choose ONE WORD ONLY from the passage for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                rq(p1_paras, "c18t1-rq4", 4, "[Intensive farming — Growth] wide range of ______ used", "pesticides",
                   "Table Completion (ONE WORD)", "Đoạn C nêu hầu hết rau quả thông thường bị xử lý bằng khoảng 17 loại thuốc trừ sâu (`pesticides`).",
                   "17 different pesticides", 0, [("wide range of ______", "17 different pesticides", "Nhiều loại thuốc trừ sâu khác nhau")], acc=["pesticides"]),
                rq(p1_paras, "c18t1-rq5", 5, "[Intensive farming — Selection] varieties of fruit and vegetables chosen that can survive long ______", "journeys",
                   "Table Completion (ONE WORD)", "Đoạn C ghi giống cây bị chọn vì khả năng chịu đựng những hành trình dài (`substantial journeys`).",
                   "withstand such substantial journeys", 0, [("survive long ______", "withstand such substantial journeys", "Chịu được chặng vận chuyển dài")], acc=["journeys"]),
                rq(p1_paras, "c18t1-rq6", 6, "[Intensive farming — Sale] ______ receive very little of overall income", "producers",
                   "Table Completion (ONE WORD)", "Đoạn C nêu 80% số tiền trả đi về tay nhà bán buôn và công ty vận tải, không phải người sản xuất (`producers`).",
                   "not the producers", 0, [("receive very little of overall income", "80% of the price I pay goes to wholesalers... not the producers", "Người sản xuất nhận rất ít")], acc=["producers"]),
                rq(p1_paras, "c18t1-rq7", 7, "[Aeroponic urban farming — Selection] produce chosen because of its ______", "flavour",
                   "Table Completion (ONE WORD)", "Đoạn D trích lời Hardy: có thể chọn giống cây vì hương vị (`flavour`) chứ không phải độ bền vận chuyển.",
                   "select crop varieties for their flavour", 0, [("chosen because of its ______", "select crop varieties for their flavour", "Chọn giống vì hương vị")], acc=["flavour", "flavor"]),
            ],
        },
        # P1 Q8-Q13 TFNG
        {
            "id": "c18t1-rg3",
            "passageOrPartIndex": 0,
            "title": "Questions 8–13: True / False / Not Given",
            "questionRange": "8–13",
            "type": "tfng",
            "instruction": "Do the following statements agree with the information given in Reading Passage 1? Choose TRUE, FALSE or NOT GIVEN.",
            "questions": [
                rq(p1_paras, "c18t1-rq8", 8, "Urban farming can take place above or below ground.", "TRUE",
                   "TFNG (True)", "Đoạn A nói trang trại trên mái nhà (above ground) và đoạn E nói nấm được trồng trong bãi đỗ xe ngầm (`underground carparks` = below ground).",
                   "mushrooms in underground carparks", 0, [("above or below ground", "rooftop farm... underground carparks", "Trên mái nhà và dưới bãi đỗ xe ngầm")]),
                rq(p1_paras, "c18t1-rq9", 9, "Some of the equipment used in aeroponic farming can be made by hand.", "NOT GIVEN",
                   "TFNG (Not Given)", "Đoạn E chỉ nói thiết bị nhẹ, dễ lắp đặt và rẻ để mua (€100–€150/m²), hoàn toàn không đề cập có làm thủ công bằng tay được không.",
                   "The equipment weighs little, can be installed on almost any flat surface and is cheap to buy", 0, [("made by hand", "equipment weighs little... cheap to buy", "Không nhắc việc tự chế tạo bằng tay")]),
                rq(p1_paras, "c18t1-rq10", 10, "Urban farming relies more on electricity than some other types of farming.", "FALSE",
                   "TFNG (False)", "Đoạn E nói ngược lại: kỹ thuật khí canh chỉ tiêu thụ một phần rất nhỏ điện năng so với vài kỹ thuật khác (`consuming a tiny fraction of the electricity used by some techniques`).",
                   "consuming a tiny fraction of the electricity used by some techniques", 0, [("relies more on electricity", "consuming a tiny fraction of the electricity", "Chỉ tiêu thụ phần nhỏ điện năng, không phải nhiều hơn")]),
                rq(p1_paras, "c18t1-rq11", 11, "Fruit and vegetables grown on an aeroponic urban farm are cheaper than traditionally grown organic produce.", "TRUE",
                   "TFNG (True)", "Đoạn F nói nông sản khí canh bán giá thấp hơn so với nhà trồng hữu cơ trên đất (`lower than soil-based organic growers`).",
                   "lower than soil-based organic growers", 0, [("cheaper than traditionally grown organic produce", "prices... are lower than soil-based organic growers", "Giá thấp hơn nông sản hữu cơ trồng đất")]),
                rq(p1_paras, "c18t1-rq12", 12, "Most produce can be grown on an aeroponic urban farm at any time of the year.", "FALSE",
                   "TFNG (False)", "Đoạn F nêu rõ phần lớn nông sản chỉ phù hợp với các tháng mùa hè (`much of the produce is suited to the summer months`), trái với 'bất cứ lúc nào trong năm'.",
                   "much of the produce is suited to the summer months", 0, [("at any time of the year", "suited to the summer months", "Chỉ phù hợp mùa hè, không phải quanh năm")]),
                rq(p1_paras, "c18t1-rq13", 13, "Beans take longer to grow on an urban farm than other vegetables.", "NOT GIVEN",
                   "TFNG (Not Given)", "Đoạn F chỉ nói đậu chiếm nhiều diện tích mà lợi nhuận thấp (`take up a lot of space for not much return`), không hề nhắc thời gian sinh trưởng lâu hơn.",
                   "beans tend to take up a lot of space for not much return", 0, [("take longer to grow", "take up a lot of space for not much return", "Chỉ nhắc tốn diện tích, không so sánh thời gian")]),
            ],
        },
        # P2 Q14-Q18 Matching Paragraph Info
        {
            "id": "c18t1-rg4",
            "passageOrPartIndex": 1,
            "title": "Questions 14–18: Matching Paragraph Information",
            "questionRange": "14–18",
            "type": "matching-info",
            "instruction": "Reading Passage 2 has seven paragraphs, A–G. Which paragraph contains the following information? NB You may use any letter more than once.",
            "sharedOptions": [{"key": k, "label": f"Paragraph {k}"} for k in ("A", "B", "C", "D", "E", "F", "G")],
            "questions": [
                rq(p2_paras, "c18t1-rq14", 14, "bad outcomes for a forest when people focus only on its financial reward", "B",
                   "Matching Info", "Đoạn B mô tả chủ đất trước đây chỉ quan tâm gỗ chất lượng cao ('high-grading'), để lại cây xấu cạnh tranh dinh dưỡng, che bóng tái sinh và giảm sức khỏe rừng → **B**.",
                   "solely interested in the value of their trees as high-quality timber", 1, [("bad outcomes... financial reward", "high-grading... decrease the health of a stand", "Hậu quả xấu khi chỉ chặt cây giá trị cao")]),
                rq(p2_paras, "c18t1-rq15", 15, "reference to the aspects of any tree that contribute to its worth", "A",
                   "Matching Info", "Đoạn A liệt kê các yếu tố tạo nên giá trị của cây: loài, kích thước, hình dáng, tình trạng, chất lượng, chức năng và khả năng tiếp cận → **A**.",
                   "depends on several factors including its species, size, form, condition", 1, [("aspects... contribute to its worth", "value depends on several factors including its species, size...", "Các yếu tố quyết định giá trị cây")]),
                rq(p2_paras, "c18t1-rq16", 16, "mention of the potential use of wood to help run vehicles", "C",
                   "Matching Info", "Đoạn C nêu gỗ có thể chế thành nhiên liệu lỏng như ethanol và xăng cho xe tải và ô tô (`lorries and cars`) → **C**.",
                   "liquid fuels like ethanol and gasoline for lorries and cars", 1, [("help run vehicles", "liquid fuels like ethanol and gasoline for lorries and cars", "Nhiên liệu chạy xe tải và ô tô")]),
                rq(p2_paras, "c18t1-rq17", 17, "examples of insects that attack trees", "E",
                   "Matching Info", "Đoạn E nêu ví dụ các loài côn trùng gây hại cây: hemlock wooly adelgid, Asian longhorned beetle, emerald ash borer, gypsy moth → **E**.",
                   "hemlock wooly adelgid, Asian longhorned beetle, emerald ash borer", 1, [("insects that attack trees", "pests and pathogens... Asian longhorned beetle, emerald ash borer", "Ví dụ côn trùng phá hại cây")]),
                rq(p2_paras, "c18t1-rq18", 18, "an alternative name for trees that produce low-use wood", "B",
                   "Matching Info", "Đoạn B nói một số người còn gọi những cây gỗ chất lượng thấp này là `'junk trees'` (cây rác) → **B**.",
                   "Some people even call these 'junk trees'", 1, [("alternative name", "Some people even call these 'junk trees'", "Tên gọi khác: junk trees")]),
            ],
        },
        # P2 Q19-Q21 Matching Timber Cuts
        {
            "id": "c18t1-rg5",
            "passageOrPartIndex": 1,
            "title": "Questions 19–21: Matching Timber Cuts",
            "questionRange": "19–21",
            "type": "matching-info",
            "instruction": "Match each purpose (Questions 19–21) with the correct timber cut, A, B or C. NB You may use any letter more than once.",
            "sharedOptions": [
                {"key": "A", "label": "a TSI Cut"},
                {"key": "B", "label": "a Salvage Cut"},
                {"key": "C", "label": "a Shelterwood Cut"},
            ],
            "questions": [
                rq(p2_paras, "c18t1-rq19", 19, "to remove trees that are diseased", "B",
                   "Matching Features", "Đoạn E mô tả Salvage Cut giúp giảm số cây bị bệnh (`reduce the number of sick trees`) và kiểm soát lây lan sâu bệnh → **B**.",
                   "reduce the number of sick trees", 1, [("trees that are diseased", "sick trees", "Cây bị bệnh")]),
                rq(p2_paras, "c18t1-rq20", 20, "to generate income across a number of years", "C",
                   "Matching Features", "Đoạn F nêu Shelterwood Cut giúp tạo rừng hai tầng để có 2 đợt thu hoạch và trải đều dòng tiền thu về qua hơn một thập kỷ → **C**.",
                   "money that comes in is spread out over a decade or more", 1, [("income across a number of years", "money that comes in is spread out over a decade or more", "Dòng tiền trải dài trên 10 năm")]),
                rq(p2_paras, "c18t1-rq21", 21, "to create a forest whose trees are close in age", "C",
                   "Matching Features", "Đoạn F nêu Shelterwood Cut để lại khu rừng non nơi mọi cây ở cùng giai đoạn phát triển (`at a similar point in their growth`) → **C**.",
                   "all trees are at a similar point in their growth", 1, [("close in age", "at a similar point in their growth", "Cùng giai đoạn phát triển / xấp xỉ tuổi")]),
            ],
        },
        # P2 Q22-Q26 Sentence Completion
        {
            "id": "c18t1-rg6",
            "passageOrPartIndex": 1,
            "title": "Questions 22–26: Sentence Completion",
            "questionRange": "22–26",
            "type": "fill-blank",
            "instruction": "Complete the sentences below. Choose ONE WORD ONLY from the passage for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                rq(p2_paras, "c18t1-rq22", 22, "Some dead wood is removed to avoid the possibility of ______.", "fire",
                   "Sentence Completion", "Đoạn G câu 1 nêu việc dọn gỗ chết để phòng chống cháy rừng (`for fire prevention`).",
                   "dead wood removal for fire prevention", 1, [("avoid the possibility of ______", "for fire prevention", "Phòng chống cháy rừng")], acc=["fire"]),
                rq(p2_paras, "c18t1-rq23", 23, "The ______ from the tops of cut trees can help improve soil quality.", "nutrients",
                   "Sentence Completion", "Đoạn G ghi ngọn cây chặt xuống nên để lại tại chỗ để chất dinh dưỡng (`nutrients`) quay lại đất.",
                   "so that their nutrients cycle back into the soil", 1, [("help improve soil quality", "nutrients cycle back into the soil", "Dinh dưỡng tuần hoàn về đất")], acc=["nutrients"]),
                rq(p2_paras, "c18t1-rq24", 24, "Some damaged trees should be left, as their ______ provide habitats for a range of creatures.", "cavities",
                   "Sentence Completion", "Đoạn G ghi cây có nhiều hốc (`cavities`) là môi trường sống cực kỳ quan trọng cho chim gõ kiến, dơi và thú nhỏ.",
                   "trees with many cavities are extremely important habitats", 1, [("provide habitats", "cavities are extremely important habitats", "Hốc cây làm nơi trú ẩn")], acc=["cavities"]),
                rq(p2_paras, "c18t1-rq25", 25, "Some trees that are small, such as ______, are a source of food for animals and insects.", "hawthorn",
                   "Sentence Completion", "Đoạn G nêu ví dụ loài cây nhỏ như sơn trà (`hawthorn`) cung cấp thức ăn cho động vật hoang dã.",
                   "many species like hawthorn provide food for wildlife", 1, [("such as ______", "species like hawthorn", "Ví dụ cây hawthorn")], acc=["hawthorn"]),
                rq(p2_paras, "c18t1-rq26", 26, "Any trees that are ______ should be left to grow, as they add to the variety of species in the forest.", "rare",
                   "Sentence Completion", "Đoạn G câu cuối khẳng định các loài cây quý hiếm (`rare`) nên được giữ lại vì tăng sự đa dạng cấu trúc.",
                   "rare species of trees in a forest should also stay behind", 1, [("left to grow", "should also stay behind", "Nên được giữ lại")], acc=["rare"]),
            ],
        },
        # P3 Q27-Q31 Matching Section Info
        {
            "id": "c18t1-rg7",
            "passageOrPartIndex": 2,
            "title": "Questions 27–31: Matching Section Information",
            "questionRange": "27–31",
            "type": "matching-info",
            "instruction": "Reading Passage 3 has six sections, A–F. Which section contains the following information?",
            "sharedOptions": [{"key": k, "label": f"Section {k}"} for k in ("A", "B", "C", "D", "E", "F")],
            "questions": [
                rq(p3_paras, "c18t1-rq27", 27, "a reference to the cooperation that takes place to try and minimise risk", "C",
                   "Matching Info", "Đoạn C nêu các công ty, chính phủ và tổ chức không gian đang hợp tác theo cách mới (`collaborating in new ways`) để tránh mối đe dọa chung → **C**.",
                   "collaborating in new ways to avoid a shared threat", 2, [("cooperation... minimise risk", "collaborating in new ways to avoid a shared threat", "Hợp tác giảm thiểu mối đe dọa chung")]),
                rq(p3_paras, "c18t1-rq28", 28, "an explanation of a person's aims", "F",
                   "Matching Info", "Đoạn F trích mục tiêu của Moriba Jah: `'I want to make space a place that is safe to operate, that is free and useful for generations to come.'` → **F**.",
                   "I want to make space a place that is safe to operate", 2, [("a person's aims", "I want to make space a place that is safe...", "Mục tiêu cá nhân của Jah")]),
                rq(p3_paras, "c18t1-rq29", 29, "a description of a major collision that occurred in space", "A",
                   "Matching Info", "Đoạn A mô tả vụ va chạm lớn 10 năm trước giữa vệ tinh Iridium (Mỹ) và Cosmos-2251 (Nga) tạo hàng nghìn mảnh vỡ → **A**.",
                   "Iridium satellite smashed into an inactive Russian communications satellite", 2, [("major collision", "smashed into... creating thousands of new pieces", "Vụ va chạm lớn trên quỹ đạo")]),
                rq(p3_paras, "c18t1-rq30", 30, "a comparison between tracking objects in space and the efficiency of a transportation system", "E",
                   "Matching Info", "Đoạn E so sánh việc kiểm soát không lưu sân bay chính xác tới từng mét với việc theo dõi rác vũ trụ thiếu đồng nhất → **E**.",
                   "Air-traffic controllers know the location of the planes down to one metre", 2, [("efficiency of a transportation system", "busy day at an airport... air-traffic controllers", "So sánh với hệ thống kiểm soát không lưu")]),
                rq(p3_paras, "c18t1-rq31", 31, "a reference to efforts to classify space junk", "B",
                   "Matching Info", "Đoạn B nhắc nỗ lực xây dựng hệ thống phân loại rác vũ trụ (`developing taxonomies of space debris`) theo hình dạng và kích thước → **B**.",
                   "developing taxonomies of space debris", 2, [("classify space junk", "developing taxonomies of space debris", "Phân loại rác vũ trụ")]),
            ],
        },
        # P3 Q32-Q35 Summary Completion
        {
            "id": "c18t1-rg8",
            "passageOrPartIndex": 2,
            "title": "Questions 32–35: Summary Completion (IADC Guidelines)",
            "questionRange": "32–35",
            "type": "fill-blank",
            "instruction": "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                rq(p3_paras, "c18t1-rq32", 32, "The committee gives advice on how the ______ of space can be achieved.", "sustainability",
                   "Summary Completion", "Đoạn C viết ủy ban đã phát triển các hướng dẫn về tính bền vững của không gian (`space sustainability`).",
                   "developed guidelines on space sustainability", 2, [("advice on how the ______ of space", "guidelines on space sustainability", "Hướng dẫn về tính bền vững không gian")], acc=["sustainability"]),
                rq(p3_paras, "c18t1-rq33", 33, "When satellites are no longer active, any unused ______ or pressurised material...", "fuel",
                   "Summary Completion", "Đoạn C ghi xả bỏ vật liệu chịu áp hoặc nhiên liệu thừa (`leftover fuel`).",
                   "venting pressurised materials or leftover fuel", 2, [("unused ______", "leftover fuel", "Nhiên liệu còn thừa")], acc=["fuel"]),
                rq(p3_paras, "c18t1-rq34", 34, "...or pressurised material that could cause ______ should be removed.", "explosions",
                   "Summary Completion", "Đoạn C viết những vật liệu đó có thể dẫn tới các vụ nổ (`might lead to explosions`).",
                   "that might lead to explosions", 2, [("could cause ______", "might lead to explosions", "Có thể gây nổ")], acc=["explosions"]),
                rq(p3_paras, "c18t1-rq35", 35, "Holger Krag points out that the operators that become ______ are unlikely to prioritise removing their satellites.", "bankrupt",
                   "Summary Completion", "Đoạn C trích câu hỏi của Krag: điều gì xảy ra với các công ty thất bại hoặc phá sản (`go bankrupt`)?",
                   "What happens to those that fail or go bankrupt?", 2, [("become ______", "go bankrupt", "Phá sản")], acc=["bankrupt"]),
            ],
        },
        # P3 Q36-Q40 Matching People
        {
            "id": "c18t1-rg9",
            "passageOrPartIndex": 2,
            "title": "Questions 36–40: Matching People",
            "questionRange": "36–40",
            "type": "matching-info",
            "instruction": "Match each statement (Questions 36–40) with the correct person, A, B, C or D. NB You may use any letter more than once.",
            "sharedOptions": [
                {"key": "A", "label": "Carolin Frueh"},
                {"key": "B", "label": "Holger Krag"},
                {"key": "C", "label": "Marlon Sorge"},
                {"key": "D", "label": "Moriba Jah"},
            ],
            "questions": [
                rq(p3_paras, "c18t1-rq36", 36, "Knowing the exact location of space junk would help prevent any possible danger.", "C",
                   "Matching People", "Đoạn D trích Marlon Sorge: `'If you knew precisely where everything was, you would almost never have a problem.'` → **C**.",
                   "If you knew precisely where everything was", 2, [("exact location... prevent danger", "knew precisely where everything was, you would almost never have a problem", "Biết vị trí chính xác sẽ hầu như không gặp sự cố")]),
                rq(p3_paras, "c18t1-rq37", 37, "Space should be available to everyone and should be preserved for the future.", "D",
                   "Matching People", "Đoạn F trích Moriba Jah: muốn không gian an toàn, tự do và hữu ích cho các thế hệ mai sau → **D**.",
                   "free and useful for generations to come", 2, [("preserved for the future", "useful for generations to come", "Gìn giữ cho các thế hệ tương lai")]),
                rq(p3_paras, "c18t1-rq38", 38, "A recommendation regarding satellites is widely ignored.", "B",
                   "Matching People", "Đoạn C trích Holger Krag: tới nay chỉ khoảng một nửa số sứ mệnh tuân thủ khuyến nghị 25 năm → **B**.",
                   "only about half of all missions have abided by this 25-year goal", 2, [("recommendation... widely ignored", "only about half of all missions have abided by", "Khoảng một nửa không tuân thủ khuyến nghị")]),
                rq(p3_paras, "c18t1-rq39", 39, "There is conflicting information about where some satellites are in space.", "D",
                   "Matching People", "Đoạn F mô tả cơ sở dữ liệu của Moriba Jah cho thấy nguồn Mỹ và Nga ghi 2 quỹ đạo hoàn toàn khác nhau cho cùng vật thể 32280 → **D**.",
                   "US and Russian sources contain two completely different orbits", 2, [("conflicting information", "two completely different orbits for the same object", "Hai quỹ đạo mâu thuẫn cho cùng một vật thể")]),
                rq(p3_paras, "c18t1-rq40", 40, "There is a risk we will not be able to undo the damage that occurs in space.", "A",
                   "Matching People", "Đoạn B trích Carolin Frueh: `'If we go on like this, we will reach a point of no return'` (điểm không thể đảo ngược) → **A**.",
                   "reach a point of no return", 2, [("not be able to undo the damage", "reach a point of no return", "Đến ngưỡng không thể cứu vãn")]),
            ],
        },
    ]

    return {
        "totalQuestions": 40,
        "durationMinutes": 60,
        "description": "Cambridge IELTS 18 Academic — Test 1 Reading (3 Passages, 40 Questions: Urban farming, Forest management in Pennsylvania, Conquering Earth's space junk problem).",
        "passages": [
            {"id": "c18t1-r-p1", "passageNumber": 1, "title": "Urban farming", "subtitle": "In Paris, urban farmers are trying a soil-free approach to agriculture that uses less space and fewer resources.", "topic": "Urban Agriculture", "paragraphs": p1_paras},
            {"id": "c18t1-r-p2", "passageNumber": 2, "title": "Forest management in Pennsylvania, USA", "subtitle": "How managing low-quality wood (also known as low-use wood) for bioenergy can encourage sustainable forest management", "topic": "Forestry & Bioenergy", "paragraphs": p2_paras},
            {"id": "c18t1-r-p3", "passageNumber": 3, "title": "Conquering Earth's space junk problem", "subtitle": "Satellites, rocket shards and collision debris are creating major traffic risks in orbit around the planet.", "topic": "Space Science & Policy", "paragraphs": p3_paras},
        ],
        "questionGroups": groups,
    }


def build_listening() -> Dict[str, Any]:
    # ---------------- PART 1: Transport survey (pp. 10, 99–100) ----------------
    p1_lines = [
        _line("c18t1-l1-s1", "Man", "male", "Excuse me. Would you mind if I asked you some questions? We're doing a survey on transport.", "Xin lỗi, chị có phiền nếu tôi hỏi vài câu không? Chúng tôi đang làm khảo sát về giao thông."),
        _line("c18t1-l1-s2", "Sadie", "female", "Yes, that's OK. My name's Sadie Jones, and I was born in 1991.", "Vâng, được ạ. Tên tôi là Sadie Jones, sinh năm 1991."),
        _line("c18t1-l1-s3", "Man", "male", "So next your postcode, please.", "Tiếp theo cho tôi xin mã bưu điện của chị nhé."),
        _line("c18t1-l1-s4", "Sadie", "female", "It's DW30 7YZ. It's actually in Harborne – Wells isn't far from there, though.", "Là DW30 7YZ. Thực ra nó ở Harborne – dù Wells cũng không xa chỗ đó.", cue=True, qnums=[1]),
        _line("c18t1-l1-s5", "Man", "male", "Right, so now I want to ask you some questions about how you travelled here today. Did you use public transport? OK. And that was today. It's the 24th of April, isn't it?", "Rồi, giờ tôi hỏi về cách chị di chuyển tới đây hôm nay. Chị đi phương tiện công cộng đúng không? Hôm nay là ngày 24 tháng 4 phải không?", cue=True, qnums=[2]),
        _line("c18t1-l1-s6", "Sadie", "female", "Yes. I came by bus. Isn't it the 25th? No, actually, you're right.", "Vâng, tôi đi xe buýt. Chẳng phải hôm nay 25 sao? À không, thực ra anh nói đúng đấy.", distractor=True, qnums=[2]),
        _line("c18t1-l1-s7", "Man", "male", "Ha ha. And what was the reason for your trip today? I can see you've got some shopping with you.", "Ha ha. Lý do chuyến đi hôm nay của chị là gì? Tôi thấy chị có mang đồ mua sắm."),
        _line("c18t1-l1-s8", "Sadie", "female", "Yes. I did some shopping but the main reason I came here was to go to the dentist. Just a check-up.", "Vâng, tôi có mua sắm nhưng lý do chính tôi đến đây là đi khám nha sĩ. Chỉ kiểm tra định kỳ thôi.", cue=True, qnums=[3]),
        _line("c18t1-l1-s9", "Man", "male", "Good. Do you normally travel by bus into the city centre?", "Tốt quá. Chị có thường đi xe buýt vào trung tâm thành phố không?"),
        _line("c18t1-l1-s10", "Sadie", "female", "Yes. I stopped driving in ages ago because parking was so difficult to find and it costs so much. The bus is much more convenient too. It only takes about 30 minutes.", "Có. Tôi bỏ lái xe vào trung tâm từ lâu vì chỗ đỗ xe rất khó tìm và tốn quá nhiều tiền. Xe buýt cũng tiện hơn nhiều, chỉ mất khoảng 30 phút.", cue=True, qnums=[4]),
        _line("c18t1-l1-s11", "Man", "male", "That's good. So where did you start your journey?", "Hay quá. Chị bắt đầu lên xe ở đâu?"),
        _line("c18t1-l1-s12", "Sadie", "female", "At the bus stop on Claxby Street. Yes, C-L-A-X-B-Y.", "Ở trạm xe buýt trên đường Claxby. Đúng rồi, C-L-A-X-B-Y.", cue=True, qnums=[5]),
        _line("c18t1-l1-s13", "Man", "male", "And how satisfied with the service are you? Do you have any complaints?", "Chị hài lòng thế nào với dịch vụ? Có phàn nàn nào không?"),
        _line("c18t1-l1-s14", "Sadie", "female", "Well, as I said, it's very convenient and quick when it's on time, but this morning it was late. Only about 10 minutes, but still.", "Như tôi đã nói, xe rất tiện và nhanh khi đúng giờ, nhưng sáng nay nó bị trễ. Chỉ khoảng 10 phút nhưng vẫn khó chịu.", cue=True, qnums=[6]),
        _line("c18t1-l1-s15", "Man", "male", "Yes, I understand that's annoying. And what about the timetable? Do you have any comments about that?", "Vâng tôi hiểu điều đó rất phiền. Còn lịch trình chạy xe thì sao?"),
        _line("c18t1-l1-s16", "Sadie", "female", "Mmm. I suppose I mainly use the bus during the day, but any time I've been in town in the evening – for dinner or at the cinema – I've noticed you have to wait a long time for a bus – there aren't that many.", "Ừm, tôi chủ yếu đi xe buýt ban ngày, nhưng hễ vào phố buổi tối – ăn tối hay xem phim – tôi thấy phải chờ rất lâu vì không có nhiều chuyến.", cue=True, qnums=[7]),
        _line("c18t1-l1-s17", "Man", "male", "OK, thanks. So now I'd like to ask you about your car use.", "Cảm ơn chị. Giờ tôi xin hỏi về việc dùng ô tô của chị."),
        _line("c18t1-l1-s18", "Sadie", "female", "Well, I have got a car but I don't use it that often. Mainly just to go to the supermarket. My husband uses it at the weekends to go to the golf club.", "Tôi có ô tô nhưng không dùng thường xuyên. Chủ yếu chỉ để đi siêu thị. Chồng tôi dùng cuối tuần để đi câu lạc bộ golf.", cue=True, distractor=True, qnums=[8]),
        _line("c18t1-l1-s19", "Man", "male", "And what about a bicycle? What about the city bikes you can rent? Do you ever use those?", "Còn xe đạp thì sao? Chị có hay dùng xe đạp thuê của thành phố không?"),
        _line("c18t1-l1-s20", "Sadie", "female", "I don't actually have one at the moment. No – I'm not keen on cycling there because of all the pollution. But I would like to get a bike – it would be good to use it to get to work.", "Hiện tôi chưa có xe. Không – tôi không thích đạp xe ở trung tâm vì quá nhiều ô nhiễm. Nhưng tôi vẫn muốn mua một chiếc đi làm.", cue=True, qnums=[9]),
        _line("c18t1-l1-s21", "Man", "male", "So why haven't you got one now?", "Vậy sao giờ chị vẫn chưa mua?"),
        _line("c18t1-l1-s22", "Sadie", "female", "Well, I live in a flat – on the second floor and it doesn't have any storage – so we'd have to leave it in the hall outside the flat.", "Vì tôi sống ở căn hộ tầng hai và không có chỗ chứa đồ nào cả – nên phải để ngoài hành lang căn hộ.", cue=True, qnums=[10]),
    ]

    # ---------------- PART 2: Becoming a volunteer for ACE (pp. 11–12, 100–101) ----------------
    p2_lines = [
        _line("c18t1-l2-s1", "Speaker", "female", "Good evening, everyone. Let me start by welcoming you all to this talk and thanking you for taking the time to consider joining ACE voluntary organisation. ACE offers support to people and services in the local area and we're now looking for more volunteers to help us do this.", "Chào buổi tối mọi người. Cảm ơn các bạn đã dành thời gian cân nhắc tham gia tổ chức tình nguyện ACE."),
        _line("c18t1-l2-s2", "Speaker", "female", "By the way, I hope you're all comfortable – we have brought in extra seats so that no one has to stand, but it does mean that the people at the back of the room may be a bit squashed. We'll only be here for about half an hour so, hopefully, that's OK.", "Nhân tiện, chúng tôi đã kê thêm ghế để không ai phải đứng, nhưng điều đó khiến những người ngồi cuối phòng hơi bị chật chội sát nhau một chút.", cue=True, distractor=True, qnums=[11]),
        _line("c18t1-l2-s3", "Speaker", "female", "One of the first questions we're often asked is how old you need to be to volunteer. Well, you can be as young as 16 or you can be 60 or over; it all depends on what type of voluntary work you want to do. Other considerations, such as reliability, are crucial in voluntary work and age isn't related to these, in our experience.", "Câu hỏi đầu tiên hay gặp là độ tuổi làm tình nguyện. Bạn có thể từ 16 tuổi hoặc trên 60. Những yếu tố khác như sự đáng tin cậy mới cốt lõi và tuổi tác không liên quan tới chúng.", cue=True, distractor=True, qnums=[12]),
        _line("c18t1-l2-s4", "Speaker", "female", "Another question we get asked relates to training. Well, there's plenty of that and it's all face-to-face. What's more, training doesn't end when you start working for us – it takes place before, during and after periods of work. Often, it's run by other experienced volunteers as managers tend to prefer to get on with other things.", "Về đào tạo: hoàn toàn trực tiếp, và không kết thúc khi bạn bắt đầu làm — đào tạo diễn ra trước, trong và sau các đợt làm việc, thường do tình nguyện viên lâu năm phụ trách.", cue=True, distractor=True, qnums=[13]),
        _line("c18t1-l2-s5", "Speaker", "female", "Now, I would ask you to consider a couple of important issues before you decide to apply for voluntary work. We don't worry about why you want to be a volunteer. But it is critical that you have enough hours in the day for whatever role we agree is suitable for you – if being a volunteer becomes stressful then it's best not to do it at all.", "Tôi muốn bạn cân nhắc hai vấn đề quan trọng trước khi nộp đơn. Điều thiết yếu là bạn có đủ thời gian rảnh trong ngày cho vai trò phù hợp.", cue=True, qnums=[14, 15]),
        _line("c18t1-l2-s6", "Speaker", "female", "You may think that your income is important, but we don't ask about that. It's up to you to decide if you can work without earning money. What we value is dedication. Some of our most loyal volunteers earn very little themselves but still give their full energy to the work they do with us.", "Chúng tôi không hỏi về thu nhập của bạn. Điều chúng tôi trân trọng là sự tận tâm/cam kết. Những tình nguyện viên trung thành nhất luôn cống hiến trọn năng lượng.", cue=True, distractor=True, qnums=[14, 15]),
        _line("c18t1-l2-s7", "Speaker", "female", "OK, so let's take a look at some of the work areas that we need volunteers for. You may wish simply to help us raise money. If you have the creativity to come up with an imaginative or novel way of fundraising, we'd be delighted, as standing in the local streets or shops with a collection box can be rather boring!", "Về gây quỹ: nếu bạn có sự sáng tạo để nghĩ ra những cách gây quỹ mới mẻ, độc đáo thì thật tuyệt vời.", cue=True, qnums=[16]),
        _line("c18t1-l2-s8", "Speaker", "female", "One outdoor activity that we need volunteers for is litter collection and for this it's useful if you can walk for long periods, sometimes uphill. Some of our regular collectors are quite elderly, but very active and keen to protect the environment.", "Một hoạt động ngoài trời là nhặt rác — sẽ rất hữu ích nếu bạn có thể đi bộ lâu, đôi khi leo dốc (thể lực tốt).", cue=True, qnums=[17]),
        _line("c18t1-l2-s9", "Speaker", "female", "If you enjoy working with children, we have three vacancies for what are called 'playmates'. These volunteers help children learn about staying healthy through a range of out-of-school activities. You don't need to have children yourself, but it's good if you know something about nutrition and can give clear instructions.", "Với vị trí 'playmates' làm việc cùng trẻ em, bạn không cần có con nhỏ, nhưng sẽ tốt nếu bạn hiểu biết về dinh dưỡng và hướng dẫn rõ ràng.", cue=True, distractor=True, qnums=[18]),
        _line("c18t1-l2-s10", "Speaker", "female", "If that doesn't appeal to you, maybe you would be interested in helping out at our story club for disabled children, especially if you have done some acting. We put on three performances a year based on books they have read and we're always looking for support with the theatrical side of this.", "Hoặc câu lạc bộ kể chuyện cho trẻ khuyết tật, đặc biệt hữu ích nếu bạn từng diễn xuất sân khấu.", cue=True, qnums=[19]),
        _line("c18t1-l2-s11", "Speaker", "female", "The last area I'll mention today is first aid. Volunteers who join this group can end up teaching others in vulnerable groups who may be at risk of injury. Initially, though, your priority will be to take in a lot of information and not forget any important steps or details.", "Lĩnh vực cuối là sơ cứu — ban đầu ưu tiên là tiếp thu nhiều thông tin và không quên các bước hay chi tiết quan trọng (trí nhớ tốt).", cue=True, qnums=[20]),
    ]

    # ---------------- PART 3: Talk on jobs in fashion design (pp. 13–14, 101–102) ----------------
    p3_lines = [
        _line("c18t1-l3-s1", "Hugo", "male", "Hi Chantal. What did you think of the talk, then?", "Chào Chantal. Cậu thấy buổi nói chuyện thế nào?"),
        _line("c18t1-l3-s2", "Chantal", "female", "Hi Hugo. I thought it was good once I'd moved seats. I went early so that I'd get a seat and not have to stand, but then this guy sat right in front of me and he was so tall! It was impossible to see!", "Chào Hugo. Mình thấy hay sau khi đổi chỗ. Mình đi sớm để có ghế, nhưng một anh chàng rất cao ngồi ngay trước mặt chắn tầm nhìn!", cue=True, distractor=True, qnums=[21]),
        _line("c18t1-l3-s3", "Hugo", "male", "Anyway, we know we're going into a really competitive field so it's obvious that we may struggle to get work. Yeah, but it looks like there's a whole range of areas of work that we hadn't even thought of – like fashion journalism, for instance.", "Dù sao mình cũng biết ngành cạnh tranh cao rồi. Nhưng có cả loạt mảng công việc mình chưa từng nghĩ tới — như báo chí thời trang chẳng hạn.", cue=True, distractor=True, qnums=[22]),
        _line("c18t1-l3-s4", "Chantal", "female", "Yeah – I wasn't expecting so many career options. Overall, she kept saying things like 'I know you all think this, but...' It was a bit harsh, though! We know it's a tough industry.", "Ừ, mình cũng không ngờ nhiều lựa chọn nghề vậy. Nhưng cách diễn giả nói hơi gay gắt/bất công! Tụi mình biết đây là ngành khó mà.", cue=True, qnums=[23]),
        _line("c18t1-l3-s5", "Hugo", "male", "Yeah – and we're only first years, after all. We've got a lot to learn.", "Đúng vậy – tụi mình mới năm nhất thôi mà, còn nhiều thứ phải học.", cue=True, qnums=[23]),
        _line("c18t1-l3-s6", "Chantal", "female", "Exactly. Do you think our secondary-school education should have been more career-focused?", "Chính xác. Cậu có nghĩ trường cấp ba nên định hướng nghề nghiệp kỹ hơn không?"),
        _line("c18t1-l3-s7", "Hugo", "male", "Well, we had numerous talks on careers, which was good, but none of them were very inspiring. They could have asked more people like today's speaker to talk to us.", "Trường có nhiều buổi hướng nghiệp nhưng chẳng buổi nào truyền cảm hứng. Đáng lẽ họ nên mời thêm những người như diễn giả hôm nay.", cue=True, qnums=[24]),
        _line("c18t1-l3-s8", "Chantal", "female", "I agree. We were told about lots of different careers – just when we needed to be, but not by the experts who really know stuff.", "Mình đồng ý. Ta được nghe đúng lúc và nhiều ngành, nhưng không phải từ các chuyên gia thực sự am hiểu.", cue=True, distractor=True, qnums=[24]),
        _line("c18t1-l3-s9", "Chantal", "female", "Well, I promised myself that I'd go through this course and keep an open mind till the end.", "Mình tự hứa sẽ học hết khóa và giữ tâm thế cởi mở cho tới cuối khóa rồi mới chọn.", cue=True, qnums=[25]),
        _line("c18t1-l3-s10", "Hugo", "male", "But I think it's better to pick an area of the industry now and then aim to get better and better at it.", "Nhưng mình nghĩ tốt hơn là chọn ngay một mảng từ bây giờ rồi rèn luyện giỏi dần lên.", cue=True, qnums=[25]),
        _line("c18t1-l3-s11", "Hugo", "male", "One thing's for certain, though. From what she said, we'll be unpaid assistants in the industry for quite a long time. I'm prepared for that, aren't you? She knows it's the case – and everyone else says the same.", "Một điều chắc chắn là tụi mình sẽ phải làm trợ lý không lương khá lâu. Mình đã chuẩn bị tinh thần cho việc đó rồi, cậu thì sao? Ai cũng nói vậy mà.", cue=True, qnums=[26]),
        _line("c18t1-l3-s12", "Chantal", "female", "Actually, I'm not going to accept that view. That doesn't mean it has to be true for me.", "Thực ra mình sẽ không chấp nhận quan điểm đó. Không có nghĩa điều đó phải đúng với mình."),
        _line("c18t1-l3-s13", "Hugo", "male", "I thought her first job as a personal dresser for a musician was fascinating. And then he was so mean, telling her she was more interested in her own appearance than his!", "Công việc đầu tiên làm stylist cá nhân cho nhạc sĩ thật thú vị. Rồi ông ta nói thẳng rằng cô ấy quan tâm ngoại hình bản thân hơn cả ngoại hình của ông ta!", cue=True, qnums=[27, 28]),
        _line("c18t1-l3-s14", "Chantal", "female", "But – she did realise he was right about that, which really made me think. And as she said, she should have hidden her negative feelings about him, but she didn't.", "Nhưng cô ấy thừa nhận ông ta nói đúng điểm đó. Và như cô ấy nói, đáng lẽ cô ấy phải giấu cảm xúc tiêu cực về khách hàng đó, nhưng cô ấy đã không giấu.", cue=True, qnums=[27, 28]),
        _line("c18t1-l3-s15", "Chantal", "female", "I guess working in retail as a designer you'd get to find out some useful information, like how big or small the average shopper is.", "Mình đoán làm bán lẻ giúp nhà thiết kế biết vài thông tin hữu ích, như kích cỡ trung bình của khách mua sắm.", distractor=True, qnums=[29, 30]),
        _line("c18t1-l3-s16", "Hugo", "male", "I think that's an issue for manufacturers, not designers. However, it would be useful to know if there's a gap in the market – you know, an item that no one's stocking but that consumers are looking for.", "Cỡ quần áo là việc của nhà sản xuất, không phải nhà thiết kế. Tuy nhiên sẽ rất hữu ích nếu biết khoảng trống thị trường — món đồ chẳng ai bán nhưng khách hàng đang tìm mua.", cue=True, qnums=[29, 30]),
        _line("c18t1-l3-s17", "Hugo", "male", "Yeah. Imagine you worked in an expensive shop and you found out the garments sold there were being returned because they fell apart in the wash!", "Đúng đấy. Tưởng tượng làm ở tiệm đắt tiền và phát hiện quần áo bị khách trả lại vì bị bung hỏng khi giặt!", cue=True, qnums=[29, 30]),
        _line("c18t1-l3-s18", "Chantal", "female", "Yeah, it would be good to know that kind of thing.", "Ừ, biết được loại thông tin đó rất có ích.", cue=True, qnums=[29, 30]),
    ]

    # ---------------- PART 4: Elephant translocation (pp. 15, 102–103) ----------------
    p4_lines = [
        _line("c18t1-l4-s1", "Lecturer", "male", "For my presentation today I want to tell you about how groups of elephants have been moved and settled in new reserves. This is known as translocation and has been carried out in Malawi in Africa in recent years. The reason this is being done is because of overpopulation of elephants in some areas.", "Hôm nay tôi trình bày về việc di dời đàn voi sang khu bảo tồn mới (translocation) tại Malawi ở châu Phi do tình trạng quá tải dân số voi ở một số vùng."),
        _line("c18t1-l4-s2", "Lecturer", "male", "In Malawi's Majete National Park the elephant population had been wiped out by poachers, who killed the elephants for their ivory. But in 2003, the park was restocked and effective law enforcement was introduced. Since then, not a single elephant has been poached. Breeding went so well that there were more elephants than the park could support.", "Tại Vườn Quốc gia Majete, sau năm 2003 khi tái thả voi và thực thi luật chống săn trộm nghiêm ngặt, voi sinh sản rất tốt đến mức vượt sức chứa của công viên."),
        _line("c18t1-l4-s3", "Lecturer", "male", "This led to a number of problems. Firstly, there was more competition for food, which meant that some elephants were suffering from hunger. As there was a limit to the amount of food in the national park, some elephants began looking further afield. Elephants were routinely knocking down fences around the park, which then had to be repaired at a significant cost.", "Điều này gây cạnh tranh thức ăn, khiến voi đói và thường xuyên húc đổ hàng rào quanh công viên, tốn chi phí sửa chữa lớn.", cue=True, qnums=[31]),
        _line("c18t1-l4-s4", "Lecturer", "male", "To solve this problem, the decision was made to move dozens of elephants from Majete National Park to Nkhotakota Wildlife Park, 300 kilometres away. So how did this translocation process work in practice?", "Để giải quyết, người ta quyết định chuyển hàng chục con voi từ Majete sang Khu Bảo tồn Nkhotakota cách 300 km."),
        _line("c18t1-l4-s5", "Lecturer", "male", "Elephants were moved in groups of between eight and twenty, all belonging to one family. Because relationships are very important to elephants, they all had to be moved at the same time.", "Voi được di chuyển theo nhóm 8–20 con, tất cả thuộc cùng một gia đình, vì mối quan hệ bầy đàn rất quan trọng với voi.", cue=True, qnums=[32]),
        _line("c18t1-l4-s6", "Lecturer", "male", "A team of vets and park rangers flew over the park in helicopters and targeted a group, which were rounded up and directed to a designated open plain.", "Đội bác sĩ thú y và kiểm lâm bay trực thăng phía trên, quây một nhóm voi và dẫn chúng ra đồng cỏ trống đã định sẵn.", cue=True, qnums=[33]),
        _line("c18t1-l4-s7", "Lecturer", "male", "The vets then used darts to immobilise the elephants – this was a tricky manoeuvre, as they had to dart the elephants as they were running around. This also had to be done as quickly as possible so as to minimise the stress caused.", "Bác sĩ bắn phi tiêu gây mê — quá trình này phải làm thật nhanh để giảm thiểu căng thẳng cho voi.", cue=True, qnums=[34]),
        _line("c18t1-l4-s8", "Lecturer", "male", "To avoid the risk of suffocation, the team had to make sure none of the elephants were lying on their chests because their lungs could be crushed in this position. So all the elephants had to be placed on their sides.", "Để tránh ngạt thở làm dập phổi nếu nằm sấp ngực, toàn bộ voi phải được lật nằm nghiêng sang một bên hông.", cue=True, qnums=[35]),
        _line("c18t1-l4-s9", "Lecturer", "male", "One person stayed with each elephant while they waited for the vets to do checks. It was very important to keep an eye on their breathing – if there were fewer than six breaths per minute, the elephant would need urgent medical attention.", "Rất quan trọng phải theo dõi liên tục nhịp thở của voi — dưới 6 nhịp/phút phải cấp cứu ngay.", cue=True, qnums=[36]),
        _line("c18t1-l4-s10", "Lecturer", "male", "Collars were fitted to the matriarch in each group so their movements could be tracked in their new home. Measurements were taken of each elephant's tusks – elephants with large tusks would be at greater risk from poachers – and also of their feet. The elephants were then loaded onto trucks and transported to their new home.", "Vòng định vị được gắn lên voi đầu đàn cái. Nhóm đo kích thước ngà và bàn chân của từng con trước khi đưa lên xe tải.", cue=True, qnums=[37]),
        _line("c18t1-l4-s11", "Lecturer", "male", "The elephants translocated to Nkhotakota settled in very well and the project has been a huge success. Employment prospects have improved enormously, contributing to rising living standards for the whole community.", "Voi thích nghi rất tốt ở Nkhotakota. Triển vọng việc làm cải thiện vượt bậc, nâng cao đời sống cả cộng đồng.", cue=True, qnums=[38]),
        _line("c18t1-l4-s12", "Lecturer", "male", "Poaching is no longer an issue, as former poachers are able to find more reliable sources of income. In fact, many of them volunteered to give up their weapons, as they were no longer of any use to them.", "Nạn săn trộm chấm dứt, nhiều kẻ săn trộm cũ tự nguyện giao nộp vũ khí vì không còn dùng tới.", cue=True, qnums=[39]),
        _line("c18t1-l4-s13", "Lecturer", "male", "Their presence is also helping to rebalance Nkhotakota's damaged ecosystem and providing a sustainable conservation model, which could be replicated in other parks. All this has been a big draw for tourism, which contributes five times more than the illegal wildlife trade to GDP, and this is mainly because of the elephants.", "Tất cả tạo sức hút lớn cho du lịch, đóng góp vào GDP gấp 5 lần buôn bán động vật hoang dã trái phép.", cue=True, qnums=[40]),
    ]

    def lq(lines, qid, num, prompt, ans, rule, reason_vi, needle, idx, paraphrases, distractor="", opts=None, acc=None, max_sel=None):
        ev_id, ev_q = _find_line_id(lines, needle)
        return _q(qid, num, prompt, ans, rule, reason_vi, ev_id, ev_q, idx, paraphrases, distractor, opts, acc, max_sel)

    groups = [
        # Part 1 Q1-Q10
        {
            "id": "c18t1-lg1",
            "passageOrPartIndex": 0,
            "title": "Questions 1–10: Transport survey",
            "questionRange": "1–10",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
            "wordLimit": "ONE WORD AND/OR A NUMBER",
            "questions": [
                lq(p1_lines, "c18t1-lq1", 1, "Postcode: ______", "DW30 7YZ", "Part 1 — Postcode", "Sadie đọc rõ mã bưu điện `DW30 7YZ`.", "DW30 7YZ", 0, [("Postcode", "It's DW30 7YZ", "Mã bưu điện")], acc=["DW30 7YZ", "DW307YZ", "dw30 7yz"]),
                lq(p1_lines, "c18t1-lq2", 2, "[Travelling by bus] Date of bus journey: ______", "24 April", "Part 1 — Date Distractor", "Người phỏng vấn hỏi `24th of April`, Sadie nhầm `25th` rồi tự sửa đồng ý là ngày `24(th) April`.", "24th of April", 0, [("Date of bus journey", "24th of April", "Ngày 24 tháng 4")], "Bẫy ngày 25th: Sadie tự đính chính lại là 24th April.", acc=["24 April", "24th April", "April 24", "April 24th", "24th of April"]),
                lq(p1_lines, "c18t1-lq3", 3, "Reason for trip: shopping and visit to the ______", "dentist", "Part 1 — Detail", "Sadie nói lý do chính tới trung tâm là đi nha sĩ (`go to the dentist`).", "go to the dentist", 0, [("visit to the ______", "go to the dentist", "Đi khám nha sĩ")], acc=["dentist"]),
                lq(p1_lines, "c18t1-lq4", 4, "Travelled by bus because cost of ______ too high", "parking", "Part 1 — Reason", "Sadie bỏ lái xe vào trung tâm vì đỗ xe (`parking`) khó tìm và quá đắt.", "parking was so difficult to find and it costs so much", 0, [("cost of ______ too high", "parking... costs so much", "Phí đỗ xe quá đắt")], acc=["parking"]),
                lq(p1_lines, "c18t1-lq5", 5, "Got on bus at ______ Street", "Claxby", "Part 1 — Spelling", "Sadie đánh vần rõ tên đường `C-L-A-X-B-Y` → **Claxby**.", "Claxby Street", 0, [("Got on bus at", "bus stop on Claxby Street", "Đường Claxby")], acc=["Claxby", "claxby"]),
                lq(p1_lines, "c18t1-lq6", 6, "Complaints about bus service: bus today was ______", "late", "Part 1 — Complaint", "Sáng nay xe buýt bị trễ (`late`) khoảng 10 phút.", "this morning it was late", 0, [("bus today was ______", "this morning it was late", "Xe buýt bị trễ")], acc=["late"]),
                lq(p1_lines, "c18t1-lq7", 7, "Complaints about bus service: frequency of buses in the ______", "evening", "Part 1 — Time", "Vào buổi tối (`in the evening`) không có nhiều chuyến nên phải đợi lâu.", "in the evening", 0, [("frequency of buses in the ______", "in the evening... there aren't that many", "Ít chuyến vào buổi tối")], acc=["evening"]),
                lq(p1_lines, "c18t1-lq8", 8, "[Travelling by car] Goes to the ______ by car", "supermarket", "Part 1 — Distractor", "Sadie dùng ô tô chủ yếu đi siêu thị (`supermarket`); `golf club` là nơi chồng cô ấy đi (bẫy!).", "go to the supermarket", 0, [("Goes to the ______", "Mainly just to go to the supermarket", "Đi siêu thị")], "Bẫy người nói khác: golf club là chồng chị đi, không phải Sadie.", acc=["supermarket"]),
                lq(p1_lines, "c18t1-lq9", 9, "[Travelling by bicycle] Dislikes travelling by bike in the city centre because of the ______", "pollution", "Part 1 — Reason", "Sadie không thích đạp xe trong trung tâm vì ô nhiễm (`pollution`).", "because of all the pollution", 0, [("Dislikes... because of", "not keen on... because of all the pollution", "Ngại ô nhiễm không khí")], acc=["pollution"]),
                lq(p1_lines, "c18t1-lq10", 10, "Doesn't own a bike because of a lack of ______", "storage", "Part 1 — Reason", "Căn hộ tầng 2 không có chỗ cất giữ (`storage`) xe đạp.", "doesn't have any storage", 0, [("lack of ______", "doesn't have any storage", "Thiếu chỗ để xe")], acc=["storage"]),
            ],
        },
        # Part 2 Q11-Q13 MCQ
        {
            "id": "c18t1-lg2",
            "passageOrPartIndex": 1,
            "title": "Questions 11–13: Becoming a volunteer for ACE (MCQ)",
            "questionRange": "11–13",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B or C.",
            "questions": [
                lq(p2_lines, "c18t1-lq11", 11, "Why does the speaker apologise about the seats?", "C", "Part 2 — MCQ",
                   "Đã kê thêm ghế nên không ai phải đứng (loại B), nhưng người ngồi cuối phòng hơi bị ngồi ép sát nhau (`a bit squashed`) → **C**.",
                   "people at the back of the room may be a bit squashed", 1, [("very close together", "a bit squashed", "Ngồi ép sát nhau")],
                   opts=[("A", "They are too small."), ("B", "There are not enough of them."), ("C", "Some of them are very close together.")]),
                lq(p2_lines, "c18t1-lq12", 12, "What does the speaker say about the age of volunteers?", "A", "Part 2 — MCQ",
                   "Diễn giả nhấn mạnh các yếu tố khác như độ tin cậy (`reliability`) mới cốt lõi, tuổi tác (16 hay 60+) không liên quan → **A**.",
                   "Other considerations, such as reliability, are crucial", 1, [("less important than other factors", "Other considerations... are crucial and age isn't related", "Tuổi tác kém quan trọng hơn yếu tố khác")],
                   opts=[("A", "The age of volunteers is less important than other factors."), ("B", "Young volunteers are less reliable than older ones."), ("C", "Most volunteers are about 60 years old.")]),
                lq(p2_lines, "c18t1-lq13", 13, "What does the speaker say about training?", "A", "Part 2 — MCQ",
                   "Đào tạo diễn ra trực tiếp (loại C), do tình nguyện viên lâu năm hướng dẫn (loại B), và diễn ra liên tục trước, trong và sau công việc → **A**.",
                   "takes place before, during and after periods of work", 1, [("continuous", "doesn't end... before, during and after", "Liên tục")],
                   opts=[("A", "It is continuous."), ("B", "It is conducted by a manager."), ("C", "It takes place online.")]),
            ],
        },
        # Part 2 Q14-Q15 Choose TWO
        {
            "id": "c18t1-lg3",
            "passageOrPartIndex": 1,
            "title": "Questions 14–15: Choose TWO letters, A–E",
            "questionRange": "14–15",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO issues does the speaker ask the audience to consider before they apply to be volunteers?",
            "questions": [
                lq(p2_lines, "c18t1-lq14", 14, "Select BOTH issues the speaker asks you to consider (Q14 — Choose TWO):", ["B", "E"], "Part 2 — Choose TWO",
                   "Diễn giả nhấn mạnh hai điều: có đủ thời gian rảnh (`enough hours in the day` = **E**) và sự tận tâm/cam kết (`dedication` = **B**). Loại A (`don't ask about income`).",
                   "What we value is dedication", 1, [("level of commitment", "dedication", "Sự tận tâm / cam kết"), ("availability", "enough hours in the day", "Thời gian rảnh sẵn có")],
                   opts=[("A", "their financial situation"), ("B", "their level of commitment"), ("C", "their work experience"), ("D", "their ambition"), ("E", "their availability")], max_sel=2),
            ],
        },
        {
            "id": "c18t1-lg3b",
            "passageOrPartIndex": 1,
            "title": "Question 15: Confirm the Second Issue (paired with Q14)",
            "questionRange": "15",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND issue mentioned alongside commitment (Q14&15: B and E in either order).",
            "questions": [
                lq(p2_lines, "c18t1-lq15", 15, "Besides their level of commitment (B), which second issue is critical before applying?", "E", "Part 2 — Paired Choice",
                   "Vấn đề thứ hai song hành cùng `commitment (B)` là `availability (E)` — có đủ số giờ rảnh trong ngày (`enough hours in the day`).",
                   "critical that you have enough hours in the day", 1, [("their availability", "have enough hours in the day", "Quỹ thời gian rảnh")],
                   opts=[("A", "their financial situation"), ("B", "their level of commitment"), ("C", "their work experience"), ("D", "their ambition"), ("E", "their availability")]),
            ],
        },
        # Part 2 Q16-Q20 Matching Areas
        {
            "id": "c18t1-lg4",
            "passageOrPartIndex": 1,
            "title": "Questions 16–20: Matching Areas of Voluntary Work",
            "questionRange": "16–20",
            "type": "matching-info",
            "instruction": "What does the speaker suggest would be helpful for each area of voluntary work? Choose FIVE answers from the box (A–G).",
            "sharedOptions": [
                {"key": "A", "label": "experience on stage"},
                {"key": "B", "label": "original, new ideas"},
                {"key": "C", "label": "parenting skills"},
                {"key": "D", "label": "an understanding of food and diet"},
                {"key": "E", "label": "retail experience"},
                {"key": "F", "label": "a good memory"},
                {"key": "G", "label": "a good level of fitness"},
            ],
            "questions": [
                lq(p2_lines, "c18t1-lq16", 16, "Fundraising", "B", "Part 2 — Matching", "Cần sự sáng tạo nghĩ ra cách gây quỹ mới mẻ (`imaginative or novel way`) → **B**.", "imaginative or novel way of fundraising", 1, [("original, new ideas", "imaginative or novel way", "Ý tưởng mới lạ, sáng tạo")]),
                lq(p2_lines, "c18t1-lq17", 17, "Litter collection", "G", "Part 2 — Matching", "Cần đi bộ đường dài, đôi khi leo dốc (`walk for long periods, sometimes uphill`) → **G**.", "walk for long periods, sometimes uphill", 1, [("good level of fitness", "walk for long periods, sometimes uphill", "Thể lực tốt")]),
                lq(p2_lines, "c18t1-lq18", 18, "'Playmates'", "D", "Part 2 — Matching", "Không cần làm cha mẹ (loại C), nhưng nên hiểu về dinh dưỡng (`know something about nutrition`) → **D**.", "know something about nutrition", 1, [("understanding of food and diet", "know something about nutrition", "Hiểu biết về dinh dưỡng")], "Bẫy C: 'You don't need to have children yourself'."),
                lq(p2_lines, "c18t1-lq19", 19, "Story club", "A", "Part 2 — Matching", "Hữu ích nếu từng diễn xuất (`done some acting`) hỗ trợ biểu diễn sân khấu (`theatrical side`) → **A**.", "done some acting", 1, [("experience on stage", "done some acting... theatrical side", "Kinh nghiệm diễn xuất sân khấu")]),
                lq(p2_lines, "c18t1-lq20", 20, "First aid", "F", "Part 2 — Matching", "Ưu tiên tiếp thu nhiều thông tin và không quên bước quan trọng (`not forget any important steps`) → **F**.", "not forget any important steps or details", 1, [("a good memory", "take in a lot of information and not forget", "Trí nhớ tốt")]),
            ],
        },
        # Part 3 Q21-Q26 MCQ
        {
            "id": "c18t1-lg5",
            "passageOrPartIndex": 2,
            "title": "Questions 21–26: Talk on jobs in fashion design (MCQ)",
            "questionRange": "21–26",
            "type": "mcq-single",
            "instruction": "Choose the correct letter, A, B or C.",
            "questions": [
                lq(p3_lines, "c18t1-lq21", 21, "What problem did Chantal have at the start of the talk?", "A", "Part 3 — MCQ",
                   "Không phải hết ghế (loại B) hay người bên cạnh nói chuyện (loại C), mà một chàng trai rất cao ngồi ngay trước mặt chắn tầm nhìn → **A**.",
                   "guy sat right in front of me and he was so tall", 2, [("view... was blocked", "sat right in front of me... tall... impossible to see", "Bị che khuất tầm nhìn")],
                   opts=[("A", "Her view of the speaker was blocked."), ("B", "She was unable to find an empty seat."), ("C", "The students next to her were talking.")]),
                lq(p3_lines, "c18t1-lq22", 22, "What were Hugo and Chantal surprised to hear about the job market?", "B", "Part 3 — MCQ",
                   "Cả hai đã biết ngành cạnh tranh (loại A), nhưng bất ngờ vì có quá nhiều mảng công việc đa dạng chưa từng nghĩ tới (`whole range of areas... so many career options`) → **B**.",
                   "whole range of areas of work that we hadn't even thought of", 2, [("more variety... than they had realised", "whole range of areas... hadn't even thought of", "Đa dạng hơn họ nghĩ")],
                   opts=[("A", "It has become more competitive than it used to be."), ("B", "There is more variety in it than they had realised."), ("C", "Some areas of it are more exciting than others.")]),
                lq(p3_lines, "c18t1-lq23", 23, "Hugo and Chantal agree that the speaker's message was", "A", "Part 3 — Agreement",
                   "Chantal nói diễn giả hơi gay gắt (`a bit harsh`), Hugo đồng tình vì họ mới là sinh viên năm nhất còn nhiều điều phải học → **A** (`unfair to them at times`).",
                   "It was a bit harsh, though!", 2, [("unfair to them at times", "a bit harsh... we're only first years", "Đôi lúc hơi khắt khe/bất công")],
                   opts=[("A", "unfair to them at times."), ("B", "hard for them to follow."), ("C", "critical of the industry.")]),
                lq(p3_lines, "c18t1-lq24", 24, "What do Hugo and Chantal criticise about their school careers advice?", "C", "Part 3 — Agreement",
                   "Họ có nhiều buổi (loại B) và đúng thời điểm (loại A), nhưng chê người thuyết trình không phải chuyên gia thực thụ (`not by the experts`) → **C**.",
                   "not by the experts who really know stuff", 2, [("who gave the advice", "not by the experts who really know stuff", "Người đưa ra lời khuyên")],
                   opts=[("A", "when they received the advice"), ("B", "how much advice was given"), ("C", "who gave the advice")]),
                lq(p3_lines, "c18t1-lq25", 25, "When discussing their future, Hugo and Chantal disagree on", "B", "Part 3 — Disagreement",
                   "Chantal muốn học hết khóa rồi mới quyết định (`till the end`), còn Hugo muốn chọn ngay từ bây giờ (`pick an area... now`) → bất đồng về THỜI ĐIỂM chọn nghề → **B**.",
                   "better to pick an area of the industry now", 2, [("when to choose a career", "till the end vs pick an area now", "Thời điểm chọn hướng đi")],
                   opts=[("A", "which is the best career in fashion."), ("B", "when to choose a career in fashion."), ("C", "why they would like a career in fashion.")]),
                lq(p3_lines, "c18t1-lq26", 26, "How does Hugo feel about being an unpaid assistant?", "A", "Part 3 — Attitude",
                   "Hugo chuẩn bị sẵn tinh thần (`I'm prepared for that`) và thừa nhận ai trong ngành cũng nói thực tế là vậy → anh có thái độ thực tế (**A**).",
                   "I'm prepared for that, aren't you?", 2, [("realistic about the practice", "prepared for that... she knows it's the case", "Thực tế, chấp nhận quy luật ngành")],
                   opts=[("A", "He is realistic about the practice."), ("B", "He feels the practice is dishonest."), ("C", "He thinks others want to change the practice.")]),
            ],
        },
        # Part 3 Q27-Q28 Choose TWO
        {
            "id": "c18t1-lg6",
            "passageOrPartIndex": 2,
            "title": "Questions 27–28: Choose TWO letters, A–E",
            "questionRange": "27–28",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO mistakes did the speaker admit she made in her first job?",
            "questions": [
                lq(p3_lines, "c18t1-lq27", 27, "Select BOTH mistakes the speaker admitted making in her first job (Q27 — Choose TWO):", ["B", "E"], "Part 3 — Choose TWO",
                   "Hai sai lầm được thừa nhận: quá chú ý ngoại hình bản thân (`more interested in her own appearance` = **B**) và để lộ cảm xúc tiêu cực với khách (`should have hidden her negative feelings about him, but she didn't` = **E**).",
                   "more interested in her own appearance than his", 2, [("paying too much attention to how she looked", "more interested in her own appearance", "Quá quan tâm vẻ ngoài của mình"), ("openly disliking her client", "should have hidden her negative feelings about him", "Không giấu sự ghét bỏ khách hàng")],
                   opts=[("A", "being dishonest to her employer"), ("B", "paying too much attention to how she looked"), ("C", "expecting to become well known"), ("D", "trying to earn a lot of money"), ("E", "openly disliking her client")], max_sel=2),
            ],
        },
        {
            "id": "c18t1-lg6b",
            "passageOrPartIndex": 2,
            "title": "Question 28: Confirm the Second Mistake (paired with Q27)",
            "questionRange": "28",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND mistake admitted by the speaker (Q27&28: B and E in either order).",
            "questions": [
                lq(p3_lines, "c18t1-lq28", 28, "Besides paying too much attention to her appearance (B), what was her second mistake?", "E", "Part 3 — Paired Choice",
                   "Sai lầm thứ hai là không che giấu cảm xúc tiêu cực đối với vị nhạc sĩ khách hàng → **E** (`openly disliking her client`).",
                   "should have hidden her negative feelings about him, but she didn't", 2, [("openly disliking her client", "should have hidden her negative feelings", "Lộ rõ sự không ưa khách hàng")],
                   opts=[("A", "being dishonest to her employer"), ("B", "paying too much attention to how she looked"), ("C", "expecting to become well known"), ("D", "trying to earn a lot of money"), ("E", "openly disliking her client")]),
            ],
        },
        # Part 3 Q29-Q30 Choose TWO
        {
            "id": "c18t1-lg7",
            "passageOrPartIndex": 2,
            "title": "Questions 29–30: Choose TWO letters, A–E",
            "questionRange": "29–30",
            "type": "mcq-multi",
            "instruction": "Choose TWO letters, A–E. Which TWO pieces of retail information do Hugo and Chantal agree would be useful?",
            "questions": [
                lq(p3_lines, "c18t1-lq29", 29, "Select BOTH pieces of retail information they agree are useful (Q29 — Choose TWO):", ["A", "C"], "Part 3 — Choose TWO",
                   "Loại E (`how big or small` — Hugo bác bỏ). Hai bạn đồng thuận ở **C** (`gap in the market — item no one's stocking`) và **A** (`garments being returned because they fell apart`).",
                   "gap in the market", 2, [("fashion designs people want but can't find", "item that no one's stocking but consumers are looking for", "Thiết kế khách tìm nhưng không ai bán"), ("reasons people return fashion items", "garments... being returned because they fell apart", "Lý do khách trả lại hàng")],
                   opts=[("A", "the reasons people return fashion items"), ("B", "how much time people have to shop for clothes"), ("C", "fashion designs people want but can't find"), ("D", "the best time of year for fashion buying"), ("E", "the most popular fashion sizes")], max_sel=2),
            ],
        },
        {
            "id": "c18t1-lg7b",
            "passageOrPartIndex": 2,
            "title": "Question 30: Confirm the Second Useful Information (paired with Q29)",
            "questionRange": "30",
            "type": "mcq-single",
            "instruction": "Confirm the SECOND piece of useful retail information (Q29&30: A and C in either order).",
            "questions": [
                lq(p3_lines, "c18t1-lq30", 30, "Besides gaps in the market (C), what second piece of retail information do they agree is useful?", "A", "Part 3 — Paired Choice",
                   "Thông tin thứ hai cả hai đồng tình là lý do quần áo bị khách trả lại cửa hàng → **A**.",
                   "garments sold there were being returned", 2, [("reasons people return fashion items", "garments... being returned because they fell apart", "Lý do trả hàng")],
                   opts=[("A", "the reasons people return fashion items"), ("B", "how much time people have to shop for clothes"), ("C", "fashion designs people want but can't find"), ("D", "the best time of year for fashion buying"), ("E", "the most popular fashion sizes")]),
            ],
        },
        # Part 4 Q31-Q40 Lecture Notes
        {
            "id": "c18t1-lg8",
            "passageOrPartIndex": 3,
            "title": "Questions 31–40: Elephant translocation (Lecture Notes)",
            "questionRange": "31–40",
            "type": "fill-blank",
            "instruction": "Complete the notes below. Write ONE WORD ONLY for each answer.",
            "wordLimit": "ONE WORD ONLY",
            "questions": [
                lq(p4_lines, "c18t1-lq31", 31, "[Problems] damage to ______ in the park", "fences", "Part 4 — Lecture Note", "Voi thường xuyên húc đổ hàng rào (`knocking down fences`) quanh công viên.", "knocking down fences around the park", 3, [("damage to ______", "knocking down fences", "Làm hư hỏng hàng rào")], acc=["fences"]),
                lq(p4_lines, "c18t1-lq32", 32, "[Translocation] a suitable group of elephants from the same ______ was selected", "family", "Part 4 — Lecture Note", "Chọn nhóm 8–20 con thuộc cùng một gia đình (`one family`).", "all belonging to one family", 3, [("from the same ______", "belonging to one family", "Cùng một gia đình voi")], acc=["family"]),
                lq(p4_lines, "c18t1-lq33", 33, "vets and park staff made use of ______ to help guide the elephants into an open plain", "helicopters", "Part 4 — Lecture Note", "Đội thú y và kiểm lâm bay trực thăng (`helicopters`) để quây và lùa đàn voi.", "flew over the park in helicopters", 3, [("made use of ______", "flew over the park in helicopters", "Sử dụng trực thăng")], acc=["helicopters"]),
                lq(p4_lines, "c18t1-lq34", 34, "this process had to be completed quickly to reduce ______", "stress", "Part 4 — Lecture Note", "Phải gây mê nhanh nhất có thể để giảm thiểu căng thẳng (`minimise the stress`).", "minimise the stress caused", 3, [("reduce ______", "minimise the stress", "Giảm thiểu căng thẳng")], acc=["stress"]),
                lq(p4_lines, "c18t1-lq35", 35, "elephants had to be turned on their ______ to avoid damage to their lungs", "sides", "Part 4 — Lecture Note", "Phải đặt voi nằm nghiêng sang hông (`on their sides`) để tránh đè bẹp phổi.", "placed on their sides", 3, [("turned on their ______", "placed on their sides", "Đặt nằm nghiêng bên hông")], acc=["sides"]),
                lq(p4_lines, "c18t1-lq36", 36, "elephants' ______ had to be monitored constantly", "breathing", "Part 4 — Lecture Note", "Phải theo dõi chặt chẽ nhịp thở (`keep an eye on their breathing`).", "keep an eye on their breathing", 3, [("monitored constantly", "keep an eye on their breathing", "Theo dõi nhịp thở liên tục")], acc=["breathing"]),
                lq(p4_lines, "c18t1-lq37", 37, "data including the size of their tusks and ______ was taken", "feet", "Part 4 — Lecture Note", "Đo đạc kích thước ngà voi và cả bàn chân (`feet`) của chúng.", "and also of their feet", 3, [("size of their tusks and ______", "Measurements... tusks... and also of their feet", "Đo kích thước ngà và chân")], acc=["feet"]),
                lq(p4_lines, "c18t1-lq38", 38, "[Advantages at Nkhotakota] ______ opportunities", "employment", "Part 4 — Lecture Note", "Triển vọng việc làm (`Employment prospects`) cải thiện vượt bậc cho cả cộng đồng.", "Employment prospects have improved enormously", 3, [("______ opportunities", "Employment prospects", "Cơ hội việc làm")], acc=["employment", "Employment"]),
                lq(p4_lines, "c18t1-lq39", 39, "a reduction in the number of poachers and ______", "weapons", "Part 4 — Lecture Note", "Nhiều kẻ săn trộm cũ tự nguyện giao nộp vũ khí (`weapons`).", "volunteered to give up their weapons", 3, [("reduction in... ______", "give up their weapons", "Giảm số lượng vũ khí")], acc=["weapons"]),
                lq(p4_lines, "c18t1-lq40", 40, "an increase in ______ as a contributor to GDP", "tourism", "Part 4 — Lecture Note", "Thu hút mạnh ngành du lịch (`tourism`), đóng góp lớn vào GDP.", "big draw for tourism, which contributes", 3, [("increase in ______ as a contributor to GDP", "big draw for tourism, which contributes... to GDP", "Tăng trưởng du lịch đóng góp GDP")], acc=["tourism"]),
            ],
        },
    ]

    return {
        "totalQuestions": 40,
        "durationMinutes": 30,
        "description": "Cambridge IELTS 18 Academic — Test 1 Listening (4 Parts, 40 Questions) with verbatim Audioscripts (pp. 99–103) and official Answer Keys (p. 119).",
        "parts": [
            {"id": "c18t1-l-p1", "partNumber": 1, "title": "Part 1: Transport survey", "context": "A surveyor interviews Sadie Jones about her daily travel habits by bus, car, and bicycle.", "audioUrl": "", "durationSec": 220, "transcript": p1_lines},
            {"id": "c18t1-l-p2", "partNumber": 2, "title": "Part 2: Becoming a volunteer for ACE", "context": "A speaker introduces volunteering requirements, training, and five areas of voluntary work at ACE.", "audioUrl": "", "durationSec": 240, "transcript": p2_lines},
            {"id": "c18t1-l-p3", "partNumber": 3, "title": "Part 3: Talk on jobs in fashion design", "context": "Two first-year fashion students, Hugo and Chantal, discuss a guest speaker's career talk.", "audioUrl": "", "durationSec": 260, "transcript": p3_lines},
            {"id": "c18t1-l-p4", "partNumber": 4, "title": "Part 4: Elephant translocation", "context": "An academic presentation on relocating elephant families from Majete National Park to Nkhotakota Wildlife Park in Malawi.", "audioUrl": "", "durationSec": 280, "transcript": p4_lines},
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
        "id": "cambridge-18-test-1",
        "title": "Cambridge IELTS 18 — Test 1",
        "source": "Cambridge 18",
        "series": "Cambridge",
        "year": 2023,
        "testNumber": 1,
        "module": "Academic",
        "difficulty": "Band 6.5–7.5",
        "description": "Đề thi thật nguyên bản trích xuất trực tiếp từ sách Cambridge IELTS 18 Academic (2023) — Test 1: đủ 3 Reading Passages (40 câu) & 4 Listening Parts kèm Audioscripts nguyên văn (40 câu) và giải thích tiếng Việt chi tiết.",
        "topics": [
            "Urban farming (Paris)",
            "Forest management in Pennsylvania",
            "Earth's space junk problem",
            "Elephant translocation",
        ],
        "reading": reading,
        "listening": listening,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(full_test, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH}: Reading={r_cnt} Qs, Listening={l_cnt} Qs")


if __name__ == "__main__":
    main()
