import { getTodayISO, addDaysISO } from '../utils/formatters';

function minsAgoISO(mins) {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

export function createSeedData() {
  const today = getTodayISO();
  const yesterday = addDaysISO(today, -1);
  const twoDaysAgo = addDaysISO(today, -2);
  const threeDaysAgo = addDaysISO(today, -3);
  const fourDaysAgo = addDaysISO(today, -4);
  const tomorrow = addDaysISO(today, 1);
  const inTwoDays = addDaysISO(today, 2);

  const defaultHours = {
    monday: { open: '09:00', close: '20:00', closed: false },
    tuesday: { open: '09:00', close: '20:00', closed: false },
    wednesday: { open: '09:00', close: '20:00', closed: false },
    thursday: { open: '09:00', close: '20:00', closed: false },
    friday: { open: '09:00', close: '20:00', closed: false },
    saturday: { open: '10:00', close: '18:00', closed: false },
    sunday: { open: '11:00', close: '16:00', closed: true },
  };

  const businesses = [
    {
      id: 'biz_shifa_care',
      name: 'Shifa Care Medical Centre',
      category: 'clinics',
      subcategory: 'Primary Care & Diagnostics',
      location: 'Clifton Block 4',
      city: 'Karachi',
      address: 'Plot 14-C, Khayaban-e-Jami, Clifton Block 4, Karachi',
      phone: '+92 300 2451890',
      email: 'desk@shifacare.pk',
      rating: 4.9,
      reviewCount: 196,
      featured: true,
      tokenPrefix: 'S',
      image: '/src/assets/images/business_medical_clinic_1797627550778.jpg',
      description:
        'Appointment-first medical centre in Clifton offering family physician consultations, pediatrics, and rapid laboratory diagnostics with live PKT queue updates.',
      openingHours: defaultHours,
      breaks: [{ id: 'brk_1', label: 'Midday & Prayer Break', start: '13:00', end: '14:00' }],
      holidays: [{ id: 'hol_1', label: 'Clinical Staff Briefing', date: addDaysISO(today, 14) }],
      queueRules: {
        avgServiceBufferMin: 3,
        autoSkipGraceMin: 10,
        allowPriorityHandling: true,
        delayNoticeMin: 0,
      },
      bookingRules: {
        minLeadTimeMin: 30,
        cancellationWindowHours: 2,
        maxAdvanceDays: 30,
        allowWalkIns: true,
        autoConfirm: true,
      },
      notificationPrefs: {
        inApp: true,
        smsDemoEnabled: true,
        whatsappDemoEnabled: true,
        smsFuture: true,
        whatsappFuture: true,
        pushFuture: false,
        turnApproachingCount: 2,
        confirmationTemplate:
          'Confirmed: Your {business} token is {token} ({source}). Track live in PKT without login: {link}',
        turnUpdateTemplate:
          'NexTurn Alert: Token {token}, your turn at {business} is approaching (~{wait}). Please proceed to reception.',
      },
    },
    {
      id: 'biz_crescent_dental',
      name: 'Crescent Dental Practice',
      category: 'clinics',
      subcategory: 'General & Cosmetic Dentistry',
      location: 'Gulberg III',
      city: 'Lahore',
      address: '42-B, Main MM Alam Road, Gulberg III, Lahore',
      phone: '+92 321 4829103',
      email: 'care@crescentdental.pk',
      rating: 4.8,
      reviewCount: 158,
      featured: true,
      tokenPrefix: 'D',
      image: '/src/assets/images/business_dental_studio_1797627549821.jpg',
      description:
        'Modern dental practice on MM Alam Road specializing in ultrasonic scaling, restorative dentistry, and gentle orthodontic consultations with transparent wait times.',
      openingHours: {
        ...defaultHours,
        saturday: { open: '10:00', close: '17:00', closed: false },
      },
      breaks: [{ id: 'brk_2', label: 'Sterilization & Prayer Break', start: '13:30', end: '14:15' }],
      holidays: [],
      queueRules: {
        avgServiceBufferMin: 5,
        autoSkipGraceMin: 8,
        allowPriorityHandling: true,
        delayNoticeMin: 0,
      },
      bookingRules: {
        minLeadTimeMin: 45,
        cancellationWindowHours: 4,
        maxAdvanceDays: 45,
        allowWalkIns: true,
        autoConfirm: true,
      },
      notificationPrefs: {
        inApp: true,
        smsDemoEnabled: true,
        whatsappDemoEnabled: true,
        smsFuture: true,
        whatsappFuture: true,
        pushFuture: false,
        turnApproachingCount: 1,
        confirmationTemplate: 'Confirmed: Your {business} token is {token} ({source}). Track live: {link}',
        turnUpdateTemplate: 'Token {token}, your dental chair at {business} is almost ready.',
      },
    },
    {
      id: 'biz_margalla_skin',
      name: 'Margalla Aesthetics & Skin Clinic',
      category: 'clinics',
      subcategory: 'Clinical Dermatology & Skincare',
      location: 'F-7 Markaz',
      city: 'Islamabad',
      address: 'Suite 302, Jinnah Super, F-7 Markaz, Islamabad',
      phone: '+92 333 5190842',
      email: 'hello@margallaskin.pk',
      rating: 4.9,
      reviewCount: 134,
      featured: true,
      tokenPrefix: 'M',
      image: '/src/assets/images/margalla_skin_clinic_1797680275260.jpg',
      description:
        'Specialist dermatology and clinical skincare studio in Jinnah Super offering acne management, laser assessments, and restorative facial therapy.',
      openingHours: defaultHours,
      breaks: [{ id: 'brk_3', label: 'Lunch Break', start: '13:00', end: '13:45' }],
      holidays: [],
      queueRules: {
        avgServiceBufferMin: 4,
        autoSkipGraceMin: 10,
        allowPriorityHandling: true,
        delayNoticeMin: 0,
      },
      bookingRules: {
        minLeadTimeMin: 45,
        cancellationWindowHours: 3,
        maxAdvanceDays: 30,
        allowWalkIns: true,
        autoConfirm: true,
      },
      notificationPrefs: {
        inApp: true,
        smsDemoEnabled: true,
        whatsappDemoEnabled: true,
        smsFuture: true,
        whatsappFuture: true,
        pushFuture: false,
        turnApproachingCount: 2,
        confirmationTemplate: 'Confirmed: Token {token} at {business}. Live tracker: {link}',
        turnUpdateTemplate: 'Token {token}, please check in at reception at {business}.',
      },
    },
    {
      id: 'biz_saffron_salon',
      name: 'Saffron Beauty Parlour & Studio',
      category: 'salons',
      subcategory: 'Hair, Bridal & Beauty Parlour',
      location: 'Bahria Town Phase 4',
      city: 'Rawalpindi',
      address: 'Plaza 18, Civic Centre, Bahria Town Phase 4, Rawalpindi',
      phone: '+92 345 5912044',
      email: 'bookings@saffronstudio.pk',
      rating: 4.9,
      reviewCount: 228,
      featured: true,
      tokenPrefix: 'B',
      image: '/src/assets/images/business_hair_salon_1797627551142.jpg',
      description:
        'Full-service hair salon and beauty parlour in Bahria Town offering precision styling, color gloss, facials, and bridal prep with calm chair pacing.',
      openingHours: {
        ...defaultHours,
        monday: { open: '10:00', close: '20:00', closed: true },
        saturday: { open: '10:00', close: '21:00', closed: false },
      },
      breaks: [{ id: 'brk_4', label: 'Team Break', start: '13:30', end: '14:00' }],
      holidays: [],
      queueRules: {
        avgServiceBufferMin: 5,
        autoSkipGraceMin: 10,
        allowPriorityHandling: false,
        delayNoticeMin: 10,
      },
      bookingRules: {
        minLeadTimeMin: 60,
        cancellationWindowHours: 6,
        maxAdvanceDays: 30,
        allowWalkIns: true,
        autoConfirm: false,
      },
      notificationPrefs: {
        inApp: true,
        smsDemoEnabled: true,
        whatsappDemoEnabled: true,
        smsFuture: true,
        whatsappFuture: true,
        pushFuture: false,
        turnApproachingCount: 2,
        confirmationTemplate: 'Your {business} token is {token}. Track live queue anytime: {link}',
        turnUpdateTemplate: 'Token {token} is up next at {business}. Please arrive shortly.',
      },
    },
    {
      id: 'biz_chenab_barber',
      name: "The Gentlemen's Cut Lounge",
      category: 'salons',
      subcategory: "Men's Grooming & Barber Salon",
      location: 'Bosan Road',
      city: 'Multan',
      address: 'Shop 7, Commercial Arcade, Bosan Road, Multan',
      phone: '+92 301 7634218',
      email: 'chairs@gentlemenscut.pk',
      rating: 4.8,
      reviewCount: 164,
      featured: false,
      tokenPrefix: 'G',
      image: '/src/assets/images/business_barber_lounge_1797627551019.jpg',
      description:
        'Contemporary men’s grooming lounge on Bosan Road offering tailored haircuts, beard sculpting, and hot-towel shaves with both online and walk-in tokens.',
      openingHours: {
        ...defaultHours,
        saturday: { open: '10:00', close: '21:00', closed: false },
      },
      breaks: [],
      holidays: [],
      queueRules: {
        avgServiceBufferMin: 2,
        autoSkipGraceMin: 5,
        allowPriorityHandling: true,
        delayNoticeMin: 0,
      },
      bookingRules: {
        minLeadTimeMin: 15,
        cancellationWindowHours: 1,
        maxAdvanceDays: 21,
        allowWalkIns: true,
        autoConfirm: true,
      },
      notificationPrefs: {
        inApp: true,
        smsDemoEnabled: true,
        whatsappDemoEnabled: true,
        smsFuture: true,
        whatsappFuture: true,
        pushFuture: false,
        turnApproachingCount: 2,
        confirmationTemplate: 'Welcome to {business}! Token {token} ({source}). Live queue: {link}',
        turnUpdateTemplate: 'Token {token}, your chair is almost ready at {business}.',
      },
    },
    {
      id: 'biz_indus_hospital',
      name: 'Indus Family Hospital OPD',
      category: 'clinics',
      subcategory: 'Outpatient Hospital & Pediatrics',
      location: 'D-Ground',
      city: 'Faisalabad',
      address: '128-A, Peoples Colony No. 1, D-Ground, Faisalabad',
      phone: '+92 312 6640921',
      email: 'opd@indusfamily.pk',
      rating: 4.7,
      reviewCount: 211,
      featured: false,
      tokenPrefix: 'H',
      image: '/src/assets/images/business_medical_clinic_1797627550778.jpg',
      description:
        'Multi-specialty hospital outpatient department serving families in Faisalabad with internal medicine, pediatrics, and organized digital token flow.',
      openingHours: {
        ...defaultHours,
        monday: { open: '08:30', close: '21:00', closed: false },
        tuesday: { open: '08:30', close: '21:00', closed: false },
        wednesday: { open: '08:30', close: '21:00', closed: false },
        thursday: { open: '08:30', close: '21:00', closed: false },
        friday: { open: '08:30', close: '21:00', closed: false },
        saturday: { open: '09:00', close: '19:00', closed: false },
      },
      breaks: [{ id: 'brk_6', label: 'Friday Prayer Break', start: '13:00', end: '14:15' }],
      holidays: [],
      queueRules: {
        avgServiceBufferMin: 4,
        autoSkipGraceMin: 10,
        allowPriorityHandling: true,
        delayNoticeMin: 0,
      },
      bookingRules: {
        minLeadTimeMin: 30,
        cancellationWindowHours: 2,
        maxAdvanceDays: 30,
        allowWalkIns: true,
        autoConfirm: true,
      },
      notificationPrefs: {
        inApp: true,
        smsDemoEnabled: true,
        whatsappDemoEnabled: true,
        smsFuture: true,
        whatsappFuture: true,
        pushFuture: false,
        turnApproachingCount: 2,
        confirmationTemplate: 'OPD Token {token} confirmed at {business}. Track live: {link}',
        turnUpdateTemplate: 'Token {token}, please proceed to the OPD waiting corridor at {business}.',
      },
    },
    {
      id: 'biz_khyber_dental',
      name: 'Khyber Smile Dental Care',
      category: 'clinics',
      subcategory: 'Orthodontics & Restorative Dental',
      location: 'University Road',
      city: 'Peshawar',
      address: 'Level 2, Deans Trade Arcade, University Road, Peshawar',
      phone: '+92 315 9023174',
      email: 'appointments@khybersmile.pk',
      rating: 4.8,
      reviewCount: 94,
      featured: false,
      tokenPrefix: 'K',
      image: '/src/assets/images/business_dental_studio_1797627549821.jpg',
      description:
        'Patient-focused dental clinic on University Road providing braces consultations, digital X-rays, and pain-free restorative care.',
      openingHours: defaultHours,
      breaks: [{ id: 'brk_7', label: 'Midday Break', start: '13:00', end: '14:00' }],
      holidays: [],
      queueRules: {
        avgServiceBufferMin: 5,
        autoSkipGraceMin: 10,
        allowPriorityHandling: true,
        delayNoticeMin: 0,
      },
      bookingRules: {
        minLeadTimeMin: 30,
        cancellationWindowHours: 3,
        maxAdvanceDays: 30,
        allowWalkIns: true,
        autoConfirm: true,
      },
      notificationPrefs: {
        inApp: true,
        smsDemoEnabled: true,
        whatsappDemoEnabled: false,
        smsFuture: true,
        whatsappFuture: true,
        pushFuture: false,
        turnApproachingCount: 1,
        confirmationTemplate: 'Your {business} dental token is {token}. Live queue: {link}',
        turnUpdateTemplate: 'Token {token}, Dr. Saadullah Khan will see you shortly.',
      },
    },
    {
      id: 'biz_bolan_beauty',
      name: 'Zari Glow Beauty Parlour',
      category: 'salons',
      subcategory: 'Skincare, Styling & Parlour',
      location: 'Jinnah Road',
      city: 'Quetta',
      address: '19-B, Opposite Serena Arcade, Jinnah Road, Quetta',
      phone: '+92 331 8204569',
      email: 'hello@zariglow.pk',
      rating: 4.8,
      reviewCount: 82,
      featured: false,
      tokenPrefix: 'Z',
      image: '/src/assets/images/business_hair_salon_1797627551142.jpg',
      description:
        'Boutique beauty parlour on Jinnah Road offering herbal facials, haircuts, blow-dry styling, and event makeup with structured queue tokens.',
      openingHours: {
        ...defaultHours,
        saturday: { open: '10:30', close: '20:00', closed: false },
      },
      breaks: [],
      holidays: [],
      queueRules: {
        avgServiceBufferMin: 4,
        autoSkipGraceMin: 10,
        allowPriorityHandling: false,
        delayNoticeMin: 0,
      },
      bookingRules: {
        minLeadTimeMin: 30,
        cancellationWindowHours: 4,
        maxAdvanceDays: 30,
        allowWalkIns: true,
        autoConfirm: true,
      },
      notificationPrefs: {
        inApp: true,
        smsDemoEnabled: true,
        whatsappDemoEnabled: true,
        smsFuture: true,
        whatsappFuture: true,
        pushFuture: false,
        turnApproachingCount: 2,
        confirmationTemplate: 'Confirmed: Your {business} token is {token}. Live tracker: {link}',
        turnUpdateTemplate: 'Token {token}, your beauty suite at {business} is nearly ready.',
      },
    },
  ];

  const services = [
    // Shifa Care Medical Centre (Karachi)
    { id: 'srv_s_1', businessId: 'biz_shifa_care', name: 'General Physician Consultation', category: 'Primary Care', duration: 20, price: 2000, active: true, description: 'Routine health concerns, prescriptions, and follow-up assessments.' },
    { id: 'srv_s_2', businessId: 'biz_shifa_care', name: 'Executive Health Checkup', category: 'Preventive', duration: 40, price: 6500, active: true, description: 'Comprehensive physical exam, lab review, and preventive health roadmap.' },
    { id: 'srv_s_3', businessId: 'biz_shifa_care', name: 'Pediatric Consultation', category: 'Pediatrics', duration: 25, price: 2500, active: true, description: 'Child wellness check, fever evaluation, and immunization guidance.' },
    { id: 'srv_s_4', businessId: 'biz_shifa_care', name: 'Rapid Lab Screening', category: 'Diagnostics', duration: 15, price: 1200, active: true, description: 'CBC, blood glucose, blood pressure, or dengue screening with same-day report.' },

    // Crescent Dental Practice (Lahore)
    { id: 'srv_d_1', businessId: 'biz_crescent_dental', name: 'Scaling & Polishing', category: 'Preventive', duration: 45, price: 4500, active: true, description: 'Ultrasonic cleaning, stain polishing, and full dental examination.' },
    { id: 'srv_d_2', businessId: 'biz_crescent_dental', name: 'Tooth Sensitivity Assessment', category: 'Restorative', duration: 30, price: 2500, active: true, description: 'Focused evaluation and digital X-ray for localized discomfort.' },
    { id: 'srv_d_3', businessId: 'biz_crescent_dental', name: 'Teeth Whitening Consultation', category: 'Cosmetic', duration: 30, price: 3000, active: true, description: 'Shade assessment and customized in-clinic whitening plan.' },

    // Margalla Aesthetics & Skin Clinic (Islamabad)
    { id: 'srv_m_1', businessId: 'biz_margalla_skin', name: 'Dermatology Consultation', category: 'Medical Skin', duration: 30, price: 3500, active: true, description: 'Acne, pigmentation, eczema, or hair-loss plan with a dermatologist.' },
    { id: 'srv_m_2', businessId: 'biz_margalla_skin', name: 'Hydra Barrier Facial', category: 'Aesthetics', duration: 50, price: 8500, active: true, description: 'Deep cleansing, hydration infusion, and soothing LED recovery finish.' },

    // Saffron Beauty Parlour & Studio (Rawalpindi)
    { id: 'srv_b_1', businessId: 'biz_saffron_salon', name: 'Precision Haircut & Blowout', category: 'Hair', duration: 45, price: 3000, active: true, description: 'Consultation, wash, tailored cut, and sleek or soft-wave finish.' },
    { id: 'srv_b_2', businessId: 'biz_saffron_salon', name: 'Color Gloss & Treatment', category: 'Color', duration: 60, price: 9500, active: true, description: 'Ammonia-free gloss refresh with deep keratin conditioning mask.' },
    { id: 'srv_b_3', businessId: 'biz_saffron_salon', name: 'Bridal Trial & Consultation', category: 'Bridal', duration: 60, price: 12000, active: true, description: 'Personalized hair, draping, and makeup look planning session.' },

    // The Gentlemen's Cut Lounge (Multan)
    { id: 'srv_g_1', businessId: 'biz_chenab_barber', name: 'Classic Tailored Haircut', category: 'Hair', duration: 30, price: 1000, active: true, description: 'Scissor or clipper haircut with hot towel finish and rinse.' },
    { id: 'srv_g_2', businessId: 'biz_chenab_barber', name: 'Beard Trim & Hot Towel', category: 'Grooming', duration: 20, price: 800, active: true, description: 'Precision beard lining, steam towels, and conditioning balm.' },
    { id: 'srv_g_3', businessId: 'biz_chenab_barber', name: 'Full Grooming Package', category: 'Package', duration: 50, price: 2200, active: true, description: 'Haircut, beard sculpting, and express charcoal facial cleanse.' },

    // Indus Family Hospital OPD (Faisalabad)
    { id: 'srv_h_1', businessId: 'biz_indus_hospital', name: 'Internal Medicine OPD', category: 'Hospital OPD', duration: 20, price: 1500, active: true, description: 'General adult consultation, chronic care review, and prescriptions.' },
    { id: 'srv_h_2', businessId: 'biz_indus_hospital', name: 'Child Specialist OPD', category: 'Pediatrics', duration: 20, price: 1800, active: true, description: 'Routine vaccination counseling and acute pediatric evaluation.' },

    // Khyber Smile Dental Care (Peshawar)
    { id: 'srv_k_1', businessId: 'biz_khyber_dental', name: 'Dental Checkup & X-Ray', category: 'Preventive', duration: 30, price: 2000, active: true, description: 'Complete oral screening with periapical digital radiograph.' },
    { id: 'srv_k_2', businessId: 'biz_khyber_dental', name: 'Braces Consultation', category: 'Orthodontics', duration: 35, price: 2500, active: true, description: 'Alignment evaluation and clear or metal braces treatment timeline.' },

    // Zari Glow Beauty Parlour (Quetta)
    { id: 'srv_z_1', businessId: 'biz_bolan_beauty', name: 'Glow Herbal Facial', category: 'Skincare', duration: 45, price: 3500, active: true, description: 'Gentle exfoliation, botanical mask, and brightening hydration.' },
    { id: 'srv_z_2', businessId: 'biz_bolan_beauty', name: 'Event Hair & Makeup', category: 'Styling', duration: 60, price: 7500, active: true, description: 'Complete party styling and long-wear flawless makeup finish.' },
  ];

  const staff = [
    { id: 'stf_s_1', businessId: 'biz_shifa_care', name: 'Dr. Ayesha Siddiqui', role: 'Lead Physician', email: 'a.siddiqui@shifacare.pk', phone: '+92 300 2451001', available: true, shift: '9:00 AM – 5:00 PM', serviceIds: ['srv_s_1', 'srv_s_2'], completedToday: 8, avgRating: 4.9, avgDurationMin: 21 },
    { id: 'stf_s_2', businessId: 'biz_shifa_care', name: 'Dr. Usman Farooq', role: 'Consultant Pediatrician', email: 'u.farooq@shifacare.pk', phone: '+92 300 2451002', available: true, shift: '10:00 AM – 6:00 PM', serviceIds: ['srv_s_1', 'srv_s_2', 'srv_s_3'], completedToday: 6, avgRating: 4.8, avgDurationMin: 24 },
    { id: 'stf_s_3', businessId: 'biz_shifa_care', name: 'Rabia Javed, RN', role: 'Triage & Lab Nurse', email: 'r.javed@shifacare.pk', phone: '+92 300 2451003', available: true, shift: '9:00 AM – 5:30 PM', serviceIds: ['srv_s_3', 'srv_s_4'], completedToday: 11, avgRating: 4.9, avgDurationMin: 14 },

    { id: 'stf_d_1', businessId: 'biz_crescent_dental', name: 'Dr. Sana Tariq', role: 'Principal Dentist', email: 's.tariq@crescentdental.pk', phone: '+92 321 4829001', available: true, shift: '10:00 AM – 6:30 PM', serviceIds: ['srv_d_1', 'srv_d_2', 'srv_d_3'], completedToday: 5, avgRating: 4.9, avgDurationMin: 36 },
    { id: 'stf_d_2', businessId: 'biz_crescent_dental', name: 'Dr. Hamza Qureshi', role: 'Associate Dentist', email: 'h.qureshi@crescentdental.pk', phone: '+92 321 4829002', available: false, shift: '1:00 PM – 8:00 PM', serviceIds: ['srv_d_1', 'srv_d_2'], completedToday: 4, avgRating: 4.8, avgDurationMin: 38 },

    { id: 'stf_m_1', businessId: 'biz_margalla_skin', name: 'Dr. Hira Mahmood', role: 'Consultant Dermatologist', email: 'h.mahmood@margallaskin.pk', phone: '+92 333 5190001', available: true, shift: '10:00 AM – 6:00 PM', serviceIds: ['srv_m_1', 'srv_m_2'], completedToday: 6, avgRating: 4.9, avgDurationMin: 32 },

    { id: 'stf_b_1', businessId: 'biz_saffron_salon', name: 'Saba Chaudhry', role: 'Salon Director', email: 'saba@saffronstudio.pk', phone: '+92 345 5912001', available: true, shift: '11:00 AM – 7:30 PM', serviceIds: ['srv_b_1', 'srv_b_2', 'srv_b_3'], completedToday: 4, avgRating: 5.0, avgDurationMin: 48 },
    { id: 'stf_b_2', businessId: 'biz_saffron_salon', name: 'Mariam Baloch', role: 'Senior Hair Stylist', email: 'mariam@saffronstudio.pk', phone: '+92 345 5912002', available: true, shift: '11:00 AM – 8:00 PM', serviceIds: ['srv_b_1', 'srv_b_2'], completedToday: 5, avgRating: 4.8, avgDurationMin: 40 },

    { id: 'stf_g_1', businessId: 'biz_chenab_barber', name: 'Adeel Butt', role: 'Master Barber', email: 'adeel@gentlemenscut.pk', phone: '+92 301 7634001', available: true, shift: '11:00 AM – 8:30 PM', serviceIds: ['srv_g_1', 'srv_g_2', 'srv_g_3'], completedToday: 9, avgRating: 4.9, avgDurationMin: 28 },
    { id: 'stf_g_2', businessId: 'biz_chenab_barber', name: 'Imran Qaiser', role: 'Senior Barber', email: 'imran@gentlemenscut.pk', phone: '+92 301 7634002', available: true, shift: '12:00 PM – 8:30 PM', serviceIds: ['srv_g_1', 'srv_g_2'], completedToday: 7, avgRating: 4.7, avgDurationMin: 26 },

    { id: 'stf_h_1', businessId: 'biz_indus_hospital', name: 'Dr. Bilal Ahmed', role: 'Medical Officer', email: 'b.ahmed@indusfamily.pk', phone: '+92 312 6640001', available: true, shift: '9:00 AM – 5:00 PM', serviceIds: ['srv_h_1', 'srv_h_2'], completedToday: 12, avgRating: 4.8, avgDurationMin: 19 },
    { id: 'stf_h_2', businessId: 'biz_indus_hospital', name: 'Dr. Nadia Raza', role: 'Pediatric Specialist', email: 'n.raza@indusfamily.pk', phone: '+92 312 6640002', available: true, shift: '10:00 AM – 6:00 PM', serviceIds: ['srv_h_2'], completedToday: 8, avgRating: 4.9, avgDurationMin: 22 },

    { id: 'stf_k_1', businessId: 'biz_khyber_dental', name: 'Dr. Saadullah Khan', role: 'Orthodontist', email: 's.khan@khybersmile.pk', phone: '+92 315 9023001', available: true, shift: '10:00 AM – 6:00 PM', serviceIds: ['srv_k_1', 'srv_k_2'], completedToday: 6, avgRating: 4.9, avgDurationMin: 31 },

    { id: 'stf_z_1', businessId: 'biz_bolan_beauty', name: 'Dr. Zainab Malik', role: 'Lead Aesthetician', email: 'z.malik@zariglow.pk', phone: '+92 331 8204001', available: true, shift: '11:00 AM – 7:00 PM', serviceIds: ['srv_z_1', 'srv_z_2'], completedToday: 5, avgRating: 4.8, avgDurationMin: 44 },
  ];

  const customers = [
    { id: 'cus_1', name: 'Tehzeeb Fatima', email: 'tehzeeb.fatima@nexturn.pk', phone: '+92 300 4128901', status: 'active', totalVisits: 7, noShows: 0, lastVisit: today, notes: 'Prefers morning appointments and WhatsApp queue updates.' },
    { id: 'cus_2', name: 'Ali Raza', email: 'ali.raza@example.pk', phone: '+92 321 5541209', status: 'active', totalVisits: 4, noShows: 0, lastVisit: today, notes: 'Regular health checkup patient.' },
    { id: 'cus_3', name: 'Mehwish Iqbal', email: 'mehwish.iqbal@example.pk', phone: '+92 333 6723410', status: 'active', totalVisits: 9, noShows: 0, lastVisit: today, notes: 'Pediatric parent account for two children.' },
    { id: 'cus_4', name: 'Hassan Nawaz', email: 'hassan.nawaz@example.pk', phone: '+92 345 8812034', status: 'active', totalVisits: 3, noShows: 1, lastVisit: yesterday, notes: 'Requested SMS reminder before turn.' },
    { id: 'cus_5', name: 'Mahnoor Shah', email: 'mahnoor.shah@example.pk', phone: '+92 301 9045612', status: 'active', totalVisits: 6, noShows: 0, lastVisit: today, notes: 'Sensitive skin notes on file.' },
    { id: 'cus_6', name: 'Omar Siddiq', email: 'omar.siddiq@example.pk', phone: '+92 312 7321908', status: 'active', totalVisits: 5, noShows: 0, lastVisit: twoDaysAgo, notes: '' },
    { id: 'cus_7', name: 'Areeba Khan', email: 'areeba.khan@example.pk', phone: '+92 315 4498123', status: 'active', totalVisits: 11, noShows: 0, lastVisit: today, notes: 'Prefers Dr. Ayesha Siddiqui whenever available.' },
    { id: 'cus_8', name: 'Talha Mahmood', email: 'talha.mahmood@example.pk', phone: '+92 331 6102948', status: 'inactive', totalVisits: 2, noShows: 1, lastVisit: fourDaysAgo, notes: '' },
    { id: 'cus_9', name: 'Kinza Batool', email: 'kinza.batool@example.pk', phone: '+92 302 8834120', status: 'active', totalVisits: 4, noShows: 0, lastVisit: yesterday, notes: 'Books both Shifa Care and Saffron Studio.' },
    { id: 'cus_10', name: 'Fahad Mirza', email: 'fahad.mirza@example.pk', phone: '+92 322 4198032', status: 'active', totalVisits: 8, noShows: 0, lastVisit: threeDaysAgo, notes: '' },
  ];

  const appointments = [
    // Today - Shifa Care Medical Centre (Karachi, mix of online & walk-in)
    { id: 'apt_101', ref: 'NXT-S84K2P', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_7', customerName: 'Areeba Khan', customerEmail: 'areeba.khan@example.pk', customerPhone: '+92 315 4498123', serviceId: 'srv_s_1', staffId: 'stf_s_1', date: today, time: '09:30', duration: 20, token: 'S-101', status: 'completed', notes: 'Follow-up consultation completed smoothly.' },
    { id: 'apt_102', ref: 'NXT-S52M9R', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_1', customerName: 'Tehzeeb Fatima', customerEmail: 'tehzeeb.fatima@nexturn.pk', customerPhone: '+92 300 4128901', serviceId: 'srv_s_2', staffId: 'stf_s_1', date: today, time: '10:00', duration: 40, token: 'S-102', status: 'in_service', notes: 'Executive lab panel included.' },
    { id: 'apt_103', ref: 'NXT-S71Q4N', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_2', customerName: 'Ali Raza', customerEmail: 'ali.raza@example.pk', customerPhone: '+92 321 5541209', serviceId: 'srv_s_1', staffId: 'stf_s_2', date: today, time: '10:30', duration: 20, token: 'S-103', status: 'checked_in', notes: 'Checked in at Clifton reception desk.' },
    { id: 'apt_104', ref: 'NXT-S93W6C', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_3', customerName: 'Mehwish Iqbal', customerEmail: 'mehwish.iqbal@example.pk', customerPhone: '+92 333 6723410', serviceId: 'srv_s_3', staffId: 'stf_s_2', date: today, time: '11:00', duration: 25, token: 'S-104', status: 'checked_in', notes: 'Vaccination card requested.' },
    { id: 'apt_105', ref: 'WLK-S18V7T', source: 'walk_in', businessId: 'biz_shifa_care', customerId: 'cus_5', customerName: 'Mahnoor Shah', customerEmail: 'mahnoor.shah@example.pk', customerPhone: '+92 301 9045612', serviceId: 'srv_s_4', staffId: 'stf_s_3', date: today, time: '11:15', duration: 15, token: 'S-105', status: 'checked_in', notes: 'Walk-in rapid lab screening at reception.' },
    { id: 'apt_106', ref: 'WLK-S27B3X', source: 'walk_in', businessId: 'biz_shifa_care', customerId: 'cus_9', customerName: 'Kinza Batool', customerEmail: '', customerPhone: '+92 302 8834120', serviceId: 'srv_s_1', staffId: 'stf_s_1', date: today, time: '11:30', duration: 20, token: 'S-106', status: 'checked_in', notes: 'Walk-in registered with WhatsApp demo link.' },
    { id: 'apt_107', ref: 'NXT-S44J8K', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_6', customerName: 'Omar Siddiq', customerEmail: 'omar.siddiq@example.pk', customerPhone: '+92 312 7321908', serviceId: 'srv_s_2', staffId: 'stf_s_2', date: today, time: '16:00', duration: 40, token: 'S-107', status: 'pending', notes: 'Awaiting corporate health panel confirmation.' },
    { id: 'apt_108', ref: 'NXT-S61Z5D', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_8', customerName: 'Talha Mahmood', customerEmail: 'talha.mahmood@example.pk', customerPhone: '+92 331 6102948', serviceId: 'srv_s_1', staffId: 'stf_s_1', date: today, time: '12:00', duration: 20, token: 'S-108', status: 'cancelled', notes: 'Cancelled via customer portal.' },

    // Today - Crescent Dental (Lahore)
    { id: 'apt_201', ref: 'NXT-D20L9M', source: 'online', businessId: 'biz_crescent_dental', customerId: 'cus_10', customerName: 'Fahad Mirza', customerEmail: 'fahad.mirza@example.pk', customerPhone: '+92 322 4198032', serviceId: 'srv_d_1', staffId: 'stf_d_1', date: today, time: '11:00', duration: 45, token: 'D-201', status: 'in_service', notes: '' },
    { id: 'apt_202', ref: 'WLK-D21P4S', source: 'walk_in', businessId: 'biz_crescent_dental', customerId: 'cus_4', customerName: 'Hassan Nawaz', customerEmail: 'hassan.nawaz@example.pk', customerPhone: '+92 345 8812034', serviceId: 'srv_d_2', staffId: 'stf_d_1', date: today, time: '12:00', duration: 30, token: 'D-202', status: 'checked_in', notes: 'Walk-in for tooth sensitivity assessment.' },

    // Today - Saffron Beauty Parlour (Rawalpindi)
    { id: 'apt_301', ref: 'NXT-B11C7V', source: 'online', businessId: 'biz_saffron_salon', customerId: 'cus_9', customerName: 'Kinza Batool', customerEmail: 'kinza.batool@example.pk', customerPhone: '+92 302 8834120', serviceId: 'srv_b_1', staffId: 'stf_b_1', date: today, time: '11:30', duration: 45, token: 'B-301', status: 'in_service', notes: 'Layered cut with soft blowout finish.' },
    { id: 'apt_302', ref: 'WLK-B12F3G', source: 'walk_in', businessId: 'biz_saffron_salon', customerId: 'cus_5', customerName: 'Mahnoor Shah', customerEmail: '', customerPhone: '+92 301 9045612', serviceId: 'srv_b_2', staffId: 'stf_b_1', date: today, time: '14:30', duration: 60, token: 'B-302', status: 'checked_in', notes: 'Walk-in gloss treatment; running ~10 min behind.' },

    // Today - Margalla Skin Clinic (Islamabad)
    { id: 'apt_401', ref: 'NXT-M08R2Y', source: 'online', businessId: 'biz_margalla_skin', customerId: 'cus_1', customerName: 'Tehzeeb Fatima', customerEmail: 'tehzeeb.fatima@nexturn.pk', customerPhone: '+92 300 4128901', serviceId: 'srv_m_2', staffId: 'stf_m_1', date: today, time: '16:30', duration: 50, token: 'M-401', status: 'confirmed', notes: '' },

    // Today - The Gentlemen's Cut Lounge (Multan)
    { id: 'apt_501', ref: 'WLK-G31T6Q', source: 'walk_in', businessId: 'biz_chenab_barber', customerId: 'cus_6', customerName: 'Omar Siddiq', customerEmail: '', customerPhone: '+92 312 7321908', serviceId: 'srv_g_1', staffId: 'stf_g_1', date: today, time: '11:30', duration: 30, token: 'G-501', status: 'in_service', notes: 'Walk-in tailored haircut.' },
    { id: 'apt_502', ref: 'WLK-G32K8N', source: 'walk_in', businessId: 'biz_chenab_barber', customerId: 'cus_2', customerName: 'Ali Raza', customerEmail: '', customerPhone: '+92 321 5541209', serviceId: 'srv_g_3', staffId: 'stf_g_2', date: today, time: '12:15', duration: 50, token: 'G-502', status: 'checked_in', notes: 'Walk-in full grooming package.' },

    // Today - Indus Family Hospital OPD (Faisalabad)
    { id: 'apt_601', ref: 'WLK-H12N4Q', source: 'walk_in', businessId: 'biz_indus_hospital', customerId: 'cus_4', customerName: 'Hassan Nawaz', customerEmail: '', customerPhone: '+92 345 8812034', serviceId: 'srv_h_1', staffId: 'stf_h_1', date: today, time: '10:30', duration: 20, token: 'H-601', status: 'checked_in', notes: 'OPD reception walk-in token.' },

    // Recent Historical Appointments for Online vs. Walk-in Analytics
    { id: 'apt_p1', ref: 'NXT-P101AA', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_1', customerName: 'Tehzeeb Fatima', customerEmail: 'tehzeeb.fatima@nexturn.pk', customerPhone: '+92 300 4128901', serviceId: 'srv_s_1', staffId: 'stf_s_1', date: yesterday, time: '09:30', duration: 20, token: 'S-088', status: 'completed', notes: '' },
    { id: 'apt_p2', ref: 'WLK-P102BB', source: 'walk_in', businessId: 'biz_shifa_care', customerId: 'cus_4', customerName: 'Hassan Nawaz', customerEmail: '', customerPhone: '+92 345 8812034', serviceId: 'srv_s_4', staffId: 'stf_s_3', date: yesterday, time: '11:00', duration: 15, token: 'S-089', status: 'completed', notes: 'Walk-in rapid lab.' },
    { id: 'apt_p3', ref: 'NXT-P103CC', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_3', customerName: 'Mehwish Iqbal', customerEmail: 'mehwish.iqbal@example.pk', customerPhone: '+92 333 6723410', serviceId: 'srv_s_3', staffId: 'stf_s_2', date: yesterday, time: '14:30', duration: 25, token: 'S-090', status: 'completed', notes: '' },
    { id: 'apt_p4', ref: 'WLK-P104DD', source: 'walk_in', businessId: 'biz_shifa_care', customerId: 'cus_8', customerName: 'Talha Mahmood', customerEmail: '', customerPhone: '+92 331 6102948', serviceId: 'srv_s_1', staffId: 'stf_s_1', date: yesterday, time: '16:30', duration: 20, token: 'S-091', status: 'no_show', notes: 'Left before turn was called.' },
    { id: 'apt_p5', ref: 'NXT-P105EE', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_7', customerName: 'Areeba Khan', customerEmail: 'areeba.khan@example.pk', customerPhone: '+92 315 4498123', serviceId: 'srv_s_2', staffId: 'stf_s_1', date: twoDaysAgo, time: '10:00', duration: 40, token: 'S-074', status: 'completed', notes: '' },
    { id: 'apt_p6', ref: 'WLK-P106FF', source: 'walk_in', businessId: 'biz_shifa_care', customerId: 'cus_6', customerName: 'Omar Siddiq', customerEmail: '', customerPhone: '+92 312 7321908', serviceId: 'srv_s_4', staffId: 'stf_s_3', date: twoDaysAgo, time: '11:30', duration: 15, token: 'S-075', status: 'completed', notes: 'Walk-in lab panel.' },
    { id: 'apt_p7', ref: 'NXT-P107GG', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_5', customerName: 'Mahnoor Shah', customerEmail: 'mahnoor.shah@example.pk', customerPhone: '+92 301 9045612', serviceId: 'srv_s_1', staffId: 'stf_s_2', date: threeDaysAgo, time: '14:30', duration: 20, token: 'S-061', status: 'completed', notes: '' },
    { id: 'apt_p8', ref: 'NXT-P108HH', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_10', customerName: 'Fahad Mirza', customerEmail: 'fahad.mirza@example.pk', customerPhone: '+92 322 4198032', serviceId: 'srv_s_2', staffId: 'stf_s_1', date: threeDaysAgo, time: '15:30', duration: 40, token: 'S-062', status: 'cancelled', notes: 'Rescheduled due to travel.' },
    { id: 'apt_p9', ref: 'WLK-P109JJ', source: 'walk_in', businessId: 'biz_shifa_care', customerId: 'cus_2', customerName: 'Ali Raza', customerEmail: '', customerPhone: '+92 321 5541209', serviceId: 'srv_s_1', staffId: 'stf_s_2', date: fourDaysAgo, time: '10:30', duration: 20, token: 'S-050', status: 'completed', notes: 'Same-day walk-in consult.' },
    { id: 'apt_p10', ref: 'NXT-P110KK', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_1', customerName: 'Tehzeeb Fatima', customerEmail: 'tehzeeb.fatima@nexturn.pk', customerPhone: '+92 300 4128901', serviceId: 'srv_s_3', staffId: 'stf_s_2', date: fourDaysAgo, time: '14:00', duration: 25, token: 'S-051', status: 'completed', notes: '' },

    // Upcoming future appointments (online)
    { id: 'apt_f1', ref: 'NXT-F101MM', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_1', customerName: 'Tehzeeb Fatima', customerEmail: 'tehzeeb.fatima@nexturn.pk', customerPhone: '+92 300 4128901', serviceId: 'srv_s_1', staffId: 'stf_s_1', date: tomorrow, time: '10:00', duration: 20, token: 'S-115', status: 'confirmed', notes: 'Review lab report results.' },
    { id: 'apt_f2', ref: 'NXT-F102NN', source: 'online', businessId: 'biz_shifa_care', customerId: 'cus_10', customerName: 'Fahad Mirza', customerEmail: 'fahad.mirza@example.pk', customerPhone: '+92 322 4198032', serviceId: 'srv_s_2', staffId: 'stf_s_2', date: inTwoDays, time: '11:00', duration: 40, token: 'S-116', status: 'confirmed', notes: '' },
  ];

  const queueEntries = [
    // Shifa Care Unified Live Queue (Online + Walk-in)
    { id: 'q_s_101', token: 'S-101', source: 'online', appointmentId: 'apt_101', businessId: 'biz_shifa_care', customerName: 'Areeba Khan', customerPhone: '+92 315 4498123', serviceId: 'srv_s_1', staffId: 'stf_s_1', status: 'completed', priority: false, joinedAt: minsAgoISO(55), calledAt: minsAgoISO(42), serviceStartedAt: minsAgoISO(40), completedAt: minsAgoISO(19), positionOrder: 1, estimatedDurationMin: 20 },
    { id: 'q_s_102', token: 'S-102', source: 'online', appointmentId: 'apt_102', businessId: 'biz_shifa_care', customerName: 'Tehzeeb Fatima', customerPhone: '+92 300 4128901', serviceId: 'srv_s_2', staffId: 'stf_s_1', status: 'in_service', priority: false, joinedAt: minsAgoISO(34), calledAt: minsAgoISO(14), serviceStartedAt: minsAgoISO(12), completedAt: null, positionOrder: 2, estimatedDurationMin: 40 },
    { id: 'q_s_103', token: 'S-103', source: 'online', appointmentId: 'apt_103', businessId: 'biz_shifa_care', customerName: 'Ali Raza', customerPhone: '+92 321 5541209', serviceId: 'srv_s_1', staffId: 'stf_s_2', status: 'waiting', priority: false, joinedAt: minsAgoISO(22), calledAt: null, serviceStartedAt: null, completedAt: null, positionOrder: 3, estimatedDurationMin: 20 },
    { id: 'q_s_104', token: 'S-104', source: 'online', appointmentId: 'apt_104', businessId: 'biz_shifa_care', customerName: 'Mehwish Iqbal', customerPhone: '+92 333 6723410', serviceId: 'srv_s_3', staffId: 'stf_s_2', status: 'waiting', priority: true, joinedAt: minsAgoISO(16), calledAt: null, serviceStartedAt: null, completedAt: null, positionOrder: 4, estimatedDurationMin: 25, priorityReason: 'Pediatric fever check' },
    { id: 'q_s_105', token: 'S-105', source: 'walk_in', appointmentId: 'apt_105', businessId: 'biz_shifa_care', customerName: 'Mahnoor Shah', customerPhone: '+92 301 9045612', serviceId: 'srv_s_4', staffId: 'stf_s_3', status: 'waiting', priority: false, joinedAt: minsAgoISO(9), calledAt: null, serviceStartedAt: null, completedAt: null, positionOrder: 5, estimatedDurationMin: 15 },
    { id: 'q_s_106', token: 'S-106', source: 'walk_in', appointmentId: 'apt_106', businessId: 'biz_shifa_care', customerName: 'Kinza Batool', customerPhone: '+92 302 8834120', serviceId: 'srv_s_1', staffId: 'stf_s_1', status: 'waiting', priority: false, joinedAt: minsAgoISO(4), calledAt: null, serviceStartedAt: null, completedAt: null, positionOrder: 6, estimatedDurationMin: 20 },

    // Crescent Dental (Lahore)
    { id: 'q_d_201', token: 'D-201', source: 'online', appointmentId: 'apt_201', businessId: 'biz_crescent_dental', customerName: 'Fahad Mirza', customerPhone: '+92 322 4198032', serviceId: 'srv_d_1', staffId: 'stf_d_1', status: 'in_service', priority: false, joinedAt: minsAgoISO(28), calledAt: minsAgoISO(18), serviceStartedAt: minsAgoISO(16), completedAt: null, positionOrder: 1, estimatedDurationMin: 45 },
    { id: 'q_d_202', token: 'D-202', source: 'walk_in', appointmentId: 'apt_202', businessId: 'biz_crescent_dental', customerName: 'Hassan Nawaz', customerPhone: '+92 345 8812034', serviceId: 'srv_d_2', staffId: 'stf_d_1', status: 'waiting', priority: false, joinedAt: minsAgoISO(14), calledAt: null, serviceStartedAt: null, completedAt: null, positionOrder: 2, estimatedDurationMin: 30 },

    // Saffron Beauty Parlour (Rawalpindi)
    { id: 'q_b_301', token: 'B-301', source: 'online', appointmentId: 'apt_301', businessId: 'biz_saffron_salon', customerName: 'Kinza Batool', customerPhone: '+92 302 8834120', serviceId: 'srv_b_1', staffId: 'stf_b_1', status: 'in_service', priority: false, joinedAt: minsAgoISO(31), calledAt: minsAgoISO(20), serviceStartedAt: minsAgoISO(18), completedAt: null, positionOrder: 1, estimatedDurationMin: 45 },
    { id: 'q_b_302', token: 'B-302', source: 'walk_in', appointmentId: 'apt_302', businessId: 'biz_saffron_salon', customerName: 'Mahnoor Shah', customerPhone: '+92 301 9045612', serviceId: 'srv_b_2', staffId: 'stf_b_1', status: 'waiting', priority: false, joinedAt: minsAgoISO(11), calledAt: null, serviceStartedAt: null, completedAt: null, positionOrder: 2, estimatedDurationMin: 60 },

    // The Gentlemen's Cut Lounge (Multan)
    { id: 'q_g_501', token: 'G-501', source: 'walk_in', appointmentId: 'apt_501', businessId: 'biz_chenab_barber', customerName: 'Omar Siddiq', customerPhone: '+92 312 7321908', serviceId: 'srv_g_1', staffId: 'stf_g_1', status: 'in_service', priority: false, joinedAt: minsAgoISO(19), calledAt: minsAgoISO(10), serviceStartedAt: minsAgoISO(9), completedAt: null, positionOrder: 1, estimatedDurationMin: 30 },
    { id: 'q_g_502', token: 'G-502', source: 'walk_in', appointmentId: 'apt_502', businessId: 'biz_chenab_barber', customerName: 'Ali Raza', customerPhone: '+92 321 5541209', serviceId: 'srv_g_3', staffId: 'stf_g_2', status: 'waiting', priority: false, joinedAt: minsAgoISO(7), calledAt: null, serviceStartedAt: null, completedAt: null, positionOrder: 2, estimatedDurationMin: 50 },

    // Indus Family Hospital OPD (Faisalabad)
    { id: 'q_h_601', token: 'H-601', source: 'walk_in', appointmentId: 'apt_601', businessId: 'biz_indus_hospital', customerName: 'Hassan Nawaz', customerPhone: '+92 345 8812034', serviceId: 'srv_h_1', staffId: 'stf_h_1', status: 'waiting', priority: false, joinedAt: minsAgoISO(12), calledAt: null, serviceStartedAt: null, completedAt: null, positionOrder: 1, estimatedDurationMin: 20 },
  ];

  const queueStates = {
    biz_shifa_care: { status: 'active', lastUpdatedAt: new Date().toISOString(), delayMessage: '' },
    biz_crescent_dental: { status: 'active', lastUpdatedAt: new Date().toISOString(), delayMessage: '' },
    biz_margalla_skin: { status: 'idle', lastUpdatedAt: new Date().toISOString(), delayMessage: '' },
    biz_saffron_salon: { status: 'delayed', lastUpdatedAt: new Date().toISOString(), delayMessage: 'Color station running ~10 minutes behind schedule.' },
    biz_chenab_barber: { status: 'active', lastUpdatedAt: new Date().toISOString(), delayMessage: '' },
    biz_indus_hospital: { status: 'active', lastUpdatedAt: new Date().toISOString(), delayMessage: '' },
    biz_khyber_dental: { status: 'idle', lastUpdatedAt: new Date().toISOString(), delayMessage: '' },
    biz_bolan_beauty: { status: 'idle', lastUpdatedAt: new Date().toISOString(), delayMessage: '' },
  };

  const tokenCounters = {
    biz_shifa_care: 108,
    biz_crescent_dental: 202,
    biz_saffron_salon: 302,
    biz_margalla_skin: 401,
    biz_chenab_barber: 502,
    biz_indus_hospital: 601,
    biz_khyber_dental: 700,
    biz_bolan_beauty: 800,
  };

  const reviews = [
    { id: 'rev_1', businessId: 'biz_shifa_care', author: 'Areeba Khan', role: 'Verified patient', rating: 5, date: yesterday, comment: 'Checked my live token from Clifton before leaving home and walked straight into Dr. Ayesha’s room within four minutes.' },
    { id: 'rev_2', businessId: 'biz_shifa_care', author: 'Ali Raza', role: 'Verified patient', rating: 5, date: twoDaysAgo, comment: 'Clear PKR fees upfront and accurate PKT wait range. Much calmer than typical clinic waiting rooms.' },
    { id: 'rev_3', businessId: 'biz_crescent_dental', author: 'Fahad Mirza', role: 'Verified client', rating: 5, date: threeDaysAgo, comment: 'Spotless clinic on MM Alam Road and Dr. Sana Tariq started right on time.' },
    { id: 'rev_4', businessId: 'biz_saffron_salon', author: 'Kinza Batool', role: 'Verified client', rating: 5, date: yesterday, comment: 'The WhatsApp update and live queue tracker saved me from sitting in traffic or waiting at the parlour.' },
    { id: 'rev_5', businessId: 'biz_margalla_skin', author: 'Tehzeeb Fatima', role: 'Verified client', rating: 5, date: twoDaysAgo, comment: 'Professional dermatology consultation in F-7 Markaz with clear pricing in Rs. before confirming.' },
    { id: 'rev_6', businessId: 'biz_chenab_barber', author: 'Omar Siddiq', role: 'Verified client', rating: 5, date: yesterday, comment: 'Fastest walk-in token flow on Bosan Road. Estimates matched the actual chair time.' },
    { id: 'rev_7', businessId: 'biz_indus_hospital', author: 'Hassan Nawaz', role: 'Verified patient', rating: 5, date: twoDaysAgo, comment: 'Finally an OPD token system where families can track their turn on a smartphone without crowding the counter.' },
  ];

  const notifications = [
    { id: 'not_1', businessId: 'biz_shifa_care', channel: 'in_app', type: 'called', title: 'Token S-102 in service', message: 'Tehzeeb Fatima moved to Consultation Room 1 with Dr. Ayesha Siddiqui.', createdAt: minsAgoISO(12), read: false, audience: 'both', token: 'S-102', source: 'online' },
    { id: 'not_2', businessId: 'biz_shifa_care', channel: 'whatsapp_demo', recipientPhone: '+92 321 5541209', type: 'turn_approaching', title: 'Turn approaching for S-103', message: 'WhatsApp (Demo) → Ali Raza is next in line. Estimated wait updated to 5–12 min (PKT).', createdAt: minsAgoISO(10), read: false, audience: 'both', token: 'S-103', source: 'online' },
    { id: 'not_3', businessId: 'biz_shifa_care', channel: 'in_app', type: 'queue_updated', title: 'Priority flag applied to S-104', message: 'Mehwish Iqbal marked priority (Pediatric fever check) by reception.', createdAt: minsAgoISO(8), read: false, audience: 'admin', token: 'S-104', source: 'online' },
    { id: 'not_4', businessId: 'biz_shifa_care', channel: 'sms_demo', recipientPhone: '+92 302 8834120', type: 'booking_confirmed', title: 'Walk-in pass sent: S-106', message: 'SMS (Demo) → Sent live tracking link for token S-106 to Kinza Batool (no login required).', createdAt: minsAgoISO(4), read: false, audience: 'both', token: 'S-106', source: 'walk_in' },
    { id: 'not_5', businessId: 'biz_shifa_care', channel: 'in_app', type: 'cancelled', title: 'Appointment cancelled', message: 'Talha Mahmood cancelled S-108 (12:00 PM PKT) via customer portal.', createdAt: minsAgoISO(24), read: true, audience: 'admin', token: 'S-108', source: 'online' },
    { id: 'not_6', businessId: 'biz_shifa_care', channel: 'in_app', type: 'booking_confirmed', title: 'Booking confirmed: NXT-F101MM', message: 'Tehzeeb Fatima scheduled for tomorrow at 10:00 AM PKT.', createdAt: minsAgoISO(45), read: true, audience: 'both', token: 'S-115', source: 'online' },
  ];

  const activityLogs = [
    { id: 'act_1', businessId: 'biz_shifa_care', message: 'Completed token S-101 (Areeba Khan) in 21 min', timestamp: minsAgoISO(19), actor: 'Dr. Ayesha Siddiqui' },
    { id: 'act_2', businessId: 'biz_shifa_care', message: 'Started service for token S-102 (Tehzeeb Fatima)', timestamp: minsAgoISO(12), actor: 'Front Desk' },
    { id: 'act_3', businessId: 'biz_shifa_care', message: 'Marked token S-104 (Mehwish Iqbal) as Priority', timestamp: minsAgoISO(8), actor: 'Tariq Mehmood' },
    { id: 'act_4', businessId: 'biz_shifa_care', message: 'Added walk-in token S-106 (Kinza Batool)', timestamp: minsAgoISO(4), actor: 'Front Desk' },
  ];

  const demoPreferences = {
    simulationEnabled: false,
    tickSeconds: 18,
  };

  return {
    businesses,
    services,
    staff,
    customers,
    appointments,
    queueEntries,
    queueStates,
    tokenCounters,
    reviews,
    notifications,
    activityLogs,
    demoPreferences,
  };
}
