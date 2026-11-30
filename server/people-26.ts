// The 26 people whose QR codes are already printed. Only facts from /data or the brief.
type Seed = Record<string, string | undefined> & { slug: string; name: string };

export const PEOPLE: Seed[] = [
  { slug: 'amit-padwal', name: 'Amit Padwal', chapter: 'BNI Rejoice' },
  { slug: 'suresh-tripathi', name: 'Suresh Tripathi', chapter: 'BNI Hira' },
  { slug: 'mrugang-dixit', name: 'Mrugang Dixit' },
  { slug: 'jhanvi', name: 'Jhanvi', chapter: 'BNI Fantastic' },
  { slug: 'mahip-agarwal', name: 'Mahip Agarwal', chapter: 'BNI Team Work' },
  { slug: 'rohit-deo', name: 'Rohit Deo', chapter: 'BNI Hira' },
  { slug: 'prashant-jadhav', name: 'Prashant Jadhav', chapter: 'BNI Sol' },
  { slug: 'deepakbani-singh', name: 'Deepakbani Singh', chapter: 'BNI Sol' },
  {
    // Source: data/image.png (visiting card)
    slug: 'rajesh-dossa', name: 'Rajesh Dossa', display_name: 'Rajesh Dossa, CA CFP RCC', chapter: 'BNI Celestial',
    business_name: 'Lifestrategies', category: 'Financial & Investment Services',
    phone: '+91 98201 22626',
    email: 'lifestrategiesindia@gmail.com', website: 'https://www.lifestrategies.in',
    address: 'Office No 18, Ground Floor, Panchratna Building, Mama Parmanand Marg, Opera House, Charni Road East, Mumbai - 400 004',
    x: 'https://x.com/rajeshdossa',
  },
  { slug: 'mohit-grover', name: 'Mohit Grover' },
  { slug: 'chetan-shah', name: 'Chetan Shah', chapter: 'BNI Hira' },
  { slug: 'aarish-khan', name: 'Aarish Khan', chapter: 'BNI Business Genesis' },
  { slug: 'hatim-nasikwala', name: 'Hatim Nasikwala', chapter: 'BNI Phoenix' },
  { slug: 'girish-salunke', name: 'Girish Salunke', chapter: 'BNI Phoenix' },
  {
    // Source: data/WhatsApp Unknown 2026-11-29 at 1.44.11 PM.zip (3 UG Interiors flyers)
    slug: 'utpal-gandhi', name: 'Utpal Gandhi', business_name: 'UG Interiors', category: 'Interior Designers',
    phone: '+91 98204 54090', email: 'gandhiutpalinteriors@gmail.com',
    about: 'UG Interiors is a commercial interior designing firm offering space designing as per clients requirements with suggestions of aesthetic values along with all the selections of materials & finishings as per the designs & regularly visiting the sites managing all the possible contracting agencies, contractors instructing & supervising as per the given designs & working drawings for furniture, flooring, electrical, ceiling, plumbing for toilets & kitchen & providing materials, colours, furnishings like curtains, cushions, bed sheets, bed covers & bed spreads used as per the mood boards, colour pallets or themes.\n\nProjects completed: clinics & polyclinics, private offices, hotels, restaurants, cinemas, showrooms, boutiques, sound studios, club houses.\n\nMumbai | Vapi | Navsari',
  },
  { slug: 'bijal-damania', name: 'Bijal Damania' },
  { slug: 'rupal-chowdhary', name: 'Rupal Chowdhary' },
  { slug: 'dharmesh-joshi', name: 'Dharmesh Joshi' },
  { slug: 'sachin-hire', name: 'Sachin Hire' },
  { slug: 'pallavi-ved', name: 'Pallavi Ved' },
  { slug: 'rigved-sawant', name: 'Rigved Sawant' },
  { slug: 'yogesh-hanvate', name: 'Yogesh Hanvate' },
  {
    // Source: data/Savourcraft-llp-Profile-Cafe-Mgmt-.pdf (the PDF spells the surname "Vadgaonkar")
    slug: 'saurabh-vadgokar', name: 'Saurabh Vadgaonkar', business_name: 'Savourcraft Hospitality Services LLP',
    category: 'Food & Nutrition Services Partner', phone: '+91 91580 02898', email: 'savourcraft2018@gmail.com',
    about: 'Savourcraft Hospitality Services LLP is a DPIIT recognized startup with over 15 years of hospitality and catering expertise. We specialize in Corporate Cafeteria Management, hospital food services, and large scale institutional catering, delivering safe, nutritious, and hygienic meals with a focus on quality and patient care.',
  },
  { slug: 'ajay-sharma', name: 'Ajay Sharma' },
  { slug: 'aditya-mishra', name: 'Aditya Mishra' },
  { slug: 'shivani-gogale', name: 'Shivani Gogale' },
];
