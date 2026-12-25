"""교재 원문의 오타·어법 오류를 바로잡는다. (2026-12-25, 원장님 요청: 교재와 달라도 맞는 표현으로)
데일리 듣기 두 화면의 dayData 만 바꾼다. 고친 목록은 이 파일이 기록이다."""
import json, re
EN = {
"Where is he live?": "Where does he live?",
"How does kangaroos jump?": "How do kangaroos jump?",
"What does she go?": "Where does she go?",
"How does the hike take?": "How long does the hike take?",
"The hike takes the shortest.": "The hike takes the shortest time.",
"There Is a note on the dome.": "There is a note on the dome.",
"The mule play with the cube.": "The mule plays with the cube.",
"My teachers buys some flowers.": "My teacher buys some flowers.",
"The knight bends his one knee.": "The knight bends one knee.",
"Welcome to Brazil! says Brody's friend.": "\"Welcome to Brazil!\" says Brody's friend.",
"Let's eat together, Monkey! says Andy.": "\"Let's eat together, Monkey!\" says Andy.",
"\"The shirt is nice, too.\" says bird.": "\"The shirt is nice, too,\" says bird.",
"\"This is my home.\" says Nicole.": "\"This is my home,\" says Nicole.",
"It is a fish !": "It is a fish!",
"He's plating apple trees.": "He's planting apple trees.",
"What is your day doing?": "What is your dad doing?",
"I go do swimming class on Wednesdays.": "I go to swimming class on Wednesdays.",
"There's a desk next to shelf.": "There's a desk next to the shelf.",
"Is there two sofas in the living room?": "Are there two sofas in the living room?",
"I want hamburger.": "I want a hamburger.",
"Ella's sneakers is cleaner than Sam's sneakers.": "Ella's sneakers are cleaner than Sam's sneakers.",
"She usually vacuum the carpet.": "She usually vacuums the carpet.",
"At one o’clock, my friend and I’ll go eat burritos.": "At one o’clock, my friend and I will go eat burritos.",
"She has fever.": "She has a fever.",
"Where they at the hospital yesterday?": "Were they at the hospital yesterday?",
"Where they hungry?": "Were they hungry?",
"How's the weather tomorrow?": "How will the weather be tomorrow?",
"It is raining tomorrow.": "It is going to rain tomorrow.",
"There are some parrots on the tree.": "There are some parrots in the tree.",
"You don't want scary movies.": "You don't watch scary movies.",
"She doesn't want scary movies.": "She doesn't watch scary movies.",
"Does this can peel easily?": "Does this can open easily?",
"They need ruler, but they don’t have it.": "They need a ruler, but they don’t have one.",
"Where are we going with?": "Who are we going with?",
"How do girl's rain boots look?": "How do the girl's rain boots look?",
"How does he feel like?": "How does he feel?",
"Are there ants under the three?": "Are there ants under the tree?",
"There are aunts under the tree.": "There are ants under the tree.",
"Are there many museums at fourth street?": "Are there many museums on Fourth Street?",
"Do you know where the dry cleaner's?": "Do you know where the dry cleaner's is?",
"How did you come into Paris?": "How did you come to Paris?",
"I came into Paris by flight.": "I came to Paris by plane.",
"What are we picking up sticks?": "Why are we picking up sticks?",
"I she wearing a blue shirt?": "Is she wearing a blue shirt?",
"What should not I do?": "What should I not do?",
"You must never give the chocolate.": "You must never give them chocolate.",
"What a huge aquarium.": "What a huge aquarium!",
"What a large mansion is!": "What a large mansion it is!",
"Soon , she might be able to hop and skip.": "Soon, she might be able to hop and skip.",
"We watched a movie theater.": "We watched a movie together.",
"That made them really touched.": "That made them feel really touched.",
"What did Brain's group do for her?": "What did Brian's group do for her?",
"Somebody stole my pulse!": "Somebody stole my purse!",
"How many blueberries there?": "How many blueberries are there?",
"Is the Jupiter the biggest planet?": "Is Jupiter the biggest planet?",
"They cat will be under the tree or on the tree.": "The cat will be under the tree or in the tree.",
"How did you get and A?": "How did you get an A?",
"Why are you going to supermarket?": "Why are you going to the supermarket?",
"I'm scary.": "I'm scared.",
"Are there animals sleep during the winter?": "Are there animals that sleep during the winter?",
"What have broken the dikes?": "What has broken the dikes?",
"What have destroyed the city?": "What has destroyed the city?",
"I've never eaten eat bone tea.": "I've never eaten meat bone tea.",
"Yes, He's uploaded the photos.": "Yes, he's uploaded the photos.",
"Did you decide the place to go?": "Did you decide on a place to go?",
"What does mother do?": "What does Mom do?",
"What does dad do?": "What does Dad do?",
"Is every tea pot beautiful?": "Is every teapot beautiful?",
"Every tea pot is beautiful.": "Every teapot is beautiful.",
"tea pot": "teapot",
"I'll go to the drug store.": "I'll go to the drugstore.",
"drug store": "drugstore",
"hand out with": "hang out with",
"off the lash": "off the leash",
}
KO = {"How long does the hike take?": "그 도보 여행은 얼마나 걸리나요?",
      "How did you come to Paris?": "당신은 파리에 어떻게 왔나요?",
      "I came to Paris by plane.": "나는 비행기를 타고 파리에 왔어요."}
if __name__ == '__main__':
    seen = set()
    for f in ('index.html', 'test/index.html'):
        s = open(f, encoding='utf-8').read()
        m = re.search(r'(id="dayData"[^>]*>)(.*?)(</script>)', s, re.S)
        raw = m.group(2); D = json.loads(raw); n = 0; dup = []
        for k, d in D['days'].items():
            for i in d['items']:
                if i[0] in EN: seen.add(i[0]); i[0] = EN[i[0]]; n += 1
                if i[0] in KO and i[1]: i[1] = KO[i[0]]
                i[1] = i[1].replace('당신는', '당신은')
            t = [i[0] for i in d['items']]
            for x in set(t):
                if t.count(x) > 1 and x in EN.values(): dup.append((k, x))
        base = json.loads(raw)
        style = next(kw for kw in (dict(ensure_ascii=a, separators=c) for a in (False, True) for c in ((',', ':'), (', ', ': '))) if json.dumps(base, **kw) == raw.strip())
        new = json.dumps(D, **style)
        assert '</' not in new
        s = s[:m.start(2)] + raw.replace(raw.strip(), new) + s[m.end(2):]
        open(f, 'w', encoding='utf-8').write(s); print(f, n, '같은 날 겹침', dup)
    print('못 찾음', [x for x in EN if x not in seen])
