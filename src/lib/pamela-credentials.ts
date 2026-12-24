/**
 * Pamela's education and training, exactly as she supplied it.
 *
 * Titles and awarding bodies are proper names, so they are not translated.
 * Do not reword, add to or summarise an entry without her say-so: a published
 * credential has to be exactly right. She is a coach, not a clinician.
 */
export const CREDENTIAL_GROUPS = [
  {
    key: 'womensHealth',
    items: [
      {
        title: 'Longevity Formula Advanced Menopause Health Certification Program',
        body: 'Integrative Women’s Health Institute',
        date: 'September 2024',
      },
      {
        title: 'Perimenopause and Menopause Certification Program',
        body: 'Integrative Women’s Health Institute',
        date: '2023',
      },
      { title: 'IMPART Level One Certification', body: 'International Menopause Society', date: '2021' },
      {
        title: 'Women’s Health Coaching Certification Program',
        body: 'Integrative Women’s Health Institute',
        date: '2018',
      },
    ],
  },
  {
    key: 'coaching',
    items: [
      { title: 'Certified Third Age Woman Instructor', body: 'Burrell Education', date: '2015' },
      {
        title: 'Certified Hypnotic Birthing Practitioner',
        body: 'National College of Hypnosis and Psychotherapy',
        date: '2015',
      },
      { title: 'Psychotherapy & Hypnotherapy Practitioner Diploma', body: 'MindWorks', date: '2013' },
      { title: 'Motivational Interviewing Levels 1 and 2', body: 'Pitt Mason Consultancy', date: '2009' },
    ],
  },
  {
    key: 'degreeFitness',
    items: [
      { title: 'BSc Psychology & Sports Science', body: 'Nottingham Trent University', date: '2006–2009' },
      {
        title: 'Personal Training Certification',
        body: 'National Academy of Sports Medicine (NASM)',
        date: '2005',
      },
      { title: 'Fitness Instructor', body: 'Premier Training Development', date: '2001' },
    ],
  },
] as const
