// WHSF Learn, course 1: Digital Safety. Content only; learn.js draws it.
// The answer order of both tests is also in the database (learn_key), which decides certificates.
// If you change a test question or its options here, update learn_key in the same change.
window.WHSF_COURSES = window.WHSF_COURSES || [];
window.WHSF_COURSES.push({
  id: 'digital-safety',
  title: 'Digital Safety',
  lead: 'Protect your accounts, your money and the people you care about.',
  time: 'About 90 minutes, in short parts',
  learn: ['Lock your accounts so a stolen password is not enough', 'Spot scam messages, fake jobs and copied voices', 'Choose what to share and what to keep private', 'Set up your phone so it is safe if it is lost', 'Know what to do about threats, blackmail and bullying', 'Help one other person become safer'],

  tests: {
    A: [
      { q: 'Bola uses one strong password for email, Facebook and banking. What is the main risk?', a: ['If one site leaks it, someone can try it on the others', 'The password will get weaker each time Bola types it in', 'The apps will run more slowly on the phone'], ok: 0, why: 'Criminals try leaked passwords on other sites. A different password for each account stops that.', lesson: 1 },
      { q: 'Which password is hardest to guess?', a: ['Chidi2009!', 'river-candle-goat-marble', 'P@ssw0rd123'], ok: 1, why: 'Several unrelated words make a long password. Names, years and common swaps like @ for a are guessed early.', lesson: 1 },
      { q: 'Someone phones, says they are from your bank and asks for the code just sent to your phone. What do you do?', a: ['Read it out, because they already know your name and bank', 'Read out only the first half of the code', 'End the call and ring the number on your bank card'], ok: 2, why: 'The code is the key to your account. Bank staff do not need it.', lesson: 1 },
      { q: 'A text says your parcel is held and gives a link to pay a small fee. What is the best first step?', a: ['Open the link, but only to see if the page looks real enough', 'Open the delivery company’s own app or website yourself', 'Reply to the text and ask if it is genuine'], ok: 1, why: 'Going there yourself avoids the link completely. A fake page can look perfect.', lesson: 2 },
      { q: 'A job offer arrives with no interview. You must pay for “training materials” first. What is it most likely to be?', a: ['A scam', 'A normal job with a training cost', 'A job for people with no experience'], ok: 0, why: 'Real employers pay you. Paying to get a job is a classic scam.', lesson: 2 },
      { q: 'Your cousin’s WhatsApp asks you for money urgently, but it does not sound like your cousin. What is safest?', a: ['Send a small amount first', 'Ask a question in the same chat that your cousin can answer', 'Call your cousin on a number you already have'], ok: 2, why: 'Whoever controls the account can answer in the chat. A call to a number you know reaches the real person.', lesson: 2 },
      { q: 'Which detail is safest to show on a public profile?', a: ['Your home address', 'Your favourite sport', 'Your school and the time you walk home'], ok: 1, why: 'An address or a daily routine tells a stranger where to find you.', lesson: 3 },
      { q: 'A torch app asks to read your contacts and messages. What should you do?', a: ['Say no, and find another app if it will not work', 'Say yes, because every app needs this', 'Say yes now and change it next month'], ok: 0, why: 'A torch needs only the light. Extra permissions can be used to collect your information.', lesson: 4 },
      { q: 'Someone has a private photo of you and wants money to keep it secret. What should you do?', a: ['Pay once so that it ends', 'Delete every message and tell nobody', 'Stop replying, keep the messages and tell someone you trust'], ok: 2, why: 'People who are paid often ask again. The messages are proof, and you do not have to face it alone.', lesson: 5 },
      { q: 'A classmate is being insulted in a group chat. What helps most?', a: ['Join in a little, so that the others do not start to insult you as well', 'Message them kindly, save proof and tell a trusted adult or moderator', 'Insult the bullies until they stop'], ok: 1, why: 'Kindness, proof and help work better than a bigger fight.', lesson: 6 }
    ],
    B: [
      { q: 'A shopping site you used has leaked its passwords. You use that password for your email too. What comes first?', a: ['Wait for a few days and see if anything strange happens', 'Change the email password to a new, different one', 'Close the shopping site’s page'], ok: 1, why: 'Your email can reset your other accounts, so protect it first.', lesson: 1 },
      { q: 'What is a good way to keep many different passwords?', a: ['Use a password manager', 'Put your birthday in all of them', 'Add a 1 to the same password each time'], ok: 0, why: 'A password manager remembers them for you, so each one can be long and different.', lesson: 1 },
      { q: 'You receive a login code that you did not ask for. What does it probably mean?', a: ['Your phone needs an update', 'Your phone number was chosen to win a special prize', 'Someone is trying to get into your account'], ok: 2, why: 'They may already have your password. Do not share the code, and change the password.', lesson: 1 },
      { q: 'An email says your bank account will close in one hour unless you log in through its link. What is the warning sign?', a: ['It arrived in the morning', 'It has the logo of the bank at the top', 'It rushes you towards a link'], ok: 2, why: 'Rushing stops you thinking. Logos are easy to copy, so they prove nothing.', lesson: 2 },
      { q: 'A page promises a $1,000 grant if you first pay a $20 “processing fee”. What should you do?', a: ['Pay, because $1,000 is much more than $20', 'Do not pay, and look up the organisation yourself', 'Ask the page to lower the fee'], ok: 1, why: 'Asking for a fee to release free money is a scam pattern.', lesson: 2 },
      { q: 'A voice note sounds just like your mother asking for money. Could it be fake?', a: ['Yes. AI can copy voices, so call her back to check', 'No. Only a person who knows her well could copy her voice', 'Only if the sound is bad'], ok: 0, why: 'A short recording can be enough to copy a voice. Call a number you already have.', lesson: 2 },
      { q: 'What should you do before you post a photo of a friend?', a: ['Choose a filter that makes everyone look good', 'Tag the exact place', 'Ask your friend if it is OK'], ok: 2, why: 'It is their picture too. They may have a reason you do not know about.', lesson: 3 },
      { q: 'Why should you install phone updates soon after they arrive?', a: ['They fix weak points that attackers use', 'They make the phone worth more money', 'They give you more mobile data and a longer battery life'], ok: 0, why: 'Once a weak point is known, attackers look for phones that have not been fixed.', lesson: 4 },
      { q: 'A new online friend asks a 14-year-old for a private photo and says to keep it secret. What is right?', a: ['Send a photo without the face', 'Say no, block them and tell a trusted adult', 'Ask for their photo first'], ok: 1, why: 'Asking a child for private photos is abuse, and secrecy is a danger sign. It is never the child’s fault.', lesson: 5 },
      { q: 'A friend says someone is threatening them online. What is the best reply?', a: ['“Ignore it, it is only the internet.”', '“What did you do to cause it?”', '“I believe you. Let’s save the proof and get help.”'], ok: 2, why: 'Being believed helps people keep talking. Proof and support come next.', lesson: 6 }
    ]
  },

  lessons: [
    { n: 1, title: 'Lock your accounts', lead: 'A good lock has two parts: a password nobody can guess, and a second step.',
      parts: [
        { h: 'Start with your email', p: ['Your email account is the master key. Anyone inside it can press “forgot password” and take your other accounts.', 'So give your email the strongest lock of all. Do your bank, mobile money and social media next.'] },
        { h: 'Use long and different passwords', list: ['Make it long: four or more unrelated words, at least 16 characters in total.', 'Use a different one for each important account.', 'Leave out names, birthdays, teams and phone numbers.', 'Let a password manager remember them. Your phone or browser may already have one.'], example: 'lantern-cassava-bicycle-thunder', note: 'This only shows the idea. Make up your own, because published examples are not safe to use.' },
        { h: 'Add the second step', p: ['Two-step verification asks for something extra when you log in, such as a code or a tap on your phone. A stolen password is then not enough.'], list: ['Email and social media: open Settings, then look for Security or Two-step verification.', 'WhatsApp: open Settings, Account, Two-step verification, then choose a PIN.'] },
        { h: 'Never share a code', p: ['A one-time code is for you only. Do not read it out, send it or type it for someone else, even if they say they are from your bank, WhatsApp or WHSF.', 'A code you did not ask for means someone may be trying to get in. Change that password.'] }
      ],
      sort: { title: 'Strong or weak?', yes: 'Strong', no: 'Weak', items: [
        ['lagos2015', 0, 'A place and a year are guessed quickly.'],
        ['tunnel-mango-violet-brick', 1, 'Long, with four unrelated words.'],
        ['One long password used on every website', 0, 'One leak opens everything.'],
        ['Qwerty12345!', 0, 'Keyboard patterns are among the first guesses.'],
        ['A long random password kept in a password manager', 1, 'Long, different for each site, and you do not have to remember it.']] },
      quiz: { q: 'Which account should you protect first?', a: ['A game you play sometimes', 'Your main email account', 'A news website'], ok: 1, why: 'Your email can reset the passwords of your other accounts.' },
      today: 'Turn on two-step verification for your email or WhatsApp.' },

    { n: 2, title: 'Spot scam messages', lead: 'Scams change every week. The tricks behind them stay the same.',
      parts: [
        { h: 'Look for four signs', list: ['Hurry: “You have one hour.”', 'Money or codes: a fee, a gift card, a PIN or a one-time code.', 'Too good: a prize, grant or job you never applied for.', 'Odd route: a strange address, a new number or “keep this secret”.'], p: ['One sign is enough to stop and check.'] },
        { h: 'Read the web address', p: ['Look at the address up to the first single slash. The real website is at the end of that part, not the beginning.'], example: 'worldhsfoundation.org.grant-pay.example/apply', note: 'The name WHSF is at the front, but this website belongs to “grant-pay.example”. The real WHSF site is worldhsfoundation.org.' },
        { h: 'Familiar faces and voices can be fake', p: ['A friend’s account can be stolen. AI can copy a voice or a face from a short clip.', 'If someone you know asks for money or a code, call them on a number you already have. Your family can also agree on a secret question.'] },
        { h: 'If you already clicked or paid', list: ['Call your bank or mobile money provider now. Use the number on your card or its official app.', 'Change the password on the real website, starting with your email.', 'Save the messages and payment details.', 'Report the account in the app, and report the crime to the police.', 'Tell someone. Scammers are skilled, and it is not stupid to be caught.'] }
      ],
      spot: { title: 'Find the warning signs', intro: 'This message is made up. Tap each part that is a warning sign. There are five.', items: [
        ['From: Bright Future Grants, awards.brightfuture@freemail.example', 1, 'A real organisation normally writes from its own web address, not a free mailbox.'],
        ['Congratulations! Your number was chosen for $5,000.', 1, 'A grant you never applied for is too good to be true.'],
        ['We support young people who want to study.', 0, 'This sentence is harmless by itself. Scams mix in ordinary words to seem real.'],
        ['Pay $15 today to release your money.', 1, 'A fee to receive free money is a classic scam.'],
        ['You have 30 minutes left.', 1, 'Hurry stops you checking.'],
        ['brightfuture.org.claim-now.example/start', 1, 'The real website here is claim-now.example.'],
        ['Have a good day.', 0, 'Being polite is not a warning sign. It is not proof either.']] },
      quiz: { q: 'Which address belongs to the real WHSF website?', a: ['worldhsfoundation.org-help.example', 'whsf-grants.example/worldhsfoundation.org', 'www.worldhsfoundation.org/forum'], ok: 2, why: 'Before the first single slash, it ends in worldhsfoundation.org.' },
      today: 'Show one family member the four signs: hurry, money or codes, too good, odd route.' },

    { n: 3, title: 'Share with care', lead: 'What you post can be copied, saved and passed on, even after you delete it.',
      parts: [
        { h: 'Small details add up', p: ['One photo may show a uniform, a street sign and the time. Together they tell a stranger where you are and when.'], list: ['Look at the background before you post.', 'Post about a trip after you are home.', 'Never post ID cards, bank cards, tickets or exam numbers.'] },
        { h: 'Check who can see you', list: ['Open the privacy settings in each app and choose who sees your posts, your number and when you are online.', 'Turn off location for photos and for apps that do not need it.', 'Search for your own name and see what a stranger would find.'] },
        { h: 'Ask before you post others', p: ['Get a clear yes before you share a photo or story about someone. For a child, ask a parent or guardian too.', 'If someone asks you to take a post down, do it.'] },
        { h: 'New online friends', p: ['You cannot be sure who is behind a profile. Keep your full name, school, address and private photos to yourself.', 'Be careful if a new friend wants secrets, private photos or a meeting. Anyone under 18 should tell a trusted adult before meeting someone from the internet.'] }
      ],
      sort: { title: 'OK to post, or keep private?', yes: 'OK to post', no: 'Keep private', items: [
        ['A poem you wrote', 1, 'It is your own work. Share it if you like.'],
        ['A photo of your new ID card', 0, 'It shows details that someone could use to pretend to be you.'],
        ['“Nobody is at our house until Friday”', 0, 'This tells thieves when to come. Share the trip afterwards.'],
        ['A friend’s phone number', 0, 'It is theirs to share, not yours.'],
        ['A group photo that everyone agreed to', 1, 'Everyone said yes. Check the background too.']] },
      quiz: { q: 'When is it safest to post holiday photos?', a: ['While you are there, with the location on', 'After you are home', 'The day before you travel'], ok: 1, why: 'Nobody learns that your home is empty or where you are right now.' },
      today: 'Open one app’s privacy settings and check who can see your posts.' },

    { n: 4, title: 'Make your phone safe', lead: 'Your phone holds your money, messages and photos. Set it up before something goes wrong.',
      parts: [
        { h: 'Five settings to check', list: ['Screen lock: use a PIN of six numbers or more, a fingerprint or your face.', 'Updates: turn on automatic updates for the phone and apps.', 'Find my device: turn it on, so you can lock or erase a lost phone.', 'Backup: save your photos and contacts.', 'SIM PIN: it stops a thief using your SIM in another phone. Ask your network for the current PIN before you change it.'] },
        { h: 'Choose apps carefully', list: ['Install from the official app store, not from a link in a message.', 'Check who made the app, and read the low reviews too.', 'Say no to permissions that do not fit. A calculator does not need your contacts.', 'Delete apps you no longer use.'] },
        { h: 'Shared computers and public Wi-Fi', list: ['On a shared or café computer, do not save your password. Log out when you finish.', 'For banking, use your own mobile data instead of unknown Wi-Fi.', 'Use your own charger and plug when you can.'] },
        { h: 'If your phone is lost or stolen', list: ['Lock it from another device: android.com/find or icloud.com/find.', 'Call your network to block the SIM.', 'Call your bank and mobile money provider.', 'Change your email password.', 'Report it to the police if it was stolen. Do not go alone to get it back.'] }
      ],
      sort: { title: 'Allow it?', yes: 'Allow', no: 'Say no', items: [
        ['A map app asks for your location while you use it', 1, 'It needs this to show the way. “While using the app” is enough.'],
        ['A calculator asks for your contacts', 0, 'It has no reason to see them.'],
        ['A video call app asks for your camera', 1, 'It cannot show your face without it.'],
        ['A game asks to read your text messages', 0, 'Your texts can include bank codes.'],
        ['A link asks you to install a “security app”', 0, 'Real security apps are in the official app store.']] },
      quiz: { q: 'Which step helps you even after your phone is gone?', a: ['Find my device, turned on before', 'A new phone case', 'A brighter screen'], ok: 0, why: 'You can lock or erase the phone from another device, but only if it was set up first.' },
      today: 'Turn on Find my device and automatic updates.' },

    { n: 5, title: 'When someone threatens or hurts you', lead: 'It is not your fault, and there is a way through it. This lesson talks about bullying and blackmail. You can take a break at any time.',
      parts: [
        { h: 'Five steps to remember', list: ['Stop: do not reply, pay or send anything more.', 'Save: keep the messages, names, links and dates.', 'Block: do this after you have saved the proof.', 'Report: use the report button in the app.', 'Tell: speak to someone you trust today.'] },
        { h: 'If someone threatens to share a private photo', p: ['Do not pay and do not send more. People who pay are often asked again.', 'Free services can help stop the photo spreading. They work from a digital fingerprint, so the photo itself never leaves your device.'], links: [['Take It Down', 'https://takeitdown.ncmec.org/', 'If you were under 18 in the photo'], ['StopNCII', 'https://stopncii.org/', 'If you were 18 or older in the photo']] },
        { h: 'If a child is in a private photo', p: ['Do not copy, forward or screenshot the photo, even to show proof. In many countries that is a crime.', 'Write down the account name and where you saw it. Then tell the police, the app or a child helpline.'] },
        { h: 'Where to get help', p: ['If someone is in danger now, call your local emergency number. In Nigeria it is 112. In the United States it is 911.'], links: [['Child Helpline International', 'https://childhelplineinternational.org/helplines/', 'Find a free helpline for children and young people in your country'], ['Nigeria Police National Cybercrime Centre', 'https://nccc.npf.gov.ng/', 'Report online crime in Nigeria'], ['FBI Internet Crime Complaint Center', 'https://www.ic3.gov/', 'Report online crime in the United States']] }
      ],
      sort: { title: 'Does it help?', yes: 'Do this', no: 'Avoid this', items: [
        ['Keep the threatening messages', 1, 'They are proof for the app, the school or the police.'],
        ['Pay so that it stops', 0, 'It often leads to another demand.'],
        ['Tell someone you trust', 1, 'You should not carry this alone.'],
        ['Send angry threats back', 0, 'It can make things worse, and it can be used against you.'],
        ['Report the account in the app', 1, 'The company can remove it and protect others.']] },
      quiz: { q: 'In which order should you do these?', a: ['Block first, then look for proof', 'Save the proof, then block', 'Reply, pay, then block'], ok: 1, why: 'Messages can disappear after you block someone, so save them first.' },
      today: 'Save one trusted person and one helpline number in your phone.' },

    { n: 6, title: 'Help someone else', lead: 'You know more now than many people around you. Pass it on kindly.',
      parts: [
        { h: 'Believe and listen first', p: ['People hide scams and bullying because they feel ashamed. Begin with “I’m glad you told me.”', 'Ask what they want to do. If a child is in danger, get adult help even if they ask you to keep it secret.'] },
        { h: 'Help without taking over', list: ['Let them hold their own phone and type their own password.', 'Look away when they type. Never ask to know it.', 'Explain one thing at a time.', 'Go slowly. Older relatives may need to try it twice.'] },
        { h: 'The ten-minute safety check', list: ['Screen lock on.', 'Two-step verification on for email or WhatsApp.', 'Updates on.', 'Find my device on.', 'Four scam signs explained.', 'A trusted person agreed for next time.'] }
      ],
      sort: { title: 'Helpful or not?', yes: 'Helpful', no: 'Not helpful', items: [
        ['“I’m glad you told me.”', 1, 'It makes it easier to keep talking.'],
        ['“How could you fall for that?”', 0, 'Blame makes people hide the next scam.'],
        ['Writing down their password so you can help later', 0, 'Only they should know it.'],
        ['Showing a fake message and finding the signs together', 1, 'Practice together works better than a warning.']] },
      quiz: { q: 'Your aunt wants you to set up her two-step verification. What is best?', a: ['Take the phone and do it quickly', 'Ask for her password by message', 'Sit with her while she does each step'], ok: 2, why: 'She keeps control, and she can do it again without you.' },
      today: 'Choose the person you will help in the project.' }
  ],

  project: {
    title: 'Project: a ten-minute safety check',
    lead: 'Do the check on your own phone. Then help one other person, with their permission.',
    mine: ['Screen lock is on', 'Two-step verification is on for my email or WhatsApp', 'Automatic updates are on', 'Find my device is on', 'I removed an app or a permission I did not need'],
    theirs: ['I asked permission and they kept hold of their own phone', 'We went through the check together', 'I explained the four scam signs'],
    need: 'Tick at least three for yourself and all three for the other person.'
  },

  sources: [['CISA: Secure Our World', 'https://www.cisa.gov/secure-our-world'], ['UK National Cyber Security Centre: top tips', 'https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online'], ['NCMEC: Take It Down', 'https://takeitdown.ncmec.org/'], ['StopNCII', 'https://stopncii.org/']]
});
