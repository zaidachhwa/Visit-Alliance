// Everyone whose QR code is already printed. Their slugs must never change.
// Batch 1: the original 26. Batch 2: visitor-qr-codes-batch2.pdf (each code decoded and checked against its slug).
// Only facts from /data, data.txt or the brief. Nothing guessed. Empty fields stay hidden on the profile.
// asks / gives: one item per line.
type Seed = {
  slug: string; name: string; display_name?: string; group_name?: string; chapter?: string; business_name?: string; category?: string;
  phone?: string; whatsapp?: string; email?: string; website?: string; address?: string; about?: string;
  asks?: string; gives?: string;
  photo?: string; logo?: string; // file names in server/seed-assets/
  socials?: Partial<Record<'linkedin' | 'instagram' | 'facebook' | 'x' | 'youtube', string>>;
};

export const PEOPLE: Seed[] = [
  { slug: 'amit-padwal', name: 'Amit Padwal', chapter: 'BNI Rejoice' },
  {
    // data.txt lines 57-73 (signed "-- Suresh") + Bizznex Brochure v2.05 (1).pdf. Phone: Bizznex India office number.
    slug: 'suresh-tripathi', name: 'Suresh Tripathi', chapter: 'BNI Hira',
    business_name: 'Bizznex', category: 'Digital Marketing', website: 'https://biznex.app', phone: '+91 91525 01252',
    address: '2101-1, B Wing, Star Plaza, MG Road, Borivali, Mumbai - 400066',
    about: 'Bizznex is a marketing partner built on disciplined processes, people who stand by their words, and the determination to keep improving until the job is done.\n\nDigital marketing: brand strategy, social media marketing, performance marketing, search engine optimisation, website development, content creation and marketing automation.\n\nInternal Communication and Engagement (ICE): internal communication, learning & development, employee activities, sports and events, health & wellness camps and lifestyle benefits.',
    asks: 'Corporate HRs\nDoctors',
    gives: 'Tandem Communication\nPNB - West Division\nNPCI - Corporate Communication Team',
  },
  { slug: 'mrugang-dixit', name: 'Mrugang Dixit' },
  {
    // data.txt lines 181-191 (signed "Janhavi")
    slug: 'jhanvi', name: 'Janhavi', chapter: 'BNI Fantastic',
    asks: 'Developers\nReal estate agents\nHome loan agents',
    gives: 'L&T Realty design team\nHiral Vimadalal, legal team, Viacom 18\nStayscape - villa rentals',
  },
  { slug: 'mahip-agarwal', name: 'Mahip Agarwal', chapter: 'BNI Team Work' },
  { slug: 'rohit-deo', name: 'Rohit Deo', chapter: 'BNI Hira' },
  { slug: 'prashant-jadhav', name: 'Prashant Jadhav', chapter: 'BNI Sol' },
  { slug: 'deepakbani-singh', name: 'Deepakbani Singh', chapter: 'BNI Sol' },
  {
    // data/image.png (visiting card) + data.txt lines 1-48
    slug: 'rajesh-dossa', name: 'Rajesh Dossa', display_name: 'Rajesh Dossa, CA CFP RCC', chapter: 'BNI Celestial',
    business_name: 'Lifestrategies', category: 'Wealth & Investment Manager',
    phone: '+91 98201 22626',
    email: 'lifestrategiesindia@gmail.com', website: 'https://www.lifestrategies.in',
    address: 'Office No 18, Ground Floor, Panchratna Building, Mama Parmanand Marg, Opera House, Charni Road East, Mumbai - 400 004',
    about: 'We have a two-step approach. Our first meeting is a Chai Pe Charcha & Mann Kee Baat, where we try to understand your concerns, challenges, goals and cash flows.\n\nIn the second call we roll out a complete Financial Blueprint that gives you a fairly accurate idea of any gap in your child\'s world-class education, your retirement and your life cover.\n\nWhat we offer: a complimentary analysis of your existing investments (mutual funds, shares or unit-linked plans) and a complete blueprint that identifies any gaps in your planning.\n\nWe can meet on Zoom or in person. We can promise you one thing: it will be a defining moment in your life.',
    socials: { x: 'https://x.com/rajeshdossa', linkedin: 'https://www.linkedin.com/in/rajesh-dossa-lifestrategies' },
  },
  { slug: 'mohit-grover', name: 'Mohit Grover' },
  { slug: 'chetan-shah', name: 'Chetan Shah', chapter: 'BNI Hira' },
  {
    // data.txt lines 167-179. Bezzie Infotech Company Profile 2025.pdf is corrupt and unreadable.
    slug: 'aarish-khan', name: 'Aarish Khan', chapter: 'BNI Business Genesis',
    business_name: 'Bezzie Infotech', website: 'https://bezzieinfotech.com',
    asks: "CA's\nManufacturing businesses in the Mumbai region\nDistributors",
    gives: "CA's\nRedbrick Offices\nArgus Electronic Security Systems Pvt Ltd",
  },
  { slug: 'hatim-nasikwala', name: 'Hatim Nasikwala', chapter: 'BNI Phoenix' },
  { slug: 'girish-salunke', name: 'Girish Salunke', chapter: 'BNI Phoenix' },
  {
    // WhatsApp zip (3 UG Interiors flyers) + data.txt lines 77-103
    slug: 'utpal-gandhi', name: 'Utpal Gandhi', business_name: 'UG Interiors', category: 'Interior Designers',
    phone: '+91 98204 54090', whatsapp: '+91 98204 54090', email: 'gandhiutpalinteriors@gmail.com',
    about: '28 years of experience in luxury residential interiors, farm houses and high-end commercial interior projects such as offices, clinics, polyclinics, showrooms, boutiques, shops, hotels, restaurants and cinemas, pan India.\n\nUG Interiors offers space designing as per clients\' requirements with suggestions of aesthetic values, selection of materials & finishes, and regular site visits managing all contracting agencies and contractors. We supervise furniture, flooring, electrical, ceiling and plumbing for toilets & kitchens, and provide materials, colours and furnishings like curtains, cushions, bed sheets, bed covers & bed spreads as per the mood boards, colour palettes or themes.\n\nMumbai | Vapi | Navsari',
    asks: 'Doctors\nHospital OPD\nPrivate office owners\nReal estate firms\nMarketing team leaders of construction firms',
    socials: {
      facebook: 'https://www.facebook.com/share/19wLCpUXjJ/',
      instagram: 'https://www.instagram.com/uginterior',
      linkedin: 'https://www.linkedin.com/in/ug-interiors-b7627b62',
      youtube: 'https://youtube.com/@gandhiutpal',
    },
  },
  {
    // data.txt lines 127-142
    slug: 'bijal-damania', name: 'Bijal Damania', business_name: 'Miraayaa', category: 'Handcrafted Home Decor',
    website: 'https://miraayaa.com',
    about: 'We design, manufacture, customise and export/retail handcrafted home decor products. Our wall arts, spiritual decor, platters, torans, photo frames and festive decor can be gifted during housewarmings, weddings and the festival season.',
    asks: 'Exporters\nLifestyle/handicraft showroom owners\nResellers',
    gives: 'Suhas Kamat - Commercial Interior Designer\nWalmart Account Manager\nDr Pinakin Patel - Hair and Skin Expert/Cosmetologist',
  },
  { slug: 'rupal-chowdhary', name: 'Rupal Chowdhary' },
  {
    // data.txt lines 155-165 + HWP_PH_Profile.pdf. Phone and email: Heal-With-Prana contact details.
    slug: 'dharmesh-joshi', name: 'Dharmessh N. Joshi', business_name: 'Heal-With-Prana LLP',
    category: 'Pranic Healing Coach & Financial Consultant', phone: '+91 80800 44678',
    email: 'support@healwithprana.co.in', website: 'https://healwithprana.co.in',
    about: '9 years in Pranic Healing, PH coach and financial consultant, with 25+ years of corporate impact (J. P. Morgan Chase 20 years, Citibank 5 years) and 2,500+ lives touched.\n\nHeal-With-Prana offers a unique energy-based holistic wellness program: a no-touch, no-drug, complementary healing modality, backed by the Yoga Vidya Pranic Healing Foundation of South Mumbai.\n\nOfferings: Pranic Healing orientation & Twin Hearts Meditation, 2-day workshops, 1-day self-healing workshops, and online/offline healing services for all age groups.',
    asks: 'HR Head / Dean, SP Jain\nHR Head, HDFC Bank\nIIM and IIT Mumbai',
    gives: 'GCC for outsourcing business\nAIF and Merchant Bankers\nBuilder in Vapi',
  },
  { slug: 'sachin-hire', name: 'Sachin Hire' },
  { slug: 'pallavi-ved', name: 'Pallavi Ved' },
  { slug: 'rigved-sawant', name: 'Rigved Sawant' },
  { slug: 'yogesh-hanvate', name: 'Yogesh Hanvate' },
  {
    // data/Savourcraft-llp-Profile-Cafe-Mgmt-.pdf (the PDF spells the surname "Vadgaonkar")
    slug: 'saurabh-vadgokar', name: 'Saurabh Vadgaonkar', business_name: 'Savourcraft Hospitality Services LLP',
    category: 'Food & Nutrition Services Partner', phone: '+91 91580 02898', email: 'savourcraft2018@gmail.com',
    about: 'Savourcraft Hospitality Services LLP is a DPIIT recognized startup with over 15 years of hospitality and catering expertise. We specialize in Corporate Cafeteria Management, hospital food services, and large scale institutional catering, delivering safe, nutritious, and hygienic meals with a focus on quality and patient care.',
  },
  { slug: 'ajay-sharma', name: 'Ajay Sharma' },
  {
    // data.txt lines 108-111 (signed "aditya Mishra"). Website given only as "sky360creations", no domain ending, so left out.
    slug: 'aditya-mishra', name: 'Aditya Mishra',
    asks: 'Marketing agencies in the Dubai market\nReal estate developers in Dubai\nReal estate brokers in Dubai',
    gives: 'Elements Realty\nMetro Group\nKapil\'s Salon',
  },
  {
    // data.txt lines 50-54 (signed "Shivani"). No brochure or website.
    slug: 'shivani-gogale', name: 'Shivani Gogale', display_name: 'Adv. Shivani Gogale',
    asks: 'Astrologers\nMarriage counsellors\nPsychologists',
    gives: 'Advocates\nAstrologers\nDoctors',
  },

  // Batch 2: names and slugs only. Details are added from the admin.
  ...([
    ['awab-fakih', 'Awab Fakih'],
    ['mohsin-khan', 'Mohsin Khan'],
    ['sofyan-shaikh', 'Sofyan Shaikh'],
    ['prashant-patil', 'Prashant Patil'],
    ['kinjal-jadhav', 'Kinjal Jadhav'],
    ['varun-gupta', 'Varun Gupta'],
    ['venkataramana-condoor', 'Venkataramana Condoor'],
    ['naushad-shaikh', 'Naushad Shaikh'],
    ['zaid-shaikh', 'Zaid Shaikh'],
  ] as const).map(([slug, name]) => ({ slug, name, group_name: 'Additional visitors' })),

  {
    // BNI Mumbai West member page (encryptedMemberId=8s4FS1FjIwz4I2wnBJyfUQ==), read 2026-11-30.
    slug: 'nida-selia', name: 'Nida Selia', chapter: 'BNI Exponential',
    business_name: 'Travel Mania', category: 'Air Ticketing & Visa', phone: '+91 99202 01265',
    address: '2nd Samuel Street, Habib Building, 4th Floor, Room No. 46, Palagali, Dongri Charnull, Mumbai, Maharashtra 400009',
    about: 'Travel Mania specializes in domestic and international air ticketing and tourist visas. Our goal is to provide hassle-free travel solutions with personalized service and competitive pricing.\n\nTop product: air ticketing and visas.',
    photo: 'nida-selia-photo.jpg', logo: 'travel-mania-logo.jpg',
  },
];
