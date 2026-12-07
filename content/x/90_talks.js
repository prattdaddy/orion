// ORION Retro expansion, P1: Party talk (content/x/90_talks.js). Prefix tk_ (talk ids; the engine's own seen-flags
// are tk_seen_<id>). Design: Design/EXPANSION.md §2.7, §5, §8; SPEC-V3.md §3.7 (G.talks, the Talk menu, the "..."
// over a follower); STORY-BIBLE §1.1-1.2 and §3.
//
// WHAT THIS IS. Eighty short talks between two or three party members, or one companion and Orion, from the pause
// menu's Talk entry. Each is keyed to a place and a state: map, act, the real hour or sun or weather or holiday where
// the line claims one, and flags the story has already set. They are flavour only:
//   - no talk has a script, so none gives, joins, sets or warps anything. The only flag written is the engine's own
//     tk_seen_<id> (once each, the default);
//   - no talk carries anything the main path needs. Everything said is either already known to the speaker at that
//     point (conditioned on the flag that taught it) or small talk;
//   - every claim about the hour, the sun, the weather or the date is conditioned (when/hour/sun/weather/holiday), or
//     the line is kept neutral. Abroad, time talk uses the {homeTime} token, never a fixed offset;
//   - after south_station_arrived the talks are plain, and the one after south_fold_beaten has no joke in it.
// All talks are prio 0, so the arc files' talks (prio 1-2, loaded earlier) always go first on a shared map.
//
// PARTY, PER ACT (from the code: who joins where). I: Evan only, as a guest, in the gate hut (tn_gate_in). II: Nadia
// (the Lantern), then Elise (the observatory) and Cal (Arden Service), in the order the player meets them, so Act II
// talks list exactly who speaks and, where it matters, cond "!party:x". III-VI: all three. VII: all three until the
// vehicle (south_leave_vehicle removes them); nothing here plays past south_on_foot.
//
// FLAGS READ (cond only): hr_seen, tn_gate_in, tn_gh_a, tn_gh_done, highjump_dead, kline_texts (negated), here:martin, cy_martin_died,
//   dc_fed_cleared, has:meridian_dataset, has:lev_older_account, investigators_done, has:investigator_card,
//   v_leah, v_elise, a5_published, ec_dox_done, drop_done, drop_report,
//   south_arrived, south_station_arrived, south_fold_beaten, south_on_foot, dp_cond1, rv_adhan (52_oldworld_more.js).
// FLAGS SET: none (tk_seen_* by the engine).
(function (G) {
  "use strict";
  G.talks = G.talks || {};
  const T = (id, def) => { G.talks["tk_" + id] = Object.assign({ prio: 0 }, def); };
  const N = (text) => [null, text];

  // ===========================================================================
  // ACT I: Evan, in the gate hut (the guest member is only in the party here)
  // ===========================================================================
  T("gate_huts", { who: ["evan"], map: "tn_gate_hut", act: 1, cond: "tn_gate_in&!tn_gh_done", lines: [
    ["Evan", "You ever notice every hut on this campus is eight by twelve?"],
    ["Orion", "No."],
    ["Evan", "Every one. Somebody in 1971 bought one drawing and kept using it."],
    ["Orion", "How do you know it was 1971?"],
    ["Evan", "It's in the log. Everything's in the log. Hold the light still."],
  ] });
  T("gate_josie", { who: ["evan"], map: "tn_gate_hut", act: 1, cond: "tn_gate_in&tn_gh_a&!tn_gh_done", lines: [
    ["Evan", "Josie's already planning the science fair. Volcano."],
    ["Orion", "Everybody does a volcano."],
    ["Evan", "I told her that. She looked at me like I'd said everybody breathes."],
    ["Orion", "..."],
    ["Evan", "Hand me the light. No, the other light. The one that works."],
  ] });

  // ===========================================================================
  // ACT II: Arden, the county, Harrow Ridge, Cal's drive, the interstate
  // ===========================================================================
  T("a2_plates", { who: ["nadia"], map: "arden", act: 2, cond: "!party:elise&!party:cal", lines: [
    ["Nadia", "The county reads every plate that passes the cameras on Route 9. About four a minute at rush hour."],
    ["Orion", "Arden has a rush hour?"],
    ["Nadia", "Seven-forty to eight-ten. It's in the contract. I have the contract."],
    ["Orion", "Of course you do."],
    ["Nadia", "I have most of the contracts. Nobody else asks, so they send the whole box."],
  ] });
  T("a2_booth", { who: ["nadia", "elise"], map: "lantern", act: 2, lines: [
    ["Elise", "You sit with your back to the wall."],
    ["Nadia", "I sit where I can see the door and the register."],
    ["Elise", "Why the register?"],
    ["Nadia", "People tell Sarah things when they pay. They think it doesn't count."],
    ["Elise", "Does it?"],
    ["Nadia", "Sarah thinks so. She passes on about a third."],
  ] });
  T("a2_quiet_zone", { who: ["elise", "nadia"], map: "harrow_ridge", act: 2, cond: "hr_seen", lines: [
    ["Nadia", "It's off. I put it in the glovebox."],
    ["Elise", "Off is enough."],
    ["Nadia", "You said they can hear a microwave from the next county."],
    ["Elise", "They can."],
    ["Nadia", "So what do they hear from us?"],
    ["Elise", "The car. They'll know we're here before the night operator does."],
    ["Nadia", "Good. Then she's expecting us."],
  ] });
  T("a2_rack", { who: ["elise"], map: "harrow_station", act: 2, lines: [
    ["Elise", "Don't touch anything in the rack."],
    ["Orion", "I wasn't going to."],
    ["Elise", "You were looking at it the way you look at things before you open them."],
    ["Orion", "It's good equipment."],
    ["Elise", "It's very good equipment. Hands in your pockets."],
  ] });
  T("a2_basement", { who: ["nadia", "elise"], map: "harrow_basement", act: 2, lines: [
    ["Nadia", "Who decided to keep the logs down here?"],
    ["Elise", "Somebody who'd never been down here."],
    ["Nadia", "That's most filing decisions I've ever looked into."],
    ["Elise", "Watch the third step. It isn't there."],
  ] });
  T("a2_folder", { who: ["cal", "nadia"], map: "arden_service", act: 2, cond: "!highjump_dead", lines: [
    ["Cal", "This folder. On me. What's in it?"],
    ["Nadia", "Two letters to the editor. 2014 and 2019."],
    ["Cal", "Only two ran?"],
    ["Nadia", "Two ran."],
    ["Cal", "I sent forty."],
    ["Nadia", "I know. The other thirty-eight are in the folder too."],
  ] });
  T("a2_driving", { who: ["elise", "nadia", "cal"], map: ["world", "arden"], act: 2, cond: "!highjump_dead", lines: [
    ["Cal", "I can drive, you know."],
    ["Elise", "Orion's driving."],
    ["Cal", "I'm a mechanic."],
    ["Elise", "That's why. You'd spend the whole trip listening to the engine."],
    ["Cal", "..."],
    ["Cal", "There's a tick in it, by the way. Lifter, probably. I wasn't going to say."],
    ["Nadia", "You just said."],
  ] });
  T("a2_mcmurdo", { who: ["cal", "elise"], map: ["world", "arden"], act: 2, cond: "!highjump_dead", lines: [
    ["Cal", "You ever been to the South Pole?"],
    ["Elise", "No."],
    ["Cal", "Me neither. Dad got close. Sixty-three, on a ship. Not close close. McMurdo's a long way from the Pole, people don't know that, they think you get off the boat and there's the pole with the stripes on it like a barber's—"],
    ["Elise", "Eight hundred and fifty miles. Roughly."],
    ["Cal", "...Eight hundred and fifty."],
  ] });
  T("a2_sorted", { who: ["cal", "nadia", "elise"], map: "forty_gigs", act: 2, cond: "!highjump_dead", lines: [
    ["Nadia", "Is any of it sorted?"],
    ["Cal", "By feel."],
    ["Elise", "Whose feel?"],
    ["Cal", "Mine. Top left is the stuff that keeps me up. Bottom right's the stuff that used to."],
    ["Nadia", "And the middle?"],
    ["Cal", "The middle's most of it."],
  ] });
  T("a2_next_thing", { who: ["cal", "nadia"], map: ["arden", "arden_service", "world"], act: 2, cond: "highjump_dead", lines: [
    ["Nadia", "I had a story go like that once. All of it, and then none of it."],
    ["Cal", "Yeah?"],
    ["Nadia", "Yeah."],
    ["Cal", "What'd you do?"],
    ["Nadia", "Went in the next morning. Read the next thing."],
    ["Cal", "I don't have a next thing."],
    ["Nadia", "Then read the boring stuff. That's where I'd start."],
  ] });
  T("a2_readers", { who: ["nadia", "cal"], map: "desert_road", act: 2, lines: [
    ["Cal", "Every mile marker out here's got a little camera on it."],
    ["Nadia", "Every fourth one."],
    ["Cal", "You counted."],
    ["Nadia", "Since the county line. Eleven readers, forty-four markers."],
    ["Cal", "That's a lot of looking."],
    ["Nadia", "That's a contract. Four years, renewable. I'd like to see who renewed it."],
  ] });
  T("a2_lamplighter", { who: ["elise", "cal"], map: "desert_diner", act: 2, lines: [
    ["Elise", "Why does every diner have a light in its name?"],
    ["Cal", "The Lantern. The Lamplighter. There was a Starlite on Route 9 when I was a kid."],
    ["Elise", "And you're about to tell me why."],
    ["Cal", "I'm not. I don't know why. Some things are just a list."],
    ["Elise", "...Thank you."],
  ] });
  T("a2_bait", { who: ["cal", "elise"], map: "cc_reservoir", act: "2-6", lines: [
    ["Cal", "Fish bite at first light. Everybody knows that."],
    ["Elise", "Everybody who sells bait knows that."],
    ["Cal", "So it's a racket."],
    ["Elise", "It's a business."],
    ["Cal", "Those are... okay. Sometimes those are different."],
  ] });
  T("a2_river", { who: ["nadia", "elise"], map: "cy_river", act: "2-6", lines: [
    ["Nadia", "This is where the Ledger photographs the river when it floods."],
    ["Elise", "Here, every time?"],
    ["Nadia", "Same rock, same angle. Line them up and you can watch the water climb it."],
    ["Elise", "Do you have them?"],
    ["Nadia", "1985 on. Two years are missing. The photographer was at his sister's wedding."],
    ["Elise", "I'd like those. All of them. Including the wedding years, if anyone else took one."],
  ] });
  T("a2_questions", { who: ["nadia", "elise"], map: "church", act: 2, cond: "!kline_texts", lines: [
    ["Elise", "What's the priest like?"],
    ["Nadia", "Kline? He answers questions with questions."],
    ["Elise", "So do you."],
    ["Nadia", "I've been told."],
    ["Elise", "Does it work on him?"],
    ["Nadia", "No. He's better at it than I am."],
  ] });
  T("a2_open_house", { who: ["nadia", "cal", "elise"], map: "observatory", act: 2, lines: [
    ["Cal", "Never been up here."],
    ["Nadia", "I came once. Open house, 2017. Nobody came."],
    ["Cal", "Nobody?"],
    ["Nadia", "Me and a Cub Scout troop. She gave them forty minutes on parallax."],
    ["Cal", "How'd that go?"],
    ["Nadia", "Two of them cried. One of them's at Purdue now."],
    ["Elise", "One cried. The other one had allergies."],
  ] });
  T("a2_lookout", { who: ["cal", "elise"], map: "cy_lookout", act: "2-6", lines: [
    ["Cal", "You can see three counties from up here."],
    ["Elise", "Two. That one's a ridge."],
    ["Cal", "It's a county behind a ridge."],
    ["Elise", "Then you can't see it."],
    ["Cal", "You can see where it is."],
    ["Elise", "...That's fair."],
  ] });

  // --- Arden and the county across several acts, by the real hour, weather or date ---
  T("martin_counter", { who: ["cal", "elise"], map: "lantern", act: "2-6", cond: "here:martin&!cy_martin_died&!cy_martin_closed", lines: [
    ["Elise", "Who's the man at the end of the counter with the notebook?"],
    ["Cal", "Martin. State surveyor, retired. Forty-one years."],
    ["Elise", "He hasn't turned a page."],
    ["Cal", "He's on the same loop since eighty-three. Six benchmarks. It doesn't close."],
    ["Elise", "By how much?"],
    ["Cal", "Point three one feet."],
    ["Elise", "...That's a lot, for a survey."],
    ["Cal", "That's what he says. Most nights."],
  ] });
  T("rain_mill", { who: ["cal", "elise"], map: "arden", act: "2-4", weather: "rain,storm", lines: [
    ["Cal", "Rain like this, Main floods out front of the bakery."],
    ["Elise", "How deep?"],
    ["Cal", "Second step. Ray puts sandbags out. Hasn't helped once."],
    ["Elise", "Then why does he do it?"],
    ["Cal", "You'd have to ask Ray. I put mine out too."],
  ] });
  T("snow_plow", { who: ["cal", "nadia"], map: "arden", act: "2-6", weather: "snow,blizzard", lines: [
    ["Cal", "If it keeps on, the plow won't get to Maple till tomorrow."],
    ["Nadia", "Maple's third. After Main and the hospital road."],
    ["Cal", "Who decided that?"],
    ["Nadia", "The county, in 1987. It's in the minutes. Gene Hale complained about it on the air for a week."],
    ["Cal", "Gene Hale did?"],
    ["Nadia", "Every night, after the forecast. 'And Maple, still unplowed.' Like it was part of the weather."],
  ] });
  T("snow_cone", { who: ["elise", "nadia"], map: "arden", act: "2-6", weather: "snow,blizzard", sun: "night", lines: [
    ["Elise", "Look at the streetlight. You can see every flake cross the cone."],
    ["Nadia", "It's pretty."],
    ["Elise", "You can count them. About forty a second, in that cone."],
    ["Nadia", "Pretty, and forty a second."],
    ["Elise", "...Yes."],
  ] });
  T("halloween", { who: ["cal", "nadia"], map: "arden", act: "2-7", holiday: "halloween", cond: "!south_arrived", lines: [
    ["Cal", "Mrs. Hale gives out full-size bars. Has since ninety-one."],
    ["Nadia", "Since ninety-four. Before that it was raisins."],
    ["Cal", "Raisins."],
    ["Nadia", "There was a letter to the Ledger. Unsigned. I know who wrote it."],
    ["Cal", "Who?"],
    ["Nadia", "I don't give up sources, Cal. Even nine-year-old ones."],
  ] });
  T("thanksgiving", { who: ["cal", "nadia", "elise"], map: "arden", act: "2-7", holiday: "thanksgiving", cond: "!south_arrived", lines: [
    ["Cal", "Anybody got plans? For Thanksgiving."],
    ["Nadia", "I work it. Somebody has to take the fire calls. Every year a man fries a turkey in his garage."],
    ["Elise", "The department has a potluck. I bring napkins."],
    ["Cal", "Every year?"],
    ["Elise", "Nobody's ever said I brought the wrong napkins."],
    ["Cal", "I do mine in the kitchen. Always have."],
  ] });
  T("christmas_lights", { who: ["elise", "cal"], map: "arden", act: "2-7", holiday: "christmas", cond: "!south_arrived", lines: [
    ["Elise", "Half the houses on Maple have the same lights."],
    ["Cal", "Arden Mart had one kind in stock in 2011. Everybody bought them the same Saturday."],
    ["Elise", "And never replaced them."],
    ["Cal", "Why would you? They work."],
    ["Elise", "Some of them work."],
    ["Cal", "Most of them work. You keep a string going, it's like a car. You don't just throw it out."],
  ] });
  T("wkrd", { who: ["cal", "nadia"], map: "cy_wkrd", act: "3-6", lines: [
    ["Cal", "I called in once. 2009. Marty hung up on me in four seconds."],
    ["Nadia", "What did you say?"],
    ["Cal", "I said, 'Marty, about 1947—'"],
    ["Nadia", "That's about four seconds."],
    ["Cal", "He didn't even let me get to the Navy."],
  ] });

  // ===========================================================================
  // ACT III: Washington
  // ===========================================================================
  T("dc_height", { who: ["cal", "nadia", "elise"], map: "dc_city", act: 3, lines: [
    ["Cal", "Nothing in this city's allowed to be taller than the Capitol. That's the law."],
    ["Nadia", "That's what people say. The law's from 1910. The width of the street plus twenty feet, mostly."],
    ["Cal", "So it's not about the Capitol."],
    ["Nadia", "Everybody thinks it's about the Capitol."],
    ["Elise", "Plus twenty. Why twenty?"],
    ["Nadia", "Nobody wrote down why."],
    ["Elise", "Somebody picked twenty. I'd like their notes."],
  ] });
  T("dc_ribbons", { who: ["cal", "elise"], map: "dc_hotel", act: 3, lines: [
    ["Cal", "Everybody's got a ribbon on their badge."],
    ["Elise", "Blue's a presenter. Red's a student."],
    ["Cal", "What's gold?"],
    ["Elise", "Donor."],
    ["Cal", "They get a ribbon for that?"],
    ["Elise", "They get a building."],
  ] });
  T("dc_hands", { who: ["nadia", "cal"], map: "dc_archive_hall", act: 3, lines: [
    ["Cal", "Gloves?"],
    ["Nadia", "Not for paper. Gloves make you clumsy. Clean hands."],
    ["Cal", "I'm a mechanic. My hands haven't been clean since 1994."],
    ["Nadia", "There's a sink by the coat check."],
    N("Cal goes. He's gone a long time. When he comes back he holds his hands up in front of him like a surgeon and doesn't touch anything on the way."),
  ] });
  T("dc_boxes", { who: ["elise", "nadia"], map: "dc_stacks", act: 3, lines: [
    ["Nadia", "Count the boxes on that row."],
    ["Elise", "Twenty-two."],
    ["Nadia", "The finding aid says nineteen."],
    ["Elise", "So three of them are—"],
    ["Nadia", "Somebody's. Somebody who never filled out the form."],
    ["Elise", "Which three?"],
    ["Nadia", "That's the afternoon."],
  ] });
  T("dc_cardboard", { who: ["cal", "elise"], map: "dc_vault", act: 3, lines: [
    ["Cal", "Sub-basement of a government building. I used to have dreams about this."],
    ["Elise", "Good ones?"],
    ["Cal", "Detailed ones."],
    ["Elise", "And?"],
    ["Cal", "It was mostly cardboard in the dreams too."],
  ] });
  T("dc_crumbs", { who: ["nadia", "elise"], map: "dc_newsroom", act: 3, lines: [
    ["Elise", "This is your desk?"],
    ["Nadia", "It's my chair. Tuesdays and Thursdays it's somebody else's."],
    ["Elise", "Whose?"],
    ["Nadia", "A man who covers fisheries. He leaves crumbs. I leave notes about the crumbs."],
    ["Elise", "Does he answer?"],
    ["Nadia", "He leaves more crumbs."],
  ] });
  T("dc_fish", { who: ["nadia", "cal"], map: "dc_federal", act: 3, cond: "!dc_fed_cleared", lines: [
    ["Cal", "Shoes too?"],
    ["Nadia", "Belt off. Keys in the tray."],
    ["Cal", "And this?"],
    ["Nadia", "What is that?"],
    ["Cal", "Bottle opener. Shaped like a fish."],
    ["Nadia", "Then they'll want to see the fish."],
    N("They want to see the fish."),
  ] });
  T("dc_lights", { who: ["cal", "nadia"], map: "dc_city", act: 3, sun: "night", lines: [
    ["Cal", "Every monument in this town's lit up all night. Who pays the electric?"],
    ["Nadia", "The Park Service."],
    ["Cal", "Who pays the Park Service?"],
    ["Nadia", "You do. Your share of the lights, I'd guess a nickel. I'd have to look."],
    ["Cal", "Don't look. I'd pay a dime."],
  ] });
  T("dc_annex", { who: ["cal", "nadia", "elise"], map: "cp_records_annex", act: "3-6", lines: [
    ["Cal", "Records about records."],
    ["Nadia", "Retention schedules. What gets kept, how long, who says."],
    ["Cal", "And who keeps the records about the records about the—"],
    ["Elise", "Stop."],
    ["Cal", "I'm asking where it ends."],
    ["Nadia", "A filing cabinet in Maryland. It ends in Maryland."],
  ] });
  T("dc_call_home", { who: ["nadia"], map: "dc_hotel", act: 3, when: "evening", lines: [
    ["Nadia", "Did you call your wife?"],
    ["Orion", "This morning."],
    ["Nadia", "Call her again. It's {time}. Teachers are up till ten grading."],
    ["Orion", "She teaches art."],
    ["Nadia", "Then she's up till ten gluing something. Call her."],
  ] });
  T("dc_read_it", { who: ["cal", "nadia", "elise"], map: ["dc_city", "dc_hotel"], act: "3-4", cond: "has:meridian_dataset", lines: [
    ["Cal", "So that's it. A committee and a hard drive."],
    ["Nadia", "He asked us to read it. Nobody's asked me to read anything in years. They usually ask me not to."],
    ["Cal", "You going to?"],
    ["Nadia", "All of it."],
    ["Elise", "I'll go first. You can have it when I've found what's wrong with it."],
    ["Nadia", "How long?"],
    ["Elise", "I'll tell you when I've found it."],
  ] });

  // ===========================================================================
  // ACT IV: Rome (Europe/Rome) and the Levant (Asia/Amman). Hours below are local to the map.
  // ===========================================================================
  T("rome_lot", { who: ["cal", "nadia", "elise"], map: "rome_city", act: 4, hour: "14-23", lines: [
    ["Cal", "What time is it at home?"],
    ["Nadia", "{homeTime}."],
    ["Cal", "Somebody's pulling into my lot right now, wondering where I am."],
    ["Nadia", "You put a sign up."],
    ["Cal", "Nobody reads the hours. They read it for the jokes."],
    ["Elise", "Your sign has jokes?"],
    ["Cal", "...You've driven past it four times."],
  ] });
  T("rome_eggs", { who: ["cal", "elise"], map: "rome_pensione", act: 4, when: "early,morning", lines: [
    ["Cal", "Breakfast is a croissant and a thimble of coffee."],
    ["Elise", "A cornetto. That's breakfast here."],
    ["Cal", "Where do they keep the eggs?"],
    ["Elise", "They don't. Not for breakfast."],
    ["Cal", "...The whole country?"],
    ["Elise", "Eat it. The archive's open."],
  ] });
  T("rome_cards", { who: ["nadia", "elise"], map: "rome_library", act: 4, lines: [
    ["Nadia", "The catalogue's on cards. Still."],
    ["Elise", "The online one has gaps."],
    ["Nadia", "How do you know?"],
    ["Elise", "I checked it against the cards. Forty minutes, the drawer by the window. You were in the bathroom."],
    ["Nadia", "How many gaps?"],
    ["Elise", "Eleven in one drawer. I stopped there. It isn't our drawer."],
  ] });
  T("rome_drain", { who: ["cal", "elise"], map: "rome_city", act: 4, lines: [
    ["Cal", "There's a sewer under here from six hundred BC, and parts of it still drain."],
    ["Elise", "Parts of it."],
    ["Cal", "I can't get the storm drain on Mill Street to last one winter."],
    ["Elise", "They had a few hundred years and nobody to answer to."],
    ["Cal", "The county's got nobody to answer to."],
    ["Elise", "...Fine. That one's yours."],
  ] });
  T("rome_bells", { who: ["nadia", "elise"], map: "rome_city", act: 4, hour: "12", lines: [
    ["Nadia", "Did you hear them at noon? Every church at once."],
    ["Elise", "Not at once. The one by the river was two seconds early. The one up the hill was late."],
    ["Nadia", "Does it matter?"],
    ["Elise", "No."],
    ["Elise", "I'd still like to know whose is right."],
  ] });
  T("rome_dinner", { who: ["cal", "nadia"], map: "rome_city", act: 4, sun: "night", hour: "20-24", lines: [
    ["Cal", "Nobody here goes home."],
    ["Nadia", "They eat at nine. They're still on the second course."],
    ["Cal", "Second course of what?"],
    ["Nadia", "First course is the pasta. Second is dinner."],
    ["Cal", "The pasta's not the dinner?"],
    ["Nadia", "The pasta's before the dinner."],
    ["Cal", "...I could live here. I'm not going to. But I could."],
  ] });
  T("rome_stitch", { who: ["elise", "nadia"], map: "ow_bindery", act: 4, lines: [
    ["Elise", "She's not using a guide."],
    ["Nadia", "For the stitches?"],
    ["Elise", "Look at the spacing. Every one the same."],
    ["Nadia", "She's been doing this for forty years."],
    ["Elise", "That isn't a method."],
    ["Nadia", "Ask her what it is, then."],
    ["Elise", "...No."],
  ] });
  T("rome_light", { who: ["cal", "elise"], map: "rome_sacristy", act: 4, lines: [
    ["Cal", "Kline would like this place."],
    ["Elise", "He'd say something about the light."],
    ["Cal", "He'd say something about the light, and then he'd say he didn't know."],
    ["Elise", "Probably."],
    ["Cal", "Only priest I ever met who says that. I've met four."],
  ] });
  T("rome_vespers", { who: ["cal", "nadia"], map: "rv_convent", act: 4, hour: "18", lines: [
    ["Cal", "How long does this go?"],
    ["Nadia", "Vespers. Forty minutes, about."],
    ["Cal", "Do we stand?"],
    ["Nadia", "Do what she does."],
    N("For the rest of it Cal watches the sister in front of him and stands when she stands, every time, a little late."),
  ] });
  T("rome_names", { who: ["elise", "nadia"], map: "rv_catacomb", act: 4, lines: [
    ["Nadia", "Every one of these had a name on it once."],
    ["Elise", "Some still do. There. Scratched in."],
    ["Nadia", "That's not a stonecutter."],
    ["Elise", "Somebody's kid, maybe. The letters get smaller at the end."],
    ["Nadia", "Ran out of wall."],
    ["Elise", "Yes."],
  ] });
  T("lev_dry", { who: ["cal", "nadia", "elise"], map: "lev_site", act: 4, weather: "clear,heat", lines: [
    ["Cal", "Dry."],
    ["Elise", "The humidity's low. I'd guess under thirty percent."],
    ["Cal", "My lips guessed that an hour ago."],
    ["Nadia", "There's lip balm in my bag. Front pocket. Don't touch the notebooks."],
    ["Cal", "Which pocket's the front?"],
    ["Nadia", "The one without notebooks."],
  ] });
  T("lev_adhan", { who: ["cal", "nadia"], map: ["lev_site", "rv_hill"], act: 4, cond: "rv_adhan", lines: [
    N("Cal stops in the middle of a sentence and waits for the call to finish."),
    ["Nadia", "You can keep going."],
    ["Cal", "I know."],
    N("He waits anyway. When it's over he can't remember what he was saying, and doesn't try."),
  ] });
  T("lev_account", { who: ["nadia", "elise"], map: "lev_archive", act: 4, cond: "has:lev_older_account", lines: [
    ["Nadia", "How do I write this one up?"],
    ["Elise", "You don't. It's an account."],
    ["Nadia", "In my notebook. For me."],
    ["Elise", "Who said it, where, when, what they could have seen. Same as anything."],
    ["Nadia", "That's mine."],
    ["Elise", "You say it about everything. I wrote it down."],
  ] });
  T("lev_tea", { who: ["cal", "elise"], map: "rv_rania", act: 4, hour: "14-21", lines: [
    ["Cal", "Third glass."],
    ["Elise", "You can say no."],
    ["Cal", "I said no on the second one."],
    ["Elise", "You said no and held the glass out."],
    ["Cal", "...I did do that."],
  ] });

  // ===========================================================================
  // ACT V: Arden, after Rome
  // ===========================================================================
  T("a5_jetlag", { who: ["cal", "nadia", "elise"], map: "arden", act: 5, cond: "!investigators_done", lines: [
    ["Elise", "I've been awake for twenty-six hours."],
    ["Cal", "I slept on the plane."],
    ["Elise", "You snored on the plane."],
    ["Cal", "That's sleep with a sound."],
    ["Nadia", "Forty minutes over Newfoundland. The man in 22C timed you."],
  ] });
  T("a5_card", { who: ["nadia"], map: ["arden", "lantern"], act: 5, cond: "has:investigator_card", lines: [
    ["Orion", "Two investigators came by the house. Polite."],
    ["Nadia", "Did they leave anything?"],
    ["Orion", "A card. A number and an office. No name."],
    N("She photographs both sides and hands it back."),
    ["Nadia", "I'm going to call it."],
    ["Orion", "And say what?"],
    ["Nadia", "That I'm a reporter and I'd like a name to go with the card. They'll say no. I'll write down what time they said it."],
  ] });
  T("a5_dana", { who: ["cal"], map: "arden", act: 5, cond: "v_leah", when: "evening,night", lines: [
    ["Cal", "Leah working late?"],
    ["Orion", "She's at Dana's. Evenings, for a while."],
    ["Cal", "Okay."],
    N("He doesn't say anything for most of a block."),
    ["Cal", "You want to get something to eat?"],
    ["Orion", "Not really."],
    ["Cal", "Me neither. Come on."],
  ] });
  T("a5_thread", { who: ["cal", "nadia"], map: "echo_chamber", act: "5-6", lines: [
    ["Cal", "I've been on threads like this. I've started threads like this."],
    ["Nadia", "I know. Two of yours are in here."],
    ["Cal", "Which ones?"],
    ["Nadia", "Lights over Harlan Lake, 2016. And the water tower."],
    ["Cal", "The water tower one was good."],
    ["Nadia", "It had four hundred replies. Nobody went and looked at the water tower."],
    ["Cal", "...I didn't either."],
  ] });
  T("a5_comments", { who: ["nadia", "elise"], map: "echo_chamber", act: "5-6", cond: "ec_dox_done", lines: [
    ["Elise", "How do you stand it? People writing about you."],
    ["Nadia", "I don't read the comments."],
    ["Elise", "You just read ten thousand of them."],
    ["Nadia", "Those were about him. That's work."],
  ] });
  T("a5_days", { who: ["elise", "nadia"], map: "observatory", act: 5, cond: "v_elise", lines: [
    ["Nadia", "Is it done?"],
    ["Elise", "No."],
    ["Nadia", "Is it close?"],
    ["Elise", "Don't."],
    ["Nadia", "I'm asking for a time. Not a result."],
    ["Elise", "...Days. Three, maybe four. Don't write that down."],
    N("Nadia writes down: three, maybe four."),
  ] });
  T("a5_famous", { who: ["cal", "nadia"], map: "arden_service", act: 5, cond: "a5_published", lines: [
    ["Cal", "Shop's dead since the video."],
    ["Nadia", "People think you're in it."],
    ["Cal", "I am in it. Second fifty-three, behind him, holding a coffee."],
    ["Nadia", "That's not why. They think you're the man with the forty gigabytes."],
    ["Cal", "I am the man with the forty gigabytes."],
    ["Nadia", "Yes."],
  ] });
  T("a5_video", { who: ["elise", "nadia"], map: "lantern", act: "5-6", cond: "a5_published", lines: [
    ["Elise", "In the video. Your hands."],
    ["Orion", "What about them?"],
    ["Elise", "You held them a foot apart to show four point eight milliseconds."],
    ["Orion", "I was explaining."],
    ["Elise", "I know. Now a lot of people think it's a foot."],
    ["Nadia", "Eighty-one thousand people. As of the last time I looked."],
  ] });

  // ===========================================================================
  // ACT VI: Arden, the Drop, the machine room, Martin
  // ===========================================================================
  T("a6_columns", { who: ["cal", "elise"], map: "the_drop", act: 6, cond: "!drop_done", lines: [
    ["Cal", "She's got a column for don't know."],
    ["Elise", "Yes."],
    ["Cal", "I never had that column. I had true, and true they don't want you to know."],
    ["Elise", "Those are one column."],
    ["Cal", "...Yeah. I'm getting that."],
  ] });
  T("a6_typeface", { who: ["elise", "nadia", "cal"], map: "the_drop", act: 6, cond: "drop_report", lines: [
    ["Nadia", "How did you know the typeface?"],
    ["Elise", "Twenty years of refereeing. You learn which fonts people use when they want to look official."],
    ["Nadia", "Which one is it?"],
    ["Elise", "I'm not saying it in front of Cal."],
    ["Cal", "I've got a folder on fonts."],
    ["Elise", "That's why."],
  ] });
  T("a6_dont_know", { who: ["elise", "nadia"], map: ["lantern", "the_drop"], act: 6, cond: "drop_done", lines: [
    ["Elise", "Your don't-know column is longer than the other two put together."],
    ["Nadia", "It always is. Usually it's on a separate page."],
    ["Elise", "Keep it. I want it."],
    ["Nadia", "It's a list of things nobody knows."],
    ["Elise", "I know what it is. I want to know how long it is."],
  ] });
  T("a6_martin", { who: ["cal", "nadia"], map: "lantern", act: "6-7", cond: "cy_martin_died&!south_arrived", lines: [
    N("Martin's stool. Nobody has put a coat on it."),
    ["Cal", "He told me once one of my theories was off by a factor of a thousand. Then he sat me down and showed me the factor."],
    ["Nadia", "He wrote the Ledger four pages about a culvert on Foundry Lane. 2015."],
    ["Cal", "Was he right?"],
    ["Nadia", "They dug it up in the spring. He was right about the culvert."],
  ] });
  T("a6_capitals", { who: ["cal", "nadia"], map: "cy_arch_b1", act: "6-7", lines: [
    ["Cal", "Thirty years I'd have given a kidney for a key to a place like this."],
    ["Nadia", "And now?"],
    ["Cal", "Now I'm reading the box labels. They're just years."],
    ["Nadia", "What did you want them to say?"],
    ["Cal", "I don't know. Something in capitals."],
  ] });

  // ===========================================================================
  // ACT VII: Arden before the flight, the port, the ship, the station, the ice. From the station on, plain talk.
  // ===========================================================================
  T("a7_zippers", { who: ["elise", "nadia", "cal"], map: "arden", act: 7, cond: "!south_arrived", lines: [
    ["Elise", "What are you bringing?"],
    ["Cal", "Everything with a zipper."],
    ["Nadia", "The list said two bags."],
    ["Cal", "Two bags with a lot of zippers."],
    ["Elise", "I'm bringing a second watch."],
    ["Nadia", "Why?"],
    ["Elise", "So the first one has something to disagree with."],
  ] });
  T("a7_snow", { who: ["nadia", "cal", "elise"], map: "arden", act: 7, weather: "snow,blizzard", cond: "!south_arrived", lines: [
    ["Nadia", "Snow on Maple."],
    ["Cal", "It'll be gone by the time we're back."],
    ["Elise", "Depends when we're back."],
    ["Cal", "...Yeah."],
    N("Nobody says anything else for the length of the block."),
  ] });
  T("a7_gates", { who: ["nadia", "cal", "elise"], map: "arden_airport", act: 7, cond: "!south_arrived", lines: [
    ["Nadia", "Two gates."],
    ["Cal", "Gate one's for the flight. Gate two's for when gate one's broke."],
    ["Elise", "Has gate one broken?"],
    ["Cal", "Twice. They used gate two both times. People still talk about it."],
  ] });
  T("a7_westerlies", { who: ["nadia", "elise"], map: ["south_port", "ss_town"], act: 7, weather: "wind,storm", cond: "!south_station_arrived", lines: [
    ["Nadia", "Does it always blow like this?"],
    ["Elise", "Go west from here at this latitude and you don't hit much. A few islands. Then here again."],
    ["Nadia", "So it's had a run at us."],
    ["Elise", "All the way around."],
  ] });
  T("a7_chandler", { who: ["cal", "nadia"], map: "ss_town", act: 7, cond: "!south_station_arrived", lines: [
    ["Cal", "Chandler. You know what that used to mean? Candle-maker. Then anybody who sold to ships, because ships needed candles, and rope, and tar, and whatever you call the—"],
    ["Nadia", "Cal."],
    ["Cal", "Ship store. It means ship store. They'll have rope."],
    ["Nadia", "Thank you."],
  ] });
  T("a7_pisco", { who: ["cal", "elise"], map: "ss_bar", act: 7, cond: "!south_station_arrived", lines: [
    ["Elise", "What's that?"],
    ["Cal", "Pisco. The fella at the end bought it."],
    ["Elise", "You let a stranger buy you a drink."],
    ["Cal", "He asked where I was going. I told him."],
    ["Elise", "And?"],
    ["Cal", "He said 'Ah.' Then he bought me one. Nice fella."],
  ] });
  T("a7_book", { who: ["nadia", "cal"], map: "ss_chapel", act: 7, cond: "!south_station_arrived", lines: [
    ["Cal", "You look for his ship? In the book."],
    ["Nadia", "Deep Freeze ran out of Christchurch. He wouldn't be in this one."],
    ["Cal", "I know."],
    ["Nadia", "I looked anyway."],
    ["Cal", "...Me too."],
  ] });
  T("a7_albatross", { who: ["cal", "nadia"], map: "ss_ship", act: 7, sun: "day", lines: [
    ["Cal", "Albatross. Off the back. It's been there an hour and it hasn't flapped once."],
    ["Nadia", "Is that possible?"],
    ["Cal", "It rides the air coming off the waves. Doesn't have to."],
    ["Nadia", "You know birds?"],
    ["Cal", "I know one bird. Read about it when I was fifteen. Took me thirty years to see it."],
  ] });
  T("a7_midsun", { who: ["nadia", "elise"], map: "south_station", act: 7, sun: "day", hour: "22-5", cond: "south_station_arrived&!south_fold_beaten", lines: [
    ["Nadia", "It's {time}."],
    ["Elise", "It goes around. It doesn't go down."],
    ["Nadia", "I can't sleep in it."],
    ["Elise", "Nobody can, the first nights. Use the mask they gave you."],
    ["Nadia", "I am using it."],
  ] });
  T("a7_polar", { who: ["cal", "elise"], map: "south_station", act: 7, sun: "night", hour: "10-15", cond: "south_station_arrived&!south_fold_beaten", lines: [
    ["Cal", "It's {time} and it's dark."],
    ["Elise", "It'll be dark at this time tomorrow too. And the day after."],
    ["Cal", "How do they stand it?"],
    ["Elise", "They keep the hours anyway. Breakfast at five-thirty. The movie at eight."],
  ] });
  T("a7_midrats", { who: ["cal", "nadia"], map: "ss_galley", act: 7, hour: "23-1", cond: "!south_fold_beaten", lines: [
    ["Cal", "Midrats. That's what they call it. Midnight rations."],
    ["Nadia", "For the night shift."],
    ["Cal", "And people who can't sleep."],
    ["Nadia", "Which are you?"],
    ["Cal", "Second one. You?"],
    ["Nadia", "Second one."],
  ] });
  T("a7_core", { who: ["elise", "nadia"], map: "ss_lab", act: 7, cond: "!south_fold_beaten", lines: [
    ["Nadia", "How old is that?"],
    ["Elise", "Older than anybody writing anything down."],
    ["Nadia", "Can they read it?"],
    ["Elise", "Year by year, where it's clean. The dust in it, the ash where there was ash."],
    ["Nadia", "Who keeps it?"],
    ["Elise", "Nobody. It just keeps snowing on it."],
  ] });
  T("a7_flags_shelf", { who: ["nadia", "cal"], map: "dp_south_shelf", act: 7, cond: "!dp_cond1", lines: [
    ["Nadia", "How far apart do the flags go?"],
    ["Cal", "As far as you can still see the last one. That's the driver's rule."],
    ["Nadia", "Tell me when you can't."],
    ["Cal", "I'll tell you."],
  ] });
  T("a7_flags_traverse", { who: ["cal", "nadia"], map: "south_traverse", act: 7, cond: "!south_fold_beaten", lines: [
    ["Cal", "Every one of these flags went in by hand. Ours."],
    ["Nadia", "The ice will move them."],
    ["Cal", "Then whoever comes next moves them back."],
    ["Nadia", "If anybody comes this way."],
    ["Cal", "Yeah."],
  ] });
  T("a7_after", { who: ["elise", "nadia", "cal"], map: "south_traverse", act: 7, cond: "south_fold_beaten&!south_on_foot", lines: [
    N("Nobody talks for a while. The vehicle idles behind you."),
    ["Nadia", "Is everyone—"],
    ["Elise", "Yes."],
    ["Cal", "Yes."],
    ["Nadia", "Okay."],
    N("She writes something down. Her hand isn't steady, so she writes it again under the first one."),
  ] });
})(window.GAME);
