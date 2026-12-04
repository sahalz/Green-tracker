export type Language = 'en' | 'ml';

export const crops = [
  {
    id: 'cardamom', category: 'spice', tone: 'sage', icon: '✦',
    en: ['Cardamom', 'A fragrant spice from the shaded slopes of the Western Ghats.', 'Grows in humid, sheltered conditions with well-drained soil.', 'The aromatic capsules are picked and dried for cooking and tea.'],
    ml: ['ഏലം', 'പശ്ചിമഘട്ടത്തിലെ തണലുള്ള ചരിവുകളിൽ വളരുന്ന സുഗന്ധവ്യഞ്ജനം.', 'ഈർപ്പവും തണലുമുള്ള സ്ഥലവും നീർവാർച്ചയുള്ള മണ്ണും അനുയോജ്യം.', 'സുഗന്ധമുള്ള കായകൾ പറിച്ചുണക്കി പാചകത്തിനും ചായയ്ക്കും ഉപയോഗിക്കുന്നു.'],
  },
  {
    id: 'black-pepper', category: 'spice', tone: 'clay', icon: '❋',
    en: ['Black pepper', 'A climbing vine that produces clusters of pepper berries.', 'Needs a support to climb and grows in warm, humid conditions.', 'The berries are dried to make black pepper, a staple in Kerala cooking.'],
    ml: ['കുരുമുളക്', 'കുലകളായി കായ്ക്കുന്ന ഒരു വള്ളിച്ചെടി.', 'പടരാൻ താങ്ങ് ആവശ്യമാണ്. ചൂടും ഈർപ്പവുമുള്ള കാലാവസ്ഥ അനുയോജ്യം.', 'കായകൾ ഉണക്കിയാണ് പാചകത്തിനുള്ള കുരുമുളക് തയ്യാറാക്കുന്നത്.'],
  },
  {
    id: 'banana', category: 'fruit', tone: 'gold', icon: '◒',
    en: ['Banana', 'A tropical fruit grown in bunches, with varieties suited to cooking and eating fresh.', 'Grows in warm conditions with adequate water and good drainage.', 'Harvested as bunches. Uses include snacks, desserts, and savoury dishes.'],
    ml: ['വാഴ', 'കുലകളായി കായ്ക്കുന്ന ഉഷ്ണമേഖലാ വിള. പച്ചയ്ക്കും പാകം ചെയ്തും ഉപയോഗിക്കാവുന്ന ഇനങ്ങളുണ്ട്.', 'ചൂടുള്ള കാലാവസ്ഥയും ആവശ്യത്തിന് വെള്ളവും നല്ല നീർവാർച്ചയും വേണം.', 'കുലകൾ വിളവെടുക്കുന്നു. പലഹാരങ്ങൾക്കും കറികൾക്കും ഉപയോഗിക്കുന്നു.'],
  },
  {
    id: 'coconut', category: 'tree', tone: 'sage', icon: '✳',
    en: ['Coconut', 'A long-lived palm whose nuts are used throughout Kerala.', 'Suited to tropical conditions, with sun and soil that drains well.', 'Tender nuts provide coconut water. Mature nuts are used for milk, oil, and grated coconut.'],
    ml: ['തെങ്ങ്', 'കേരളത്തിൽ വ്യാപകമായി ഉപയോഗിക്കുന്ന കായകൾ നൽകുന്ന ദീർഘായുസ്സുള്ള വൃക്ഷം.', 'വെയിലും നല്ല നീർവാർച്ചയുള്ള മണ്ണും ഉഷ്ണമേഖലാ കാലാവസ്ഥയും അനുയോജ്യം.', 'ഇളനീർ കുടിക്കാൻ ഉപയോഗിക്കുന്നു. മൂത്ത തേങ്ങയിൽ നിന്ന് പാലും എണ്ണയും ലഭിക്കുന്നു.'],
  },
  {
    id: 'ginger', category: 'spice', tone: 'gold', icon: '✺',
    en: ['Ginger', 'An underground stem with a sharp, warming flavour.', 'Grows in loose, well-drained soil with steady moisture.', 'The rhizome is used fresh or dried in cooking and drinks.'],
    ml: ['ഇഞ്ചി', 'മണ്ണിനടിയിൽ വളരുന്ന, എരിവും സുഗന്ധവുമുള്ള തണ്ട്.', 'ഈർപ്പം നിലനിൽക്കുന്ന, നീർവാർച്ചയുള്ള അയഞ്ഞ മണ്ണിൽ വളരുന്നു.', 'ഇഞ്ചി പച്ചയ്ക്കും ഉണക്കിയും ഭക്ഷണത്തിലും പാനീയങ്ങളിലും ചേർക്കുന്നു.'],
  },
  {
    id: 'turmeric', category: 'spice', tone: 'clay', icon: '✿',
    en: ['Turmeric', 'A golden-coloured spice harvested from underground rhizomes.', 'Grows in warm conditions and well-drained soil.', 'The rhizomes can be used fresh or dried and ground into turmeric powder.'],
    ml: ['മഞ്ഞൾ', 'മണ്ണിനടിയിലെ തണ്ടിൽ നിന്ന് ലഭിക്കുന്ന മഞ്ഞ നിറമുള്ള സുഗന്ധവ്യഞ്ജനം.', 'ചൂടുള്ള കാലാവസ്ഥയും നീർവാർച്ചയുള്ള മണ്ണും അനുയോജ്യം.', 'മഞ്ഞൾ പച്ചയ്ക്ക് ഉപയോഗിക്കാം. ഉണക്കിപ്പൊടിച്ചും ഉപയോഗിക്കുന്നു.'],
  },
] as const;
