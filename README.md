# WEB-DEV-FINAL-PROJECT
EXAM SITTING ARRANGEMENT
# ExamSeat: Exam Seating Arrangement Generator

A browser-based tool that assigns students to seats across examination halls, while trying to keep students of the same department from sitting next to each other. It is built with plain HTML, CSS and JavaScript.

## Features

- Enter the exam name, date and session (Morning or Afternoon)
- Set the number of halls, rows per hall and seats per row
- Reject duplicate roll numbers (not case-sensitive)
- Optionally separate same-department students horizontally and vertically
- Colour-coded seating grid for each hall, with a department legend
- Student allocation table showing hall and seat number
- Summary cards for students, halls, seats used and duplicates
- Responsive layout for desktop and mobile
- Print-friendly styles (use the browser's Print command)

## Project structure

```
.
├── index.html   # Page structure
├── style.css    # Styling, responsive and print rules
└── script.js    # Input parsing, seat allocation and rendering
```

## Getting started

No installation, build step or server is needed.

1. Download or clone the project.
2. Keep `index.html`, `style.css` and `script.js` in the same folder.
3. Open `index.html` in a modern web browser.

## Usage

1. Fill in the exam details.
2. Set the hall count and dimensions.
3. Enter one student per line as `roll number, department`:

   ```
   CSE001, CSE
   ECE001, ECE
   CSE002, CSE
   ```

4. Leave **Separate same-department students** ticked if you want separation.
5. Click **Generate seating arrangement**.

Changing any input clears the current plan, so generate it again after editing.

## Input limits

| Setting | Allowed |
|---|---|
| Halls | 1 to 50 |
| Rows per hall | 1 to 30 |
| Seats per row | 1 to 30 |
| Total seats (halls × rows × seats per row) | Up to 5,000 |

The number of students cannot exceed the total seats.

## How allocation works

With separation **off**, students fill the seats in the order entered.

With separation **on**, the app builds two layouts and keeps the one with fewer adjacent same-department pairs:

1. **Checkerboard:** students, grouped by department, fill alternate squares first, then the remaining ones.
2. **Greedy:** each seat takes the department that causes the fewest conflicts, preferring the largest remaining group. Spare seats may be left empty as gaps.

A seat's code combines the hall and seat number, for example `A-01`.

## Limitations

- A conflict-free or optimal layout is not guaranteed. The app shows a warning if conflicts remain.
- Diagonal neighbours are not counted as conflicts.
- Data is not saved. Refreshing the page loses the plan.
- There is no file import or export.
- Department colours repeat after eight departments.

## Possible improvements

- CSV import and export
- Saving plans in the browser
- A print button
- Different capacities for each hall