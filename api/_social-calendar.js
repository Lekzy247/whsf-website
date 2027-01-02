// Posts for 5 March to 30 April 2027 and the days they go out. api/social-post.js looks here first;
// on any day without an entry it uses the next post in api/_social-posts.js.
// Posts go out on Mondays, Wednesdays and Fridays only. An entry can also name a post from _social-posts.js.
const series = (name, n) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`);
const FOLLOW = 'Like and follow WHSF for more. Facebook: worldhsfoundation. Instagram: worldhsfamerica.';
const post = (key, images, alt, text, tags) => ({ key, images, alt, text: `${text}\n\n${FOLLOW}\n\n${tags}` });

export const SPRING = [
  post('one-trainer', ['one-trainer'], 'A WHSF trainer teaches a robotics lesson',
    'One trainer walks in with a whiteboard, a small robot and a clear idea.\n\nAn hour later, a room full of learners knows something new. That is how technology reaches a community: one person teaching, then those learners teaching others.\n\nWHSF trainers teach robotics, digital skills and media literacy.\n\nWho is the best teacher you ever had? Tell us in the comments.\n\nworldhsfoundation.org',
    '#Teachers #STEMEducation #DigitalSkills #Mentorship #WHSF'),
  post('womens-day', ['womens-day'], 'A young woman holds a robot controller beside an instructor',
    'Happy International Women’s Day.\n\nShe is not watching someone else use the technology. She is holding the controls.\n\nSince 2015, WHSF programmes have reached more than 7,500 girls. We want every one of them to know that technology is hers too: to use, to question and to build.\n\nName a woman who opened a door for you. Thank her in the comments.\n\nworldhsfoundation.org',
    '#InternationalWomensDay #IWD2027 #WomenInTech #GirlsInSTEM #WHSF'),
  post('deepfake', series('deepfake', 4), 'Is this video real? 3 things to check',
    'AI can now make a video of a person saying words they never said.\n\nBefore you believe it or share it:\n\n1. Look closely at the face and hands.\n2. Find who posted it first.\n3. Ask what it wants from you.\n\nSome fakes look perfect, so the source matters more than the picture.\n\nSave this post, and send it to someone who shares a lot of videos.\n\nPractise free: worldhsfoundation.org/mil-app.html',
    '#Deepfake #MediaLiteracy #FactCheck #OnlineSafety #WHSF'),
  post('box', ['box'], 'A WHSF trainer opens a box of materials for a robotics lesson',
    'Cardboard, glue and a small robot. That was enough to start this lesson.\n\nLearners do not need expensive rooms to begin. They need materials, a trainer and someone who believes in them.\n\nCompanies and friends of WHSF can help with kits, tools, laptops and internet access.\n\nDo you have devices or equipment to give? Write to info@worldhsfoundation.org\n\nworldhsfoundation.org',
    '#STEMEducation #Robotics #CSR #EducationForAll #WHSF'),
  post('cv', series('cv', 5), 'Fix your CV today: 4 small changes',
    'Applying and hearing nothing back? Try these 4 changes to your CV:\n\n1. Start with the job you want.\n2. Show what you did, with numbers.\n3. Use the words in the advert, if they are true for you.\n4. Ask someone to read it.\n\nSave this post for your next application.\n\nFind open jobs, and people who can read your CV: worldhsfoundation.org/forum',
    '#CVTips #JobSearch #CareerAdvice #JobsInAfrica #WHSF'),
  post('seat', ['seat'], 'We saved you a seat in the WHSF Forum',
    'There is a seat here for you.\n\nIn the WHSF Forum you can find jobs, scholarships, grants and people who want to work together. It is free, it is for adults 18 and over, and every member completes an ID check.\n\nWhat would you like to find there first? Tell us in the comments.\n\nTake your seat: worldhsfoundation.org/forum',
    '#Community #Opportunities #JobsInAfrica #Networking #WHSF'),
  post('code', ['code'], 'Your 6-digit login code is like your front door key',
    'If someone asks for the 6-digit code on your phone, stop.\n\nThat code lets a person into your WhatsApp, your bank or your email. Scammers say “I sent it to you by mistake” or “I am from support”. A real company will not ask you to read it to them.\n\nDo this today: open WhatsApp settings and turn on two-step verification.\n\nWHSF will never ask you for a code. Check any message in our name: worldhsfoundation.org/scam-alert\n\nSend this to your parents.',
    '#OnlineSafety #CyberSecurity #ScamAlert #WhatsApp #WHSF'),
  post('grant-tips', series('grant', 5), '4 questions to ask before you apply for a grant',
    'A grant application can take weeks. Ask these 4 questions first:\n\n1. Can we really apply?\n2. What does the funder want?\n3. Does the budget match the plan?\n4. Is the deadline in our time zone?\n\nSave this post, and send it to the person who writes your proposals.\n\nSearch open grants free: worldhsfoundation.org/grants.html',
    '#Grants #GrantWriting #NonProfit #Funding #WHSF'),
  post('fact-check-day', ['fact-check-day'], 'Today, check one thing before you share. International Fact-Checking Day',
    'Today is International Fact-Checking Day.\n\nHere is a small challenge: before you share anything today, check one thing. Who posted it first? What is the proof? Does another trusted source say the same?\n\nOur free web app takes you through it step by step. It asks for no account.\n\nTry it: worldhsfoundation.org/mil-app.html\n\nWhat is the biggest false story you ever believed? Tell us. We have all been there.',
    '#FactCheckingDay #FactCheck #MediaLiteracy #FakeNews #WHSF'),
  post('ai-tips', series('ai', 4), 'AI can be wrong and sound sure: 3 good habits',
    'AI tools can help you learn, write and plan. They can also give you a wrong answer in a very confident voice.\n\n1. Ask for the source, then open it.\n2. Keep private things private.\n3. You decide, not the machine.\n\nDo you use AI for school or work? Tell us how it helps, and where it let you down.\n\nLearn more with the MIL Lab: worldhsfoundation.org/mil-lab.html',
    '#AILiteracy #ResponsibleAI #ArtificialIntelligence #StudyTips #WHSF'),
  post('health-rumour', ['health-rumour'], 'A rumour is not a medicine. World Health Day',
    'Today is World Health Day.\n\nA false health message can spread faster than the illness. It can make someone stop their treatment or drink something dangerous.\n\nIf a message says it cures everything, do not share it. Ask a nurse, a doctor or a pharmacist first.\n\nWhat health rumour have you heard in your community? Tell us, so others know it is false.\n\nCheck a message: worldhsfoundation.org/mil-app.html',
    '#WorldHealthDay #HealthEducation #FactCheck #MediaLiteracy #WHSF'),
  post('documents', ['documents'], 'Pack for your scholarship: 6 documents to get ready',
    'Many scholarships open and close within a few weeks. Get these ready now:\n\n1. A valid passport or ID\n2. Your school certificates and transcripts\n3. An up-to-date CV\n4. Two people who agree to recommend you\n5. A draft personal statement\n6. Proof of English, if the school asks for it\n\nAlways read the official page, because each scholarship is different. Save this list.\n\nSee open scholarships: worldhsfoundation.org/forum',
    '#Scholarships #StudyAbroad #Students #Education #WHSF'),
  post('school', ['school'], 'Bring WHSF to your school: a trainer points to a whiteboard in a robotics lesson',
    'Would your school or community group like a robotics, digital skills or media literacy programme?\n\nHere is how it works:\n\n1. You tell us where you are, how many learners you have and what they need.\n2. We plan it with you.\n3. We agree the dates, the costs and how to keep learners safe.\n4. We teach, and then we look at what changed.\n\nWrite to info@worldhsfoundation.org\n\nSend this to a head teacher you know.',
    '#Schools #STEMEducation #Teachers #DigitalSkills #WHSF'),
  post('girls-ict-day', ['girls-ict-day'], 'A learner and an instructor use a tool together. International Girls in ICT Day is on 22 April',
    'Tomorrow is International Girls in ICT Day.\n\nThink of one girl you know. Tomorrow, show her something new: how a website is made, how a robot moves, or how to spot a false story. Ten minutes is enough to start.\n\nSchools and companies: open your doors for an hour and let girls see technology at work.\n\nWhat will you show her? Tell us in the comments.\n\nSee our work: worldhsfoundation.org',
    '#GirlsInICT #GirlsInICTDay #GirlsInSTEM #WomenInTech #WHSF'),
  post('build', ['build'], 'An app, a robot, a business, a safe home, a school. What would you build?',
    'If you had the tools, the training and one good friend to help, what would you build?\n\nA small idea is welcome. So is a big one.\n\nTell us in the comments. Someone reading may be able to help you.\n\nFind people to build it with: worldhsfoundation.org/forum',
    '#TechForGood #Innovation #Entrepreneurship #Youth #WHSF')
];

export const CALENDAR = {
  '2027-03-05': 'one-trainer', '2027-03-08': 'womens-day', '2027-03-10': 'deepfake', '2027-03-12': 'jobs',
  '2027-03-15': 'box', '2027-03-17': 'cv', '2027-03-19': 'scam', '2027-03-22': 'seat', '2027-03-24': 'climate',
  '2027-03-26': 'code', '2027-03-29': 'partner', '2027-03-31': 'grant-tips', '2027-04-02': 'fact-check-day',
  '2027-04-05': 'ai-tips', '2027-04-07': 'health-rumour', '2027-04-09': 'volunteer', '2027-04-12': 'documents',
  '2027-04-14': 'mil-support', '2027-04-16': 'school', '2027-04-19': 'access', '2027-04-21': 'girls-ict-day',
  '2027-04-23': 'inclusion', '2027-04-26': 'build', '2027-04-28': 'mission', '2027-04-30': 'fake-jobs'
};
