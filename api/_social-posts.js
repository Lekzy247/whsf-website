// The posts WHSF publishes on Facebook and Instagram, in order (api/social-post.js). After the last one it starts again.
// {jobs} becomes the number of jobs added to the Forum in the last 7 days. Images are in assets/social (1080x1350 JPEG).
// Keep dates and deadlines out of this list: every post is used again about four weeks later.
const series = (name, n) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`);

export const POSTS = [
  { key: 'welcome', images: ['welcome'], alt: 'Find jobs, funding and partners in one free community: the WHSF Forum',
    text: 'Looking for work, funding or people to work with?\n\nThe WHSF Forum is a free community for adults 18 and over. We check every member’s ID, so you know you are talking to real people.\n\nWhat are you looking for right now? Tell us in the comments.\n\nJoin free: worldhsfoundation.org/forum\n\n#WHSF #JobsInAfrica #Scholarships' },
  { key: 'scam', images: series('scam', 6), alt: 'Scam alert: how to spot a fake WHSF account',
    text: 'SCAM ALERT: fake WHSF accounts\n\nScammers have used our name, logo and photos on fake Facebook pages and WhatsApp groups.\n\nWHSF does not run money promotions. We do not ask for a fee. We do not ask for donations from a personal WhatsApp account.\n\nIf someone asks you for money in our name, do not pay. Check first: worldhsfoundation.org/scam-alert\n\nPlease share this to protect your family and friends.\n\n#ScamAlert #OnlineSafety #WHSF' },
  { key: 'jobs', images: ['jobs'], alt: 'Open jobs in one place: the WHSF Career Center',
    text: '{jobs} new jobs were added to the WHSF Career Center in the last 7 days. Some are remote, and some are open to people in African countries.\n\n1. Join free at worldhsfoundation.org/forum\n2. Complete the ID check\n3. Open Careers\n\nWhat kind of job are you looking for?\n\n#JobsInAfrica #RemoteJobs #Careers' },
  { key: 'fake-jobs', images: series('fake-jobs', 6), alt: '4 checks before you apply for a job online',
    text: 'Fake job offers can cost people money they cannot afford to lose. Do these 4 checks before you apply.\n\nSave this post, and send it to one person who is looking for work.\n\nNot sure about a job? Ask in the WHSF Forum: worldhsfoundation.org/forum\n\n#JobScams #JobSearch #MediaLiteracy' },
  { key: 'follow', images: ['follow'], alt: 'Follow WHSF for jobs, funding and safety tips',
    text: 'Follow WHSF for jobs, funding and tips to stay safe online. We post on Monday, Wednesday and Friday.\n\nFollow this page, turn on notifications, and tell one friend who needs this.\n\nWant to go further? Join our free community: worldhsfoundation.org/forum\n\n#WHSF #Opportunities #Community' },
  { key: 'question', images: ['question'], alt: 'What is one thing you need help with this month?',
    text: 'What is one thing you need help with this month?\n\nA CV? A scholarship form? Finding a partner for your project? Write it below.\n\nIf you can help someone in the comments, please do.\n\nKeep the conversation going: worldhsfoundation.org/forum\n\n#WHSF #Community #CareerAdvice' },
  { key: 'scholarships', images: ['scholarships'], alt: 'Open scholarships and funding in one place: the WHSF Forum',
    text: 'Looking for a scholarship or funding?\n\nMembers of the WHSF Forum can see open scholarships, grants and funded training in one place, with the deadline and a link for each one.\n\nAlways check the official website before you apply, and never pay someone to “guarantee” a scholarship.\n\nJoin free: worldhsfoundation.org/forum\n\n#Scholarships #StudyAbroad #Funding' },
  { key: 'share-check', images: ['share-check'], alt: '3 questions to ask before you share a post',
    text: 'Before you share a post, ask:\n\n1. Who posted it first?\n2. What is the proof?\n3. Do other trusted sources say the same?\n\nIf you cannot answer, do not share it yet.\n\nSave this post, and send it to your family group.\n\nPractise with our free web app: worldhsfoundation.org/mil-app.html\n\n#MediaLiteracy #FactCheck #WHSF' },
  { key: 'id-check', images: ['id-check'], alt: 'Why WHSF checks every member’s ID',
    text: 'Why does the WHSF Forum ask for ID?\n\nFake accounts and scams are common online. Checking ID helps us keep them out.\n\nA WHSF moderator compares your ID with a short video. Your ID photos and video are deleted once we decide. WHSF never charges you for the check.\n\nJoin free: worldhsfoundation.org/forum\n\n#OnlineSafety #WHSF' },
  { key: 'give-safely', images: ['give-safely'], alt: 'Want to support WHSF? Use only our website',
    text: 'Want to support WHSF? Thank you. Please give only through our website: worldhsfoundation.org/donate\n\nWe do not ask for donations from a personal WhatsApp account. If someone sends you an account number in our name, do not pay. Report it to us.\n\nCheck if it is really WHSF: worldhsfoundation.org/scam-alert\n\n#ScamAlert #GiveSafely #WHSF' },
  { key: 'mil-app', images: ['mil-app'], alt: 'Learn to check what you see online with the WHSF MIL Lab web app',
    text: 'Can you tell a real story from a false one?\n\nThe WHSF MIL Lab web app helps you practise. It is free, and there is nothing to install.\n\nTry it: worldhsfoundation.org/mil-app.html\n\nTeachers and group leaders can use it too. Tag one who should see this.\n\n#MediaLiteracy #FactCheck #Education' },
  { key: 'share-skill', images: ['share-skill'], alt: 'Do you know something others could learn?',
    text: 'You know something that someone else needs to learn.\n\nHelp a member with a CV, a form or a first project. Even one answer can help.\n\nWhat could you teach? Tell us in the comments, then join us: worldhsfoundation.org/forum\n\n#Mentorship #Volunteer #WHSF' }
];
