/* =========================================================
   FBT BPAT — Content
   Questions, norms, per-problem solutions and action-plan text.
   Edit wording here; app.js only renders it.
   ========================================================= */

const QUESTIONS = [
  { text: "Some of my friends think I am a hothead.", sub: "ANG", reverse: false },
  { text: "If I have to resort to violence to protect my rights, I will.", sub: "PA", reverse: false },
  { text: "When people are especially nice to me, I wonder what they want.", sub: "HOS", reverse: false },
  { text: "I tell my friends openly when I disagree with them.", sub: "VA", reverse: false },
  { text: "I have become so mad that I have broken things.", sub: "PA", reverse: false },
  { text: "I can’t help getting into arguments when people disagree with me.", sub: "VA", reverse: false },
  { text: "I wonder why sometimes I feel so bitter about things.", sub: "HOS", reverse: false },
  { text: "Once in a while, I can’t control the urge to strike another person.", sub: "PA", reverse: false },
  { text: "I am an even-tempered person.", sub: "ANG", reverse: true },
  { text: "I am suspicious of overly friendly strangers.", sub: "HOS", reverse: false },
  { text: "I have threatened people I know.", sub: "PA", reverse: false },
  { text: "I flare up quickly but get over it quickly.", sub: "ANG", reverse: false },
  { text: "Given enough provocation, I may hit another person.", sub: "PA", reverse: false },
  { text: "When people annoy me, I may tell them what I think of them.", sub: "VA", reverse: false },
  { text: "I am sometimes eaten up with jealousy.", sub: "HOS", reverse: false },
  { text: "I can think of no good reason for ever hitting a person.", sub: "PA", reverse: true },
  { text: "At times I feel I have gotten a raw deal out of life.", sub: "HOS", reverse: false },
  { text: "I have trouble controlling my temper.", sub: "ANG", reverse: false },
  { text: "When frustrated, I let my irritation show.", sub: "ANG", reverse: false },
  { text: "I sometimes feel that people are laughing at me behind my back.", sub: "HOS", reverse: false },
  { text: "I often find myself disagreeing with people.", sub: "VA", reverse: false },
  { text: "If somebody hits me, I hit back.", sub: "PA", reverse: false },
  { text: "I sometimes feel like a powder keg ready to explode.", sub: "ANG", reverse: false },
  { text: "Other people always seem to get the breaks.", sub: "HOS", reverse: false },
  { text: "There are people who pushed me so far that we came to blows.", sub: "PA", reverse: false },
  { text: "I know that “friends” talk about me behind my back.", sub: "HOS", reverse: false },
  { text: "My friends say that I’m somewhat argumentative.", sub: "VA", reverse: false },
  { text: "Sometimes I fly off the handle for no good reason.", sub: "ANG", reverse: false },
  { text: "I get into fights a little more than the average person.", sub: "PA", reverse: false }
];

/* Response anchors as used by Buss & Perry (1992): 1 = extremely uncharacteristic of me, 5 = extremely characteristic of me. */
const OPTION_LABELS = [
  "Extremely uncharacteristic of me",
  "Somewhat uncharacteristic of me",
  "Neither characteristic nor uncharacteristic",
  "Somewhat characteristic of me",
  "Extremely characteristic of me"
];
const OPTION_SHORT = ["Not me at all", "Not really me", "Neutral", "Somewhat me", "Very much me"];

const TRAITS = {
  PA:  { name: "Physical aggression", short: "Physical", items: 9, color: "#ef5a4c", about: "Readiness to use force, or to confront someone physically." },
  VA:  { name: "Verbal aggression",   short: "Verbal",   items: 5, color: "#f0a531", about: "How forcefully you argue and say what you think." },
  ANG: { name: "Anger",               short: "Anger",    items: 7, color: "#e0457b", about: "How quickly irritation builds, and how strongly it is felt." },
  HOS: { name: "Hostility",           short: "Hostility",items: 8, color: "#4b6cf2", about: "Suspicion, resentment and expecting bad intent from others." }
};
const TRAIT_ORDER = ["PA", "VA", "ANG", "HOS"];

/* Average scores from Buss & Perry (1992): 612 men and 641 women, US university students. */
const NORMS = {
  men:   { PA: 24.3, VA: 15.2, ANG: 17.0, HOS: 21.3, total: 77.8 },
  women: { PA: 17.9, VA: 13.5, ANG: 16.7, HOS: 20.2, total: 68.2 }
};

const LEVEL_TEXT = {
  PA: {
    L: "You rarely turn to physical force. In conflict you tend to step back rather than escalate.",
    M: "You can hold your ground physically if pushed, but force is not your default response.",
    H: "Physical confrontation is a real option for you when provoked. This is the area to work on first."
  },
  VA: {
    L: "You keep disagreements cool and choose your words with care.",
    M: "You speak up when needed and can be direct without making it a fight.",
    H: "You argue forcefully. Others may experience your style as sharp or combative."
  },
  ANG: {
    L: "You stay even-tempered and recover quickly from irritation.",
    M: "You feel anger like most people and usually manage it.",
    H: "Anger comes fast and strongly. You may feel you have a short fuse or find it hard to cool down."
  },
  HOS: {
    L: "You generally trust people and don't read bad intent into neutral situations.",
    M: "You are cautious in some situations, without being mistrustful all the time.",
    H: "You may often expect the worst from people. Resentment or suspicion can colour your relationships."
  }
};

const OVERALL = {
  L: { title: "Calm and steady", text: "Your overall aggression is low. You handle friction without much force, heat or suspicion. Keep your current habits, and use the tools on stressful days." },
  M: { title: "Assertive, with some heat", text: "Your overall aggression is moderate. A few targeted habits, practised for four weeks, can make conflicts shorter and calmer." },
  H: { title: "High: make this a priority", text: "Your overall aggression is high across more than one area. This usually affects relationships, work and wellbeing. Start your plan today, and strongly consider speaking with a psychologist or counsellor." }
};

/* ---------------------------------------------------------
   Problem → solution for every item.
   Shown when the person scores 4 or 5 on an item (after reverse scoring).
   risk: true marks items where professional help is recommended.
   --------------------------------------------------------- */
const ITEM_SOLUTIONS = [
  { problem: "Others see you as a hothead", meaning: "People close to you notice your anger, even if it feels justified to you.", solution: "Ask one trusted friend which situations set you off most. Their view shows you blind spots you can plan for.", today: "Ask one person: “When do I get most heated?”" },
  { problem: "Violence feels like a valid way to defend yourself", meaning: "You see force as acceptable when your rights feel threatened, which can escalate small conflicts.", solution: "Separate real danger from feeling disrespected. For disrespect, use words, a formal complaint or walking away. These protect your rights without legal or personal cost.", today: "List three non-violent ways to stand up for yourself.", risk: true },
  { problem: "You distrust kindness", meaning: "When people are especially nice, you look for a hidden motive. This can push away genuine people.", solution: "Accept small kindnesses at face value as an experiment. Track how often a hidden motive actually appears. Usually it doesn't.", today: "Accept one compliment with just “Thank you.”" },
  { problem: "You voice disagreement openly", meaning: "Being open is healthy. It becomes a problem only when the delivery is harsh or constant.", solution: "Keep your honesty, and add one line of respect first: “I see why you think that, and I see it differently because…”.", today: "Open your next disagreement with what you agree on." },
  { problem: "Anger has led you to break things", meaning: "Anger has gone beyond words into damage. This is a sign the anger needs a release valve before it peaks.", solution: "Use a time-out at 4 out of 10 on the anger thermometer, before you reach the point of breaking things. Leave the room and release the energy safely with a fast walk or physical exercise.", today: "Decide where you will go when you need a time-out.", risk: true },
  { problem: "You get pulled into arguments", meaning: "Disagreement feels like something you must win, so you can't let it go.", solution: "Practise saying “Let's agree to disagree.” Not every disagreement needs a winner. Pick only the battles that will matter in a week.", today: "Let one small disagreement go without arguing it." },
  { problem: "Bitterness lingers", meaning: "Old hurts keep coming back and colour how you feel today.", solution: "Write out the grievance fully in a letter you will not send, then decide one thing you can still change. Let the rest be finished.", today: "Write a 10-minute letter you won't send." },
  { problem: "You sometimes can't control the urge to hit", meaning: "This is the most serious warning sign in the test. It means anger can override your self-control.", solution: "Make a safety plan: know your red-zone body signals, use an exit line, leave straight away and don't come back until you're calm. Please speak with a psychologist. Anger-management therapy works well for this.", today: "Write your exit line and save it on your phone.", risk: true },
  { problem: "You don't see yourself as even-tempered", meaning: "Your mood can swing quickly in response to what happens around you.", solution: "Build a daily calming routine: two minutes of box breathing morning and evening, regular sleep and less caffeine. A steadier body leads to a steadier temper.", today: "Do two minutes of box breathing in the Tools tab." },
  { problem: "You're wary of friendly strangers", meaning: "Some caution is sensible, but expecting bad motives by default can make you seem cold.", solution: "Keep caution for practical things like money and personal details, and stay open in conversation. Being careful and being friendly can go together.", today: "Have one short, open conversation with someone new." },
  { problem: "You have threatened people you know", meaning: "Threats damage trust and can quickly become actual harm. They often come from feeling powerless.", solution: "Replace threats with clear statements of what you need and the boundary you will keep: “If this continues, I will leave the conversation.” Talk to a professional about where the threats come from.", today: "Rewrite one past threat as a boundary statement.", risk: true },
  { problem: "You flare up quickly", meaning: "Your anger spikes fast, even if it fades fast. Damage can happen in that short spike.", solution: "Train a 6-second pause: breathe out slowly before your first word. The biggest surge of anger chemicals passes in seconds.", today: "Practise the 6-second pause in one tense moment." },
  { problem: "You may hit someone when provoked", meaning: "Under enough provocation, your restraint can break down.", solution: "Identify your top provocations in advance and plan your response to each one. Rehearse walking away. A planned response beats a reflex.", today: "Write your top three provocations and a planned response to each.", risk: true },
  { problem: "You tell annoying people what you think of them", meaning: "Irritation goes straight into words, which can hurt relationships at work and home.", solution: "Use the formula “When you ___, I feel ___, I'd like ___.” It says what's wrong without attacking the person.", today: "Turn one irritation into a “When you… I feel…” sentence." },
  { problem: "Jealousy eats at you", meaning: "Comparing yourself with others leaves you feeling short-changed.", solution: "Turn jealousy into information: what does it show you want? Set one small goal towards that, and reduce your time on social media.", today: "Name what your jealousy is pointing to." },
  { problem: "You can think of reasons to justify hitting", meaning: "You see some situations as justifying physical force, which lowers the barrier to using it.", solution: "Challenge the justification: what would be the legal, family and work consequences? Make “never strike first” and “leave when unsafe” firm personal rules.", today: "Write down the real cost of one fight.", risk: true },
  { problem: "You feel life has dealt you a raw deal", meaning: "A sense of unfairness feeds resentment and hopelessness.", solution: "Balance the story. Each night, write three things that went well and who helped. Then focus on one thing you can control this week.", today: "Write three good things that happened today." },
  { problem: "Your temper is hard to control", meaning: "Anger often feels stronger than your ability to manage it.", solution: "Rate your anger from 0 to 10 during the day and act at 4: breathe, step away or name the feeling. Keep an anger log to learn your patterns.", today: "Log one anger moment in the Tools tab." },
  { problem: "Your irritation shows", meaning: "Others can see your frustration in your face, tone or actions, which can create tension.", solution: "Name the feeling instead of acting it out: “I'm frustrated with this, give me a minute.” Naming it lowers its intensity.", today: "Say “I'm frustrated” out loud instead of showing it." },
  { problem: "You feel laughed at behind your back", meaning: "You often suspect others are mocking you. This raises defensiveness and anger.", solution: "Test the thought. What is the evidence for it, and against it? What else could explain what you saw? Ask directly when it matters.", today: "Write one other explanation for a moment you felt mocked." },
  { problem: "You often disagree with people", meaning: "Frequent disagreement can make others see you as difficult, even when you're right.", solution: "Before you disagree, summarise the other person's point in one sentence. Listening first makes your view more persuasive.", today: "Summarise someone's view before you give yours." },
  { problem: "You hit back when hit", meaning: "Hitting back feels automatic, which can turn small incidents into serious fights.", solution: "Make safety your goal, not getting even. Block, step back, leave and report. Rehearse this response so it replaces the reflex.", today: "Picture yourself stepping back and leaving.", risk: true },
  { problem: "You feel like a powder keg", meaning: "Tension builds up inside without release, so small things can trigger a big reaction.", solution: "Release pressure every day: physical exercise, talking to someone and getting enough sleep. Use the breathing tool when you feel the build-up.", today: "Do 20 minutes of brisk exercise." },
  { problem: "Others seem to get all the breaks", meaning: "You feel others are luckier or favoured, which breeds resentment.", solution: "Track your own wins and opportunities for one week. Notice the luck you already have and the progress you've made.", today: "Write down one opportunity you had this week." },
  { problem: "Conflicts have come to blows", meaning: "Some conflicts have turned physical. This shows a pattern that needs active work.", solution: "Spot the early stages of these conflicts and leave before they peak. Avoid people and places linked to past fights. Professional support is strongly recommended.", today: "Name the situations where past fights started.", risk: true },
  { problem: "You believe friends talk about you", meaning: "Distrust of friends weakens your support network and feeds hostility.", solution: "Check it with one trusted friend, calmly and without accusing anyone. Invest in one or two relationships you can rely on.", today: "Reach out to one friend for a normal chat." },
  { problem: "Friends call you argumentative", meaning: "The people close to you experience your debating style as tiring.", solution: "Ask yourself before arguing: do I want to be right, or to be close? Ask questions more often than you make statements.", today: "Ask three questions before stating your view." },
  { problem: "You fly off the handle for no clear reason", meaning: "Anger erupts without an obvious trigger. Often it's stress, tiredness or hunger building up.", solution: "Use the HALT check: are you Hungry, Angry, Lonely or Tired? Fix the basic need first. Log outbursts to find hidden triggers.", today: "Do a HALT check at midday and in the evening." },
  { problem: "You fight more than most people", meaning: "Physical conflict happens more often than average in your life.", solution: "This pattern deserves professional support. A psychologist can teach anger-management and conflict skills. In the meantime, use time-outs and avoid places where fights happen.", today: "Look up one counselling option near you.", risk: true }
];

/* ---------------------------------------------------------
   Trait-level strategies for the action plan (Moderate / High).
   --------------------------------------------------------- */
const STRATEGIES = {
  PA: {
    M: ["Learn your early body signs: a clenched jaw, tight fists or heat in your face.", "Use a 10-second delay before you move or speak.", "Put the energy into sport three times a week."],
    H: ["Agree a time-out rule and an exit line in advance.", "Know your red-zone signs, and leave when two of them appear.", "Burn off adrenaline safely with a fast walk, stairs or push-ups.", "Protect your sleep and cut down on energy drinks.", "Get trained support: anger management or CBT."]
  },
  VA: {
    M: ["Ask one genuine question before you push back.", "Use “I” statements instead of “you always”.", "Criticise the issue, not the person."],
    H: ["Take three slow breaths before replying.", "Listen, repeat back what you heard, then respond.", "Wait a few hours before sending angry messages.", "Cut sarcasm and raised voices by half.", "Ask whether it will matter in a week."]
  },
  ANG: {
    M: ["Run a HALT check when you're irritable.", "Breathe in for 4 and out for 6 for one minute.", "Name the feeling to reduce it."],
    H: ["Rate your anger from 0 to 10 and act at 4.", "Keep an anger log for two weeks.", "Swap hot thoughts for cooler explanations.", "Practise box breathing twice a day.", "Speak with a psychologist about anger-management skills."]
  },
  HOS: {
    M: ["Ask before you assume.", "Write three other explanations for what someone did.", "Write down one kind thing someone did each day."],
    H: ["Test suspicious thoughts against the evidence.", "Give resentful thinking 15 minutes a day at a set time.", "Write a letter you won't send.", "Build one trusted connection, one small step at a time.", "Talk it through with a counsellor."]
  }
};

const THERMOMETER = [
  { max: 2, label: "Calm", color: "#22a06b", tip: "You're in control. This is a good time to practise breathing, so it's automatic later." },
  { max: 4, label: "Irritated", color: "#9bbf2a", tip: "Act now, while thinking is clear. Name the feeling and do a HALT check." },
  { max: 6, label: "Angry", color: "#f0a531", tip: "Slow down. Take three slow breaths before you speak. Lower your voice and sit down if you can." },
  { max: 8, label: "Heated", color: "#ef6a3c", tip: "Take a time-out now. Use your exit line, leave for 20 minutes, and walk it off." },
  { max: 10, label: "Red zone", color: "#d92d3a", tip: "Leave the situation immediately and get to a safe place. If anyone is in danger, call emergency services." }
];

const SUPPORT_CONTACTS = [
  { label: "National Center for Mental Health Promotion (psychological consultation line)", value: "920033360" },
  { label: "Ministry of Health call centre", value: "937" },
  { label: "Ambulance (Saudi Red Crescent)", value: "997" },
  { label: "Police", value: "999 or 911" }
];
