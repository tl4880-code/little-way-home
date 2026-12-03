// Names supplied by the rescuer. Medical history and adoption availability
// remain pending; the journal records the supplied photographs.
export const rescueDogs = [
  {
    id: 'rescue-dog-01', name: 'minji', species: 'dog', status: 'updates-pending',
    age: '', sex: '', location: '',
    summary: 'A meal together. A moment of care.',
    story: 'These are photos of minji from my own rescue journal. The first photo shows both dogs eating together outside. minji is shown having its coat trimmed in the second photo. I want to keep recording the care that comes next.',
    needs: [], beforeImage: '/assets/two-dogs-outside.png', afterImage: '/assets/dog-01-grooming.png', composite: false,
    beforeLabel: 'Together outside', afterLabel: 'Grooming',
    photoNote: 'My rescue photos · The outdoor photo shows minji and anan together.', isDemo: false,
    timeline: [
      {date: '', title: 'Together outside', note: 'Two dogs share a meal in the outdoor photo.'},
      {date: '', title: 'A little care', note: 'A close-up during grooming. More updates will follow.'}
    ]
  },
  {
    id: 'rescue-dog-02', name: 'anan', species: 'dog', status: 'updates-pending',
    age: '', sex: '', location: '',
    summary: 'Another face. Another story to keep following.',
    story: 'This is anan, the second dog in my rescue photo record. The outdoor photo shows the two dogs together, and the close-up shows anan at the grooming table. I want to share these small moments as well as future updates.',
    needs: [], beforeImage: '/assets/two-dogs-outside.png', afterImage: '/assets/dog-02-grooming.png', composite: false,
    beforeLabel: 'Together outside', afterLabel: 'Grooming',
    photoNote: 'My rescue photos · The outdoor photo shows minji and anan together.', isDemo: false,
    timeline: [
      {date: '', title: 'Together outside', note: 'The same shared outdoor photo starts both records.'},
      {date: '', title: 'A closer look', note: 'A portrait at the grooming table. More updates will follow.'}
    ]
  },
  {
    id: 'rescue-dog-03', name: '元宝', species: 'dog', status: 'updates-pending',
    age: '', sex: '', location: '',
    summary: 'A fresh trim, with more of the story to come.',
    story: 'These photos show 元宝 before and after grooming, from a long, tangled coat to a shorter, tidier one. I’m keeping this pair in my rescue journal and will add more updates as I follow their story.',
    needs: [], beforeImage: '/assets/dog-03-before.png', afterImage: '/assets/dog-03-after.png', composite: false, photoLayout: 'paired',
    beforeLabel: 'Before grooming', afterLabel: 'After grooming',
    photoNote: 'My rescue photos · 元宝 before and after grooming.', isDemo: false,
    timeline: [
      {date: '', title: 'Before grooming', note: 'A photo of the long, tangled coat.'},
      {date: '', title: 'After grooming', note: 'A shorter coat and a brown vest. More updates will follow.'}
    ]
  }
];
