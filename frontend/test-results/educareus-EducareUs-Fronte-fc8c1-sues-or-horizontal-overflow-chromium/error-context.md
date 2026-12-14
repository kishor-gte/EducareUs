# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: educareus.spec.ts >> EducareUs Frontend E2E & Responsive Verification >> renders homepage without console errors, hydration issues, or horizontal overflow
- Location: tests\e2e\educareus.spec.ts:4:3

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 4

- Array []
+ Array [
+   "Access to fetch at 'http://localhost:4000/api/v1/auth/refresh' from origin 'http://localhost:3005' has been blocked by CORS policy: Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present on the requested resource.",
+   "Failed to load resource: net::ERR_FAILED",
+ ]
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - banner [ref=e3]:
      - generic [ref=e4]:
        - link "EducareUs" [ref=e5] [cursor=pointer]:
          - /url: ""
        - button "Open menu" [ref=e11] [cursor=pointer]
    - main [ref=e13]:
      - generic [ref=e14]:
        - generic [ref=e16]:
          - generic [ref=e17]:
            - heading [level=1] [ref=e18]:
              - text: Your
              - emphasis [ref=e19]: Education
              - text: .Your Future.Without Limits.
            - paragraph [ref=e20]: Discover educational institutions, explore scholarships, prepare for examinations and unlock opportunities across India — all in one place.
            - search "Global education search" [ref=e23]:
              - searchbox "Search schools, colleges, courses" [ref=e27]
              - button "Search" [ref=e28] [cursor=pointer]
            - generic [ref=e29]:
              - link "Explore Opportunities" [ref=e30] [cursor=pointer]:
                - /url: pathways
              - link "Discover Your Future" [ref=e31] [cursor=pointer]:
                - /url: careers
          - img "Indian student looking toward her future in warm directional sunlight" [ref=e34]
        - region "Explore Educational Categories" [ref=e35]:
          - generic [ref=e36]:
            - heading "Explore Educational Categories" [level=2] [ref=e37]
            - generic [ref=e38]:
              - link "School Education Class 10, PUC, Class 11–12, ITI & foundational streams across India. Explore" [ref=e39] [cursor=pointer]:
                - /url: pathways/after-10th
                - generic [ref=e40]:
                  - heading "School Education" [level=3] [ref=e47]
                  - paragraph [ref=e48]: Class 10, PUC, Class 11–12, ITI & foundational streams across India.
                - generic [ref=e49]: Explore
              - link "Higher Education Undergraduate, Polytechnic, Diploma & Integrated degree pathways. Explore" [ref=e54] [cursor=pointer]:
                - /url: pathways/after-12th
                - generic [ref=e55]:
                  - heading "Higher Education" [level=3] [ref=e60]
                  - paragraph [ref=e61]: Undergraduate, Polytechnic, Diploma & Integrated degree pathways.
                - generic [ref=e62]: Explore
              - img "Students studying in a sunlit library classroom" [ref=e68]
            - generic [ref=e69]:
              - generic [ref=e70]:
                - link [ref=e71] [cursor=pointer]:
                  - /url: universities
                  - generic [ref=e79]:
                    - heading "Universities" [level=3] [ref=e80]
                    - paragraph [ref=e81]: Central, State, Private & Deemed universities nationwide.
                - link [ref=e82] [cursor=pointer]:
                  - /url: courses
                  - generic [ref=e88]:
                    - heading "Professional Courses" [level=3] [ref=e89]
                    - paragraph [ref=e90]: Engineering, Medical, Law, Management, Commerce & Arts.
                - link [ref=e91] [cursor=pointer]:
                  - /url: exams
                  - generic [ref=e98]:
                    - heading "Entrance Examinations" [level=3] [ref=e99]
                    - paragraph [ref=e100]: National, State & University entrance calendars.
                - link [ref=e101] [cursor=pointer]:
                  - /url: careers
                  - generic [ref=e108]:
                    - heading "Career Pathways" [level=3] [ref=e109]
                    - paragraph [ref=e110]: Structured career guidance & higher education roadmaps.
              - link "Skill Development Vocational trades, ITI, apprenticeships, certifications, and emerging interdisciplinary streams across India. Explore All Streams" [ref=e111] [cursor=pointer]:
                - /url: streams
                - generic [ref=e112]:
                  - heading "Skill Development" [level=3] [ref=e116]
                  - paragraph [ref=e117]: Vocational trades, ITI, apprenticeships, certifications, and emerging interdisciplinary streams across India.
                - generic [ref=e118]: Explore All Streams
        - region "Educational Opportunities" [ref=e123]:
          - generic [ref=e125]:
            - generic [ref=e126]:
              - generic [ref=e127]:
                - paragraph [ref=e128]: Discover
                - heading "Educational Opportunities" [level=2] [ref=e129]
              - tablist "Opportunity categories" [ref=e130]:
                - tab "Scholarships" [selected] [ref=e131] [cursor=pointer]
                - tab "Admissions" [ref=e132] [cursor=pointer]
                - tab "Examinations" [ref=e133] [cursor=pointer]
                - tab "Updates" [ref=e134] [cursor=pointer]
            - generic [ref=e135]:
              - generic [ref=e141]:
                - generic [ref=e142]: Phase 5 Backend API Pending
                - heading "Verified Scholarships Directory Connecting Soon" [level=3] [ref=e143]
                - paragraph [ref=e144]: EducareUs only displays verified scholarships backed by official datasets. Live scholarships feeds, deadlines, and bookmarking will activate once the Phase 5 discovery APIs are connected.
              - link "Explore Scholarships" [ref=e145] [cursor=pointer]:
                - /url: scholarships
        - region "Education Across India" [ref=e150]:
          - generic [ref=e151]:
            - generic [ref=e152]:
              - generic [ref=e153]:
                - paragraph [ref=e154]: 28 States & 8 Union Territories
                - heading "Education Across India" [level=2] [ref=e155]
                - paragraph [ref=e156]: Explore verified institutions, universities, state-level entrance examinations, and regional admission pathways across every Indian state and union territory.
                - generic [ref=e157]:
                  - button "Karnataka" [ref=e158] [cursor=pointer]
                  - button "Maharashtra" [ref=e159] [cursor=pointer]
                  - button "Delhi NCR" [ref=e160] [cursor=pointer]
                  - button "Tamil Nadu" [ref=e161] [cursor=pointer]
                  - button "Uttar Pradesh" [ref=e162] [cursor=pointer]
                  - button "West Bengal" [ref=e163] [cursor=pointer]
                - link "Browse All-India Institutions" [ref=e165] [cursor=pointer]:
                  - /url: colleges
              - generic [ref=e170]:
                - img "Interactive map of India showing educational hubs" [ref=e171]:
                  - generic [ref=e174] [cursor=pointer]
                  - generic [ref=e177] [cursor=pointer]
                  - generic [ref=e179] [cursor=pointer]
                  - generic [ref=e181] [cursor=pointer]
                  - generic [ref=e183] [cursor=pointer]
                  - generic [ref=e185] [cursor=pointer]
                - generic [ref=e187]:
                  - generic [ref=e188]: Karnataka
                  - paragraph [ref=e193]: Bengaluru, Mysuru, Mangaluru
                  - paragraph [ref=e194]: State dataset ready for Phase 5 APIs
            - generic [ref=e195]:
              - generic [ref=e196]:
                - paragraph [ref=e197]: Guided Milestones
                - heading "Find Your Academic Path" [level=3] [ref=e198]
              - generic [ref=e199]:
                - link "01 School Education Class 10, PUC, Class 11–12 & Vocational foundations." [ref=e200] [cursor=pointer]:
                  - /url: pathways/after-10th
                  - generic [ref=e201]: "01"
                  - heading "School Education" [level=4] [ref=e205]
                  - paragraph [ref=e206]: Class 10, PUC, Class 11–12 & Vocational foundations.
                - link "02 Higher Education Undergraduate, Polytechnic, Diploma & Integrated degrees." [ref=e207] [cursor=pointer]:
                  - /url: pathways/after-12th
                  - generic [ref=e208]: "02"
                  - heading "Higher Education" [level=4] [ref=e212]
                  - paragraph [ref=e213]: Undergraduate, Polytechnic, Diploma & Integrated degrees.
                - link "03 Competitive Examinations National, State & University entrance pathways." [ref=e214] [cursor=pointer]:
                  - /url: exams
                  - generic [ref=e215]: "03"
                  - heading "Competitive Examinations" [level=4] [ref=e219]
                  - paragraph [ref=e220]: National, State & University entrance pathways.
                - link "04 Career Development Postgraduate, Research, Scholarships & Career guidance." [ref=e221] [cursor=pointer]:
                  - /url: careers
                  - generic [ref=e222]: "04"
                  - heading "Career Development" [level=4] [ref=e226]
                  - paragraph [ref=e227]: Postgraduate, Research, Scholarships & Career guidance.
        - region "Student Experience" [ref=e228]:
          - generic [ref=e229]:
            - generic [ref=e230]:
              - paragraph [ref=e231]: Unified Student Portal
              - heading "Student Experience" [level=2] [ref=e232]
              - paragraph [ref=e233]: Manage your academic history, track entrance examination records, set educational preferences, and monitor profile completion in one secure student workspace.
              - link "Open Student Portal" [ref=e235] [cursor=pointer]:
                - /url: student/dashboard
            - generic [ref=e240]:
              - generic [ref=e241]:
                - generic [ref=e242]: EducareUs Student Workspace
                - generic [ref=e245]: "Role: STUDENT"
              - generic [ref=e246]:
                - generic [ref=e247]:
                  - paragraph [ref=e251]: Academic History
                  - paragraph [ref=e252]: Class 10, Class 12 & qualification records
                - generic [ref=e253]:
                  - paragraph [ref=e257]: Exam Records
                  - paragraph [ref=e258]: Entrance scores, ranks & roll numbers
                - generic [ref=e259]:
                  - paragraph [ref=e263]: Session Security
                  - paragraph [ref=e264]: Active sessions & password controls
              - generic [ref=e265]: Profile Completion & Educational Preferences
        - region "The Next Chapter of Your Future Starts Here." [ref=e274]:
          - generic [ref=e275]:
            - generic [ref=e276]:
              - heading "The Next Chapter of Your Future Starts Here." [level=2] [ref=e277]: The Next Chapter ofYour Future Starts Here.
              - paragraph [ref=e278]: Create your free EducareUs student account to save your academic profile, track examinations, and plan your education across India.
              - generic [ref=e279]:
                - link "Register as Student" [ref=e280] [cursor=pointer]:
                  - /url: register
                - link "Contact Us" [ref=e281] [cursor=pointer]:
                  - /url: contact
            - img "Indian university graduate looking toward a warm golden sunset" [ref=e284]
    - contentinfo [ref=e285]:
      - generic [ref=e286]:
        - generic [ref=e287]:
          - generic [ref=e288]: EducareUs
          - paragraph [ref=e293]: Nationwide Indian education discovery, entrance examination, scholarship, and career guidance platform from Class 10 onwards.
        - generic [ref=e294]:
          - generic [ref=e295]:
            - heading "Explore" [level=3] [ref=e296]
            - list [ref=e297]:
              - listitem [ref=e298]:
                - link "After Class 10" [ref=e299] [cursor=pointer]:
                  - /url: pathways/after-10th
              - listitem [ref=e300]:
                - link "After Class 12" [ref=e301] [cursor=pointer]:
                  - /url: pathways/after-12th
              - listitem [ref=e302]:
                - link "After Graduation" [ref=e303] [cursor=pointer]:
                  - /url: pathways/after-graduation
              - listitem [ref=e304]:
                - link "Educational Streams" [ref=e305] [cursor=pointer]:
                  - /url: streams
          - generic [ref=e306]:
            - heading "Institutions" [level=3] [ref=e307]
            - list [ref=e308]:
              - listitem [ref=e309]:
                - link "Colleges" [ref=e310] [cursor=pointer]:
                  - /url: colleges
              - listitem [ref=e311]:
                - link "Universities" [ref=e312] [cursor=pointer]:
                  - /url: universities
              - listitem [ref=e313]:
                - link "Courses & Programmes" [ref=e314] [cursor=pointer]:
                  - /url: courses
              - listitem [ref=e315]:
                - link "Compare Colleges" [ref=e316] [cursor=pointer]:
                  - /url: compare
          - generic [ref=e317]:
            - heading "Scholarships" [level=3] [ref=e318]
            - list [ref=e319]:
              - listitem [ref=e320]:
                - link "All Scholarships" [ref=e321] [cursor=pointer]:
                  - /url: scholarships
              - listitem [ref=e322]:
                - link "Education Updates" [ref=e323] [cursor=pointer]:
                  - /url: updates
          - generic [ref=e324]:
            - heading "Examinations" [level=3] [ref=e325]
            - list [ref=e326]:
              - listitem [ref=e327]:
                - link "Entrance Exams" [ref=e328] [cursor=pointer]:
                  - /url: exams
              - listitem [ref=e329]:
                - link "Competitive Exams" [ref=e330] [cursor=pointer]:
                  - /url: exams/competitive
              - listitem [ref=e331]:
                - link "Exam Calendar" [ref=e332] [cursor=pointer]:
                  - /url: exam-calendar
          - generic [ref=e333]:
            - heading "Resources" [level=3] [ref=e334]
            - list [ref=e335]:
              - listitem [ref=e336]:
                - link "Career Guidance" [ref=e337] [cursor=pointer]:
                  - /url: careers
              - listitem [ref=e338]:
                - link "Admission Predictors" [ref=e339] [cursor=pointer]:
                  - /url: predictors
              - listitem [ref=e340]:
                - link "Student Login" [ref=e341] [cursor=pointer]:
                  - /url: login
              - listitem [ref=e342]:
                - link "Get Started" [ref=e343] [cursor=pointer]:
                  - /url: register
          - generic [ref=e344]:
            - heading "Company" [level=3] [ref=e345]
            - list [ref=e346]:
              - listitem [ref=e347]:
                - link "About Us" [ref=e348] [cursor=pointer]:
                  - /url: about
              - listitem [ref=e349]:
                - link "Contact Us" [ref=e350] [cursor=pointer]:
                  - /url: contact
              - listitem [ref=e351]:
                - link "FAQs" [ref=e352] [cursor=pointer]:
                  - /url: faq
              - listitem [ref=e353]:
                - link "Privacy Policy" [ref=e354] [cursor=pointer]:
                  - /url: privacy-policy
              - listitem [ref=e355]:
                - link "Terms & Conditions" [ref=e356] [cursor=pointer]:
                  - /url: terms
        - generic [ref=e357]:
          - paragraph [ref=e358]: Copyright © 2026 EducareUs. All rights reserved.
          - generic [ref=e359]:
            - link "Privacy Policy" [ref=e360] [cursor=pointer]:
              - /url: privacy-policy
            - link "Terms & Conditions" [ref=e361] [cursor=pointer]:
              - /url: terms
  - region "Notifications alt+T"
  - alert [ref=e362]
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | 
  3  | test.describe('EducareUs Frontend E2E & Responsive Verification', () => {
  4  |   test('renders homepage without console errors, hydration issues, or horizontal overflow', async ({
  5  |     page,
  6  |   }) => {
  7  |     const consoleErrors: string[] = [];
  8  |     page.on('console', (msg) => {
  9  |       if (
  10 |         msg.type() === 'error' &&
  11 |         !msg.text().includes('status of 401 (Unauthorized)')
  12 |       ) {
  13 |         consoleErrors.push(msg.text());
  14 |       }
  15 |     });
  16 | 
  17 |     await page.setViewportSize({ width: 1440, height: 900 });
  18 |     await page.goto('/', { waitUntil: 'networkidle' });
  19 | 
  20 |     await expect(
  21 |       page.getByRole('heading', {
  22 |         name: /Your Education/i,
  23 |       }),
  24 |     ).toBeVisible();
  25 | 
  26 |     const overflowDesktop = await page.evaluate(
  27 |       () => document.documentElement.scrollWidth > window.innerWidth,
  28 |     );
  29 |     expect(overflowDesktop).toBe(false);
  30 | 
  31 |     // Explore mega menu opens and closes on Escape
  32 |     await page.getByRole('button', { name: /Explore/i }).click();
  33 |     await expect(page.getByText('After Class 10').first()).toBeVisible();
  34 |     await page.keyboard.press('Escape');
  35 | 
  36 |     // Tablet 768px & Mobile 375px & 320px overflow check
  37 |     for (const width of [768, 375, 320]) {
  38 |       await page.setViewportSize({ width, height: 800 });
  39 |       const overflow = await page.evaluate(
  40 |         () => document.documentElement.scrollWidth > window.innerWidth,
  41 |       );
  42 |       expect(overflow).toBe(false);
  43 |     }
  44 | 
> 45 |     expect(consoleErrors).toEqual([]);
     |                           ^ Error: expect(received).toEqual(expected) // deep equality
  46 |   });
  47 | 
  48 |   test('navigates public discovery templates with honest upcoming banners', async ({
  49 |     page,
  50 |   }) => {
  51 |     await page.goto('/colleges');
  52 |     await expect(
  53 |       page.getByRole('heading', {
  54 |         name: 'Colleges & Institutions',
  55 |         exact: true,
  56 |       }),
  57 |     ).toBeVisible();
  58 |     await expect(page.getByText('Phase 5 Backend API Pending')).toBeVisible();
  59 | 
  60 |     await page.goto('/pathways/after-10th');
  61 |     await expect(
  62 |       page.getByRole('heading', { name: 'Pathways After Class 10', exact: true }),
  63 |     ).toBeVisible();
  64 |   });
  65 | 
  66 |   test('enforces unauthenticated route redirects and keeps browser storage clean', async ({
  67 |     page,
  68 |   }) => {
  69 |     await page.goto('/student/dashboard');
  70 |     await expect(page).toHaveURL(/\/login/);
  71 | 
  72 |     await page.goto('/admin/dashboard');
  73 |     await expect(page).toHaveURL(/\/admin\/login/);
  74 | 
  75 |     const storageKeys = await page.evaluate(() => ({
  76 |       local: Object.keys(localStorage),
  77 |       session: Object.keys(sessionStorage),
  78 |     }));
  79 |     expect(storageKeys.local).toEqual([]);
  80 |     expect(storageKeys.session).toEqual([]);
  81 |   });
  82 | 
  83 |   test('validates student registration form inline without submitting invalid data', async ({
  84 |     page,
  85 |   }) => {
  86 |     await page.goto('/register');
  87 |     await page
  88 |       .getByRole('button', { name: /Create Account & Send OTP/i })
  89 |       .click();
  90 |     await expect(
  91 |       page.getByText('Full name must be at least 2 characters'),
  92 |     ).toBeVisible();
  93 |     await expect(
  94 |       page.getByText('Enter a valid 10-digit Indian mobile number'),
  95 |     ).toBeVisible();
  96 |   });
  97 | });
  98 | 
```