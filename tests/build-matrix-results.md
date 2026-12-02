# Character Builder build matrix

Run 27 Nov 2026 in the wow-campaign world (level cap 12) by the GM macro *Character Builder: Build Matrix* (`tests/build-matrix.js`, runner `tests/run_matrix.py`).
Each build goes through the real builder window: a temporary character, every open choice filled (options rotated across builds), the Finish tab's ready check, Apply, then checks on the sheet: level and proficiency, subclass, every class and subclass feature up to that level, ability score improvements, full HP, cantrips and spells against the builder's counts and the sheet's prepared limit, spell slots, open choices written onto features, the sheet opening without errors.

**Result: 132 of 132 pass.**

## 2024 rules, levels 1, 3, 5, 11, 12

- [x] **Barbarian 1 (2024)**: Barbarian 1, Aasimar, Aberrant Heir; HP 14, AC 13
- [x] **Barbarian 3 (2024)**: Barbarian 3 (Path of the Elements), Changeling, Acolyte; HP 32, AC 13
- [x] **Barbarian 5 (2024)**: Barbarian 5 (Path of the Glacier), Dhampir, Agent of the Ninth Quill; HP 50, AC 13
- [x] **Barbarian 11 (2024)**: Barbarian 11 (Path of the Muscle Wizard), Dracthyr, Archaeologist; HP 115, AC 14
- [x] **Barbarian 12 (2024)**: Barbarian 12 (Path of the Spiritual Guardian), Draenei (Draenei), Artisan; HP 137, AC 15
- [x] **Bard 1 (2024)**: Bard 1, Changeling, Acolyte; HP 10, AC 12; spells 2c 4s 4p / 4 max L1; slots 2
- [x] **Bard 3 (2024)**: Bard 3 (College of Glamour), Dhampir, Agent of the Ninth Quill; HP 24, AC 12; spells 2c 6s 6p / 6 max L2; slots 4/2
- [x] **Bard 5 (2024)**: Bard 5 (College of Lore), Dracthyr, Archaeologist; HP 38, AC 12; spells 3c 9s 9p / 9 max L3; slots 4/3/2
- [x] **Bard 11 (2024)**: Bard 11 (College of Spirits), Draenei (Draenei), Artisan; HP 91, AC 12; spells 4c 16s 16p / 16 max L6; slots 4/3/3/3/2/1
- [x] **Bard 12 (2024)**: Bard 12 (College of the Moon), Draenei (Krokul), Bejeweled Conclave Spy; HP 111, AC 12; spells 4c 16s 16p / 16 max L6; slots 4/3/3/3/2/1
- [x] **Cleric 1 (2024)**: Cleric 1, Dhampir, Agent of the Ninth Quill; HP 10, AC 16; spells 4c 4s 4p / 4 max L1; slots 2; Cleric: 4 cantrips (3 picks plus feature cantrips)
- [x] **Cleric 3 (2024)**: Cleric 3 (Grave Domain), Dracthyr, Archaeologist; HP 24, AC 16; spells 4c 6s 6p / 6 max L2; slots 4/2; Cleric: 4 cantrips (3 picks plus feature cantrips)
- [x] **Cleric 5 (2024)**: Cleric 5 (Knowledge Domain), Draenei (Draenei), Artisan; HP 38, AC 16; spells 5c 9s 9p / 9 max L3; slots 4/3/2; Cleric: 5 cantrips (4 picks plus feature cantrips)
- [x] **Cleric 11 (2024)**: Cleric 11 (Life Domain), Draenei (Krokul), Bejeweled Conclave Spy; HP 91, AC 16; spells 6c 16s 16p / 16 max L6; slots 4/3/3/3/2/1; Cleric: 6 cantrips (5 picks plus feature cantrips)
- [x] **Cleric 12 (2024)**: Cleric 12 (Light Domain), Draenei (Lightforged), Carouser; HP 111, AC 16; spells 6c 16s 16p / 16 max L6; slots 4/3/3/3/2/1; Cleric: 6 cantrips (5 picks plus feature cantrips)
- [x] **Druid 1 (2024)**: Druid 1, Dracthyr, Archaeologist; HP 10, AC 14; spells 3c 4s 4p / 4 max L1; slots 2; Druid: 3 cantrips (2 picks plus feature cantrips)
- [x] **Druid 3 (2024)**: Druid 3 (Circle of the Sea), Draenei (Draenei), Artisan; HP 24, AC 14; spells 3c 6s 6p / 6 max L2; slots 4/2; Druid: 3 cantrips (2 picks plus feature cantrips)
- [x] **Druid 5 (2024)**: Druid 5 (Circle of the Stars), Draenei (Krokul), Bejeweled Conclave Spy; HP 38, AC 14; spells 4c 9s 9p / 9 max L3; slots 4/3/2; Druid: 4 cantrips (3 picks plus feature cantrips)
- [x] **Druid 11 (2024)**: Druid 11 (Circle of the Stars), Draenei (Lightforged), Carouser; HP 91, AC 14; spells 5c 16s 16p / 16 max L6; slots 4/3/3/3/2/1; Druid: 5 cantrips (4 picks plus feature cantrips)
- [x] **Druid 12 (2024)**: Druid 12 (The Unbroken Circle), Aasimar, Charlatan; HP 111, AC 14; spells 5c 16s 16p / 16 max L6; slots 4/3/3/3/2/1; Druid: 5 cantrips (4 picks plus feature cantrips)
- [x] **Fighter 1 (2024)**: Fighter 1, Draenei (Draenei), Artisan; HP 11, AC 16
- [x] **Fighter 3 (2024)**: Fighter 3 (Dungeoneer), Draenei (Krokul), Bejeweled Conclave Spy; HP 25, AC 14
- [x] **Fighter 5 (2024)**: Fighter 5 (Eldritch Knight), Draenei (Lightforged), Carouser; HP 39, AC 16; spells 2c 4s 4p / 4 max L1; slots 3
- [x] **Fighter 11 (2024)**: Fighter 11 (Psi Warrior), Aasimar, Charlatan; HP 81, AC 16
- [x] **Fighter 12 (2024)**: Fighter 12 (Arcane Archer), Changeling, Chondathan Freebooter; HP 100, AC 16
- [x] **Monk 1 (2024)**: Monk 1, Draenei (Krokul), Bejeweled Conclave Spy; HP 9, AC 15
- [x] **Monk 3 (2024)**: Monk 3 (Warrior of the Mystic Arts), Draenei (Lightforged), Carouser; HP 21, AC 15; spells 2c 3s 3p / 3 max L1; slots 2
- [x] **Monk 5 (2024)**: Monk 5 (Warrior of the Open Hand), Aasimar, Charlatan; HP 33, AC 16
- [x] **Monk 11 (2024)**: Monk 11 (Warrior of the Open Hand), Changeling, Chondathan Freebooter; HP 69, AC 17
- [x] **Monk 12 (2024)**: Monk 12 (Warrior of the Open Hand), Dhampir, Cosmic Dawn Experiment; HP 75, AC 18
- [x] **Paladin 1 (2024)**: Paladin 1, Draenei (Lightforged), Carouser; HP 11, AC 18; spells 0c 2s 2p / 2 max L1; slots 2
- [x] **Paladin 3 (2024)**: Paladin 3 (Oath of the Noble Genies), Aasimar, Charlatan; HP 25, AC 18; spells 0c 4s 4p / 4 max L1; slots 3
- [x] **Paladin 5 (2024)**: Paladin 5 (Oath of Vengeance), Changeling, Chondathan Freebooter; HP 39, AC 18; spells 0c 6s 6p / 6 max L2; slots 4/2
- [x] **Paladin 11 (2024)**: Paladin 11 (Oath of Vengeance), Dhampir, Cosmic Dawn Experiment; HP 81, AC 18; spells 0c 10s 10p / 10 max L3; slots 4/3/3
- [x] **Paladin 12 (2024)**: Paladin 12 (Oath of Devotion), Dracthyr, Covenant of the Grave Recruit; HP 88, AC 18; spells 0c 10s 10p / 10 max L3; slots 4/3/3
- [x] **Ranger 1 (2024)**: Ranger 1, Aasimar, Charlatan; HP 11, AC 15; spells 0c 2s 2p / 2 max L1; slots 2
- [x] **Ranger 3 (2024)**: Ranger 3 (Fey Wanderer), Changeling, Chondathan Freebooter; HP 25, AC 15; spells 0c 4s 4p / 4 max L1; slots 3
- [x] **Ranger 5 (2024)**: Ranger 5 (Gloom Stalker), Dhampir, Cosmic Dawn Experiment; HP 39, AC 16; spells 0c 6s 6p / 6 max L2; slots 4/2
- [x] **Ranger 11 (2024)**: Ranger 11 (Hollow Warden), Dracthyr, Covenant of the Grave Recruit; HP 81, AC 16; spells 0c 10s 10p / 10 max L3; slots 4/3/3
- [x] **Ranger 12 (2024)**: Ranger 12 (Hunter), Draenei (Draenei), Criminal; HP 88, AC 16; spells 0c 10s 10p / 10 max L3; slots 4/3/3
- [x] **Rogue 1 (2024)**: Rogue 1, Changeling, Chondathan Freebooter; HP 10, AC 14
- [x] **Rogue 3 (2024)**: Rogue 3 (Swashbuckler), Dhampir, Cosmic Dawn Experiment; HP 24, AC 14
- [x] **Rogue 5 (2024)**: Rogue 5 (Thief), Dracthyr, Covenant of the Grave Recruit; HP 38, AC 15
- [x] **Rogue 11 (2024)**: Rogue 11 (Arachnoid Stalker), Draenei (Draenei), Criminal; HP 102, AC 15
- [x] **Rogue 12 (2024)**: Rogue 12 (Arcane Trickster), Draenei (Krokul), Crucible Storm Chaser; HP 111, AC 15; spells 3c 8s 8p / 8 max L2; slots 4/3
- [x] **Sorcerer 1 (2024)**: Sorcerer 1, Dhampir, Cosmic Dawn Experiment; HP 8, AC 11; spells 4c 2s 2p / 2 max L1; slots 2
- [x] **Sorcerer 3 (2024)**: Sorcerer 3 (Frost Sorcery), Dracthyr, Covenant of the Grave Recruit; HP 23, AC 11; spells 4c 6s 6p / 6 max L2; slots 4/2; HP 23 vs 20 from class and Con alone
- [x] **Sorcerer 5 (2024)**: Sorcerer 5 (Shadow Sorcery), Draenei (Draenei), Criminal; HP 32, AC 11; spells 5c 9s 9p / 9 max L3; slots 4/3/2
- [x] **Sorcerer 11 (2024)**: Sorcerer 11 (Spellfire Sorcery), Draenei (Krokul), Crucible Storm Chaser; HP 79, AC 11; spells 6c 16s 16p / 16 max L6; slots 4/3/3/3/2/1
- [x] **Sorcerer 12 (2024)**: Sorcerer 12 (Wild Magic Sorcery), Draenei (Lightforged), Custom Background; HP 98, AC 11; spells 6c 16s 16p / 16 max L6; slots 4/3/3/3/2/1
- [x] **Warlock 1 (2024)**: Warlock 1, Dracthyr, Covenant of the Grave Recruit; HP 10, AC 12; spells 2c 2s 2p / 2 max L1; pact 1x L1
- [x] **Warlock 3 (2024)**: Warlock 3 (Celestial Patron), Draenei (Draenei), Criminal; HP 24, AC 12; spells 2c 4s 4p / 4 max L2; pact 2x L2
- [x] **Warlock 5 (2024)**: Warlock 5 (Fiend Patron), Draenei (Krokul), Crucible Storm Chaser; HP 38, AC 12; spells 3c 6s 6p / 6 max L3; pact 2x L3
- [x] **Warlock 11 (2024)**: Warlock 11 (Fiend Patron), Draenei (Lightforged), Custom Background; HP 91, AC 12; spells 4c 11s 11p / 11 max L5; pact 3x L5
- [x] **Warlock 12 (2024)**: Warlock 12 (Future You Patron), Aasimar, Dead Magic Dweller; HP 111, AC 12; spells 4c 11s 11p / 11 max L5; pact 3x L5
- [x] **Wizard 1 (2024)**: Wizard 1, Draenei (Draenei), Criminal; HP 8, AC 11; spells 3c 6s 4p / 4 book 6 max L1; slots 2
- [x] **Wizard 3 (2024)**: Wizard 3 (Conjurer), Draenei (Krokul), Crucible Storm Chaser; HP 20, AC 11; spells 3c 12s 6p / 6 book 10 max L2; slots 4/2
- [x] **Wizard 5 (2024)**: Wizard 5 (Diviner), Draenei (Lightforged), Custom Background; HP 32, AC 11; spells 4c 17s 9p / 9 book 14 max L3; slots 4/3/2
- [x] **Wizard 11 (2024)**: Wizard 11 (Enchanter), Aasimar, Dead Magic Dweller; HP 79, AC 11; spells 5c 32s 16p / 16 book 26 max L6; slots 4/3/3/3/2/1
- [x] **Wizard 12 (2024)**: Wizard 12 (Evoker), Changeling, Dragon Cultist; HP 98, AC 11; spells 5c 34s 16p / 16 book 28 max L6; slots 4/3/3/3/2/1

## 2014 rules, levels 1, 3, 5, 11, 12

- [x] **Barbarian 1 (2014)**: Barbarian 1, Aarakocra, Acolyte; HP 14, AC 14
- [x] **Barbarian 3 (2014)**: Barbarian 3 (Path of the Battlerager), Aarakocra, Astral Drifter; HP 32, AC 13
- [x] **Barbarian 5 (2014)**: Barbarian 5 (Path of the Beast), Aasimar, Athlete; HP 50, AC 13
- [x] **Barbarian 11 (2014)**: Barbarian 11 (Path of the Berserker), Aasimar, Augen Trust (Spy); HP 104, AC 13
- [x] **Barbarian 12 (2014)**: Barbarian 12 (Path of the Berserker), Aasimar (Fallen), Azorius Functionary; HP 137, AC 15
- [x] **Bard 1 (2014)**: Bard 1, Aarakocra, Astral Drifter; HP 10, AC 12; spells 2c 4s 4p / 4 max L1; slots 2
- [x] **Bard 3 (2014)**: Bard 3 (College of Eloquence), Aasimar, Athlete; HP 24, AC 12; spells 2c 6s 6p / 6 max L2; slots 4/2
- [x] **Bard 5 (2014)**: Bard 5 (College of Fleshweaving), Aasimar, Augen Trust (Spy); HP 38, AC 12; spells 3c 8s 8p / 8 max L3; slots 4/3/2
- [x] **Bard 11 (2014)**: Bard 11 (College of Glamour), Aasimar (Fallen), Azorius Functionary; HP 91, AC 12; spells 4c 15s 13p / 15 max L6; slots 4/3/3/3/2/1
- [x] **Bard 12 (2014)**: Bard 12 (College of Lore), Aasimar (Protector), Boros Legionnaire; HP 111, AC 12; spells 4c 15s 13p / 15 max L6; slots 4/3/3/3/2/1
- [x] **Cleric 1 (2014)**: Cleric 1 (Death Domain), Aasimar, Athlete; HP 10, AC 18; spells 3c 4s 4p / 4 max L1; slots 2
- [x] **Cleric 3 (2014)**: Cleric 3 (Festus Domain), Aasimar, Augen Trust (Spy); HP 24, AC 17; spells 3c 5s 5p / 5 max L2; slots 4/2
- [x] **Cleric 5 (2014)**: Cleric 5 (Forge Domain), Aasimar (Fallen), Azorius Functionary; HP 38, AC 14; spells 4c 9s 9p / 9 max L3; slots 4/3/2
- [x] **Cleric 11 (2014)**: Cleric 11 (Grave Domain), Aasimar (Protector), Boros Legionnaire; HP 91, AC 18; spells 5c 15s 15p / 15 max L6; slots 4/3/3/3/2/1
- [x] **Cleric 12 (2014)**: Cleric 12 (Hunt Domain), Aasimar (Scourge), Celebrity Adventurer's Scion; HP 111, AC 17; spells 5c 16s 16p / 16 max L6; slots 4/3/3/3/2/1
- [x] **Druid 1 (2014)**: Druid 1, Aasimar, Augen Trust (Spy); HP 10, AC 12; spells 2c 3s 3p / 3 max L1; slots 2
- [x] **Druid 3 (2014)**: Druid 3 (Circle of the Hive), Aasimar (Fallen), Azorius Functionary; HP 24, AC 14; spells 2c 6s 6p / 6 max L2; slots 4/2
- [x] **Druid 5 (2014)**: Druid 5 (Circle of the Land), Aasimar (Protector), Boros Legionnaire; HP 38, AC 12; spells 3c 9s 9p / 9 max L3; slots 4/3/2
- [x] **Druid 11 (2014)**: Druid 11 (Circle of the Land), Aasimar (Scourge), Celebrity Adventurer's Scion; HP 91, AC 14; spells 4c 15s 15p / 15 max L6; slots 4/3/3/3/2/1
- [x] **Druid 12 (2014)**: Druid 12 (Circle of the Moon), Aarakocra, Charlatan; HP 111, AC 13; spells 4c 16s 16p / 16 max L6; slots 4/3/3/3/2/1
- [x] **Fighter 1 (2014)**: Fighter 1, Aasimar (Fallen), Azorius Functionary; HP 12, AC 18
- [x] **Fighter 3 (2014)**: Fighter 3 (Echo Knight), Aasimar (Protector), Boros Legionnaire; HP 28, AC 12
- [x] **Fighter 5 (2014)**: Fighter 5 (Eldritch Knight), Aasimar (Scourge), Celebrity Adventurer's Scion; HP 44, AC 18; spells 2c 4s 4p / 4 max L1; slots 3
- [x] **Fighter 11 (2014)**: Fighter 11 (Psi Warrior), Aarakocra, Charlatan; HP 114, AC 13
- [x] **Fighter 12 (2014)**: Fighter 12 (Purple Dragon Knight (Banneret)), Aarakocra, City Watch; HP 124, AC 18
- [x] **Monk 1 (2014)**: Monk 1, Aasimar (Protector), Boros Legionnaire; HP 10, AC 14
- [x] **Monk 3 (2014)**: Monk 3 (Way of the Four Elements), Aasimar (Scourge), Celebrity Adventurer's Scion; HP 24, AC 14
- [x] **Monk 5 (2014)**: Monk 5 (Way of the Kensei), Aarakocra, Charlatan; HP 38, AC 16
- [x] **Monk 11 (2014)**: Monk 11 (Way of the Long Death), Aarakocra, City Watch; HP 80, AC 15
- [x] **Monk 12 (2014)**: Monk 12 (Way of the Open Hand), Aasimar, Clan Crafter; HP 111, AC 15
- [x] **Paladin 1 (2014)**: Paladin 1, Aasimar (Scourge), Celebrity Adventurer's Scion; HP 12, AC 18; spells 0c 0s 0p / 0 max L0
- [x] **Paladin 3 (2014)**: Paladin 3 (Oath of the Harvest), Aarakocra, Charlatan; HP 28, AC 16; spells 0c 1s 1p / 1 max L1; slots 3
- [x] **Paladin 5 (2014)**: Paladin 5 (Oath of the Open Road), Aarakocra, City Watch; HP 44, AC 18; spells 0c 2s 2p / 2 max L2; slots 4/2
- [x] **Paladin 11 (2014)**: Paladin 11 (Oath of the Spelldrinker), Aasimar, Clan Crafter; HP 103, AC 16; spells 0c 5s 5p / 5 max L3; slots 4/3/3
- [x] **Paladin 12 (2014)**: Paladin 12 (Oath of the Watchers), Aasimar, Cloistered Scholar; HP 112, AC 18; spells 0c 6s 6p / 6 max L3; slots 4/3/3
- [x] **Ranger 1 (2014)**: Ranger 1, Aarakocra, Charlatan; HP 12, AC 14; spells 0c 0s 0p / 0 max L0
- [x] **Ranger 3 (2014)**: Ranger 3 (Swarmkeeper), Aarakocra, City Watch; HP 28, AC 16; spells 0c 3s 3p / 3 max L1; slots 3
- [x] **Ranger 5 (2014)**: Ranger 5 (Trailblazer), Aasimar, Clan Crafter; HP 44, AC 15; spells 0c 4s 4p / 4 max L2; slots 4/2
- [x] **Ranger 11 (2014)**: Ranger 11 (Trapper), Aasimar, Cloistered Scholar; HP 92, AC 16; spells 0c 7s 7p / 7 max L3; slots 4/3/3
- [x] **Ranger 12 (2014)**: Ranger 12 (Beast Master), Aasimar (Fallen), Cobalt Scholar (Sage); HP 124, AC 15; spells 0c 7s 7p / 7 max L3; slots 4/3/3
- [x] **Rogue 1 (2014)**: Rogue 1, Aarakocra, City Watch; HP 10, AC 13
- [x] **Rogue 3 (2014)**: Rogue 3 (Thief), Aasimar, Clan Crafter; HP 24, AC 14
- [x] **Rogue 5 (2014)**: Rogue 5 (Arcane Trickster), Aasimar, Cloistered Scholar; HP 38, AC 14; spells 2c 4s 4p / 4 max L1; slots 3
- [x] **Rogue 11 (2014)**: Rogue 11 (Assassin), Aasimar (Fallen), Cobalt Scholar (Sage); HP 102, AC 15
- [x] **Rogue 12 (2014)**: Rogue 12 (Grim Surgeon), Aasimar (Protector), Courtier; HP 111, AC 15
- [x] **Sorcerer 1 (2014)**: Sorcerer 1 (Storm Sorcery), Aasimar, Clan Crafter; HP 8, AC 11; spells 4c 2s 2p / 2 max L1; slots 2
- [x] **Sorcerer 3 (2014)**: Sorcerer 3 (Wild Magic), Aasimar, Cloistered Scholar; HP 20, AC 11; spells 4c 4s 4p / 4 max L2; slots 4/2
- [x] **Sorcerer 5 (2014)**: Sorcerer 5 (Aberrant Mind), Aasimar (Fallen), Cobalt Scholar (Sage); HP 32, AC 11; spells 5c 6s 6p / 6 max L3; slots 4/3/2
- [x] **Sorcerer 11 (2014)**: Sorcerer 11 (Clockwork Soul), Aasimar (Protector), Courtier; HP 79, AC 11; spells 6c 12s 12p / 12 max L6; slots 4/3/3/3/2/1
- [x] **Sorcerer 12 (2014)**: Sorcerer 12 (Desert Soul), Aasimar (Scourge), Criminal; HP 98, AC 11; spells 6c 12s 12p / 12 max L6; slots 4/3/3/3/2/1
- [x] **Warlock 1 (2014)**: Warlock 1 (The Shapechanger), Aasimar, Cloistered Scholar; HP 10, AC 12; spells 2c 2s 2p / 2 max L1; pact 1x L1
- [x] **Warlock 3 (2014)**: Warlock 3 (The Undead), Aasimar (Fallen), Cobalt Scholar (Sage); HP 24, AC 12; spells 2c 4s 4p / 4 max L2; pact 2x L2
- [x] **Warlock 5 (2014)**: Warlock 5 (The Undying), Aasimar (Protector), Courtier; HP 38, AC 12; spells 3c 6s 6p / 6 max L3; pact 2x L3
- [x] **Warlock 11 (2014)**: Warlock 11 (The Archfey), Aasimar (Scourge), Criminal; HP 91, AC 12; spells 4c 11s 11p / 11 max L5; pact 3x L5
- [x] **Warlock 12 (2014)**: Warlock 12 (The Celestial), Aarakocra, Custom Background; HP 111, AC 13; spells 4c 11s 11p / 11 max L5; pact 3x L5
- [x] **Wizard 1 (2014)**: Wizard 1, Aasimar (Fallen), Cobalt Scholar (Sage); HP 8, AC 11; spells 3c 6s 4p / 4 book 6 max L1; slots 2
- [x] **Wizard 3 (2014)**: Wizard 3 (School of Illusion), Aasimar (Protector), Courtier; HP 20, AC 11; spells 3c 10s 6p / 6 book 10 max L2; slots 4/2
- [x] **Wizard 5 (2014)**: Wizard 5 (School of Necromancy), Aasimar (Scourge), Criminal; HP 32, AC 11; spells 4c 14s 9p / 9 book 14 max L3; slots 4/3/2
- [x] **Wizard 11 (2014)**: Wizard 11 (School of Transmutation), Aarakocra, Custom Background; HP 79, AC 12; spells 5c 26s 15p / 15 book 26 max L6; slots 4/3/3/3/2/1
- [x] **Wizard 12 (2014)**: Wizard 12 (Wand Lore), Aarakocra, Custom Background; HP 86, AC 11; spells 5c 28s 16p / 16 book 28 max L6; slots 4/3/3/3/2/1

## Multiclass and spells from species, backgrounds and feats

- [x] **Multiclass Paladin 5 / Sorcerer 3 (2024)**: Paladin 5 / Sorcerer 3 (Oath of Glory, Draconic Sorcery), Dhampir, Agent of the Ninth Quill; HP 57, AC 19; spells 0c 6s 6p / 6 max L2; 4c 6s 6p / 6 max L2; slots 4/3/3; HP 57 vs 54 from class and Con alone
- [x] **Multiclass Fighter 3 / Wizard 2 (2014)**: Fighter 3 / Wizard 2 (Arcane Archer, Bladesinging), Aarakocra, Acolyte; HP 40, AC 19; spells 3c 8s 1p / 1 book 8 max L1; slots 3
- [x] **Multiclass Cleric 1 / Druid 4 (2024)**: Cleric 1 / Druid 4 (Circle of the Stars), Draenei (Krokul), Bejeweled Conclave Spy; HP 38, AC 16; spells 4c 4s 4p / 4 max L1; 4c 7s 7p / 7 max L2; slots 4/3/2; Cleric: 4 cantrips (3 picks plus feature cantrips); Druid: 4 cantrips (3 picks plus feature cantrips)
- [x] **Species and feat spells: Elf Sage Wizard 4 (2024)**: Wizard 4 (Bladesinger), Elf (Wood Elf), Sage; HP 26, AC 11; spells 4c 12s 7p / 7 book 12 max L2; slots 4/3
- [x] **Species and feat spells: Tiefling Magic Initiate Fighter 4 (2014)**: Fighter 4 (Cavalier), Tiefling, Augen Trust (Spy); HP 36, AC 12
- [x] **Species and feat spells: High Elf Magic Initiate Rogue 4 (2014)**: Rogue 4 (Mastermind), Elf (High), Azorius Functionary; HP 31, AC 14

## Level 20 (cap raised to 20 for the run)

- [x] **Wizard 20 (2024)**: Wizard 20 (Abjurer), Aasimar, Aberrant Heir; HP 162, AC 13; spells 5c 53s 25p / 25 book 44 max L9; slots 4/3/3/3/3/2/2/1/1
- [x] **Warlock 20 (2024)**: Warlock 20 (Celestial Patron), Changeling, Acolyte; HP 183, AC 14; spells 4c 15s 15p / 15 max L5; pact 4x L5
- [x] **Fighter 20 (2024)**: Fighter 20 (Battle Master), Dhampir, Agent of the Ninth Quill; HP 204, AC 16
- [x] **Bard 20 (2014)**: Bard 20 (College of Fleshweaving), Aasimar, Augen Trust (Spy); HP 203, AC 12; spells 4c 22s 16p / 22 max L9; slots 4/3/3/3/3/2/2/1/1
- [x] **Paladin 20 (2014)**: Paladin 20 (Oath of Redemption), Aasimar (Fallen), Azorius Functionary; HP 204, AC 18; spells 0c 10s 10p / 10 max L5; slots 4/3/3/3/2
- [x] **Rogue 20 (2014)**: Rogue 20 (Phantom), Aasimar (Protector), Boros Legionnaire; HP 183, AC 15

## Fixed after the first run (78 of 120 passed)

- Ability score increases past 20 were lost silently: the builder now caps each increase at what the score can take, so the step stays open.
- A spell picked on the Spells tab that a feature also grants (domain spells, Circle of the Land, Aberrant Mind) was dropped at Apply: the pick is now released with a note and the option shows "you already have it".
- Eldritch Invocations and other options with prerequisites were offered before their level: options now use dnd5e's own prerequisite check.
- Mystic Arcanum spells counted as Warlock spells known: they are now innate, once per long rest, without a slot (2014, 2024 and WoW Warlocks re-imported).
- 2014 Bard: Magical Secrets picks now count toward spells known (the Spells tab asks for 2 fewer and says why), and spells known casters pick through class features arrive prepared.
- Test harness fixes: 2014 classes' main ability, dnd5e SRD subclass features, bonus cantrips, subclass casters' sheet limit, free-text choices.
