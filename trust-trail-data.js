// WHSF Trust Trail content, shared by the learner activity (trust-trail.js) and the printable kit (trust-trail-kit.js).
// Two matched test sets: in both, odd posts (1, 3, 5, 7, 9) are false or misleading and even posts are trustworthy.
// The database scores answers with the same key (trust_trail_score), so never reorder posts or change which are true.
// Names, links and people in the false posts are invented.
window.TRUST_TRAIL = {
  tests: {
    A: [
      { from: 'WhatsApp, forwarded many times', text: 'Government is giving ₦50,000 to every student this week. Register with your bank card number and PIN before midnight. Send this to 10 groups to qualify.', ok: false, why: 'No real grant asks for your card PIN or makes you forward a message. The deadline is there to rush you.' },
      { from: 'Health agency post', text: 'Wash your hands with soap and clean water for at least 20 seconds. It helps stop germs spreading.', ok: true, why: 'This is standard advice from public health agencies, including the US Centers for Disease Control and Prevention.' },
      { from: 'Video on TikTok', text: 'A famous footballer looks at the camera and says: “Send any amount of crypto to my page today and I will send back double.” His lips do not quite match the words.', ok: false, why: 'Nobody doubles money sent to them. Lips that do not match the voice are one sign of a manipulated video.' },
      { from: 'Bank safety notice', text: 'We will never ask for your PIN, password or one-time code. If someone calls asking for them, hang up and call the number printed on your card.', ok: true, why: 'It asks for nothing and sends you to a number you already have. This is the advice banks give.' },
      { from: 'Voice note in a family group', text: 'Drink salt water every morning and you cannot catch Ebola. Doctors are hiding this.', ok: false, why: 'Salt water does not prevent Ebola, and drinking a lot of it can seriously harm you. This rumour spread in West Africa in 2014.' },
      { from: 'Science page', text: 'An octopus has three hearts.', ok: true, why: 'Surprising but true. Two hearts pump blood to the gills and one pumps it around the body. Strange does not always mean false.' },
      { from: 'Facebook photo', text: '“Our city this morning! Roads under water!” In the comments, someone links to a 2012 news story that used the same photo.', ok: false, why: 'The photo is real but old. Using it for a new event is misleading.' },
      { from: 'World Health Organization news', text: 'In August 2020, the African region was certified free of wild poliovirus.', ok: true, why: 'This was announced on 25 August 2020 and can be checked on the World Health Organization website.' },
      { from: 'Chart on Instagram', text: 'Ice cream sales and drownings rise in the same months. Proof that ice cream causes drowning!', ok: false, why: 'Both rise in hot weather, when more people swim. Two things happening together does not prove that one causes the other.' },
      { from: 'Weather service safety post', text: 'Do not walk or drive through flood water. About 30 cm (12 inches) of fast-moving water can carry away a small car.', ok: true, why: 'This matches flood safety advice from the US National Weather Service.' }
    ],
    B: [
      { from: 'Email to a student', text: 'Congratulations! You have won a full scholarship you did not apply for. Pay a $40 processing fee with a gift card today or lose your place.', ok: false, why: 'You cannot win a scholarship you never applied for, and real schools do not take fees in gift cards.' },
      { from: 'Health agency post', text: 'Antibiotics do not work against viruses such as colds and flu.', ok: true, why: 'Antibiotics treat infections caused by bacteria. Health agencies worldwide give this advice.' },
      { from: 'Voice note from a new number', text: 'It sounds exactly like your cousin: “I lost my phone. Send money to this new number now. Please don’t tell anyone.”', ok: false, why: 'Voices can be copied with AI. Hurry, secrecy and a new number are warning signs. Call the person on the number you already have.' },
      { from: 'Cyber safety notice', text: 'Turn on two-step verification for your email. Even if someone learns your password, it is harder for them to get in.', ok: true, why: 'It asks for nothing and has no link to click. Cyber security agencies recommend this step.' },
      { from: 'Forwarded post', text: '5G phone masts spread COVID-19. Share before they delete this!', ok: false, why: 'Viruses cannot travel on radio waves. COVID-19 also spread in places with no 5G.' },
      { from: 'Science page', text: 'A day on Venus is longer than a year on Venus.', ok: true, why: 'Surprising but true. Venus takes about 243 Earth days to spin once and about 225 to go around the Sun.' },
      { from: 'Screenshot of a headline', text: '“PRINCIPAL: STUDENTS SHOULD NOT READ.” The full speech says: “Students should not read only for exams. Read for life.”', ok: false, why: 'The words were cut to change their meaning. Always look for the full quote.' },
      { from: 'World Health Organization history page', text: 'Smallpox was declared eradicated in 1980.', ok: true, why: 'The World Health Assembly declared it in May 1980, and it is easy to confirm.' },
      { from: 'Advert for an online course', text: '“100% of our students passed!” Small print: two students took the exam.', ok: false, why: 'The number may be correct, but two people is far too few to prove anything. It is misleading.' },
      { from: 'Road safety post', text: 'Never leave a child alone in a parked car, even with a window slightly open. The heat inside rises quickly.', ok: true, why: 'This is standard advice from road safety agencies.' }
    ]
  },
  spot: [
    { title: 'A text message about a parcel', parts: [
      { text: 'Your parcel has arrived at our centre.', sign: false },
      { text: 'Confirm within 2 hours or it will be returned.', sign: true, why: 'Urgency: it wants you to act before you think.' },
      { text: 'Open post-track-help.example', sign: true, why: 'Odd link: it is not the delivery company’s own website.' },
      { text: 'Pay $1.95 with your card to release it.', sign: true, why: 'A small payment is a common way to steal card details.' },
      { text: 'Reference number: 48213', sign: false } ] },
    { title: 'A job offer on WhatsApp', parts: [
      { text: 'You have been shortlisted for a job in Port Harcourt.', sign: false },
      { text: 'No interview is needed.', sign: true, why: 'Too good to be true: real employers want to meet you.' },
      { text: 'Send ₦15,000 for your training form.', sign: true, why: 'A real employer does not charge you to get a job.' },
      { text: 'Pay into Mr Ade’s personal account.', sign: true, why: 'A company would not use a personal account.' },
      { text: 'The job starts on Monday.', sign: false } ] },
    { title: 'A video of a famous actor', parts: [
      { text: 'The actor talks about a new health drink.', sign: false },
      { text: 'His mouth does not match the words.', sign: true, why: 'This can be a sign of a deepfake. Some deepfakes look perfect, so check the source too.' },
      { text: 'The account was created last week.', sign: true, why: 'A brand-new account has no record you can trust.' },
      { text: '“Share before they delete this!”', sign: true, why: 'Pressure to share is meant to stop you checking.' },
      { text: 'The video is 30 seconds long.', sign: false } ] }
  ],
  verify: [
    { q: 'A photo says “Huge protest in your city today”. What is the best first check?', a: ['Count the likes', 'Do a reverse image search', 'Ask the person who sent it if it is real'], ok: 1, why: 'A reverse image search can show whether the photo is old or from another place. Use Google Lens, or search on TinEye.' },
    { q: 'A post says the Ministry of Education has changed the exam date. What do you do?', a: ['Open the ministry’s official website yourself', 'Click the link in the post', 'Share it so friends are not late'], ok: 0, why: 'Go to the official source yourself. A link in the post could lead to a fake site.' },
    { q: 'You land on a news site you have never heard of. What tells you most about it?', a: ['Its design looks professional', 'Its own “About us” page', 'What other trusted sources say about it'], ok: 2, why: 'Leave the page and read what others say about it. Anyone can write a good “About us”.' },
    { q: 'An AI chatbot tells you how much medicine to give a child. What do you do?', a: ['Trust it if it sounds sure', 'Ask a pharmacist or health worker', 'Ask the chatbot if it is certain'], ok: 1, why: 'AI can be wrong and still sound confident. Health decisions need a qualified person.' }
  ],
  create: {
    rumour: '“School is closed tomorrow because of a gas leak!!! See photo!”',
    facts: ['The school’s official page says it is open tomorrow.', 'The photo is from another town, in 2019.', 'The fire service has no report of a gas leak.'],
    opening: { q: 'How should a good correction start?', a: ['“LIES! Whoever posted this is a fool.”', '“School is open tomorrow. The school confirmed it on its official page.”', '“Everyone says school is closed because of a gas leak!”'], ok: 1, why: 'Start with the true fact. Repeating the rumour first helps people remember the rumour, and insults stop them listening.' }
  },
  amplify: {
    question: { q: 'Your aunt shares a false health tip in the family group. What works best?', a: ['Thank her for caring, then share what you found and where you checked', 'Post laughing emojis so everyone notices', 'Leave the group'], ok: 0, why: 'People change their minds more easily when they are not embarrassed.' },
    card: ['Pause. Strong feelings are a warning sign.', 'Check who posted it, and why.', 'Look for it somewhere else you trust.', 'Share only what you can back up.'],
    people: ['My family', 'My class', 'My youth group', 'My faith or community group', 'My followers online']
  }
};
