// Narrative copy. Per level: thesis + goal ≤ 12 words in total (tested). Georgian first.
export type L = { ka: string; en: string }
const l = (ka: string, en: string): L => ({ ka, en })

export interface LevelCopy {
  title: L
  thesis: L
  goal: L
  bg: string
  pip: string
  seconds: number // loss timer (0 = none)
}

const A = '/assets/game'

export const levels: LevelCopy[] = [
  { title: l('პრობლემა', 'The problem'), thesis: l('ბეჭდვის მომსახურების მოძიება რთული და ფრაგმენტულია.', 'Finding printing services is hard and fragmented.'), goal: l('აიცილე დაბრკოლებები, მიიტანე ფინჯანი.', 'Dodge obstacles, reach the mug.'), bg: `${A}/bg-race.jpg`, pip: `${A}/pip-walk.png`, seconds: 0 },
  { title: l('იდეა', 'The idea'), thesis: l('Printy აერთიანებს სტამბებს ერთ ციფრულ სივრცეში.', 'Printy brings printers into one digital space.'), goal: l('შეაგროვე სამი იდეა.', 'Collect three ideas.'), bg: `${A}/bg-lab.jpg`, pip: `${A}/pip-wave.png`, seconds: 20 },
  { title: l('პროდუქტი', 'The product'), thesis: l('აირჩიე პროდუქტი, დიზაინი, სტამბა და შეუკვეთე.', 'Pick product, design, printer, then order.'), goal: l('გააფორმე დემო შეკვეთა.', 'Place a demo order.'), bg: `${A}/bg-hall.jpg`, pip: `${A}/pip-print.png`, seconds: 40 },
  { title: l('ბაზარი', 'The market'), thesis: l('მეტი არჩევანი, გამჭვირვალე ფასები და მარტივი შეკვეთა.', 'More choice, transparent prices, simple ordering.'), goal: l('შეაგროვე უპირატესობები, მიაღწიე ფინიშს.', 'Collect advantages, reach the finish.'), bg: `${A}/bg-race.jpg`, pip: `${A}/pip-fist.png`, seconds: 0 },
  { title: l('ბაზარზე გასვლა', 'Go-to-market'), thesis: l('პირველ მომხმარებლებს ციფრული მარკეტინგითა და პარტნიორობით მოვიზიდავთ.', 'Digital marketing and partnerships bring first customers.'), goal: l('ჩართე არხები, შეაგროვე 100.', 'Activate channels, collect 100.'), bg: `${A}/bg-islands.jpg`, pip: `${A}/pip-cheer.png`, seconds: 20 },
  { title: l('ბიზნეს-მოდელი', 'Business model'), thesis: l('Printy იღებს საკომისიოს და AI გამოწერის შემოსავალს.', 'Printy earns commission and AI subscription revenue.'), goal: l('შემოსავალი ხარჯს უნდა აჭარბებდეს.', 'Make revenue exceed costs.'), bg: `${A}/bg-hall.jpg`, pip: `${A}/pip-coin.png`, seconds: 20 },
  { title: l('გრანტი', 'The grant'), thesis: l('25 000 ლარი Printy-ს ზრდისა და ტექნოლოგიური განვითარებისთვის.', '25,000 GEL for Printy’s growth and technology.'), goal: l('გაანაწილე ბიუჯეტი გეგმის მიხედვით.', 'Allocate the budget to plan.'), bg: `${A}/bg-islands.jpg`, pip: `${A}/pip-think.png`, seconds: 0 },
]

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length

export const ui = {
  game: l('Printy — შექმენი ბეჭდვის იმპერია', 'Printy — Build Your Printing Empire'),
  back: l('Printy-ზე დაბრუნება', 'Back to Printy'),
  start: l('დაწყება', 'Start'),
  retry: l('თავიდან ცდა', 'Try again'),
  next: l('შემდეგი', 'Next'),
  prev: l('წინა', 'Previous'),
  restart: l('თავიდან დაწყება', 'Restart'),
  restartConfirm: l('მთელი პროგრესი წაიშლება. გავაგრძელოთ?', 'All progress will be cleared. Continue?'),
  score: l('ქულა', 'Score'),
  level: l('დონე', 'Level'),
  won: l('დონე გავლილია!', 'Level complete!'),
  lost: l('ვერ მოხერხდა', 'Not this time'),
  alreadyDone: l('ქულა უკვე ჩათვლილია', 'Points already counted'),
  time: l('დრო', 'Time'),
  sim: l('სიმულაცია', 'Simulation'),
  savedLocal: l('პროგრესი ინახება ამ ბრაუზერში', 'Progress saved in this browser'),
  savedAccount: l('პროგრესი ინახება ანგარიშში', 'Progress saved to your account'),
  saveFailed: l('ანგარიშში ვერ შეინახა; შენახულია ბრაუზერში', 'Account save failed; saved in this browser'),
  finishTitle: l('იმპერია აშენებულია!', 'Empire built!'),
  playAgain: l('ხელახლა თამაში', 'Play again'),
  toMarket: l('Printy-ს გახსნა', 'Open Printy'),
}
