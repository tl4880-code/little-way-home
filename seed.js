import { rescueDogs } from './rescue-dogs.js';

export const seedAnimals = [
  ...rescueDogs,
  {
    id: 'xiaohui', name: 'Xiaohui', species: 'dog', status: 'in-care', age: 'Adult', sex: 'Male', location: 'Shanghai',
    summary: 'The story keeps going after treatment.',
    story: 'Xiaohui is the simulated case from my class project. After a biting incident, he was about to be driven away. The story follows his rescue, tumor treatment and continued care. No further biting is recorded during the follow-up period. I stay in touch with the clinic and caregiver and keep track of his recovery. This is an illustrated example, not a verified adoption listing.',
    needs: ['Continued veterinary follow-up', 'A calm care environment', 'Time to understand his behavior'],
    beforeImage: '/assets/hero-rescue.png', afterImage: '/assets/hero-rescue.png', composite: true,
    beforeLabel: 'Before rescue', afterLabel: 'During recovery',
    photoNote: 'Illustrated example · Xiaohui is a simulated case', isDemo: true,
    timeline: [
      {date: 'Before rescue', title: 'A decision to look closer', note: 'A biting incident raises safety concerns. The story asks what else we should understand before deciding his future.'},
      {date: 'Treatment', title: 'Getting care', note: 'Professional care and treatment become part of the story.'},
      {date: 'Follow-up', title: 'Still checking in', note: 'No further biting is recorded in this period. I continue checking on his care and next appointment.'}
    ]
  },
  {
    id: 'momo', name: 'Momo', species: 'cat', status: 'seeking-home', age: 'Example profile', sex: 'Not recorded', location: 'Shanghai',
    summary: 'A space for the next chapter.',
    story: 'Momo is an illustrated example showing how a future adoption profile will work. This page is not a real animal currently offered for adoption. Real profiles will use photos and notes from animals I have personally rescued, including their care needs and current situation.',
    needs: ['Real needs will be recorded with the caregiver', 'A conversation before any adoption', 'A commitment to continued care'],
    beforeImage: '/assets/cat-before.svg', afterImage: '/assets/cat-after.svg', composite: false,
    beforeLabel: 'Before rescue', afterLabel: 'After care', photoNote: 'Illustrated example · not a live adoption listing', isDemo: true,
    timeline: [{date: 'Example', title: 'A profile in progress', note: 'This shows the layout for a rescue record. No real rescue dates or medical history are being claimed.'}]
  },
  {
    id: 'bean', name: 'Bean', species: 'cat', status: 'adopted', age: 'Example profile', sex: 'Not recorded', location: 'Shanghai',
    summary: 'A home is a beginning, too.',
    story: 'Bean is an illustrated example of an adopted animal’s page. The story can keep growing after adoption, with updates about settling in and ongoing care. This profile demonstrates the design; it does not report an actual adoption.',
    needs: ['Keep in touch after adoption', 'Record changes over time'],
    beforeImage: '/assets/cat-before.svg', afterImage: '/assets/cat-after.svg', composite: false,
    beforeLabel: 'Before rescue', afterLabel: 'A new chapter', photoNote: 'Illustrated example · not an actual adoption record', isDemo: true,
    timeline: [{date: 'Example', title: 'Care continues', note: 'A place for updates from an animal’s future home.'}]
  }
];
